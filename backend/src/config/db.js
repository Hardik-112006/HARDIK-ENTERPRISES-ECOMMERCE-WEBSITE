import pg from 'pg';
import { env } from './env.js';

const { Pool } = pg;

function buildPoolConfig() {
  if (env.databaseUrl) {
    return {
      connectionString: env.databaseUrl,
      max: 15,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 5000,
    };
  }
  return {
    host: env.pgHost,
    port: env.pgPort,
    database: env.pgDatabase,
    user: env.pgUser,
    password: env.pgPassword,
    max: 15,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 5000,
  };
}

export const pool = new Pool(buildPoolConfig());

pool.on('error', (err) => {
  console.error('Unexpected PostgreSQL pool error:', err.message);
});

export async function query(text, params = []) {
  const start = Date.now();
  const res = await pool.query(text, params);
  if (env.nodeEnv === 'development') {
    const durationMs = Date.now() - start;
    console.debug(`[PG] ${durationMs}ms (${res.rowCount ?? 0} rows): ${text.replace(/\s+/g, ' ').trim().slice(0, 120)}`);
  }
  return res;
}

export async function getClient() {
  return pool.connect();
}

export async function withTransaction(fn) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    try {
      await client.query('ROLLBACK');
    } catch (rollbackErr) {
      console.error('PostgreSQL ROLLBACK failed:', rollbackErr.message);
    }
    throw err;
  } finally {
    client.release();
  }
}

export async function verifyDatabaseConnection() {
  const client = await pool.connect();
  try {
    const res = await client.query('SELECT NOW() AS server_time, current_database() AS database_name');
    return res.rows[0];
  } finally {
    client.release();
  }
}

export async function closePool() {
  await pool.end();
}
