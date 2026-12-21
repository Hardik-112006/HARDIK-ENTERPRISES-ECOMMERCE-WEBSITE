import { pool } from '../config/db.js';
import { env } from '../config/env.js';

export async function getHealth(_req, res) {
  try {
    const dbRes = await pool.query('SELECT NOW() AS server_time');
    res.json({
      status: 'ok',
      database: 'connected',
      serverTime: dbRes.rows[0].server_time,
    });
  } catch (err) {
    res.status(503).json({
      status: 'error',
      database: 'disconnected',
      message: err.message,
    });
  }
}

export async function listCategories(_req, res) {
  const result = await pool.query(`
    SELECT
      c.id,
      c.name,
      c.slug,
      c.description,
      c.is_active,
      COUNT(p.id) FILTER (WHERE p.is_active = TRUE)::int AS product_count
    FROM categories c
    LEFT JOIN products p ON p.category_id = c.id
    WHERE c.is_active = TRUE
    GROUP BY c.id
    ORDER BY c.id ASC
  `);
  res.json({ categories: result.rows });
}

export async function getCategoryBySlug(req, res) {
  const { slug } = req.params;
  const catRes = await pool.query(
    `SELECT id, name, slug, description, is_active
     FROM categories
     WHERE slug = $1 AND is_active = TRUE`,
    [slug]
  );

  if (catRes.rowCount === 0) {
    return res.status(404).json({ error: 'CATEGORY_NOT_FOUND', message: 'Category not found.' });
  }

  const category = catRes.rows[0];
  const productsRes = await pool.query(
    `SELECT
      p.id, p.category_id, p.name, p.slug, p.sku, p.short_description,
      p.price::float8 AS price, p.currency, p.image_url, p.is_active,
      p.min_order_quantity, p.is_featured, p.gst_note,
      c.name AS category_name, c.slug AS category_slug,
      COALESCE(SUM(pv.stock_quantity) FILTER (WHERE pv.is_available = TRUE), 0)::int AS total_stock,
      COUNT(pv.id) FILTER (WHERE pv.is_available = TRUE AND pv.stock_quantity > 0)::int AS available_variant_count
    FROM products p
    JOIN categories c ON c.id = p.category_id
    LEFT JOIN product_variants pv ON pv.product_id = p.id
    WHERE p.category_id = $1 AND p.is_active = TRUE
    GROUP BY p.id, c.id
    ORDER BY p.created_at DESC, p.id ASC`,
    [category.id]
  );

  res.json({ category, products: productsRes.rows });
}

