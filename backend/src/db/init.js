import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import { pool, verifyDatabaseConnection } from '../config/db.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootSqlPath = path.resolve(__dirname, '../../../hardik_enterprises_schema_and_demo_data.sql');
const migrationPath = path.resolve(__dirname, '../../db/migrations/001_incremental_enhancements.sql');

async function initDatabase() {
  try {
    const info = await verifyDatabaseConnection();
    console.log(`Connected to PostgreSQL database "${info.database_name}" at ${info.server_time}`);

    const tableCheck = await pool.query(`
      SELECT EXISTS (
        SELECT FROM information_schema.tables
        WHERE table_schema = 'public' AND table_name = 'categories'
      ) AS exists;
    `);

    if (!tableCheck.rows[0].exists) {
      console.log('Core tables not found. Running hardik_enterprises_schema_and_demo_data.sql...');
      const baseSql = await fs.readFile(rootSqlPath, 'utf8');
      await pool.query(baseSql);
      console.log('Base schema and demo data applied.');
    } else {
      console.log('Existing core tables detected. Preserving existing schema and data.');
    }

    const migrationSql = await fs.readFile(migrationPath, 'utf8');
    await pool.query(migrationSql);
    console.log('Incremental migration 001_incremental_enhancements.sql applied successfully.');
  } catch (error) {
    console.error('Database initialization failed:', error.message);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

initDatabase();
