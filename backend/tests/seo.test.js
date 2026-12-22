import { describe, it, mock, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { pool } from '../src/config/db.js';

process.env.NODE_ENV = 'test';
const app = createApp();

describe('Technical SEO — Sitemap, Robots & Googlebot Prerender', () => {
  beforeEach(() => {
    mock.restoreAll();
  });

  it('GET /robots.txt blocks private routes and links sitemap.xml', async () => {
    const res = await request(app).get('/robots.txt');
    assert.equal(res.status, 200);
    assert.match(res.headers['content-type'], /text\/plain/);
    assert.ok(res.text.includes('Disallow: /admin/'));
    assert.ok(res.text.includes('Disallow: /cart'));
    assert.ok(res.text.includes('Sitemap:'));
  });

  it('GET /sitemap.xml returns valid XML with categories, products, and guides', async () => {
    let call = 0;
    mock.method(pool, 'query', async () => {
      call += 1;
      if (call === 1) {
        return { rows: [{ slug: 'aprons', created_at: new Date('2026-12-22') }], rowCount: 1 };
      }
      return { rows: [{ slug: 'he-apr-001', updated_at: new Date('2026-12-22') }], rowCount: 1 };
    });

    const res = await request(app).get('/sitemap.xml');
    assert.equal(res.status, 200);
    assert.match(res.headers['content-type'], /application\/xml/);
    assert.ok(res.text.includes('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'));
    assert.ok(res.text.includes('/categories/aprons</loc>'));
    assert.ok(res.text.includes('/products/he-apr-001</loc>'));
    assert.ok(res.text.includes('/guides/how-to-choose-medical-apron</loc>'));
  });

  it('serves Googlebot prerendered HTML with Product JSON-LD on /products/he-apr-001', async () => {
    mock.method(pool, 'query', async () => ({
      rows: [
        {
          product_id: 1,
          product_code: 'HE-APR-001',
          product_name: 'Apron',
          slug: 'he-apr-001',
          material: 'Cotton',
          sleeve_type: 'Full Sleeve',
          price_inr: 400,
          category_name: 'Aprons',
          category_slug: 'aprons',
        },
      ],
      rowCount: 1,
    }));

    const res = await request(app)
      .get('/products/he-apr-001')
      .set('User-Agent', 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)');

    assert.equal(res.status, 200);
    assert.ok(res.text.includes('<h1>Apron</h1>'));
    assert.ok(res.text.includes('"@type":"Product"'));
    assert.ok(res.text.includes('"priceCurrency":"INR"'));
    assert.ok(res.text.includes('"price":"400.00"'));
    assert.ok(res.text.includes('<link rel="canonical"'));
  });

  it('marks /cart as noindex, nofollow for Googlebot', async () => {
    const res = await request(app)
      .get('/cart')
      .set('User-Agent', 'Googlebot/2.1');
    assert.equal(res.status, 200);
    assert.ok(res.text.includes('<meta name="robots" content="noindex, nofollow" />'));
  });
});
