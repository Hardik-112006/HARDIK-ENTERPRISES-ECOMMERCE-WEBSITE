import { pool } from '../config/db.js';
import { env } from '../config/env.js';
import { validateEnquiryPayload } from '../validators/enquiryValidator.js';
import { calculateLineTotal, calculateSubtotal } from '../services/pricingService.js';
import { buildWhatsAppUrl } from '../services/whatsappService.js';
import { sendEnquiryNotificationEmail } from '../services/emailService.js';

export async function createEnquiry(req, res) {
  const parsed = validateEnquiryPayload(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      error: 'VALIDATION_ERROR',
      message: parsed.error.issues[0]?.message || 'Invalid enquiry data.',
      details: parsed.error.issues,
    });
  }

  const {
    name,
    businessName,
    phone,
    email,
    city,
    customerMessage,
    enquiryType,
    idempotencyKey,
    items,
  } = parsed.data;

  // Duplicate submission guard
  if (idempotencyKey) {
    const existing = await pool.query(
      `SELECT e.id, e.reference_code, e.status, e.subtotal::float8 AS subtotal, e.created_at,
              COALESCE(SUM(ei.quantity), 0)::int AS total_quantity
       FROM enquiries e
       LEFT JOIN enquiry_items ei ON ei.enquiry_id = e.id
       WHERE e.idempotency_key = $1
       GROUP BY e.id`,
      [idempotencyKey]
    );
    if (existing.rowCount > 0) {
      const row = existing.rows[0];
      return res.status(200).json({
        duplicate: true,
        enquiry: {
          id: row.id,
          referenceCode: row.reference_code,
          status: row.status,
          subtotal: row.subtotal,
          totalQuantity: row.total_quantity,
          createdAt: row.created_at,
        },
        whatsappUrl: '',
        emailNotification: { sent: false, status: 'duplicate_prevented' },
      });
    }
  }

  const client = await pool.connect();
  let savedEnquiry;
  let resolvedItems = [];

  try {
    await client.query('BEGIN');

    for (const item of items) {
      const prodRes = await client.query(
        `SELECT id, name, sku, price::float8 AS price, is_active, min_order_quantity
         FROM products
         WHERE id = $1`,
        [item.productId]
      );

      if (prodRes.rowCount === 0 || !prodRes.rows[0].is_active) {
        await client.query('ROLLBACK');
        return res.status(400).json({
          error: 'INVALID_PRODUCT',
          message: `Product ID ${item.productId} is unavailable or does not exist.`,
        });
      }

      const product = prodRes.rows[0];
      const minQty = Number(product.min_order_quantity || 1);
      if (item.quantity < minQty && enquiryType === 'standard') {
        await client.query('ROLLBACK');
        return res.status(400).json({
          error: 'MIN_ORDER_QUANTITY',
          message: `${product.name} requires a minimum order quantity of ${minQty}.`,
        });
      }

      let variantSnapshot = 'Standard';
      if (item.variantId && item.variantId > 0) {
        const varRes = await client.query(
          `SELECT id, size, colour, stock_quantity, is_available
           FROM product_variants
           WHERE id = $1 AND product_id = $2`,
          [item.variantId, product.id]
        );

        if (varRes.rowCount === 0) {
          await client.query('ROLLBACK');
          return res.status(400).json({
            error: 'INVALID_VARIANT',
            message: `Selected variant for ${product.name} does not exist.`,
          });
        }

        const variant = varRes.rows[0];
        if (!variant.is_available) {
          await client.query('ROLLBACK');
          return res.status(400).json({
            error: 'VARIANT_UNAVAILABLE',
            message: `${product.name} (${variant.size} / ${variant.colour}) is currently unavailable.`,
          });
        }

        if (enquiryType === 'standard' && variant.stock_quantity < item.quantity) {
          await client.query('ROLLBACK');
          return res.status(400).json({
            error: 'INSUFFICIENT_STOCK',
            message: `Only ${variant.stock_quantity} units available for ${product.name} (${variant.size} / ${variant.colour}).`,
          });
        }

        variantSnapshot = `${variant.size} / ${variant.colour}`;
      }

      const unitPrice = Number(product.price);
      const lineTotal = calculateLineTotal(unitPrice, item.quantity);

      resolvedItems.push({
        productId: product.id,
        productNameSnapshot: product.name,
        skuSnapshot: product.sku,
        variantSnapshot,
        quantity: item.quantity,
        unitPriceSnapshot: unitPrice,
        lineTotal,
      });
    }

    const subtotal = calculateSubtotal(resolvedItems);
    const totalQuantity = resolvedItems.reduce((sum, i) => sum + i.quantity, 0);

    const customerRes = await client.query(
      `INSERT INTO customers (name, business_name, phone, email, city)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id`,
      [name, businessName || null, phone, email || null, city || null]
    );
    const customerId = customerRes.rows[0].id;

    const tempRef = `TMP-${Date.now()}-${Math.floor(Math.random() * 10000)}`;
    const enquiryRes = await client.query(
      `INSERT INTO enquiries (reference_code, customer_id, status, subtotal, customer_message, enquiry_type, idempotency_key)
       VALUES ($1, $2, 'new', $3, $4, $5, $6)
       RETURNING id, status, subtotal::float8 AS subtotal, created_at`,
      [tempRef, customerId, subtotal, customerMessage || null, enquiryType, idempotencyKey || null]
    );

    const enquiryRow = enquiryRes.rows[0];
    const year = new Date().getFullYear();
    const referenceCode = `HE-${year}-${String(enquiryRow.id).padStart(4, '0')}`;

    await client.query(`UPDATE enquiries SET reference_code = $1 WHERE id = $2`, [
      referenceCode,
      enquiryRow.id,
    ]);

    for (const line of resolvedItems) {
      await client.query(
        `INSERT INTO enquiry_items
         (enquiry_id, product_id, product_name_snapshot, sku_snapshot, variant_snapshot, quantity, unit_price_snapshot, line_total)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [
          enquiryRow.id,
          line.productId,
          line.productNameSnapshot,
          line.skuSnapshot,
          line.variantSnapshot,
          line.quantity,
          line.unitPriceSnapshot,
          line.lineTotal,
        ]
      );
    }

    await client.query('COMMIT');

    savedEnquiry = {
      id: enquiryRow.id,
      referenceCode,
      status: enquiryRow.status,
      subtotal: enquiryRow.subtotal,
      totalQuantity,
      createdAt: enquiryRow.created_at,
    };
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }

  const settingsRes = await pool.query(
    `SELECT business_email, whatsapp_number FROM site_settings ORDER BY id ASC LIMIT 1`
  );
  const siteSettings = settingsRes.rows[0] || {};

  const effectiveWhatsapp =
    env.whatsappNumber && env.whatsappNumber !== '919876543210'
      ? env.whatsappNumber
      : siteSettings.whatsapp_number || env.whatsappNumber;

  const effectiveBusinessEmail =
    env.businessEmail && env.businessEmail !== 'info@hardikenterprises.com'
      ? env.businessEmail
      : siteSettings.business_email || env.businessEmail;

  const whatsappUrl = buildWhatsAppUrl({
    whatsappNumber: effectiveWhatsapp,
    referenceCode: savedEnquiry.referenceCode,
    customerName: name,
    businessName,
    phone,
    items: resolvedItems,
    subtotal: savedEnquiry.subtotal,
    customerMessage,
  });

  const emailResult = await sendEnquiryNotificationEmail({
    recipientEmail: effectiveBusinessEmail,
    referenceCode: savedEnquiry.referenceCode,
    customer: { name, businessName, phone, email, city, customerMessage },
    items: resolvedItems,
    subtotal: savedEnquiry.subtotal,
    totalQuantity: savedEnquiry.totalQuantity,
    enquiryType,
    submittedAt: savedEnquiry.createdAt,
  });

  await pool.query(
    `UPDATE enquiries SET email_status = $1, email_error = $2 WHERE id = $3`,
    [emailResult.status, emailResult.error, savedEnquiry.id]
  );

  return res.status(201).json({
    enquiry: savedEnquiry,
    whatsappUrl,
    emailNotification: {
      sent: emailResult.sent,
      status: emailResult.status,
    },
  });
}
