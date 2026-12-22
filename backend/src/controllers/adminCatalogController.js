import { z } from 'zod';
import { pool } from '../config/db.js';

function toSlug(value) {
  return String(value)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

const productSchema = z.object({
  category_id: z.coerce.number().int().positive(),
  name: z.string().trim().min(2).max(180),
  slug: z.string().trim().max(200).optional(),
  sku: z.string().trim().min(2).max(80),
  short_description: z.string().trim().max(300).optional().nullable(),
  description: z.string().trim().optional().nullable(),
  price: z.coerce.number().min(0),
  currency: z.string().trim().length(3).default('INR'),
  image_url: z.string().trim().optional().nullable(),
  fabric_details: z.string().trim().optional().nullable(),
  wash_care: z.string().trim().optional().nullable(),
  min_order_quantity: z.coerce.number().int().min(1).default(1),
  gst_note: z.string().trim().max(120).optional().nullable(),
  is_featured: z.boolean().optional().default(false),
  is_active: z.boolean().optional().default(true),
});

const categorySchema = z.object({
  name: z.string().trim().min(2).max(120),
  slug: z.string().trim().max(140).optional(),
  description: z.string().trim().optional().nullable(),
  is_active: z.boolean().optional().default(true),
});

const variantSchema = z.object({
  size: z.string().trim().min(1).max(40),
  colour: z.string().trim().min(1).max(60),
  stock_quantity: z.coerce.number().int().min(0),
  is_available: z.boolean().optional().default(true),
});

const settingsSchema = z.object({
  company_name: z.string().trim().max(180).optional(),
  business_email: z.string().trim().email().or(z.literal('')).optional().nullable(),
  whatsapp_number: z.string().trim().max(30).optional().nullable(),
  business_phone: z.string().trim().max(30).optional().nullable(),
  business_address: z.string().trim().optional().nullable(),
  gst_number: z.string().trim().max(40).optional().nullable(),
  logo_url: z.string().trim().optional().nullable(),
  gst_note: z.string().trim().max(160).optional().nullable(),
});

// PRODUCTS
export async function adminListProducts(_req, res) {
  const result = await pool.query(`
    SELECT
      p.product_id AS id,
      p.category_id,
      p.product_name AS name,
      TRIM(BOTH '-' FROM REGEXP_REPLACE(LOWER(TRIM(p.product_code)), '[^a-z0-9]+', '-', 'g')) AS slug,
      p.product_code AS sku,
      p.source_note AS short_description,
      p.source_note AS description,
      p.price_inr::float8 AS price,
      'INR' AS currency,
      pi.image_url,
      p.material AS fabric_details,
      NULL AS wash_care,
      1 AS min_order_quantity,
      'Prices exclude applicable GST unless stated' AS gst_note,
      FALSE AS is_featured,
      p.is_active,
      p.created_at,
      p.updated_at,
      pc.category_name,
      p.size_options,
      p.color_options,
      100 AS total_stock,
      (GREATEST(COALESCE(array_length(p.size_options, 1), 1), 1) * GREATEST(COALESCE(array_length(p.color_options, 1), 1), 1))::int AS variant_count
    FROM products p
    JOIN product_categories pc ON pc.category_id = p.category_id
    LEFT JOIN LATERAL (
      SELECT image_url FROM product_images
      WHERE product_id = p.product_id
      ORDER BY is_primary DESC, display_order ASC LIMIT 1
    ) pi ON TRUE
    ORDER BY p.created_at DESC, p.product_id DESC
  `);
  res.json({ products: result.rows });
}

export async function adminCreateProduct(req, res) {
  const parsed = productSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      error: 'VALIDATION_ERROR',
      message: parsed.error.issues[0]?.message || 'Invalid product payload.',
    });
  }

  const d = parsed.data;
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const prodRes = await client.query(
      `INSERT INTO products
       (category_id, product_name, product_code, price_inr, material, source_note, is_active)
       VALUES ($1,$2,$3,$4,$5,$6,$7)
       RETURNING product_id AS id, category_id, product_name AS name, product_code AS sku, price_inr::float8 AS price, material AS fabric_details, source_note AS description, is_active, created_at, updated_at`,
      [
        d.category_id,
        d.name,
        d.sku,
        d.price,
        d.fabric_details || null,
        d.description || d.short_description || null,
        d.is_active,
      ]
    );

    const product = prodRes.rows[0];
    await client.query('COMMIT');
    return res.status(201).json({ product });
  } catch (err) {
    await client.query('ROLLBACK');
    if (err.code === '23505') {
      return res.status(409).json({
        error: 'DUPLICATE_PRODUCT',
        message: 'A product with this SKU already exists.',
      });
    }
    throw err;
  } finally {
    client.release();
  }
}

