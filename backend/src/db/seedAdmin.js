import bcrypt from 'bcryptjs';
import { pool, verifyDatabaseConnection } from '../config/db.js';
import { env } from '../config/env.js';

async function seedAdmin() {
  if (!env.adminSeedEmail || !env.adminSeedPassword) {
    console.error('ADMIN_SEED_EMAIL and ADMIN_SEED_PASSWORD must be set in backend/.env');
    process.exit(1);
  }

  try {
    await verifyDatabaseConnection();
    const passwordHash = await bcrypt.hash(env.adminSeedPassword, 12);
    const result = await pool.query(
      `INSERT INTO admins (email, password_hash, role, is_active)
       VALUES ($1, $2, 'admin', TRUE)
       ON CONFLICT (email) DO NOTHING
       RETURNING id, email, role`,
      [env.adminSeedEmail.toLowerCase().trim(), passwordHash]
    );

    if (result.rowCount > 0) {
      console.log(`Seeded admin account: ${result.rows[0].email}`);
    } else {
      console.log(`Admin account already exists for ${env.adminSeedEmail}`);
    }
  } catch (error) {
    console.error('Admin seed failed:', error.message);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

seedAdmin();
