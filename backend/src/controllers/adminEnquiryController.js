import { z } from 'zod';
import { pool } from '../config/db.js';

export const VALID_STATUSES = [
  'cart_added',
  'new',
  'contacted',
  'quotation_created',
  'quotation_sent',
  'negotiation',
  'accepted',
  'confirmed',
  'completed',
  'rejected',
  'cancelled',
];

const statusSchema = z.object({
  status: z.enum([
    'cart_added',
    'new',
    'contacted',
    'quotation_created',
    'quotation_sent',
    'negotiation',
    'accepted',
    'confirmed',
    'completed',
    'rejected',
    'cancelled',
  ]),
  note: z.string().trim().max(500).optional(),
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
    'Enquiry ID',
    'Customer Name',
    'Organisation',
    'Product',
    'Quantity',
    'Enquiry Status',
    'Quotation Number',
    'Original Quotation Value',
    'Effective Quoted Value',
    'Enquiry Date',
  ];
  const lines = [headers.map(escapeCsvCell).join(',')];
  for (const r of rows) {
    const isCancelled = r.status === 'cancelled';
    const originalVal = Number(r.original_quotation_value ?? r.subtotal ?? 0);
    const effectiveVal = isCancelled ? 0 : Number(r.effective_quoted_value ?? originalVal);
    lines.push(
      [
        r.reference_code,
        r.customer_name,
        r.business_name || '',
        r.product_summary || '',
        r.total_quantity,
        r.status,
        r.quotation_number || '',
        originalVal.toFixed(2),
        effectiveVal.toFixed(2),
        r.created_at instanceof Date ? r.created_at.toISOString() : r.created_at,
      ]
        .map(escapeCsvCell)
        .join(',')
    );
  }
  return lines.join('\r\n');
}

const LATEST_QUOTATION_LATERAL = `
  LEFT JOIN LATERAL (
    SELECT q.id, q.quotation_number, q.grand_total, q.status AS quotation_status
    FROM quotations q
    WHERE q.enquiry_id = e.id
    ORDER BY q.version DESC, q.id DESC
    LIMIT 1
  ) lq ON TRUE
`;

