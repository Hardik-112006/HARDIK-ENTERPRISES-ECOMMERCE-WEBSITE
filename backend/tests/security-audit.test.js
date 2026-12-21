import { describe, it, mock } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import { createApp } from '../src/app.js';
import { pool } from '../src/config/db.js';

process.env.NODE_ENV = 'test';
const app = createApp();

describe('Prompt 7 — Security Audit & Resistance Tests', () => {
  it('sets Helmet security headers and CORS headers for allowed origin', async () => {
    mock.method(pool, 'query', async () => ({ rows: [{ server_time: '2026-12-22T00:00:00.000Z' }], rowCount: 1 }));
    const res = await request(app)
      .get('/api/health')
      .set('Origin', 'http://localhost:5173');

    assert.equal(res.status, 200);
    assert.equal(res.headers['x-content-type-options'], 'nosniff');
    assert.equal(res.headers['access-control-allow-origin'], 'http://localhost:5173');
    assert.equal(res.headers['access-control-allow-credentials'], 'true');
    mock.restoreAll();
  });

  it('treats SQL injection payloads in search/category as literal parameterized strings', async () => {
    let capturedParams = [];
    let call = 0;
    mock.method(pool, 'query', async (_sql, params = []) => {
      call += 1;
      if (call === 1) {
        capturedParams = params;
        return { rows: [{ total: 0 }], rowCount: 1 };
      }
      if (call === 2) return { rows: [], rowCount: 0 };
      return { rows: [{ sizes: [], colours: [] }], rowCount: 1 };
    });

    const sqli = "' OR 1=1; DROP TABLE products; --";
    const res = await request(app).get(`/api/products?q=${encodeURIComponent(sqli)}`);
    assert.equal(res.status, 200);
    assert.deepEqual(res.body.products, []);
    assert.equal(capturedParams[0], `%${sqli}%`);
    mock.restoreAll();
  });

  it('hashes admin passwords securely with bcrypt and rejects wrong password', async () => {
    const hash = await bcrypt.hash('CorrectHorseBatteryStaple', 10);
    assert.ok(hash.startsWith('$2'));
    assert.notEqual(hash, 'CorrectHorseBatteryStaple');

    mock.method(pool, 'query', async () => ({
      rows: [{ id: 1, email: 'admin@hardikenterprises.com', password_hash: hash, role: 'admin', is_active: true }],
      rowCount: 1,
    }));

    const res = await request(app).post('/api/admin/login').send({
      email: 'admin@hardikenterprises.com',
      password: 'WrongPassword123',
    });
    assert.equal(res.status, 401);
    assert.equal(res.body.error, 'INVALID_CREDENTIALS');
    mock.restoreAll();
  });
});