export async function adminUpdateProduct(req, res) {
  const { id } = req.params;
  const parsed = productSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      error: 'VALIDATION_ERROR',
      message: parsed.error.issues[0]?.message || 'Invalid product payload.',
    });
  }

  const d = parsed.data;
  try {
    const result = await pool.query(
      `UPDATE products
       SET category_id = $1, product_name = $2, product_code = $3, price_inr = $4,
           material = $5, source_note = $6, is_active = $7, updated_at = NOW()
       WHERE product_id = $8
       RETURNING product_id AS id, category_id, product_name AS name, product_code AS sku, price_inr::float8 AS price, material AS fabric_details, source_note AS description, is_active, created_at, updated_at`,
      [
        d.category_id,
        d.name,
        d.sku,
        d.price,
        d.fabric_details || null,
        d.description || d.short_description || null,
        d.is_active,
        Number(id),
      ]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'NOT_FOUND', message: 'Product not found.' });
    }
    return res.json({ product: result.rows[0] });
  } catch (err) {
    if (err.code === '23505') {
      return res.status(409).json({
        error: 'DUPLICATE_PRODUCT',
        message: 'A product with this SKU already exists.',
      });
    }
    throw err;
  }
}

export async function adminDeleteProduct(req, res) {
  const { id } = req.params;
  const result = await pool.query(
    `UPDATE products SET is_active = FALSE, updated_at = NOW() WHERE product_id = $1 RETURNING product_id AS id, is_active`,
    [Number(id)]
  );
  if (result.rowCount === 0) {
    return res.status(404).json({ error: 'NOT_FOUND', message: 'Product not found.' });
  }
  return res.json({ message: 'Product deactivated.', product: result.rows[0] });
}

// CATEGORIES
export async function adminListCategories(_req, res) {
  const result = await pool.query(`
    SELECT
      pc.category_id AS id,
      pc.category_name AS name,
      TRIM(BOTH '-' FROM REGEXP_REPLACE(LOWER(TRIM(pc.category_name)), '[^a-z0-9]+', '-', 'g')) AS slug,
      NULL AS description,
      TRUE AS is_active,
      pc.created_at,
      COUNT(p.product_id)::int AS product_count
    FROM product_categories pc
    LEFT JOIN products p ON p.category_id = pc.category_id
    GROUP BY pc.category_id
    ORDER BY pc.category_id ASC
  `);
  res.json({ categories: result.rows });
}

export async function adminCreateCategory(req, res) {
  const parsed = categorySchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'VALIDATION_ERROR', message: parsed.error.issues[0]?.message });
  }
  const d = parsed.data;
  try {
    const result = await pool.query(
      `INSERT INTO product_categories (category_name) VALUES ($1) RETURNING category_id AS id, category_name AS name, created_at`,
      [d.name]
    );
    return res.status(201).json({ category: result.rows[0] });
  } catch (err) {
    if (err.code === '23505') {
      return res.status(409).json({ error: 'DUPLICATE_CATEGORY', message: 'Category already exists.' });
    }
    throw err;
  }
}

export async function adminUpdateCategory(req, res) {
  const { id } = req.params;
  const parsed = categorySchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'VALIDATION_ERROR', message: parsed.error.issues[0]?.message });
  }
  const d = parsed.data;
  const result = await pool.query(
    `UPDATE product_categories SET category_name = $1 WHERE category_id = $2 RETURNING category_id AS id, category_name AS name, created_at`,
    [d.name, Number(id)]
  );
  if (result.rowCount === 0) {
    return res.status(404).json({ error: 'NOT_FOUND', message: 'Category not found.' });
  }
  return res.json({ category: result.rows[0] });
}

