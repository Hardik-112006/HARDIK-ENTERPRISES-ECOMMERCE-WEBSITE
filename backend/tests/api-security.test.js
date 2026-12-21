import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { createApp } from '../src/app.js';

process.env.NODE_ENV = 'test';
const app = createApp();

describe('Security & API Guard Tests', () => {
  it('blocks unauthenticated access to all admin endpoints with 401', async () => {
    const protectedEndpoints = [
      ['get', '/api/admin/me'],
      ['get', '/api/admin/dashboard'],
      ['get', '/api/admin/products'],
      ['post', '/api/admin/products'],
      ['get', '/api/admin/categories'],
      ['get', '/api/admin/enquiries'],
      ['get', '/api/admin/customers'],
      ['get', '/api/admin/settings'],
      ['get', '/api/admin/reports/enquiries.csv'],
    ];

    for (const [method, path] of protectedEndpoints) {
      const res = await request(app)[method](path);
      assert.equal(res.status, 401, `Expected 401 on ${method.toUpperCase()} ${path}, got ${res.status}`);
    }
  });

  it('does not expose any public admin registration route', async () => {
    const res = await request(app).post('/api/admin/register').send({
      email: 'attacker@example.com',
      password: 'Password123!',
    });
    assert.equal(res.status, 404);
  });

  it('rejects invalid enquiry payloads with 400 before touching database', async () => {
    const res = await request(app).post('/api/enquiries').send({
      name: '',
      phone: '12',
      items: [],
    });
    assert.equal(res.status, 400);
    assert.equal(res.body.error, 'VALIDATION_ERROR');
  });

  it('rejects invalid admin login payloads with 400', async () => {
    const res = await request(app).post('/api/admin/login').send({
      email: 'not-an-email',
      password: '',
    });
    assert.equal(res.status, 400);
  });
});