export async function listProducts(req, res) {
  const {
    q = '',
    category = '',
    size = '',
    colour = '',
    sort = 'newest',
    minPrice,
    maxPrice,
    inStock,
    featured,
    page = '1',
    limit = '24',
  } = req.query;

  const conditions = ['p.is_active = TRUE', 'c.is_active = TRUE'];
  const params = [];

  if (typeof q === 'string' && q.trim()) {
    params.push(`%${q.trim()}%`);
    const idx = params.length;
    conditions.push(`(p.name ILIKE $${idx} OR p.sku ILIKE $${idx} OR COALESCE(p.short_description, '') ILIKE $${idx} OR COALESCE(p.description, '') ILIKE $${idx})`);
  }

  if (typeof category === 'string' && category.trim()) {
    const cats = category.split(',').map((s) => s.trim()).filter(Boolean);
    if (cats.length === 1) {
      params.push(cats[0]);
      conditions.push(`c.slug = $${params.length}`);
    } else if (cats.length > 1) {
      params.push(cats);
      conditions.push(`c.slug = ANY($${params.length}::text[])`);
    }
  }

  if (typeof size === 'string' && size.trim()) {
    const sizes = size.split(',').map((s) => s.trim()).filter(Boolean);
    params.push(sizes);
    conditions.push(`EXISTS (SELECT 1 FROM product_variants pv_s WHERE pv_s.product_id = p.id AND pv_s.size = ANY($${params.length}::text[]) AND pv_s.is_available = TRUE)`);
  }

  if (typeof colour === 'string' && colour.trim()) {
    const colours = colour.split(',').map((s) => s.trim()).filter(Boolean);
    params.push(colours);
    conditions.push(`EXISTS (SELECT 1 FROM product_variants pv_c WHERE pv_c.product_id = p.id AND pv_c.colour = ANY($${params.length}::text[]) AND pv_c.is_available = TRUE)`);
  }

  if (featured === 'true') {
    conditions.push('p.is_featured = TRUE');
  }

  if (minPrice !== undefined && minPrice !== '' && !Number.isNaN(Number(minPrice))) {
    params.push(Number(minPrice));
    conditions.push(`p.price >= $${params.length}`);
  }

  if (maxPrice !== undefined && maxPrice !== '' && !Number.isNaN(Number(maxPrice))) {
    params.push(Number(maxPrice));
    conditions.push(`p.price <= $${params.length}`);
  }

  const havingClauses = [];
  if (inStock === 'true') {
    havingClauses.push('COALESCE(SUM(pv.stock_quantity) FILTER (WHERE pv.is_available = TRUE), 0) > 0');
  }

  const sortMap = {
    newest: 'p.is_featured DESC, p.created_at DESC, p.id ASC',
    price_asc: 'p.price ASC, p.id ASC',
    price_desc: 'p.price DESC, p.id ASC',
    name_asc: 'p.name ASC, p.id ASC',
  };
  const orderBy = sortMap[sort] || sortMap.newest;

  const pageNum = Math.max(1, Number.parseInt(String(page), 10) || 1);
  const limitNum = Math.min(100, Math.max(1, Number.parseInt(String(limit), 10) || 24));
  const offset = (pageNum - 1) * limitNum;

  const whereSql = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const havingSql = havingClauses.length > 0 ? `HAVING ${havingClauses.join(' AND ')}` : '';

  const baseQuery = `
    SELECT
      p.id, p.category_id, p.name, p.slug, p.sku, p.short_description,
      p.price::float8 AS price, p.currency, p.image_url, p.is_active,
      p.min_order_quantity, p.is_featured, p.gst_note, p.created_at,
      c.name AS category_name, c.slug AS category_slug,
      COALESCE(SUM(pv.stock_quantity) FILTER (WHERE pv.is_available = TRUE), 0)::int AS total_stock,
      COUNT(pv.id) FILTER (WHERE pv.is_available = TRUE AND pv.stock_quantity > 0)::int AS available_variant_count
    FROM products p
    JOIN categories c ON c.id = p.category_id
    LEFT JOIN product_variants pv ON pv.product_id = p.id
    ${whereSql}
    GROUP BY p.id, c.id
    ${havingSql}
  `;

  const countRes = await pool.query(`SELECT COUNT(*)::int AS total FROM (${baseQuery}) AS sub`, params);
  const total = countRes.rows[0]?.total || 0;

  params.push(limitNum, offset);
  const [dataRes, facetsRes] = await Promise.all([
    pool.query(
      `${baseQuery} ORDER BY ${orderBy} LIMIT $${params.length - 1} OFFSET $${params.length}`,
      params
    ),
    pool.query(`
      SELECT
        ARRAY(SELECT DISTINCT size FROM product_variants WHERE is_available = TRUE ORDER BY size) AS sizes,
        ARRAY(SELECT DISTINCT colour FROM product_variants WHERE is_available = TRUE ORDER BY colour) AS colours
    `),
  ]);

  res.json({
    products: dataRes.rows,
    facets: {
      sizes: facetsRes.rows[0]?.sizes || [],
      colours: facetsRes.rows[0]?.colours || [],
    },
    pagination: {
      total,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.max(1, Math.ceil(total / limitNum)),
    },
  });
}

export async function getProductBySlugOrId(req, res) {
  const { slugOrId } = req.params;
  const isNumeric = /^\d+$/.test(slugOrId);

  const productRes = await pool.query(
    `SELECT
      p.id, p.category_id, p.name, p.slug, p.sku, p.short_description, p.description,
      p.price::float8 AS price, p.currency, p.image_url, p.gallery_urls,
      p.fabric_details, p.wash_care, p.min_order_quantity, p.gst_note,
      p.is_featured, p.is_active, p.created_at, p.updated_at,
      c.name AS category_name, c.slug AS category_slug
    FROM products p
    JOIN categories c ON c.id = p.category_id
    WHERE ${isNumeric ? 'p.id = $1' : 'p.slug = $1'} AND p.is_active = TRUE AND c.is_active = TRUE`,
    [isNumeric ? Number(slugOrId) : slugOrId]
  );

  if (productRes.rowCount === 0) {
    return res.status(404).json({ error: 'PRODUCT_NOT_FOUND', message: 'Product not found.' });
  }

  const product = productRes.rows[0];
  const variantsRes = await pool.query(
    `SELECT id, product_id, size, colour, stock_quantity, is_available
     FROM product_variants
     WHERE product_id = $1
     ORDER BY id ASC`,
    [product.id]
  );

  res.json({
    product: {
      ...product,
      variants: variantsRes.rows,
    },
  });
}

export async function getPublicSettings(_req, res) {
  const result = await pool.query(
    `SELECT company_name, business_email, whatsapp_number, business_phone, business_address, gst_number, logo_url, gst_note
     FROM site_settings
     ORDER BY id ASC
     LIMIT 1`
  );

  const settings = result.rows[0] || {
    company_name: 'Hardik Enterprises',
    business_email: env.businessEmail || 'surabhaitalwar1979@gmail.com',
    whatsapp_number: env.whatsappNumber || '918756263490',
    business_phone: '+91 87562 63490',
    business_address: 'Medical Apparel & Healthcare Textile Division, India',
    gst_number: '',
    logo_url: '',
    gst_note: 'Prices exclude applicable GST unless stated',
  };

  res.json({ settings });
}