// VARIANTS & INVENTORY
export async function adminListVariants(req, res) {
  const { productId } = req.params;
  const result = await pool.query(
    `SELECT product_id, size_options, color_options, size_label, is_active FROM products WHERE product_id = $1`,
    [Number(productId)]
  );
  if (result.rowCount === 0) {
    return res.json({ variants: [] });
  }
  const p = result.rows[0];
  const sizes = Array.isArray(p.size_options) && p.size_options.length ? p.size_options.map(String) : [p.size_label || 'Standard'];
  const colours = Array.isArray(p.color_options) && p.color_options.length ? p.color_options : ['Standard'];
  const variants = [];
  let idx = 1;
  for (const s of sizes) {
    for (const c of colours) {
      variants.push({ id: idx++, product_id: Number(p.product_id), size: s, colour: c, stock_quantity: 100, is_available: Boolean(p.is_active) });
    }
  }
  res.json({ variants });
}

export async function adminCreateVariant(req, res) {
  const { productId } = req.params;
  const parsed = variantSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'VALIDATION_ERROR', message: parsed.error.issues[0]?.message });
  }
  const d = parsed.data;
  try {
    const result = await pool.query(
      `INSERT INTO product_variants (product_id, size, colour, stock_quantity, is_available)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [Number(productId), d.size, d.colour, d.stock_quantity, d.is_available]
    );
    return res.status(201).json({ variant: result.rows[0] });
  } catch (err) {
    if (err.code === '23505') {
      return res.status(409).json({
        error: 'DUPLICATE_VARIANT',
        message: 'This size and colour combination already exists for the product.',
      });
    }
    throw err;
  }
}

export async function adminUpdateVariant(req, res) {
  const { variantId } = req.params;
  const parsed = variantSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'VALIDATION_ERROR', message: parsed.error.issues[0]?.message });
  }
  const d = parsed.data;
  const result = await pool.query(
    `UPDATE product_variants
     SET size = $1, colour = $2, stock_quantity = $3, is_available = $4
     WHERE id = $5
     RETURNING *`,
    [d.size, d.colour, d.stock_quantity, d.is_available, Number(variantId)]
  );
  if (result.rowCount === 0) {
    return res.status(404).json({ error: 'NOT_FOUND', message: 'Variant not found.' });
  }
  return res.json({ variant: result.rows[0] });
}

export async function adminDeleteVariant(req, res) {
  const { variantId } = req.params;
  const result = await pool.query(`DELETE FROM product_variants WHERE id = $1 RETURNING id`, [
    Number(variantId),
  ]);
  if (result.rowCount === 0) {
    return res.status(404).json({ error: 'NOT_FOUND', message: 'Variant not found.' });
  }
  return res.json({ message: 'Variant deleted.' });
}

// WEBSITE SETTINGS
export async function adminGetSettings(_req, res) {
  const result = await pool.query(`SELECT * FROM site_settings ORDER BY id ASC LIMIT 1`);
  res.json({ settings: result.rows[0] || null });
}

export async function adminUpdateSettings(req, res) {
  const parsed = settingsSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'VALIDATION_ERROR', message: parsed.error.issues[0]?.message });
  }
  const d = parsed.data;
  const existing = await pool.query(`SELECT id FROM site_settings ORDER BY id ASC LIMIT 1`);

  if (existing.rowCount === 0) {
    const ins = await pool.query(
      `INSERT INTO site_settings (company_name, business_email, whatsapp_number, business_phone, business_address, gst_number, logo_url, gst_note)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,
      [
        d.company_name || 'Hardik Enterprises',
        d.business_email || null,
        d.whatsapp_number || null,
        d.business_phone || null,
        d.business_address || null,
        d.gst_number || null,
        d.logo_url || null,
        d.gst_note || null,
      ]
    );
    return res.json({ settings: ins.rows[0] });
  }

  const upd = await pool.query(
    `UPDATE site_settings
     SET company_name = COALESCE($1, company_name),
         business_email = $2,
         whatsapp_number = $3,
         business_phone = $4,
         business_address = $5,
         gst_number = $6,
         logo_url = $7,
         gst_note = $8,
         updated_at = NOW()
     WHERE id = $9
     RETURNING *`,
    [
      d.company_name || 'Hardik Enterprises',
      d.business_email || null,
      d.whatsapp_number || null,
      d.business_phone || null,
      d.business_address || null,
      d.gst_number || null,
      d.logo_url || null,
      d.gst_note || null,
      existing.rows[0].id,
    ]
  );
  return res.json({ settings: upd.rows[0] });
}

