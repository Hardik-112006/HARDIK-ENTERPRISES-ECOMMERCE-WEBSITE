import nodemailer from 'nodemailer';
import { env } from '../config/env.js';

let cachedTransporter = null;

function getTransporter() {
  if (!env.smtpHost) return null;
  if (!cachedTransporter) {
    cachedTransporter = nodemailer.createTransport({
      host: env.smtpHost,
      port: env.smtpPort,
      secure: env.smtpSecure,
      auth: env.smtpUser ? { user: env.smtpUser, pass: env.smtpPass } : undefined,
    });
  }
  return cachedTransporter;
}

export async function sendEnquiryNotificationEmail({
  recipientEmail,
  referenceCode,
  customer,
  items,
  subtotal,
  totalQuantity,
  enquiryType,
  submittedAt,
}) {
  const to = recipientEmail || env.businessEmail;
  const transporter = getTransporter();

  if (!transporter || !to) {
    return {
      sent: false,
      status: 'not_configured',
      error: 'Email SMTP host/credentials or business recipient email is not configured.',
    };
  }

  const itemsText = items
    .map(
      (i) =>
        `- ${i.productNameSnapshot} (${i.skuSnapshot || 'N/A'} | ${i.variantSnapshot}) x ${i.quantity} = INR ${Number(i.lineTotal).toFixed(2)}`
    )
    .join('\n');

  const submittedDateStr = submittedAt ? new Date(submittedAt).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' }) : new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' });

  const textBody = [
    `New ${enquiryType === 'bulk' ? 'Bulk ' : ''}Enquiry – Hardik Enterprises – ${referenceCode}`,
    ``,
    `Enquiry ID: ${referenceCode}`,
    `Submitted At: ${submittedDateStr}`,
    `Customer: ${customer.name}`,
    `Hospital / Business: ${customer.businessName || 'N/A'}`,
    `Phone: ${customer.phone}`,
    `Email: ${customer.email || 'N/A'}`,
    `City: ${customer.city || 'N/A'}`,
    ``,
    `Requested Items:`,
    itemsText,
    ``,
    `Total Quantity: ${totalQuantity} pieces`,
    `Total Enquiry Amount: INR ${Number(subtotal).toFixed(2)}`,
    `Message: ${customer.customerMessage || 'None'}`,
    `Status: New`,
  ].join('\n');

  try {
    await transporter.sendMail({
      from: env.smtpFrom,
      to,
      subject: `New Enquiry – Hardik Enterprises – ${referenceCode}`,
      text: textBody,
    });
    return { sent: true, status: 'sent', error: null };
  } catch (err) {
    console.error(`[EMAIL ERROR] Failed to send enquiry ${referenceCode}:`, err.message);
    return { sent: false, status: 'failed', error: err.message };
  }
}

export async function sendQuotationEmailWithPdf({
  toEmail,
  customerName,
  quotationNumber,
  grandTotal,
  validUntil,
  pdfBuffer,
  businessPhone,
  businessEmail,
}) {
  const transporter = getTransporter();
  if (!transporter) {
    return {
      sent: false,
      status: 'not_configured',
      error: 'Email SMTP credentials are not configured in backend/.env.',
    };
  }
  if (!toEmail) {
    return {
      sent: false,
      status: 'missing_recipient',
      error: 'Customer email address is not provided on this enquiry.',
    };
  }

  const textBody = [
    `Dear ${customerName},`,
    ``,
    `Thank you for your enquiry with Hardik Enterprises.`,
    `Please find attached your official quotation (${quotationNumber}).`,
    ``,
    `Quotation Number: ${quotationNumber}`,
    `Grand Total: INR ${Number(grandTotal).toFixed(2)}`,
    validUntil ? `Valid Until: ${String(validUntil).slice(0, 10)}` : null,
    ``,
    `For any questions or confirmation, please contact us at ${businessPhone || '+91 87562 63490'} or ${businessEmail || env.businessEmail}.`,
    ``,
    `Warm regards,`,
    `Hardik Enterprises`,
  ]
    .filter((l) => l !== null)
    .join('\n');

  try {
    const info = await transporter.sendMail({
      from: env.smtpFrom,
      to: toEmail,
      subject: `Quotation ${quotationNumber} – Hardik Enterprises`,
      text: textBody,
      attachments: [
        {
          filename: `${quotationNumber}.pdf`,
          content: pdfBuffer,
          contentType: 'application/pdf',
        },
      ],
    });
    return { sent: true, status: 'sent', messageId: info.messageId, error: null };
  } catch (err) {
    console.error(`[EMAIL ERROR] Failed to send quotation ${quotationNumber}:`, err.message);
    return { sent: false, status: 'failed', error: err.message };
  }
}
