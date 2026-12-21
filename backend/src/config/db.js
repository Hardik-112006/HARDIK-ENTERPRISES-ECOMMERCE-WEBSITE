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
  return pool.query(text, params);
}

export async function getClient() {
  return pool.connect();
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
