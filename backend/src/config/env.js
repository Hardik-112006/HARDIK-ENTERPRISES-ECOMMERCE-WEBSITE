import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const emailUser = process.env.EMAIL_USER || process.env.SMTP_USER || '';
const emailPass = process.env.EMAIL_PASS || process.env.SMTP_PASS || '';
const hasGmailCreds = Boolean(emailUser && emailPass && !process.env.SMTP_HOST);

export const env = {
  port: Number(process.env.PORT || 5000),
  nodeEnv: process.env.NODE_ENV || 'development',
  siteUrl: process.env.SITE_URL || process.env.FRONTEND_URL || 'http://localhost:5174',
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:5173',
  corsOrigins: (process.env.CORS_ORIGINS || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean),
  databaseUrl: process.env.DATABASE_URL || '',
  pgHost: process.env.PGHOST || 'localhost',
  pgPort: Number(process.env.PGPORT || 5432),
  pgDatabase: process.env.PGDATABASE || 'hardik_enterprises',
  pgUser: process.env.PGUSER || 'postgres',
  pgPassword: process.env.PGPASSWORD || '',
  jwtSecret: process.env.JWT_SECRET || (process.env.NODE_ENV === 'production' ? '' : 'dev-only-secret-change-in-production-32chars'),
  adminSeedEmail: process.env.ADMIN_SEED_EMAIL || 'admin@hardikenterprises.com',
  adminSeedPassword: process.env.ADMIN_SEED_PASSWORD || '',
  emailUser,
  emailPass,
  smtpHost: process.env.SMTP_HOST || (hasGmailCreds ? 'smtp.gmail.com' : ''),
  smtpPort: Number(process.env.SMTP_PORT || (hasGmailCreds ? 465 : 587)),
  smtpSecure: process.env.SMTP_SECURE ? process.env.SMTP_SECURE === 'true' : hasGmailCreds,
  smtpUser: emailUser,
  smtpPass: emailPass,
  smtpFrom: process.env.SMTP_FROM || (emailUser ? `"Hardik Enterprises" <${emailUser}>` : '"Hardik Enterprises" <surabhaitalwar1979@gmail.com>'),
  businessEmail: process.env.BUSINESS_EMAIL || emailUser || 'surabhaitalwar1979@gmail.com',
  whatsappNumber: process.env.WHATSAPP_NUMBER || '918756263490',
};
