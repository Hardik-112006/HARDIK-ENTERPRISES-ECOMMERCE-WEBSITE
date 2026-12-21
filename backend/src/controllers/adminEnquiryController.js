import { z } from 'zod';
import { pool } from '../config/db.js';

const VALID_STATUSES = ['new', 'contacted', 'quotation_sent', 'confirmed', 'completed', 'cancelled'];

const statusSchema = z.object({
  status: z.enum(['new', 'contacted', 'quotation_sent', 'confirmed', 'completed', 'cancelled']),
});

export function escapeCsvCell(value) {
  const str = value === null || value === undefined ? '' : String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildEnquiriesCsv(rows) {
  const headers = [
    'Reference Code',
    'Status',
    'Type',
    'Customer Name',
    'Hospital / Business',
    'Phone',
    'Email',
    'City',
    'Total Pieces',
    'Subtotal (INR)',
    'Created At',
  ];
  const lines = [headers.map(escapeCsvCell).join(',')];
  for (const r of rows) {
    lines.push(
      [
        r.reference_code,
        r.status,
        r.enquiry_type || 'standard',
        r.customer_name,
        r.business_name || '',
        r.phone,
        r.email || '',
        r.city || '',
        r.total_quantity,
        Number(r.subtotal).toFixed(2),
        r.created_at instanceof Date ? r.created_at.toISOString() : r.created_at,
      ]
        .map(escapeCsvCell)
        .join(',')
    );
  }
  return lines.join('\r\n');
}

export async function adminGetDashboard(_req, res) {
  const [countsRes, catalogRes, byStatusRes, recentRes] = await Promise.all([
    pool.query(`
      SELECT
        COUNT(*)::int AS total_enquiries,
        COUNT(*) FILTER (WHERE status = 'new')::int AS new_enquiries,
        COUNT(*) FILTER (WHERE status = 'contacted')::int AS contacted_enquiries,
        COUNT(*) FILTER (WHERE status = 'quotation_sent')::int AS quotation_sent_enquiries,
        COUNT(*) FILTER (WHERE status = 'confirmed')::int AS confirmed_enquiries,
        COUNT(*) FILTER (WHERE status = 'completed')::int AS completed_enquiries,
        COUNT(*) FILTER (WHERE status = 'cancelled')::int AS cancelled_enquiries,
        COALESCE(SUM(subtotal), 0)::float8 AS total_quoted_value
      FROM enquiries
    `),
    pool.query(`
      SELECT
        (SELECT COUNT(*)::int FROM products) AS total_products,
        (SELECT COUNT(*)::int FROM products WHERE is_active = TRUE) AS active_products,
        (SELECT COUNT(*)::int FROM categories) AS total_categories
    `),
    pool.query(`
      SELECT status, COUNT(*)::int AS count
      FROM enquiries
      GROUP BY status
    `),
    pool.query(`
      SELECT e.id, e.reference_code, e.status, e.subtotal::float8 AS subtotal, e.created_at,
             c.name AS customer_name, c.business_name, c.phone
      FROM enquiries e
      JOIN customers c ON c.id = e.customer_id
      ORDER BY e.created_at DESC
      LIMIT 5
    `),
  ]);

  res.json({
    summary: {
      ...countsRes.rows[0],
      ...catalogRes.rows[0],
    },
    byStatus: byStatusRes.rows,
    recentEnquiries: recentRes.rows,
  });
}

function buildEnquiryFilters(query) {
  const { status = '', q = '', from = '', to = '' } = query;
  const conditions = [];
  const params = [];

  if (status && VALID_STATUSES.includes(status)) {
    params.push(status);
    conditions.push(`e.status = $${params.length}`);
  }
  if (q && String(q).trim()) {
    params.push(`%${String(q).trim()}%`);
    const idx = params.length;
    conditions.push(`(e.reference_code ILIKE $${idx} OR c.name ILIKE $${idx} OR COALESCE(c.business_name, '') ILIKE $${idx} OR c.phone ILIKE $${idx})`);
  }
  if (from) {
    params.push(from);
    conditions.push(`e.created_at >= $${params.length}::date`);
  }
  if (to) {
    params.push(to);
    conditions.push(`e.created_at < ($${params.length}::date + INTERVAL '1 day')`);
  }

  return {
    whereSql: conditions.length ? `WHERE ${conditions.join(' AND ')}` : '',
    params,
  };
}

export async function adminListEnquiries(req, res) {
  const { whereSql, params } = buildEnquiryFilters(req.query);
  const result = await pool.query(
    `SELECT
      e.id, e.reference_code, e.status, e.enquiry_type, e.subtotal::float8 AS subtotal,
      e.customer_message, e.email_status, e.created_at, e.updated_at,
      c.id AS customer_id, c.name AS customer_name, c.business_name, c.phone, c.email, c.city,
      COALESCE(SUM(ei.quantity), 0)::int AS total_quantity
     FROM enquiries e
     JOIN customers c ON c.id = e.customer_id
     LEFT JOIN enquiry_items ei ON ei.enquiry_id = e.id
     ${whereSql}
     GROUP BY e.id, c.id
     ORDER BY e.created_at DESC`,
    params
  );
  res.json({ enquiries: result.rows });
}

export async function adminGetEnquiryById(req, res) {
  const { id } = req.params;
  const enqRes = await pool.query(
    `SELECT
      e.id, e.reference_code, e.status, e.enquiry_type, e.subtotal::float8 AS subtotal,
      e.customer_message, e.email_status, e.email_error, e.created_at, e.updated_at,
      c.id AS customer_id, c.name AS customer_name, c.business_name, c.phone, c.email, c.city
     FROM enquiries e
     JOIN customers c ON c.id = e.customer_id
     WHERE e.id = $1`,
    [Number(id)]
  );

  if (enqRes.rowCount === 0) {
    return res.status(404).json({ error: 'NOT_FOUND', message: 'Enquiry not found.' });
  }

  const itemsRes = await pool.query(
    `SELECT id, product_id, product_name_snapshot, sku_snapshot, variant_snapshot,
            quantity, unit_price_snapshot::float8 AS unit_price_snapshot, line_total::float8 AS line_total
     FROM enquiry_items
     WHERE enquiry_id = $1
     ORDER BY id ASC`,
    [Number(id)]
  );

  res.json({
    enquiry: {
      ...enqRes.rows[0],
      items: itemsRes.rows,
    },
  });
}

export async function adminUpdateEnquiryStatus(req, res) {
  const { id } = req.params;
  const parsed = statusSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'VALIDATION_ERROR', message: 'Invalid enquiry status.' });
  }

  const result = await pool.query(
    `UPDATE enquiries SET status = $1, updated_at = NOW() WHERE id = $2 RETURNING id, reference_code, status, updated_at`,
    [parsed.data.status, Number(id)]
  );
  if (result.rowCount === 0) {
    return res.status(404).json({ error: 'NOT_FOUND', message: 'Enquiry not found.' });
  }
  return res.json({ enquiry: result.rows[0] });
}

