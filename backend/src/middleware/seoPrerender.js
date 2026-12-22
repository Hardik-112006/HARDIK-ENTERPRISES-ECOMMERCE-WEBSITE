import { pool } from '../config/db.js';
import { env } from '../config/env.js';

const BOT_UA_REGEX = /googlebot|bingbot|slurp|duckduckbot|baiduspider|yandexbot|facebookexternalhit|twitterbot|linkedinbot|whatsapp|applebot/i;
const CATEGORY_SLUG_EXPR = `TRIM(BOTH '-' FROM REGEXP_REPLACE(LOWER(TRIM(pc.category_name)), '[^a-z0-9]+', '-', 'g'))`;
const PRODUCT_SLUG_EXPR = `TRIM(BOTH '-' FROM REGEXP_REPLACE(LOWER(TRIM(p.product_code)), '[^a-z0-9]+', '-', 'g'))`;

function esc(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export async function seoBotPrerender(req, res, next) {
  if (req.method !== 'GET' || req.path.startsWith('/api') || req.path.includes('.')) {
    return next();
  }

  const ua = req.get('user-agent') || '';
  const forcePrerender = req.query._prerender === '1';
  if (!forcePrerender && !BOT_UA_REGEX.test(ua)) {
    return next();
  }

  const baseUrl = env.siteUrl.replace(/\/+$/, '');
  const canonical = `${baseUrl}${req.path === '/' ? '/' : req.path}`;
  let title = 'Hardik Enterprises | Medical Aprons & Hospital Supplies';
  let description =
    'Explore quality medical aprons, hospital uniforms, scrubs, bedsheets and healthcare textiles at Hardik Enterprises. Discover our product collection.';
  let robots = 'index, follow';
  let jsonLd = null;
  let bodyHtml = '';

  try {
    if (req.path.startsWith('/admin') || req.path === '/cart' || req.path === '/checkout') {
      robots = 'noindex, nofollow';
      title = 'Hardik Enterprises';
    } else if (req.path.startsWith('/products/')) {
      const slug = req.path.replace('/products/', '').replace(/\/+$/, '');
      const prodRes = await pool.query(
        `SELECT p.*, ${PRODUCT_SLUG_EXPR} AS slug, pc.category_name, ${CATEGORY_SLUG_EXPR} AS category_slug
         FROM products p
         JOIN product_categories pc ON pc.category_id = p.category_id
         WHERE ${PRODUCT_SLUG_EXPR} = LOWER($1) AND p.is_active = TRUE`,
        [slug]
      );
      if (prodRes.rowCount === 0) {
        return res.status(404).send('<!doctype html><html><head><title>Product Not Found | Hardik Enterprises</title><meta name="robots" content="noindex" /></head><body><h1>Product Not Found</h1></body></html>');
      }
      const p = prodRes.rows[0];
      const specParts = [p.material, p.sleeve_type, p.trim_detail, p.size_label].filter(Boolean);
      title = `${p.product_name}${specParts.length ? ` (${specParts.slice(0, 2).join(', ')})` : ''} - ${p.product_code} | Hardik Enterprises`;
      description = `Buy ${p.product_name} (${p.product_code}) at ₹${Number(p.price_inr).toFixed(2)}. ${specParts.join(' · ')}. Available in ${p.category_name} from Hardik Enterprises.`;

      jsonLd = {
        '@context': 'https://schema.org',
        '@type': 'Product',
        name: p.product_name,
        sku: p.product_code,
        description,
        category: p.category_name,
        brand: { '@type': 'Brand', name: 'Hardik Enterprises' },
        offers: {
          '@type': 'Offer',
          url: canonical,
          priceCurrency: 'INR',
          price: Number(p.price_inr).toFixed(2),
          availability: 'https://schema.org/InStock',
        },
      };

      bodyHtml = `
        <nav aria-label="Breadcrumb"><a href="${baseUrl}/">Home</a> &gt; <a href="${baseUrl}/shop">Shop</a> &gt; <a href="${baseUrl}/categories/${esc(p.category_slug)}">${esc(p.category_name)}</a> &gt; ${esc(p.product_name)}</nav>
        <h1>${esc(p.product_name)}</h1>
        <p>SKU: ${esc(p.product_code)} | Category: ${esc(p.category_name)} | Price: INR ${Number(p.price_inr).toFixed(2)}</p>
        <p>${esc(specParts.join(' · '))}</p>
        <p>${esc(p.source_note || '')}</p>
      `;
    } else if (req.path.startsWith('/categories/')) {
      const slug = req.path.replace('/categories/', '').replace(/\/+$/, '');
      const catRes = await pool.query(
        `SELECT pc.category_id, pc.category_name, ${CATEGORY_SLUG_EXPR} AS slug
         FROM product_categories pc WHERE ${CATEGORY_SLUG_EXPR} = $1`,
        [slug]
      );
      if (catRes.rowCount === 0) {
        return res.status(404).send('<!doctype html><html><head><title>Category Not Found | Hardik Enterprises</title><meta name="robots" content="noindex" /></head><body><h1>Category Not Found</h1></body></html>');
      }
      const cat = catRes.rows[0];
      const prodsRes = await pool.query(
        `SELECT product_name, product_code, ${PRODUCT_SLUG_EXPR} AS slug, price_inr, material
         FROM products p WHERE category_id = $1 AND is_active = TRUE ORDER BY product_id ASC`,
        [cat.category_id]
      );
      title = `${cat.category_name} — Medical & Hospital Supplies | Hardik Enterprises`;
      description = `Browse ${prodsRes.rowCount} ${cat.category_name} products at Hardik Enterprises with transparent INR pricing and bulk order support.`;
      bodyHtml = `
        <h1>${esc(cat.category_name)}</h1>
        <ul>${prodsRes.rows.map((pr) => `<li><a href="${baseUrl}/products/${esc(pr.slug)}">${esc(pr.product_name)} (${esc(pr.product_code)}) - INR ${Number(pr.price_inr).toFixed(2)}</a></li>`).join('')}</ul>
      `;
    } else {
      const [cats, prods] = await Promise.all([
        pool.query(`SELECT category_name, ${CATEGORY_SLUG_EXPR} AS slug FROM product_categories pc ORDER BY category_id ASC`),
        pool.query(`SELECT product_name, product_code, ${PRODUCT_SLUG_EXPR} AS slug, price_inr FROM products p WHERE is_active = TRUE ORDER BY product_id ASC LIMIT 24`),
      ]);
      jsonLd = {
        '@context': 'https://schema.org',
        '@type': 'Organization',
        name: 'Hardik Enterprises',
        url: baseUrl,
        telephone: '+91 87562 63490',
        email: env.businessEmail,
      };
      bodyHtml = `
        <h1>Hardik Enterprises — Medical Aprons &amp; Hospital Supplies</h1>
        <p>${esc(description)}</p>
        <h2>Categories</h2>
        <ul>${cats.rows.map((c) => `<li><a href="${baseUrl}/categories/${esc(c.slug)}">${esc(c.category_name)}</a></li>`).join('')}</ul>
        <h2>Products</h2>
        <ul>${prods.rows.map((p) => `<li><a href="${baseUrl}/products/${esc(p.slug)}">${esc(p.product_name)} (${esc(p.product_code)}) - INR ${Number(p.price_inr).toFixed(2)}</a></li>`).join('')}</ul>
      `;
    }
  } catch {
    return next();
  }

  const ldTag = jsonLd ? `<script type="application/ld+json">${JSON.stringify(jsonLd)}</script>` : '';
  return res.status(200).send(`<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(description)}" />
  <meta name="robots" content="${robots}" />
  <link rel="canonical" href="${esc(canonical)}" />
  <meta property="og:title" content="${esc(title)}" />
  <meta property="og:description" content="${esc(description)}" />
  <meta property="og:url" content="${esc(canonical)}" />
  <meta property="og:type" content="website" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${esc(title)}" />
  <meta name="twitter:description" content="${esc(description)}" />
  ${ldTag}
</head>
<body>
  <header><a href="${baseUrl}/">Hardik Enterprises</a> | <a href="${baseUrl}/shop">Shop</a> | <a href="${baseUrl}/bulk-orders">Bulk Orders</a> | <a href="${baseUrl}/guides">Buying Guides</a> | <a href="${baseUrl}/about">About Us</a> | <a href="${baseUrl}/contact">Contact</a></header>
  <main>${bodyHtml}</main>
</body>
</html>`);
}