// PRODUCT IMAGES
const imageSchema = z.object({
  image_url: z.string().trim().min(1),
  image_alt: z.string().trim().min(2).max(240),
  image_type: z.string().trim().max(40).default('primary'),
  colour: z.string().trim().max(60).optional().nullable(),
  is_primary: z.boolean().optional().default(false),
  display_order: z.coerce.number().int().min(0).default(0),
  image_source: z.string().trim().max(160).optional().nullable(),
  usage_license: z.string().trim().max(160).optional().nullable(),
});

export async function adminListProductImages(req, res) {
  const { productId } = req.params;
  const result = await pool.query(
    `SELECT * FROM product_images WHERE product_id = $1 ORDER BY is_primary DESC, display_order ASC, image_id ASC`,
    [Number(productId)]
  );
  res.json({ images: result.rows });
}

export async function adminCreateProductImage(req, res) {
  const { productId } = req.params;
  const parsed = imageSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'VALIDATION_ERROR', message: parsed.error.issues[0]?.message });
  }
  const d = parsed.data;
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    if (d.is_primary) {
      await client.query(`UPDATE product_images SET is_primary = FALSE WHERE product_id = $1`, [Number(productId)]);
    }
    const ins = await client.query(
      `INSERT INTO product_images (product_id, image_url, image_alt, image_type, colour, is_primary, display_order, image_source, usage_license)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
       RETURNING *`,
      [
        Number(productId),
        d.image_url,
        d.image_alt,
        d.image_type,
        d.colour || null,
        d.is_primary,
        d.display_order,
        d.image_source || null,
        d.usage_license || null,
      ]
    );
    await client.query('COMMIT');
    return res.status(201).json({ image: ins.rows[0] });
  } catch (err) {
    await client.query('ROLLBACK');
    if (err.code === '23505') {
      return res.status(409).json({ error: 'DUPLICATE_IMAGE', message: 'This image URL is already mapped to the product.' });
    }
    throw err;
  } finally {
    client.release();
  }
}

export async function adminUpdateProductImage(req, res) {
  const { imageId } = req.params;
  const parsed = imageSchema.partial().safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'VALIDATION_ERROR', message: parsed.error.issues[0]?.message });
  }
  const d = parsed.data;
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const existing = await client.query(`SELECT * FROM product_images WHERE image_id = $1`, [Number(imageId)]);
    if (existing.rowCount === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'NOT_FOUND', message: 'Image not found.' });
    }
    const cur = existing.rows[0];
    if (d.is_primary === true) {
      await client.query(`UPDATE product_images SET is_primary = FALSE WHERE product_id = $1`, [cur.product_id]);
    }
    const upd = await client.query(
      `UPDATE product_images
       SET image_url = COALESCE($1, image_url),
           image_alt = COALESCE($2, image_alt),
           image_type = COALESCE($3, image_type),
           colour = $4,
           is_primary = COALESCE($5, is_primary),
           display_order = COALESCE($6, display_order),
           image_source = COALESCE($7, image_source),
           usage_license = COALESCE($8, usage_license)
       WHERE image_id = $9
       RETURNING *`,
      [
        d.image_url || null,
        d.image_alt || null,
        d.image_type || null,
        d.colour !== undefined ? d.colour : cur.colour,
        d.is_primary !== undefined ? d.is_primary : null,
        d.display_order !== undefined ? d.display_order : null,
        d.image_source !== undefined ? d.image_source : null,
        d.usage_license !== undefined ? d.usage_license : null,
        Number(imageId),
      ]
    );
    await client.query('COMMIT');
    return res.json({ image: upd.rows[0] });
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

export async function adminDeleteProductImage(req, res) {
  const { imageId } = req.params;
  const del = await pool.query(`DELETE FROM product_images WHERE image_id = $1 RETURNING image_id`, [Number(imageId)]);
  if (del.rowCount === 0) {
    return res.status(404).json({ error: 'NOT_FOUND', message: 'Image not found.' });
  }
  return res.json({ message: 'Image deleted.' });
}
