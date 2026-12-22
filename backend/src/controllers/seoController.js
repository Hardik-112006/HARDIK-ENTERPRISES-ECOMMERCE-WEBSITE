import { pool } from '../config/db.js';
import { env } from '../config/env.js';

const CATEGORY_SLUG_EXPR = `TRIM(BOTH '-' FROM REGEXP_REPLACE(LOWER(TRIM(pc.category_name)), '[^a-z0-9]+', '-', 'g'))`;
const PRODUCT_SLUG_EXPR = `TRIM(BOTH '-' FROM REGEXP_REPLACE(LOWER(TRIM(p.product_code)), '[^a-z0-9]+', '-', 'g'))`;

const GUIDE_SLUGS = [
  'how-to-choose-medical-apron',
  'cotton-vs-tc-aprons',
  'full-sleeve-vs-half-sleeve-aprons',
  'types-of-hospital-uniforms',
  'how-to-choose-hospital-bedsheets',
  'medical-textile-products-healthcare-facilities',
];

function escapeXml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function getRobotsTxt(_req, res) {
  const baseUrl = env.siteUrl.replace(/\/+$/, '');
  const content = [
    'User-agent: *',
    'Allow: /',
    'Disallow: /admin/',
    'Disallow: /cart',
    'Disallow: /checkout',
    'Disallow: /api/',
    '',
    `Sitemap: ${baseUrl}/sitemap.xml`,
    '',
  ].join('\n');

  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=3600');
  res.send(content);
}

export async function getSitemapXml(_req, res) {
  const baseUrl = env.siteUrl.replace(/\/+$/, '');

  const [catsRes, prodsRes] = await Promise.all([
    pool.query(`
      SELECT ${CATEGORY_SLUG_EXPR} AS slug, pc.created_at
      FROM product_categories pc
      ORDER BY pc.category_id ASC
    `),
    pool.query(`
      SELECT ${PRODUCT_SLUG_EXPR} AS slug, p.updated_at, p.created_at,
             pi.image_url, pi.image_alt, p.product_name
      FROM products p
      LEFT JOIN LATERAL (
        SELECT image_url, image_alt FROM product_images
        WHERE product_id = p.product_id
        ORDER BY is_primary DESC, display_order ASC LIMIT 1
      ) pi ON TRUE
      WHERE p.is_active = TRUE
      ORDER BY p.product_id ASC
    `),
  ]);

  const staticRoutes = [
    { path: '/', changefreq: 'weekly', priority: '1.0' },
    { path: '/shop', changefreq: 'daily', priority: '0.9' },
    { path: '/bulk-orders', changefreq: 'monthly', priority: '0.8' },
    { path: '/guides', changefreq: 'weekly', priority: '0.8' },
    { path: '/about', changefreq: 'monthly', priority: '0.6' },
    { path: '/contact', changefreq: 'monthly', priority: '0.7' },
    { path: '/privacy-policy', changefreq: 'yearly', priority: '0.3' },
    { path: '/terms', changefreq: 'yearly', priority: '0.3' },
  ];

  const urls = [];
  for (const r of staticRoutes) {
    urls.push(
      `  <url>\n    <loc>${escapeXml(`${baseUrl}${r.path}`)}</loc>\n    <changefreq>${r.changefreq}</changefreq>\n    <priority>${r.priority}</priority>\n  </url>`
    );
  }

  for (const slug of GUIDE_SLUGS) {
    urls.push(
      `  <url>\n    <loc>${escapeXml(`${baseUrl}/guides/${slug}`)}</loc>\n    <changefreq>monthly</changefreq>\n    <priority>0.7</priority>\n  </url>`
    );
  }

  for (const c of catsRes.rows) {
    const lastmod = c.created_at ? new Date(c.created_at).toISOString().slice(0, 10) : '';
    urls.push(
      `  <url>\n    <loc>${escapeXml(`${baseUrl}/categories/${c.slug}`)}</loc>${lastmod ? `\n    <lastmod>${lastmod}</lastmod>` : ''}\n    <changefreq>weekly</changefreq>\n    <priority>0.85</priority>\n  </url>`
    );
  }

  for (const p of prodsRes.rows) {
    const dt = p.updated_at || p.created_at;
    const lastmod = dt ? new Date(dt).toISOString().slice(0, 10) : '';
    const imgLoc = p.image_url
      ? p.image_url.startsWith('http')
        ? p.image_url
        : `${baseUrl}${p.image_url}`
      : '';
    const imgTag = imgLoc
      ? `\n    <image:image>\n      <image:loc>${escapeXml(imgLoc)}</image:loc>\n      <image:title>${escapeXml(p.image_alt || p.product_name)}</image:title>\n    </image:image>`
      : '';
    urls.push(
      `  <url>\n    <loc>${escapeXml(`${baseUrl}/products/${p.slug}`)}</loc>${lastmod ? `\n    <lastmod>${lastmod}</lastmod>` : ''}\n    <changefreq>weekly</changefreq>\n    <priority>0.8</priority>${imgTag}\n  </url>`
    );
  }

  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${urls.join('\n')}\n</urlset>\n`;

  res.setHeader('Content-Type', 'application/xml; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=1800');
  res.send(xml);
}
