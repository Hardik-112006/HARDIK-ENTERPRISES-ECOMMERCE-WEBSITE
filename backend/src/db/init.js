import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import { closePool, pool, verifyDatabaseConnection } from '../config/db.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootSqlPath = path.resolve(__dirname, '../../../hardik_enterprises_schema_and_demo_data.sql');
const migrationPath = path.resolve(__dirname, '../../db/migrations/001_incremental_enhancements.sql');

async function seedMissingVariants() {
  await pool.query(`
    INSERT INTO product_variants (product_id, size, colour, stock_quantity, is_available)
    SELECT p.id, v.size, 'Standard', 25, TRUE
    FROM products p
    CROSS JOIN (VALUES ('S'), ('M'), ('L'), ('XL')) AS v(size)
    WHERE p.sku IN ('HE-OT-001','HE-OT-002','HE-DA-001','HE-DA-002','HE-NU-001','HE-NU-002','HE-PW-001','HE-PW-002')
    ON CONFLICT (product_id, size, colour) DO NOTHING;
  `);

  await pool.query(`
    INSERT INTO product_variants (product_id, size, colour, stock_quantity, is_available)
    SELECT p.id, 'One Size', 'Standard', 50, TRUE
    FROM products p
    WHERE p.sku IN ('HE-SG-001','HE-SG-002','HE-OTC-001','HE-OTC-002','HE-HL-001','HE-HL-002','HE-OP-001','HE-OP-002')
    ON CONFLICT (product_id, size, colour) DO NOTHING;
  `);
}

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
      console.log('Core tables not found. Applying hardik_enterprises_schema_and_demo_data.sql...');
      const baseSql = await fs.readFile(rootSqlPath, 'utf8');
      // Fix known v.colour reference in the original SQL's cross-join variant seed at runtime without altering the original file
      const safeSql = baseSql.replace(
        "SELECT p.id, v.size, v.colour, 25, TRUE",
        "SELECT p.id, v.size, 'Standard', 25, TRUE"
      );
      const client = await pool.connect();
      try {
        await client.query(safeSql);
        console.log('Base schema and demo data applied.');
      } catch (sqlErr) {
        await client.query('ROLLBACK').catch(() => {});
        throw sqlErr;
      } finally {
        client.release();
      }
    } else {
      console.log('Existing core tables detected. Preserving existing schema and data.');
      await seedMissingVariants();
    }

    const migrationSql = await fs.readFile(migrationPath, 'utf8');
    await pool.query(migrationSql);
    console.log('Incremental migration 001_incremental_enhancements.sql applied successfully.');
  } catch (error) {
    console.error('Database initialization failed:', error.message);
    process.exitCode = 1;
  } finally {
    await closePool();
  }
}

initDatabase();
