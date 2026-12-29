import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { pool } from '../config/db.js';

export const ADMIN_COOKIE_NAME = 'he_admin_token';

export async function requireAdmin(req, res, next) {
  try {
    const authHeader = req.headers.authorization;
    const bearerToken =
      typeof authHeader === 'string' && authHeader.startsWith('Bearer ')
        ? authHeader.slice(7).trim()
        : '';
    const token = req.cookies?.[ADMIN_COOKIE_NAME] || bearerToken;
    if (!token) {
      return res.status(401).json({
        error: 'UNAUTHORIZED',
        message: 'Administrator authentication is required.',
      });
    }

    if (!env.jwtSecret) {
      return res.status(500).json({
        error: 'SERVER_CONFIG_ERROR',
        message: 'JWT_SECRET is not configured.',
      });
    }

    const decoded = jwt.verify(token, env.jwtSecret);
    const adminRes = await pool.query(
      `SELECT id, email, role, is_active FROM admins WHERE id = $1`,
      [decoded.sub]
    );

    if (adminRes.rowCount === 0 || !adminRes.rows[0].is_active) {
      return res.status(401).json({
        error: 'UNAUTHORIZED',
        message: 'Administrator account is inactive or does not exist.',
      });
    }

    const admin = adminRes.rows[0];
    if (!['admin', 'manager'].includes(admin.role)) {
      return res.status(403).json({
        error: 'FORBIDDEN',
        message: 'Insufficient permissions.',
      });
    }

    req.admin = { id: admin.id, email: admin.email, role: admin.role };
    return next();
  } catch {
    return res.status(401).json({
      error: 'UNAUTHORIZED',
      message: 'Invalid or expired administrator session.',
    });
  }
}
