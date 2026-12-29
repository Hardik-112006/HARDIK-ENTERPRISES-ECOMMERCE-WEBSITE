import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { pool } from '../config/db.js';
import { env } from '../config/env.js';
import { ADMIN_COOKIE_NAME } from '../middleware/authMiddleware.js';

const loginSchema = z.object({
  email: z.string().trim().email('Valid email is required'),
  password: z.string().min(1, 'Password is required'),
});

function getCookieOptions() {
  const isProd = env.nodeEnv === 'production';
  return {
    httpOnly: true,
    sameSite: isProd ? 'none' : 'lax',
    secure: isProd,
    maxAge: 8 * 60 * 60 * 1000, // 8 hours
    path: '/',
  };
}

export async function loginAdmin(req, res) {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      error: 'VALIDATION_ERROR',
      message: parsed.error.issues[0]?.message || 'Email and password are required.',
    });
  }

  const email = parsed.data.email.toLowerCase();
  const { password } = parsed.data;

  const adminRes = await pool.query(
    `SELECT id, email, password_hash, role, is_active
     FROM admins
     WHERE LOWER(TRIM(email)) = $1`,
    [email]
  );

  if (adminRes.rowCount === 0) {
    return res.status(401).json({
      error: 'INVALID_CREDENTIALS',
      message: 'Invalid email or password.',
    });
  }

  const admin = adminRes.rows[0];
  if (!admin.is_active) {
    return res.status(403).json({
      error: 'ACCOUNT_DISABLED',
      message: 'This administrator account is disabled.',
    });
  }

  const passwordValid = await bcrypt.compare(password, admin.password_hash);
  if (!passwordValid) {
    return res.status(401).json({
      error: 'INVALID_CREDENTIALS',
      message: 'Invalid email or password.',
    });
  }

  if (!env.jwtSecret) {
    return res.status(500).json({
      error: 'SERVER_CONFIG_ERROR',
      message: 'JWT_SECRET is not configured.',
    });
  }

  const token = jwt.sign(
    { sub: admin.id, email: admin.email, role: admin.role },
    env.jwtSecret,
    { expiresIn: '8h' }
  );

  res.cookie(ADMIN_COOKIE_NAME, token, getCookieOptions());
  return res.json({
    admin: {
      id: admin.id,
      email: admin.email,
      role: admin.role,
    },
  });
}

export async function logoutAdmin(_req, res) {
  const isProd = env.nodeEnv === 'production';
  res.clearCookie(ADMIN_COOKIE_NAME, {
    httpOnly: true,
    sameSite: isProd ? 'none' : 'lax',
    secure: isProd,
    path: '/',
  });
  return res.json({ message: 'Logged out successfully.' });
}

export async function getAdminMe(req, res) {
  return res.json({ admin: req.admin });
}
