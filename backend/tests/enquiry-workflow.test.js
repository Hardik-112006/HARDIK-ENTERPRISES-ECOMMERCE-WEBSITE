import { describe, it, mock, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { pool } from '../src/config/db.js';

process.env.NODE_ENV = 'test';
const app = createApp();

describe('Prompt 5 — Enquiry Workflow Edge Cases', () => {
  beforeEach(() => {
    mock.restoreAll();
  });

  it('rejects empty cart with 400', async () => {
    const res = await request(app).post('/api/enquiries').send({
      name: 'Rahul Sharma',
      phone: '9876543210',
      items: [],
    });
    assert.equal(res.status, 400);
    assert.equal(res.body.error, 'VALIDATION_ERROR');
  });

  it('processes multiple products and ignores manipulated frontend prices', async () => {
    mock.method(pool, 'query', async (sql) => {
      if (sql.includes('idempotency_key')) return { rows: [], rowCount: 0 };
      if (sql.includes('site_settings')) return { rows: [{ business_email: '', whatsapp_number: '919876543210' }], rowCount: 1 };
      return { rows: [], rowCount: 1 };
    });

    mock.method(pool, 'connect', async () => ({
      query: async (sql, params) => {
        if (sql.includes('FROM products') && params?.[0] === 1) {
          return { rows: [{ id: 1, name: 'OT Scrub Suit', sku: 'HE-OT-001', price: 899, is_active: true, min_order_quantity: 1 }], rowCount: 1 };
        }
        if (sql.includes('FROM products') && params?.[0] === 2) {
          return { rows: [{ id: 2, name: 'Doctor Apron', sku: 'HE-DA-001', price: 699, is_active: true, min_order_quantity: 1 }], rowCount: 1 };
        }
        if (sql.includes('FROM product_variants')) {
          return { rows: [{ id: params[0], size: 'M', colour: 'Standard', stock_quantity: 25, is_available: true }], rowCount: 1 };
        }
        if (sql.includes('INSERT INTO customers')) return { rows: [{ id: 1 }], rowCount: 1 };
        if (sql.includes('INSERT INTO enquiries')) {
          // params[2] is server-calculated subtotal
          return { rows: [{ id: 10, status: 'new', subtotal: params[2], created_at: '2026-12-22T00:00:00.000Z' }], rowCount: 1 };
        }
        return { rows: [], rowCount: 1 };
      },
      release: () => {},
    }));

    const res = await request(app).post('/api/enquiries').send({
      name: 'Dr. Anita',
      phone: '9876543210',
      // Manipulated client prices must be ignored
      unitPrice: 1,
      subtotal: 1,
      items: [
        { productId: 1, variantId: 10, quantity: 2, unitPrice: 1 },
        { productId: 2, variantId: 20, quantity: 3, unitPrice: 1 },
      ],
    });

    assert.equal(res.status, 201);
    // 2 * 899 + 3 * 699 = 1798 + 2097 = 3895
    assert.equal(res.body.enquiry.subtotal, 3895);
    assert.equal(res.body.enquiry.totalQuantity, 5);
  });

  it('rejects invalid product ID with 400 and rolls back', async () => {
    let rolledBack = false;
    mock.method(pool, 'query', async () => ({ rows: [], rowCount: 0 }));
    mock.method(pool, 'connect', async () => ({
      query: async (sql) => {
        if (sql === 'ROLLBACK') rolledBack = true;
        if (sql.includes('FROM products')) return { rows: [], rowCount: 0 };
        return { rows: [], rowCount: 1 };
      },
      release: () => {},
    }));

    const res = await request(app).post('/api/enquiries').send({
      name: 'Rahul',
      phone: '9876543210',
      items: [{ productId: 9999, variantId: 1, quantity: 1 }],
    });
    assert.equal(res.status, 400);
    assert.equal(res.body.error, 'INVALID_PRODUCT');
    assert.equal(rolledBack, true);
  });

  it('rejects invalid variant ID with 400 and rolls back', async () => {
    let rolledBack = false;
    mock.method(pool, 'query', async () => ({ rows: [], rowCount: 0 }));
    mock.method(pool, 'connect', async () => ({
      query: async (sql) => {
        if (sql === 'ROLLBACK') rolledBack = true;
        if (sql.includes('FROM products')) {
          return { rows: [{ id: 1, name: 'OT Scrub', sku: 'HE-OT-001', price: 899, is_active: true, min_order_quantity: 1 }], rowCount: 1 };
        }
        if (sql.includes('FROM product_variants')) return { rows: [], rowCount: 0 };
        return { rows: [], rowCount: 1 };
      },
      release: () => {},
    }));

    const res = await request(app).post('/api/enquiries').send({
      name: 'Rahul',
      phone: '9876543210',
      items: [{ productId: 1, variantId: 9999, quantity: 1 }],
    });
    assert.equal(res.status, 400);
    assert.equal(res.body.error, 'INVALID_VARIANT');
    assert.equal(rolledBack, true);
  });

  it('rejects quantity exceeding stock with 400', async () => {
    mock.method(pool, 'query', async () => ({ rows: [], rowCount: 0 }));
    mock.method(pool, 'connect', async () => ({
      query: async (sql) => {
        if (sql.includes('FROM products')) {
          return { rows: [{ id: 1, name: 'OT Scrub', sku: 'HE-OT-001', price: 899, is_active: true, min_order_quantity: 1 }], rowCount: 1 };
        }
        if (sql.includes('FROM product_variants')) {
          return { rows: [{ id: 10, size: 'M', colour: 'Standard', stock_quantity: 5, is_available: true }], rowCount: 1 };
        }
        return { rows: [], rowCount: 1 };
      },
      release: () => {},
    }));

    const res = await request(app).post('/api/enquiries').send({
      name: 'Rahul',
      phone: '9876543210',
      items: [{ productId: 1, variantId: 10, quantity: 10 }],
    });
    assert.equal(res.status, 400);
    assert.equal(res.body.error, 'INSUFFICIENT_STOCK');
  });

  it('prevents duplicate submission using idempotencyKey', async () => {
    mock.method(pool, 'query', async (sql) => {
      if (sql.includes('idempotency_key')) {
        return {
          rows: [{ id: 42, reference_code: 'HE-2026-0042', status: 'new', subtotal: 899, total_quantity: 1, created_at: '2026-12-22T00:00:00.000Z' }],
          rowCount: 1,
        };
      }
      return { rows: [], rowCount: 0 };
    });

    const res = await request(app).post('/api/enquiries').send({
      name: 'Rahul',
      phone: '9876543210',
      idempotencyKey: 'dup-key-123456',
      items: [{ productId: 1, variantId: 10, quantity: 1 }],
    });

    assert.equal(res.status, 200);
    assert.equal(res.body.duplicate, true);
    assert.equal(res.body.enquiry.referenceCode, 'HE-2026-0042');
  });

  it('rolls back and returns 500 on unexpected database failure', async () => {
    let rolledBack = false;
    mock.method(pool, 'query', async () => ({ rows: [], rowCount: 0 }));
    mock.method(pool, 'connect', async () => ({
      query: async (sql) => {
        if (sql === 'ROLLBACK') {
          rolledBack = true;
          return { rows: [], rowCount: 0 };
        }
        if (sql.includes('FROM products')) {
          throw new Error('Simulated DB failure');
        }
        return { rows: [], rowCount: 1 };
      },
      release: () => {},
    }));

    const res = await request(app).post('/api/enquiries').send({
      name: 'Rahul',
      phone: '9876543210',
      items: [{ productId: 1, variantId: 10, quantity: 1 }],
    });
    assert.equal(res.status, 500);
    assert.equal(rolledBack, true);
  });
});