export async function adminListCustomers(_req, res) {
  const result = await pool.query(`
    SELECT
      c.id, c.name, c.business_name, c.phone, c.email, c.city, c.created_at,
      COUNT(e.id)::int AS enquiry_count,
      COALESCE(SUM(e.subtotal), 0)::float8 AS total_quoted_value
    FROM customers c
    LEFT JOIN enquiries e ON e.customer_id = c.id
    GROUP BY c.id
    ORDER BY c.created_at DESC
  `);
  res.json({ customers: result.rows });
}

export async function adminExportEnquiriesCsv(req, res) {
  const { whereSql, params } = buildEnquiryFilters(req.query);
  const result = await pool.query(
    `SELECT
      e.reference_code, e.status, e.enquiry_type, e.subtotal::float8 AS subtotal, e.created_at,
      c.name AS customer_name, c.business_name, c.phone, c.email, c.city,
      COALESCE(SUM(ei.quantity), 0)::int AS total_quantity
     FROM enquiries e
     JOIN customers c ON c.id = e.customer_id
     LEFT JOIN enquiry_items ei ON ei.enquiry_id = e.id
     ${whereSql}
     GROUP BY e.id, c.id
     ORDER BY e.created_at DESC`,
    params
  );

  const csv = buildEnquiriesCsv(result.rows);
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="hardik-enterprises-enquiries.csv"');
  // Prepend UTF-8 BOM for clean Excel compatibility
  res.send(`\uFEFF${csv}`);
}
