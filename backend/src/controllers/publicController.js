import { pool } from '../config/db.js';
import { env } from '../config/env.js';

const CATEGORY_SLUG_EXPR = `TRIM(BOTH '-' FROM REGEXP_REPLACE(LOWER(TRIM(pc.category_name)), '[^a-z0-9]+', '-', 'g'))`;
const PRODUCT_SLUG_EXPR = `TRIM(BOTH '-' FROM REGEXP_REPLACE(LOWER(TRIM(p.product_code)), '[^a-z0-9]+', '-', 'g'))`;
const SHORT_DESC_EXPR = `NULLIF(TRIM(BOTH ' · ' FROM CONCAT_WS(' · ', p.material, p.sleeve_type, p.trim_detail, CASE WHEN p.length_m IS NOT NULL THEN p.length_m || ' m' END, CASE WHEN p.weight_kg IS NOT NULL THEN p.weight_kg || ' kg' END, p.size_label)), '')`;

export async function getHealth(_req, res) {
  try {
    const dbRes = await pool.query('SELECT NOW() AS server_time, current_database() AS database_name');
    res.json({
      status: 'ok',
      database: 'connected',
      databaseName: dbRes.rows[0].database_name,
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
      pc.category_id::int AS id,
      pc.category_name AS name,
      ${CATEGORY_SLUG_EXPR} AS slug,
      NULL::text AS description,
      TRUE AS is_active,
      COUNT(p.product_id) FILTER (WHERE p.is_active = TRUE)::int AS product_count
    FROM product_categories pc
    LEFT JOIN products p ON p.category_id = pc.category_id
    GROUP BY pc.category_id, pc.category_name
    ORDER BY pc.category_id ASC
  `);
  res.json({ categories: result.rows });
}

export async function getCategoryBySlug(req, res) {
  const { slug } = req.params;
  const catRes = await pool.query(
    `SELECT
       pc.category_id::int AS id,
       pc.category_name AS name,
       ${CATEGORY_SLUG_EXPR} AS slug,
       NULL::text AS description,
       TRUE AS is_active
     FROM product_categories pc
     WHERE ${CATEGORY_SLUG_EXPR} = $1`,
    [slug]
  );

  if (catRes.rowCount === 0) {
    return res.status(404).json({ error: 'CATEGORY_NOT_FOUND', message: 'Category not found.' });
  }

  const category = catRes.rows[0];
  const productsRes = await pool.query(
    `SELECT
      p.product_id::int AS id,
      p.category_id::int AS category_id,
      p.product_name AS name,
      ${PRODUCT_SLUG_EXPR} AS slug,
      p.product_code AS sku,
      ${SHORT_DESC_EXPR} AS short_description,
      p.source_note AS description,
      p.price_inr::float8 AS price,
      'INR' AS currency,
      NULL::text AS image_url,
      p.material AS fabric_details,
      p.sleeve_type,
      p.sleeve_options,
      p.trim_detail,
      p.size_options,
      p.length_options,
      p.option_label,
      p.size_pricing,
      p.sleeve_size_pricing,
      p.color_options,
      p.size_label,
      p.is_active,
      1 AS min_order_quantity,
      TRUE AS is_featured,
      'Prices exclude applicable GST unless stated' AS gst_note,
      pc.category_name AS category_name,
      ${CATEGORY_SLUG_EXPR} AS category_slug,
      COALESCE(pi.image_url, NULL) AS image_url_resolved,
      pi.image_alt AS image_alt,
      100 AS total_stock,
      GREATEST(1, COALESCE(array_length(p.size_options, 1), 1) * COALESCE(array_length(p.color_options, 1), 1))::int AS available_variant_count
    FROM products p
    JOIN product_categories pc ON pc.category_id = p.category_id
    LEFT JOIN LATERAL (
      SELECT image_url, image_alt
      FROM product_images
      WHERE product_id = p.product_id
      ORDER BY is_primary DESC, display_order ASC, image_id ASC
      LIMIT 1
    ) pi ON TRUE
    WHERE p.category_id = $1 AND p.is_active = TRUE
    ORDER BY COALESCE(p.display_order, 999) ASC, p.product_id ASC`,
    [category.id]
  );

  const mappedProducts = productsRes.rows.map((r) => ({
    ...r,
    image_url: r.image_url_resolved || r.image_url,
  }));

  res.json({ category, products: mappedProducts });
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
    featured,
    page = '1',
    limit = '24',
  } = req.query;

  const conditions = ['p.is_active = TRUE'];
  if (featured === 'true') {
    conditions.push(
      `p.product_code IN ('HE-APR-001','HE-SCR-010','HE-SCR-011','HE-UNI-012','HE-UNI-013','HE-ACC-020','HE-ACC-021','HE-LIN-015')`
    );
  }
  const params = [];

  if (typeof q === 'string' && q.trim()) {
    params.push(`%${q.trim()}%`);
    const idx = params.length;
    conditions.push(`(
      p.product_name ILIKE $${idx}
      OR p.product_code ILIKE $${idx}
      OR COALESCE(p.material, '') ILIKE $${idx}
      OR COALESCE(p.sleeve_type, '') ILIKE $${idx}
      OR COALESCE(p.trim_detail, '') ILIKE $${idx}
      OR COALESCE(p.source_note, '') ILIKE $${idx}
    )`);
  }

  if (typeof category === 'string' && category.trim()) {
    const cats = category.split(',').map((s) => s.trim()).filter(Boolean);
    if (cats.length === 1) {
      params.push(cats[0]);
      conditions.push(`${CATEGORY_SLUG_EXPR} = $${params.length}`);
    } else if (cats.length > 1) {
      params.push(cats);
      conditions.push(`${CATEGORY_SLUG_EXPR} = ANY($${params.length}::text[])`);
    }
  }

  if (typeof size === 'string' && size.trim()) {
    const sizes = size.split(',').map((s) => s.trim()).filter(Boolean);
    params.push(sizes);
    conditions.push(`EXISTS (SELECT 1 FROM unnest(COALESCE(p.size_options, ARRAY[]::int[])) s WHERE s::text = ANY($${params.length}::text[]))`);
  }

  if (typeof colour === 'string' && colour.trim()) {
    const colours = colour.split(',').map((s) => s.trim()).filter(Boolean);
    params.push(colours);
    conditions.push(`EXISTS (SELECT 1 FROM unnest(COALESCE(p.color_options, ARRAY[]::text[])) col WHERE col = ANY($${params.length}::text[]))`);
  }

  if (minPrice !== undefined && minPrice !== '' && !Number.isNaN(Number(minPrice))) {
    params.push(Number(minPrice));
    conditions.push(`p.price_inr >= $${params.length}`);
  }

  if (maxPrice !== undefined && maxPrice !== '' && !Number.isNaN(Number(maxPrice))) {
    params.push(Number(maxPrice));
    conditions.push(`p.price_inr <= $${params.length}`);
  }

  const sortMap = {
    newest: 'COALESCE(p.display_order, 999) ASC, p.product_id ASC',
    price_asc: 'p.price_inr ASC, COALESCE(p.display_order, 999) ASC, p.product_id ASC',
    price_desc: 'p.price_inr DESC, COALESCE(p.display_order, 999) ASC, p.product_id ASC',
    name_asc: 'p.product_name ASC, COALESCE(p.display_order, 999) ASC, p.product_id ASC',
  };
  const orderBy = sortMap[sort] || sortMap.newest;

  const pageNum = Math.max(1, Number.parseInt(String(page), 10) || 1);
  const limitNum = Math.min(100, Math.max(1, Number.parseInt(String(limit), 10) || 24));
  const offset = (pageNum - 1) * limitNum;

  const whereSql = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const baseQuery = `
    SELECT
      p.product_id::int AS id,
      p.category_id::int AS category_id,
      p.product_name AS name,
      ${PRODUCT_SLUG_EXPR} AS slug,
      p.product_code AS sku,
      ${SHORT_DESC_EXPR} AS short_description,
      p.source_note AS description,
      p.price_inr::float8 AS price,
      'INR' AS currency,
      NULL::text AS image_url,
      p.material AS fabric_details,
      p.sleeve_type,
      p.sleeve_options,
      p.trim_detail,
      p.size_options,
      p.length_options,
      p.option_label,
      p.size_pricing,
      p.sleeve_size_pricing,
      p.color_options,
      p.size_label,
      p.is_active,
      1 AS min_order_quantity,
      TRUE AS is_featured,
      'Prices exclude applicable GST unless stated' AS gst_note,
      p.created_at,
      pc.category_name AS category_name,
      ${CATEGORY_SLUG_EXPR} AS category_slug,
      pi.image_url AS image_url_resolved,
      pi.image_alt AS image_alt,
      100 AS total_stock,
      GREATEST(1, COALESCE(array_length(p.size_options, 1), 1) * COALESCE(array_length(p.color_options, 1), 1))::int AS available_variant_count
    FROM products p
    JOIN product_categories pc ON pc.category_id = p.category_id
    LEFT JOIN LATERAL (
      SELECT image_url, image_alt
      FROM product_images
      WHERE product_id = p.product_id
      ORDER BY is_primary DESC, display_order ASC, image_id ASC
      LIMIT 1
    ) pi ON TRUE
    ${whereSql}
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
        ARRAY(SELECT DISTINCT s::text FROM products p2, unnest(COALESCE(p2.size_options, ARRAY[]::int[])) s WHERE p2.is_active = TRUE ORDER BY 1) AS sizes,
        ARRAY(SELECT DISTINCT col FROM products p2, unnest(COALESCE(p2.color_options, ARRAY[]::text[])) col WHERE p2.is_active = TRUE ORDER BY 1) AS colours
    `),
  ]);

  res.json({
    products: dataRes.rows.map((r) => ({ ...r, image_url: r.image_url_resolved || r.image_url })),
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
      p.product_id::int AS id,
      p.category_id::int AS category_id,
      p.product_name AS name,
      ${PRODUCT_SLUG_EXPR} AS slug,
      p.product_code AS sku,
      ${SHORT_DESC_EXPR} AS short_description,
      p.source_note AS description,
      p.price_inr::float8 AS price,
      'INR' AS currency,
      NULL::text AS image_url,
      p.material AS fabric_details,
      p.sleeve_type,
      p.sleeve_options,
      p.trim_detail,
      p.size_options,
      p.length_options,
      p.option_label,
      p.size_pricing,
      p.sleeve_size_pricing,
      p.color_options,
      p.length_m::float8 AS length_m,
      p.weight_kg::float8 AS weight_kg,
      p.size_label,
      1 AS min_order_quantity,
      'Prices exclude applicable GST unless stated' AS gst_note,
      TRUE AS is_featured,
      p.is_active,
      p.created_at,
      p.updated_at,
      pc.category_name AS category_name,
      ${CATEGORY_SLUG_EXPR} AS category_slug
    FROM products p
    JOIN product_categories pc ON pc.category_id = p.category_id
    WHERE ${isNumeric ? 'p.product_id = $1' : `${PRODUCT_SLUG_EXPR} = LOWER($1)`} AND p.is_active = TRUE`,
    [isNumeric ? Number(slugOrId) : slugOrId]
  );

  if (productRes.rowCount === 0) {
    return res.status(404).json({ error: 'PRODUCT_NOT_FOUND', message: 'Product not found.' });
  }

  const product = productRes.rows[0];
  const sizes =
    Array.isArray(product.length_options) && product.length_options.length > 0
      ? product.length_options
      : Array.isArray(product.size_options) && product.size_options.length > 0
        ? product.size_options.map(String)
        : [product.size_label || 'One Size'];
  const colours =
    Array.isArray(product.color_options) && product.color_options.length > 0
      ? product.color_options
      : ['Standard'];

  const variants = [];
  let vid = 1;
  for (const size of sizes) {
    const sizePrice =
      product.size_pricing && product.size_pricing[size] !== undefined
        ? Number(product.size_pricing[size])
        : Number(product.price);
    for (const colour of colours) {
      variants.push({
        id: product.id * 1000 + vid,
        product_id: product.id,
        size,
        colour,
        price: sizePrice,
        stock_quantity: 50,
        is_available: true,
      });
      vid += 1;
    }
  }

  const imagesRes = await pool.query(
    `SELECT image_id, product_id, image_url, image_alt, image_type, colour, is_primary, display_order, image_source, usage_license
     FROM product_images
     WHERE product_id = $1
     ORDER BY is_primary DESC, display_order ASC, image_id ASC`,
    [product.id]
  );

  const primaryImg = imagesRes.rows[0] || null;

  res.json({
    product: {
      ...product,
      image_url: primaryImg?.image_url || product.image_url,
      image_alt: primaryImg?.image_alt || null,
      images: imagesRes.rows,
      variants,
    },
  });
}

export async function getPublicSettings(_req, res) {
  const settings = {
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
