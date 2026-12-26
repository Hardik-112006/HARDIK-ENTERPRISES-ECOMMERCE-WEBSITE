import { z } from 'zod';
import { pool } from '../config/db.js';
import { env } from '../config/env.js';
import { validateEnquiryPayload } from '../validators/enquiryValidator.js';
import { calculateLineTotal, calculateSubtotal } from '../services/pricingService.js';
import { buildWhatsAppUrl } from '../services/whatsappService.js';
import { sendEnquiryNotificationEmail } from '../services/emailService.js';
import { upsertCustomer } from '../services/customerService.js';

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
    sessionId,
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
        `SELECT product_id AS id, product_name AS name, product_code AS sku,
                price_inr::float8 AS price, is_active, 1 AS min_order_quantity,
                size_options, length_options, size_pricing, sleeve_size_pricing, sleeve_options, color_options, size_label
         FROM products
         WHERE product_id = $1`,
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
      let resolvedSize = item.size ? String(item.size) : '';
      const hasArrayVariants =
        product.size_options !== undefined || product.color_options !== undefined || product.length_options !== undefined;

      if (hasArrayVariants) {
        const sizes =
          Array.isArray(product.length_options) && product.length_options.length
            ? product.length_options
            : Array.isArray(product.size_options) && product.size_options.length
              ? product.size_options.map(String)
              : [product.size_label || 'Standard'];
        const colours =
          Array.isArray(product.color_options) && product.color_options.length
            ? product.color_options
            : ['Standard'];
        if (!resolvedSize) {
          const idx = (item.variantId || 1) - 1;
          const sIdx = Math.floor(idx / colours.length);
          resolvedSize = sIdx >= 0 && sIdx < sizes.length ? sizes[sIdx] : sizes[0];
        }
        const resolvedColour = item.colour || colours[0];
        const parts = [resolvedSize, resolvedColour];
        if (item.sleeveType) parts.push(item.sleeveType);
        if (item.fabricType) parts.push(item.fabricType);
        variantSnapshot = parts.join(' / ');
      } else if (item.variantId && item.variantId > 0) {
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

      const lookupSize =
        resolvedSize && product.size_pricing && product.size_pricing[resolvedSize] !== undefined
          ? resolvedSize
          : resolvedSize
            ? resolvedSize.split(/[–-]/)[0].trim()
            : '';
      const sleevePricingMap =
        item.sleeveType && product.sleeve_size_pricing && product.sleeve_size_pricing[item.sleeveType]
          ? product.sleeve_size_pricing[item.sleeveType]
          : null;
      const sizePrice =
        lookupSize && sleevePricingMap && sleevePricingMap[lookupSize] !== undefined
          ? Number(sleevePricingMap[lookupSize])
          : lookupSize && product.size_pricing && product.size_pricing[lookupSize] !== undefined
            ? Number(product.size_pricing[lookupSize])
            : Number(product.price);
      const unitPrice = sizePrice;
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

    const customerId = await upsertCustomer(client, {
      name,
      businessName,
      phone,
      email,
      city,
    });

    let enquiryRow;
    let referenceCode;
    let upgradedFromCart = false;

    if (sessionId) {
      const cartLeadRes = await client.query(
        `SELECT e.id, c.id AS cart_id
         FROM carts c
         JOIN enquiries e ON e.cart_id = c.id AND e.status = 'cart_added'
         WHERE c.session_id = $1
         LIMIT 1`,
        [sessionId]
      );
      if (cartLeadRes.rows[0]?.id) {
        upgradedFromCart = true;
        const year = new Date().getFullYear();
        referenceCode = `HE-${year}-${String(cartLeadRes.rows[0].id).padStart(4, '0')}`;
        const updEnq = await client.query(
          `UPDATE enquiries
           SET reference_code = $1, customer_id = $2, status = 'new', subtotal = $3,
               customer_message = $4, enquiry_type = $5, idempotency_key = $6, updated_at = NOW()
           WHERE id = $7
           RETURNING id, status, subtotal::float8 AS subtotal, created_at`,
          [referenceCode, customerId, subtotal, customerMessage || null, enquiryType, idempotencyKey || null, cartLeadRes.rows[0].id]
        );
        enquiryRow = updEnq.rows[0];
        await client.query(`DELETE FROM enquiry_items WHERE enquiry_id = $1`, [enquiryRow.id]);
        await client.query(`UPDATE carts SET customer_id = $1, status = 'converted', updated_at = NOW() WHERE id = $2`, [
          customerId,
          cartLeadRes.rows[0].cart_id,
        ]);
      }
    }

    if (!upgradedFromCart) {
      const tempRef = `TMP-${Date.now()}-${Math.floor(Math.random() * 10000)}`;
      const enquiryRes = await client.query(
        `INSERT INTO enquiries (reference_code, customer_id, status, subtotal, customer_message, enquiry_type, idempotency_key)
         VALUES ($1, $2, 'new', $3, $4, $5, $6)
         RETURNING id, status, subtotal::float8 AS subtotal, created_at`,
        [tempRef, customerId, subtotal, customerMessage || null, enquiryType, idempotencyKey || null]
      );

      enquiryRow = enquiryRes.rows[0];
      const year = new Date().getFullYear();
      referenceCode = `HE-${year}-${String(enquiryRow.id).padStart(4, '0')}`;

      await client.query(`UPDATE enquiries SET reference_code = $1 WHERE id = $2`, [
        referenceCode,
        enquiryRow.id,
      ]);
    }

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

  const effectiveWhatsapp = env.whatsappNumber || siteSettings.whatsapp_number || '918756263490';
  const effectiveBusinessEmail = env.businessEmail || siteSettings.business_email || 'surabhaitalwar1979@gmail.com';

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

const contactSchema = z.object({
  name: z.string().trim().min(2, 'Name is required').max(160),
  phone: z
    .string()
    .trim()
    .min(7, 'Phone number is required')
    .max(30)
    .regex(/^[+\d\s()-]{7,30}$/, 'Enter a valid phone number'),
  email: z.string().trim().email().max(255).optional().or(z.literal('')),
  message: z.string().trim().min(2, 'Message is required').max(2000),
});

export async function createContactEnquiry(req, res) {
  const parsed = contactSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      error: 'VALIDATION_ERROR',
      message: parsed.error.issues[0]?.message || 'Invalid contact details.',
    });
  }

  const { name, phone, email, message } = parsed.data;
  const client = await pool.connect();

  try {
    await client.query('BEGIN');
    const customerId = await upsertCustomer(client, {
      name,
      phone,
      email: email || null,
    });

    const tempRef = `TMP-${Date.now()}-${Math.floor(Math.random() * 10000)}`;
    const enqRes = await client.query(
      `INSERT INTO enquiries (reference_code, customer_id, status, subtotal, customer_message, enquiry_type)
       VALUES ($1, $2, 'new', 0, $3, 'contact')
       RETURNING id, status, subtotal::float8 AS subtotal, created_at`,
      [tempRef, customerId, message]
    );
    const row = enqRes.rows[0];
    const year = new Date().getFullYear();
    const referenceCode = `HE-${year}-${String(row.id).padStart(4, '0')}`;
    await client.query(`UPDATE enquiries SET reference_code = $1 WHERE id = $2`, [referenceCode, row.id]);
    await client.query('COMMIT');

    const settingsRes = await pool.query(`SELECT whatsapp_number, business_email FROM site_settings ORDER BY id ASC LIMIT 1`);
    const effectiveWhatsapp = settingsRes.rows[0]?.whatsapp_number || env.whatsappNumber;
    const effectiveBusinessEmail = settingsRes.rows[0]?.business_email || env.businessEmail;

    const whatsappUrl = buildWhatsAppUrl({
      whatsappNumber: effectiveWhatsapp,
      referenceCode,
      customerName: name,
      phone,
      items: [],
      subtotal: 0,
      customerMessage: message,
    });

    const emailResult = await sendEnquiryNotificationEmail({
      recipientEmail: effectiveBusinessEmail,
      referenceCode,
      customer: { name, phone, email, customerMessage: message },
      items: [],
      subtotal: 0,
      totalQuantity: 0,
      enquiryType: 'contact',
      submittedAt: row.created_at,
    });

    await pool.query(`UPDATE enquiries SET email_status = $1, email_error = $2 WHERE id = $3`, [
      emailResult.status,
      emailResult.error,
      row.id,
    ]);

    return res.status(201).json({
      enquiry: { id: row.id, referenceCode, status: row.status, createdAt: row.created_at },
      whatsappUrl,
      emailNotification: { sent: emailResult.sent, status: emailResult.status },
    });
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}