export async function adminGetDashboard(_req, res) {
  const [countsRes, catalogRes, byStatusRes, recentRes] = await Promise.all([
    pool.query(`
      SELECT
        COUNT(*)::int AS total_enquiries,
        COUNT(*) FILTER (WHERE e.status = 'cart_added')::int AS cart_added_enquiries,
        COUNT(*) FILTER (WHERE e.status = 'new')::int AS new_enquiries,
        COUNT(*) FILTER (WHERE e.status = 'contacted')::int AS contacted_enquiries,
        COUNT(*) FILTER (WHERE e.status = 'quotation_created')::int AS quotation_created_enquiries,
        COUNT(*) FILTER (WHERE e.status = 'quotation_sent')::int AS quotation_sent_enquiries,
        COUNT(*) FILTER (WHERE e.status = 'negotiation')::int AS negotiation_enquiries,
        COUNT(*) FILTER (WHERE e.status = 'accepted')::int AS accepted_enquiries,
        COUNT(*) FILTER (WHERE e.status = 'confirmed')::int AS confirmed_enquiries,
        COUNT(*) FILTER (WHERE e.status = 'completed')::int AS completed_enquiries,
        COUNT(*) FILTER (WHERE e.status = 'rejected')::int AS rejected_enquiries,
        COUNT(*) FILTER (WHERE e.status = 'cancelled')::int AS cancelled_enquiries,
        COALESCE(SUM(
          CASE WHEN e.status IN ('cancelled', 'cart_added') THEN 0
               ELSE COALESCE(lq.grand_total, e.subtotal)
          END
        ), 0)::float8 AS total_quoted_value
      FROM enquiries e
      ${LATEST_QUOTATION_LATERAL}
    `),
    pool.query(`
      SELECT
        (SELECT COUNT(*)::int FROM products) AS total_products,
        (SELECT COUNT(*)::int FROM products WHERE is_active = TRUE) AS active_products,
        (SELECT COUNT(*)::int FROM product_categories) AS total_categories
    `),
    pool.query(`
      SELECT status, COUNT(*)::int AS count
      FROM enquiries
      GROUP BY status
    `),
    pool.query(`
      SELECT e.id, e.reference_code, e.status,
             COALESCE(lq.grand_total, e.subtotal)::float8 AS original_quotation_value,
             (CASE WHEN e.status IN ('cancelled', 'cart_added') THEN 0 ELSE COALESCE(lq.grand_total, e.subtotal) END)::float8 AS effective_quoted_value,
             e.created_at,
             COALESCE(c.name, 'Guest Visitor (Cart)') AS customer_name, c.business_name, c.phone
      FROM enquiries e
      LEFT JOIN customers c ON c.id = e.customer_id
      ${LATEST_QUOTATION_LATERAL}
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
    conditions.push(`(e.reference_code ILIKE $${idx} OR COALESCE(c.name, 'Guest Visitor (Cart)') ILIKE $${idx} OR COALESCE(c.business_name, '') ILIKE $${idx} OR COALESCE(c.phone, '') ILIKE $${idx})`);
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
      c.id AS customer_id, COALESCE(c.name, 'Guest Visitor (Cart)') AS customer_name, c.business_name, c.phone, c.email, c.city,
      COALESCE(SUM(ei.quantity), 0)::int AS total_quantity,
      STRING_AGG(ei.product_name_snapshot || ' x ' || ei.quantity, '; ' ORDER BY ei.id) AS product_summary,
      lq.id AS latest_quotation_id,
      lq.quotation_number AS quotation_number,
      COALESCE(lq.grand_total, e.subtotal)::float8 AS original_quotation_value,
      (CASE WHEN e.status IN ('cancelled', 'cart_added') THEN 0 ELSE COALESCE(lq.grand_total, e.subtotal) END)::float8 AS effective_quoted_value
     FROM enquiries e
     LEFT JOIN customers c ON c.id = e.customer_id
     LEFT JOIN enquiry_items ei ON ei.enquiry_id = e.id
     ${LATEST_QUOTATION_LATERAL}
     ${whereSql}
     GROUP BY e.id, c.id, lq.id, lq.quotation_number, lq.grand_total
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
      c.id AS customer_id, COALESCE(c.name, 'Guest Visitor (Cart)') AS customer_name, c.business_name, c.phone, c.email, c.city,
      lq.id AS latest_quotation_id,
      lq.quotation_number AS quotation_number,
      COALESCE(lq.grand_total, e.subtotal)::float8 AS original_quotation_value,
      (CASE WHEN e.status IN ('cancelled', 'cart_added') THEN 0 ELSE COALESCE(lq.grand_total, e.subtotal) END)::float8 AS effective_quoted_value
     FROM enquiries e
     LEFT JOIN customers c ON c.id = e.customer_id
     ${LATEST_QUOTATION_LATERAL}
     WHERE e.id = $1`,
    [Number(id)]
  );

  if (enqRes.rowCount === 0) {
    return res.status(404).json({ error: 'NOT_FOUND', message: 'Enquiry not found.' });
  }

  const [itemsRes, quotationsRes, historyRes] = await Promise.all([
    pool.query(
      `SELECT id, product_id, product_name_snapshot, sku_snapshot, variant_snapshot,
              quantity, unit_price_snapshot::float8 AS unit_price_snapshot, line_total::float8 AS line_total
       FROM enquiry_items
       WHERE enquiry_id = $1
       ORDER BY id ASC`,
      [Number(id)]
    ),
    pool.query(
      `SELECT id, enquiry_id, quotation_number, version, quotation_date, valid_until,
              grand_total::float8 AS grand_total, status, whatsapp_status, whatsapp_error, whatsapp_sent_at,
              email_status, email_error, email_sent_at, customer_response, created_at
       FROM quotations
       WHERE enquiry_id = $1
       ORDER BY version DESC, id DESC`,
      [Number(id)]
    ),
    pool.query(
      `SELECT id, previous_status, new_status, note, created_at
       FROM enquiry_status_history
       WHERE enquiry_id = $1
       ORDER BY created_at DESC, id DESC`,
      [Number(id)]
    ),
  ]);

  res.json({
    enquiry: {
      ...enqRes.rows[0],
      items: itemsRes.rows,
      quotations: quotationsRes.rows,
      statusHistory: historyRes.rows,
    },
  });
}

export async function adminUpdateEnquiryStatus(req, res) {
  const { id } = req.params;
  const parsed = statusSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'VALIDATION_ERROR', message: 'Invalid enquiry status.' });
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const existing = await client.query(`SELECT id, status FROM enquiries WHERE id = $1`, [Number(id)]);
    if (existing.rowCount === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'NOT_FOUND', message: 'Enquiry not found.' });
    }

    const previousStatus = existing.rows[0].status;
    const newStatus = parsed.data.status;

    const upd = await client.query(
      `UPDATE enquiries SET status = $1, updated_at = NOW() WHERE id = $2 RETURNING id, reference_code, status, updated_at`,
      [newStatus, Number(id)]
    );

    if (previousStatus !== newStatus) {
      await client.query(
        `INSERT INTO enquiry_status_history (enquiry_id, previous_status, new_status, changed_by, note)
         VALUES ($1, $2, $3, $4, $5)`,
        [Number(id), previousStatus, newStatus, req.admin?.id || null, parsed.data.note || null]
      );
    }

    await client.query('COMMIT');
    return res.json({ enquiry: upd.rows[0] });
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

export async function adminListCustomers(_req, res) {
  const result = await pool.query(`
    SELECT
      c.id, c.name, c.business_name, c.phone, c.email, c.city, c.created_at,
      COUNT(e.id)::int AS enquiry_count,
      COALESCE(SUM(
        CASE WHEN e.status = 'cancelled' THEN 0 ELSE COALESCE(lq.grand_total, e.subtotal) END
      ), 0)::float8 AS total_quoted_value
    FROM customers c
    LEFT JOIN enquiries e ON e.customer_id = c.id
    ${LATEST_QUOTATION_LATERAL}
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
      COALESCE(c.name, 'Guest Visitor (Cart)') AS customer_name, c.business_name, c.phone, c.email, c.city,
      COALESCE(SUM(ei.quantity), 0)::int AS total_quantity,
      STRING_AGG(ei.product_name_snapshot || ' x ' || ei.quantity, '; ' ORDER BY ei.id) AS product_summary,
      lq.quotation_number,
      COALESCE(lq.grand_total, e.subtotal)::float8 AS original_quotation_value,
      (CASE WHEN e.status IN ('cancelled', 'cart_added') THEN 0 ELSE COALESCE(lq.grand_total, e.subtotal) END)::float8 AS effective_quoted_value
     FROM enquiries e
     LEFT JOIN customers c ON c.id = e.customer_id
     LEFT JOIN enquiry_items ei ON ei.enquiry_id = e.id
     ${LATEST_QUOTATION_LATERAL}
     ${whereSql}
     GROUP BY e.id, c.id, lq.id, lq.quotation_number, lq.grand_total
     ORDER BY e.created_at DESC`,
    params
  );

  const csv = buildEnquiriesCsv(result.rows);
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="hardik-enterprises-enquiries.csv"');
  res.send(`\uFEFF${csv}`);
}
