import { z } from 'zod';
import { pool } from '../config/db.js';
import { calculateQuotationTotals, generateQuotationPdfBuffer } from '../services/quotationService.js';
import { sendQuotationEmailWithPdf } from '../services/emailService.js';
import { sendQuotationPdfViaWhatsApp } from '../services/whatsappService.js';

const quotationItemSchema = z.object({
  productId: z.coerce.number().int().positive().optional().nullable(),
  productName: z.string().trim().min(1).max(180),
  sku: z.string().trim().max(80).optional().nullable(),
  variantDetails: z.string().trim().max(160).optional().nullable(),
  quantity: z.coerce.number().int().min(1).max(100000),
  unitPrice: z.coerce.number().min(0),
});

const createQuotationSchema = z.object({
  quotationDate: z.string().optional(),
  validUntil: z.string().optional().nullable(),
  customerName: z.string().trim().min(1).max(160),
  contactPerson: z.string().trim().max(160).optional().nullable(),
  customerWhatsapp: z.string().trim().min(7).max(30),
  customerEmail: z.string().trim().email().or(z.literal('')).optional().nullable(),
  organisationName: z.string().trim().max(180).optional().nullable(),
  city: z.string().trim().max(120).optional().nullable(),
  discountAmount: z.coerce.number().min(0).default(0),
  gstPercentage: z.coerce.number().min(0).max(100).default(0),
  deliveryCharges: z.coerce.number().min(0).default(0),
  customisationCharges: z.coerce.number().min(0).default(0),
  paymentTerms: z.string().trim().max(1000).optional().nullable(),
  deliveryTimeline: z.string().trim().max(1000).optional().nullable(),
  notes: z.string().trim().max(2000).optional().nullable(),
  items: z.array(quotationItemSchema).min(1, 'At least one quotation line item is required'),
});

const responseSchema = z.object({
  customerResponse: z.string().trim().max(1000),
  status: z.enum(['accepted', 'rejected']).optional(),
});

async function loadQuotationWithItemsAndSettings(quotationId) {
  const [qRes, itemsRes, settingsRes] = await Promise.all([
    pool.query(
      `SELECT q.*, e.reference_code AS enquiry_reference, e.status AS enquiry_status
       FROM quotations q
       JOIN enquiries e ON e.id = q.enquiry_id
       WHERE q.id = $1`,
      [Number(quotationId)]
    ),
    pool.query(`SELECT * FROM quotation_items WHERE quotation_id = $1 ORDER BY id ASC`, [
      Number(quotationId),
    ]),
    pool.query(`SELECT * FROM site_settings ORDER BY id ASC LIMIT 1`),
  ]);
  if (qRes.rowCount === 0) return null;
  return {
    quotation: qRes.rows[0],
    items: itemsRes.rows,
    settings: settingsRes.rows[0] || {},
  };
}

