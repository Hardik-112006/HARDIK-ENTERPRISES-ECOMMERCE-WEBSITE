import { describe, it, mock, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import { createApp } from '../src/app.js';
import { pool } from '../src/config/db.js';

process.env.NODE_ENV = 'test';
const app = createApp();

describe('Public & Admin REST API Endpoints', () => {
  beforeEach(() => {
    mock.restoreAll();
  });

  it('GET /api/health returns 200 when database responds', async () => {
    mock.method(pool, 'query', async () => ({ rows: [{ server_time: '2026-12-22T00:00:00.000Z' }], rowCount: 1 }));
    const res = await request(app).get('/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.status, 'ok');
    assert.equal(res.body.database, 'connected');
  });

  it('GET /api/categories returns 200 with active categories', async () => {
    mock.method(pool, 'query', async () => ({
      rows: [{ id: 1, name: 'OT Scrub Suits', slug: 'ot-scrub-suits', is_active: true, product_count: 2 }],
      rowCount: 1,
    }));
    const res = await request(app).get('/api/categories');
    assert.equal(res.status, 200);
    assert.equal(res.body.categories.length, 1);
    assert.equal(res.body.categories[0].slug, 'ot-scrub-suits');
  });

  it('GET /api/products supports search, filters, sorting, and pagination', async () => {
    let callCount = 0;
    mock.method(pool, 'query', async () => {
      callCount += 1;
      if (callCount === 1) return { rows: [{ total: 1 }], rowCount: 1 };
      if (callCount === 2) {
        return {
          rows: [
            {
              id: 1,
              name: 'Unisex OT Scrub Suit',
              slug: 'ot-scrub-suit-unisex',
              sku: 'HE-OT-001',
              price: 899,
              category_name: 'OT Scrub Suits',
              total_stock: 100,
            },
          ],
          rowCount: 1,
        };
      }
      return { rows: [{ sizes: ['S', 'M', 'L', 'XL'], colours: ['Standard'] }], rowCount: 1 };
    });

    const res = await request(app).get(
      '/api/products?q=scrub&category=ot-scrub-suits&inStock=true&sort=price_asc&page=1&limit=12'
    );
    assert.equal(res.status, 200);
    assert.equal(res.body.products[0].sku, 'HE-OT-001');
    assert.deepEqual(res.body.facets.sizes, ['S', 'M', 'L', 'XL']);
    assert.equal(res.body.pagination.total, 1);
  });

  it('GET /api/products/:id returns 200 with product and variants, or 404 when missing', async () => {
    let call = 0;
    mock.method(pool, 'query', async () => {
      call += 1;
      if (call === 1) {
        return {
          rows: [{ id: 1, name: 'Unisex OT Scrub Suit', slug: 'ot-scrub-suit-unisex', sku: 'HE-OT-001', price: 899 }],
          rowCount: 1,
        };
      }
      return {
        rows: [{ id: 10, product_id: 1, size: 'M', colour: 'Standard', stock_quantity: 25, is_available: true }],
        rowCount: 1,
      };
    });

    const okRes = await request(app).get('/api/products/1');
    assert.equal(okRes.status, 200);
    assert.equal(okRes.body.product.variants.length, 1);

    mock.restoreAll();
    mock.method(pool, 'query', async () => ({ rows: [], rowCount: 0 }));
    const notFoundRes = await request(app).get('/api/products/99999');
    assert.equal(notFoundRes.status, 404);
  });

  it('POST /api/enquiries validates, calculates price server-side, saves in transaction, and returns 201', async () => {
    mock.method(pool, 'query', async (sql) => {
      if (sql.includes('idempotency_key')) return { rows: [], rowCount: 0 };
      if (sql.includes('site_settings')) return { rows: [{ business_email: 'info@hardikenterprises.com', whatsapp_number: '919876543210' }], rowCount: 1 };
      return { rows: [], rowCount: 1 };
    });

    mock.method(pool, 'connect', async () => ({
      query: async (sql) => {
        if (sql.includes('FROM products')) {
          return { rows: [{ id: 1, name: 'Unisex OT Scrub Suit', sku: 'HE-OT-001', price: 899, is_active: true, min_order_quantity: 1 }], rowCount: 1 };
        }
        if (sql.includes('FROM product_variants')) {
          return { rows: [{ id: 10, size: 'M', colour: 'Standard', stock_quantity: 25, is_available: true }], rowCount: 1 };
        }
        if (sql.includes('INSERT INTO customers')) return { rows: [{ id: 5 }], rowCount: 1 };
        if (sql.includes('INSERT INTO enquiries')) {
          return { rows: [{ id: 42, status: 'new', subtotal: 4495, created_at: '2026-12-22T00:00:00.000Z' }], rowCount: 1 };
        }
        return { rows: [], rowCount: 1 };
      },
      release: () => {},
    }));

    const res = await request(app).post('/api/enquiries').send({
      name: 'Rahul Sharma',
      businessName: 'ABC Hospital',
      phone: '9876543210',
      idempotencyKey: 'test-idem-key-12345',
      items: [{ productId: 1, variantId: 10, quantity: 5 }],
    });

    assert.equal(res.status, 201);
    assert.equal(res.body.enquiry.subtotal, 4495);
    assert.match(res.body.enquiry.referenceCode, /^HE-\d{4}-0042$/);
    assert.match(res.body.whatsappUrl, /^https:\/\/wa\.me\/\d+\?text=/);
  });

  it('Admin auth + CRUD + Enquiry management flow works end-to-end with HttpOnly cookie', async () => {
    const hash = await bcrypt.hash('StrongPass123!', 4);

    mock.method(pool, 'query', async (sql) => {
      if (sql.includes('FROM admins') && sql.includes('LOWER(TRIM(email))')) {
        return { rows: [{ id: 1, email: 'admin@hardikenterprises.com', password_hash: hash, role: 'admin', is_active: true }], rowCount: 1 };
      }
      if (sql.includes('FROM admins') && sql.includes('WHERE id = $1')) {
        return { rows: [{ id: 1, email: 'admin@hardikenterprises.com', role: 'admin', is_active: true }], rowCount: 1 };
      }
      if (sql.includes('UPDATE products')) {
        return { rows: [{ id: 1, name: 'Updated Scrub', price: 950, is_active: false }], rowCount: 1 };
      }
      if (sql.includes('FROM enquiries e') && sql.includes('WHERE e.id = $1')) {
        return { rows: [{ id: 42, reference_code: 'HE-2026-0042', status: 'new', subtotal: 4495 }], rowCount: 1 };
      }
      if (sql.includes('FROM enquiry_items')) {
        return { rows: [{ id: 1, product_name_snapshot: 'Unisex OT Scrub Suit', quantity: 5, line_total: 4495 }], rowCount: 1 };
      }
      if (sql.includes('FROM enquiries e')) {
        return { rows: [{ id: 42, reference_code: 'HE-2026-0042', status: 'new', subtotal: 4495, total_quantity: 5 }], rowCount: 1 };
      }
      if (sql.includes('UPDATE enquiries SET status')) {
        return { rows: [{ id: 42, reference_code: 'HE-2026-0042', status: 'quotation_sent' }], rowCount: 1 };
      }
      return { rows: [], rowCount: 0 };
    });

    mock.method(pool, 'connect', async () => ({
      query: async (sql) => {
        if (sql.includes('INSERT INTO products')) {
          return { rows: [{ id: 99, name: 'New Scrub', sku: 'HE-OT-099', price: 999 }], rowCount: 1 };
        }
        if (sql.includes('SELECT id, status FROM enquiries')) {
          return { rows: [{ id: 42, status: 'new' }], rowCount: 1 };
        }
        if (sql.includes('UPDATE enquiries SET status')) {
          return { rows: [{ id: 42, reference_code: 'HE-2026-0042', status: 'quotation_sent' }], rowCount: 1 };
        }
        return { rows: [], rowCount: 1 };
      },
      release: () => {},
    }));

    // 1. Login
    const loginRes = await request(app).post('/api/admin/login').send({
      email: 'admin@hardikenterprises.com',
      password: 'StrongPass123!',
    });
    assert.equal(loginRes.status, 200);
    const cookie = loginRes.headers['set-cookie'][0];
    assert.ok(cookie.includes('he_admin_token='));
    assert.ok(cookie.includes('HttpOnly'));

    // 2. GET /api/admin/me
    const meRes = await request(app).get('/api/admin/me').set('Cookie', cookie);
    assert.equal(meRes.status, 200);
    assert.equal(meRes.body.admin.email, 'admin@hardikenterprises.com');

    // 3. Product CRUD
    const createProd = await request(app)
      .post('/api/admin/products')
      .set('Cookie', cookie)
      .send({ category_id: 1, name: 'New Scrub', sku: 'HE-OT-099', price: 999 });
    assert.equal(createProd.status, 201);

    const updateProd = await request(app)
      .put('/api/admin/products/1')
      .set('Cookie', cookie)
      .send({ category_id: 1, name: 'Updated Scrub', sku: 'HE-OT-001', price: 950 });
    assert.equal(updateProd.status, 200);

    const deleteProd = await request(app).delete('/api/admin/products/1').set('Cookie', cookie);
    assert.equal(deleteProd.status, 200);

    // 4. Enquiries
    const listEnq = await request(app).get('/api/admin/enquiries').set('Cookie', cookie);
    assert.equal(listEnq.status, 200);

    const detailEnq = await request(app).get('/api/admin/enquiries/42').set('Cookie', cookie);
    assert.equal(detailEnq.status, 200);

    const patchEnq = await request(app)
      .patch('/api/admin/enquiries/42')
      .set('Cookie', cookie)
      .send({ status: 'quotation_sent' });
    assert.equal(patchEnq.status, 200);
    assert.equal(patchEnq.body.enquiry.status, 'quotation_sent');

    // 5. Logout
    const logoutRes = await request(app).post('/api/admin/logout').set('Cookie', cookie);
    assert.equal(logoutRes.status, 200);
  });
});
