import bcrypt from 'bcryptjs';
import { closePool, pool, verifyDatabaseConnection } from '../config/db.js';
import { env } from '../config/env.js';

async function seedAdmin() {
  if (!env.adminSeedEmail || !env.adminSeedPassword) {
    console.error('ADMIN_SEED_EMAIL and ADMIN_SEED_PASSWORD must be set in backend/.env');
    process.exit(1);
  }

  try {
    await verifyDatabaseConnection();
    const email = env.adminSeedEmail.toLowerCase().trim();
    const passwordHash = await bcrypt.hash(env.adminSeedPassword, 12);

    const result = await pool.query(
      `INSERT INTO admins (email, password_hash, role, is_active)
       VALUES ($1, $2, 'admin', TRUE)
       ON CONFLICT (email) DO UPDATE SET
         password_hash = EXCLUDED.password_hash,
         is_active = TRUE
       RETURNING id, email, role, (xmax = 0) AS inserted`,
      [email, passwordHash]
    );

    const row = result.rows[0];
    console.log(
      row.inserted
        ? `Seeded new admin account: ${row.email} (role: ${row.role})`
        : `Updated existing admin password for: ${row.email} (role: ${row.role})`
    );
  } catch (error) {
    console.error('Admin seed failed:', error.message);
    process.exitCode = 1;
  } finally {
    await closePool();
  }
}

seedAdmin();