export async function adminCreateQuotation(req, res) {
  const { enquiryId } = req.params;
  const parsed = createQuotationSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      error: 'VALIDATION_ERROR',
      message: parsed.error.issues[0]?.message || 'Invalid quotation data.',
    });
  }

  const d = parsed.data;
  const totals = calculateQuotationTotals({
    items: d.items,
    discountAmount: d.discountAmount,
    gstPercentage: d.gstPercentage,
    deliveryCharges: d.deliveryCharges,
    customisationCharges: d.customisationCharges,
  });

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const enqRes = await client.query(`SELECT id, status, reference_code FROM enquiries WHERE id = $1`, [
      Number(enquiryId),
    ]);
    if (enqRes.rowCount === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'NOT_FOUND', message: 'Enquiry not found.' });
    }
    const enquiry = enqRes.rows[0];

    const verRes = await client.query(
      `SELECT COALESCE(MAX(version), 0)::int AS max_ver FROM quotations WHERE enquiry_id = $1`,
      [enquiry.id]
    );
    const nextVersion = verRes.rows[0].max_ver + 1;
    const year = new Date().getFullYear();
    const baseNum = `QT-${year}-${String(enquiry.id).padStart(4, '0')}`;
    const quotationNumber = nextVersion === 1 ? baseNum : `${baseNum}-R${nextVersion}`;

    await client.query(
      `UPDATE quotations SET status = 'superseded', updated_at = NOW()
       WHERE enquiry_id = $1 AND status IN ('created', 'sent')`,
      [enquiry.id]
    );

    const qRes = await client.query(
      `INSERT INTO quotations (
        enquiry_id, quotation_number, version, quotation_date, valid_until,
        customer_name, contact_person, customer_whatsapp, customer_email, organisation_name, city,
        subtotal, discount_amount, taxable_amount, gst_percentage, gst_amount,
        delivery_charges, customisation_charges, grand_total,
        payment_terms, delivery_timeline, notes, status, created_by
      ) VALUES (
        $1,$2,$3,COALESCE($4::date, CURRENT_DATE),$5::date,
        $6,$7,$8,$9,$10,$11,
        $12,$13,$14,$15,$16,
        $17,$18,$19,
        $20,$21,$22,'created',$23
      ) RETURNING *`,
      [
        enquiry.id,
        quotationNumber,
        nextVersion,
        d.quotationDate || null,
        d.validUntil || null,
        d.customerName,
        d.contactPerson || d.customerName,
        d.customerWhatsapp,
        d.customerEmail || null,
        d.organisationName || null,
        d.city || null,
        totals.subtotal,
        totals.discountAmount,
        totals.taxableAmount,
        totals.gstPercentage,
        totals.gstAmount,
        totals.deliveryCharges,
        totals.customisationCharges,
        totals.grandTotal,
        d.paymentTerms || null,
        d.deliveryTimeline || null,
        d.notes || null,
        req.admin?.id || null,
      ]
    );

    const quotation = qRes.rows[0];
    for (const item of totals.items) {
      await client.query(
        `INSERT INTO quotation_items
         (quotation_id, product_id, product_name, sku, variant_details, quantity, unit_price, line_total)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
        [
          quotation.id,
          item.productId,
          item.productName,
          item.sku,
          item.variantDetails,
          item.quantity,
          item.unitPrice,
          item.lineTotal,
        ]
      );
    }

    if (['new', 'contacted'].includes(enquiry.status)) {
      await client.query(`UPDATE enquiries SET status = 'quotation_created', updated_at = NOW() WHERE id = $1`, [
        enquiry.id,
      ]);
      await client.query(
        `INSERT INTO enquiry_status_history (enquiry_id, previous_status, new_status, changed_by, note)
         VALUES ($1, $2, 'quotation_created', $3, $4)`,
        [enquiry.id, enquiry.status, req.admin?.id || null, `Created quotation ${quotationNumber}`]
      );
    }

    await client.query('COMMIT');
    return res.status(201).json({ quotation, items: totals.items });
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

export async function adminGetQuotation(req, res) {
  const data = await loadQuotationWithItemsAndSettings(req.params.id);
  if (!data) {
    return res.status(404).json({ error: 'NOT_FOUND', message: 'Quotation not found.' });
  }
  return res.json({ quotation: data.quotation, items: data.items });
}

export async function adminDownloadQuotationPdf(req, res) {
  const data = await loadQuotationWithItemsAndSettings(req.params.id);
  if (!data) {
    return res.status(404).json({ error: 'NOT_FOUND', message: 'Quotation not found.' });
  }
  const pdfBuffer = await generateQuotationPdfBuffer(data);
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="${data.quotation.quotation_number}.pdf"`
  );
  res.send(pdfBuffer);
}

