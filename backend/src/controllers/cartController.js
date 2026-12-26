import { z } from 'zod';
import { pool } from '../config/db.js';
import { calculateLineTotal, calculateSubtotal } from '../services/pricingService.js';
import { upsertCustomer } from '../services/customerService.js';

const syncCartSchema = z.object({
  sessionId: z.string().trim().min(4).max(120),
  items: z
    .array(
      z.object({
        productId: z.coerce.number().int().positive(),
        variantId: z.coerce.number().int().nonnegative().optional(),
        size: z.string().trim().max(60).optional(),
        colour: z.string().trim().max(60).optional(),
        sleeveType: z.string().trim().max(60).optional(),
        fabricType: z.string().trim().max(60).optional(),
        quantity: z.coerce.number().int().positive(),
      })
    )
    .max(50),
  customer: z
    .object({
      name: z.string().trim().max(160).optional(),
      businessName: z.string().trim().max(180).optional(),
      phone: z.string().trim().max(30).optional(),
      email: z.string().trim().email().or(z.literal('')).optional(),
      city: z.string().trim().max(120).optional(),
    })
    .optional(),
});

function resolveCatalogueVariant(product, item) {
  const base =
    item.size || item.colour
      ? `${item.size || product.size_label || 'Standard'} / ${item.colour || 'Standard'}`
      : (() => {
          const sizes =
            Array.isArray(product.size_options) && product.size_options.length
              ? product.size_options.map(String)
              : [product.size_label || 'Standard'];
          const colours =
            Array.isArray(product.color_options) && product.color_options.length
              ? product.color_options
              : ['Standard'];

          if (item.variantId && item.variantId > 0) {
            const idx = item.variantId - 1;
            const sIdx = Math.floor(idx / colours.length);
            const cIdx = idx % colours.length;
            if (sIdx >= 0 && sIdx < sizes.length && cIdx >= 0 && cIdx < colours.length) {
              return `${sizes[sIdx]} / ${colours[cIdx]}`;
            }
          }
          return `${sizes[0]} / ${colours[0]}`;
        })();
  const withSleeve = item.sleeveType ? `${base} / ${item.sleeveType}` : base;
  return item.fabricType ? `${withSleeve} / ${item.fabricType}` : withSleeve;
}

