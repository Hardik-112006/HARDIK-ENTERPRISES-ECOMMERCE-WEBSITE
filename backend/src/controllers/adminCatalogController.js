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
      p.id, p.category_id, p.name, p.slug, p.sku, p.short_description, p.description,
      p.price::float8 AS price, p.currency, p.image_url, p.fabric_details, p.wash_care,
      p.min_order_quantity, p.gst_note, p.is_featured, p.is_active, p.created_at, p.updated_at,
      c.name AS category_name,
      COALESCE(SUM(pv.stock_quantity), 0)::int AS total_stock,
      COUNT(pv.id)::int AS variant_count
    FROM products p
    JOIN categories c ON c.id = p.category_id
    LEFT JOIN product_variants pv ON pv.product_id = p.id
    GROUP BY p.id, c.id
    ORDER BY p.created_at DESC, p.id DESC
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
  const slug = d.slug ? toSlug(d.slug) : toSlug(d.name);

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const prodRes = await client.query(
      `INSERT INTO products
       (category_id, name, slug, sku, short_description, description, price, currency, image_url, fabric_details, wash_care, min_order_quantity, gst_note, is_featured, is_active)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)
       RETURNING *, price::float8 AS price`,
      [
        d.category_id,
        d.name,
        slug,
        d.sku,
        d.short_description || null,
        d.description || null,
        d.price,
        d.currency,
        d.image_url || null,
        d.fabric_details || null,
        d.wash_care || null,
        d.min_order_quantity,
        d.gst_note || 'Prices exclude applicable GST unless stated',
        d.is_featured,
        d.is_active,
      ]
    );

    const product = prodRes.rows[0];
    // Ensure at least one default variant exists so the product can be added to cart immediately
    await client.query(
      `INSERT INTO product_variants (product_id, size, colour, stock_quantity, is_available)
       VALUES ($1, 'One Size', 'Standard', 25, TRUE)
       ON CONFLICT (product_id, size, colour) DO NOTHING`,
      [product.id]
    );

    await client.query('COMMIT');
    return res.status(201).json({ product });
  } catch (err) {
    await client.query('ROLLBACK');
    if (err.code === '23505') {
      return res.status(409).json({
        error: 'DUPLICATE_PRODUCT',
        message: 'A product with this slug or SKU already exists.',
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
  const slug = d.slug ? toSlug(d.slug) : toSlug(d.name);

  try {
    const result = await pool.query(
      `UPDATE products
       SET category_id = $1, name = $2, slug = $3, sku = $4, short_description = $5,
           description = $6, price = $7, currency = $8, image_url = $9,
           fabric_details = $10, wash_care = $11, min_order_quantity = $12,
           gst_note = $13, is_featured = $14, is_active = $15, updated_at = NOW()
       WHERE id = $16
       RETURNING *, price::float8 AS price`,
      [
        d.category_id,
        d.name,
        slug,
        d.sku,
        d.short_description || null,
        d.description || null,
        d.price,
        d.currency,
        d.image_url || null,
        d.fabric_details || null,
        d.wash_care || null,
        d.min_order_quantity,
        d.gst_note || 'Prices exclude applicable GST unless stated',
        d.is_featured,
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
        message: 'A product with this slug or SKU already exists.',
      });
    }
    throw err;
  }
}

export async function adminDeleteProduct(req, res) {
  const { id } = req.params;
  const result = await pool.query(
    `UPDATE products SET is_active = FALSE, updated_at = NOW() WHERE id = $1 RETURNING id, is_active`,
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
    SELECT c.*, COUNT(p.id)::int AS product_count
    FROM categories c
    LEFT JOIN products p ON p.category_id = c.id
    GROUP BY c.id
    ORDER BY c.id ASC
  `);
  res.json({ categories: result.rows });
}

export async function adminCreateCategory(req, res) {
  const parsed = categorySchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'VALIDATION_ERROR', message: parsed.error.issues[0]?.message });
  }
  const d = parsed.data;
  const slug = d.slug ? toSlug(d.slug) : toSlug(d.name);

  try {
    const result = await pool.query(
      `INSERT INTO categories (name, slug, description, is_active) VALUES ($1, $2, $3, $4) RETURNING *`,
      [d.name, slug, d.description || null, d.is_active]
    );
    return res.status(201).json({ category: result.rows[0] });
  } catch (err) {
    if (err.code === '23505') {
      return res.status(409).json({ error: 'DUPLICATE_CATEGORY', message: 'Category slug already exists.' });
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
  const slug = d.slug ? toSlug(d.slug) : toSlug(d.name);

  const result = await pool.query(
    `UPDATE categories SET name = $1, slug = $2, description = $3, is_active = $4 WHERE id = $5 RETURNING *`,
    [d.name, slug, d.description || null, d.is_active, Number(id)]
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
    `SELECT * FROM product_variants WHERE product_id = $1 ORDER BY id ASC`,
    [Number(productId)]
  );
  res.json({ variants: result.rows });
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