export async function adminSendQuotationWhatsApp(req, res) {
  const data = await loadQuotationWithItemsAndSettings(req.params.id);
  if (!data) {
    return res.status(404).json({ error: 'NOT_FOUND', message: 'Quotation not found.' });
  }

  const { quotation } = data;
  const pdfBuffer = await generateQuotationPdfBuffer(data);
  const waResult = await sendQuotationPdfViaWhatsApp({
    customerPhone: quotation.customer_whatsapp,
    quotationNumber: quotation.quotation_number,
    pdfBuffer,
    customerName: quotation.customer_name,
    grandTotal: quotation.grand_total,
  });

  await pool.query(
    `UPDATE quotations
     SET whatsapp_status = $1,
         whatsapp_error = $2,
         whatsapp_sent_at = CASE WHEN $3 THEN NOW() ELSE whatsapp_sent_at END,
         status = CASE WHEN $3 THEN 'sent' ELSE status END,
         updated_at = NOW()
     WHERE id = $4`,
    [waResult.status, waResult.error, waResult.sent, quotation.id]
  );

  if (!waResult.sent) {
    return res.status(waResult.status === 'invalid_number' ? 400 : 502).json({
      error: 'WHATSAPP_SEND_FAILED',
      message: waResult.error,
      whatsappResult: waResult,
    });
  }

  if (quotation.enquiry_status !== 'quotation_sent' && quotation.enquiry_status !== 'cancelled') {
    await pool.query(`UPDATE enquiries SET status = 'quotation_sent', updated_at = NOW() WHERE id = $1`, [
      quotation.enquiry_id,
    ]);
    await pool.query(
      `INSERT INTO enquiry_status_history (enquiry_id, previous_status, new_status, changed_by, note)
       VALUES ($1, $2, 'quotation_sent', $3, $4)`,
      [
        quotation.enquiry_id,
        quotation.enquiry_status,
        req.admin?.id || null,
        `Quotation ${quotation.quotation_number} PDF sent to customer WhatsApp ${waResult.recipient}`,
      ]
    );
  }

  return res.json({ message: 'Quotation PDF sent via WhatsApp.', whatsappResult: waResult });
}

export async function adminSendQuotationEmail(req, res) {
  const data = await loadQuotationWithItemsAndSettings(req.params.id);
  if (!data) {
    return res.status(404).json({ error: 'NOT_FOUND', message: 'Quotation not found.' });
  }

  const { quotation, settings } = data;
  const pdfBuffer = await generateQuotationPdfBuffer(data);
  const emailResult = await sendQuotationEmailWithPdf({
    toEmail: quotation.customer_email,
    customerName: quotation.customer_name,
    quotationNumber: quotation.quotation_number,
    grandTotal: quotation.grand_total,
    validUntil: quotation.valid_until,
    pdfBuffer,
    businessPhone: settings?.business_phone,
    businessEmail: settings?.business_email,
  });

  await pool.query(
    `UPDATE quotations
     SET email_status = $1,
         email_error = $2,
         email_sent_at = CASE WHEN $3 THEN NOW() ELSE email_sent_at END,
         status = CASE WHEN $3 THEN 'sent' ELSE status END,
         updated_at = NOW()
     WHERE id = $4`,
    [emailResult.status, emailResult.error, emailResult.sent, quotation.id]
  );

  if (!emailResult.sent) {
    return res.status(emailResult.status === 'missing_recipient' ? 400 : 502).json({
      error: 'EMAIL_SEND_FAILED',
      message: emailResult.error,
      emailResult,
    });
  }

  if (quotation.enquiry_status !== 'quotation_sent' && quotation.enquiry_status !== 'cancelled') {
    await pool.query(`UPDATE enquiries SET status = 'quotation_sent', updated_at = NOW() WHERE id = $1`, [
      quotation.enquiry_id,
    ]);
    await pool.query(
      `INSERT INTO enquiry_status_history (enquiry_id, previous_status, new_status, changed_by, note)
       VALUES ($1, $2, 'quotation_sent', $3, $4)`,
      [
        quotation.enquiry_id,
        quotation.enquiry_status,
        req.admin?.id || null,
        `Quotation ${quotation.quotation_number} PDF sent to customer email ${quotation.customer_email}`,
      ]
    );
  }

  return res.json({ message: 'Quotation PDF sent via Email.', emailResult });
}

export async function adminUpdateQuotationResponse(req, res) {
  const { id } = req.params;
  const parsed = responseSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'VALIDATION_ERROR', message: 'Invalid response data.' });
  }

  const result = await pool.query(
    `UPDATE quotations
     SET customer_response = $1,
         status = COALESCE($2, status),
         updated_at = NOW()
     WHERE id = $3
     RETURNING *`,
    [parsed.data.customerResponse, parsed.data.status || null, Number(id)]
  );
  if (result.rowCount === 0) {
    return res.status(404).json({ error: 'NOT_FOUND', message: 'Quotation not found.' });
  }
  return res.json({ quotation: result.rows[0] });
}