export async function syncCart(req, res) {
  const parsed = syncCartSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      error: 'VALIDATION_ERROR',
      message: parsed.error.issues[0]?.message || 'Invalid cart payload.',
    });
  }

  const { sessionId, items, customer } = parsed.data;
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    let customerId = null;
    if (customer && (customer.phone || customer.email)) {
      customerId = await upsertCustomer(client, customer);
    }

    const resolvedItems = [];
    for (const item of items) {
      const prodRes = await client.query(
        `SELECT product_id, product_name, product_code, price_inr::float8 AS price,
                size_options, length_options, size_pricing, sleeve_size_pricing, color_options, size_label, is_active
         FROM products
         WHERE product_id = $1`,
        [item.productId]
      );
      if (prodRes.rowCount === 0 || !prodRes.rows[0].is_active) {
        continue;
      }
      const p = prodRes.rows[0];
      const variantDetails = resolveCatalogueVariant(p, item);
      const rawSize = item.size ? String(item.size) : '';
      const lookupSize =
        rawSize && p.size_pricing && p.size_pricing[rawSize] !== undefined
          ? rawSize
          : rawSize
            ? rawSize.split(/[–-]/)[0].trim()
            : '';
      const sleevePricingMap =
        item.sleeveType && p.sleeve_size_pricing && p.sleeve_size_pricing[item.sleeveType]
          ? p.sleeve_size_pricing[item.sleeveType]
          : null;
      const unitPrice =
        lookupSize && sleevePricingMap && sleevePricingMap[lookupSize] !== undefined
          ? Number(sleevePricingMap[lookupSize])
          : lookupSize && p.size_pricing && p.size_pricing[lookupSize] !== undefined
            ? Number(p.size_pricing[lookupSize])
            : Number(p.price);
      const lineTotal = calculateLineTotal(unitPrice, item.quantity);

      resolvedItems.push({
        productId: Number(p.product_id),
        productName: p.product_name,
        sku: p.product_code,
        variantId: item.variantId || null,
        variantDetails,
        quantity: item.quantity,
        unitPrice,
        lineTotal,
      });
    }

    const cartStatus = resolvedItems.length > 0 ? 'active' : 'abandoned';
    const cartRes = await client.query(
      `INSERT INTO carts (session_id, customer_id, status, updated_at)
       VALUES ($1, $2, $3, NOW())
       ON CONFLICT (session_id) DO UPDATE SET
         customer_id = COALESCE(EXCLUDED.customer_id, carts.customer_id),
         status = EXCLUDED.status,
         updated_at = NOW()
       RETURNING id, customer_id`,
      [sessionId, customerId, cartStatus]
    );
    const cart = cartRes.rows[0];
    const effectiveCustomerId = customerId || cart.customer_id || null;

    await client.query(`DELETE FROM cart_items WHERE cart_id = $1`, [cart.id]);
    for (const line of resolvedItems) {
      await client.query(
        `INSERT INTO cart_items (cart_id, product_id, variant_id, variant_details, quantity, unit_price, line_total)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         ON CONFLICT (cart_id, product_id, variant_details) DO UPDATE SET
           quantity = EXCLUDED.quantity,
           unit_price = EXCLUDED.unit_price,
           line_total = EXCLUDED.line_total,
           updated_at = NOW()`,
        [cart.id, line.productId, line.variantId, line.variantDetails, line.quantity, line.unitPrice, line.lineTotal]
      );
    }

    const subtotal = calculateSubtotal(resolvedItems);
    let leadId = null;

    if (resolvedItems.length > 0) {
      const existingLead = await client.query(
        `SELECT id FROM enquiries WHERE cart_id = $1 AND status = 'cart_added' LIMIT 1`,
        [cart.id]
      );

      if (existingLead.rowCount > 0) {
        leadId = existingLead.rows[0].id;
        await client.query(
          `UPDATE enquiries
           SET customer_id = COALESCE($1, customer_id),
               subtotal = $2,
               updated_at = NOW()
           WHERE id = $3`,
          [effectiveCustomerId, subtotal, leadId]
        );
        await client.query(`DELETE FROM enquiry_items WHERE enquiry_id = $1`, [leadId]);
      } else {
        const tempRef = `LEAD-TMP-${Date.now()}-${Math.floor(Math.random() * 10000)}`;
        const leadRes = await client.query(
          `INSERT INTO enquiries (reference_code, customer_id, cart_id, status, subtotal, enquiry_type)
           VALUES ($1, $2, $3, 'cart_added', $4, 'cart_lead')
           RETURNING id`,
          [tempRef, effectiveCustomerId, cart.id, subtotal]
        );
        leadId = leadRes.rows[0].id;
        const year = new Date().getFullYear();
        const refCode = `HE-${year}-C${String(leadId).padStart(4, '0')}`;
        await client.query(`UPDATE enquiries SET reference_code = $1 WHERE id = $2`, [refCode, leadId]);
      }

      for (const line of resolvedItems) {
        await client.query(
          `INSERT INTO enquiry_items
           (enquiry_id, product_id, variant_id, product_name_snapshot, sku_snapshot, variant_snapshot, quantity, unit_price_snapshot, line_total)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
          [
            leadId,
            line.productId,
            line.variantId,
            line.productName,
            line.sku,
            line.variantDetails,
            line.quantity,
            line.unitPrice,
            line.lineTotal,
          ]
        );
      }
    }

    await client.query('COMMIT');
    return res.json({
      cartId: cart.id,
      enquiryId: leadId,
      itemCount: resolvedItems.reduce((s, i) => s + i.quantity, 0),
      subtotal,
    });
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

export async function getCartBySession(req, res) {
  const { sessionId } = req.params;
  const cartRes = await pool.query(
    `SELECT id, session_id, customer_id, status, updated_at FROM carts WHERE session_id = $1`,
    [sessionId]
  );
  if (cartRes.rowCount === 0) {
    return res.json({ cart: null, items: [] });
  }
  const cart = cartRes.rows[0];
  const itemsRes = await pool.query(
    `SELECT ci.id, ci.product_id, ci.variant_id, ci.variant_details, ci.quantity,
            ci.unit_price::float8 AS unit_price, ci.line_total::float8 AS line_total,
            p.product_name, p.product_code AS sku
     FROM cart_items ci
     JOIN products p ON p.product_id = ci.product_id
     WHERE ci.cart_id = $1
     ORDER BY ci.id ASC`,
    [cart.id]
  );
  return res.json({ cart, items: itemsRes.rows });
}
