import { env } from '../config/env.js';

export function normalizeIndianWhatsAppNumber(rawPhone) {
  const digits = String(rawPhone || '').replace(/\D/g, '');
  if (!digits) return null;
  if (digits.length === 10) {
    return `91${digits}`;
  }
  if (digits.length === 11 && digits.startsWith('0')) {
    return `91${digits.slice(1)}`;
  }
  if (digits.length >= 11 && digits.length <= 15) {
    return digits;
  }
  return null;
}

export function buildWhatsAppUrl({
  whatsappNumber,
  referenceCode,
  customerName,
  businessName,
  phone,
  items,
  subtotal,
  customerMessage,
}) {
  const digits = String(whatsappNumber || env.whatsappNumber || '918756263490').replace(/\D/g, '');
  const itemLines = (items || [])
    .map(
      (item, idx) =>
        `${idx + 1}. ${item.productNameSnapshot} (${item.variantSnapshot}) x ${item.quantity}`
    )
    .join('\n');

  const lines = [
    `Hello Hardik Enterprises,`,
    `I have submitted an enquiry on your website.`,
    ``,
    `Enquiry Ref: ${referenceCode}`,
    `Name: ${customerName}`,
    businessName ? `Organisation: ${businessName}` : null,
    `Phone: ${phone}`,
    ``,
    `Requested Items:`,
    itemLines,
    ``,
    `Estimated Subtotal: INR ${Number(subtotal).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`,
    customerMessage ? `Notes: ${customerMessage}` : null,
  ].filter((line) => line !== null);

  return `https://wa.me/${digits}?text=${encodeURIComponent(lines.join('\n'))}`;
}

export async function sendQuotationPdfViaWhatsApp({
  customerPhone,
  quotationNumber,
  pdfBuffer,
  customerName,
  grandTotal,
}) {
  const recipient = normalizeIndianWhatsAppNumber(customerPhone);
  if (!recipient) {
    return {
      sent: false,
      status: 'invalid_number',
      recipient: null,
      error: 'Customer WhatsApp number is missing or invalid.',
    };
  }

  const token = process.env.WHATSAPP_API_TOKEN || '';
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID || '';

  if (!token || !phoneNumberId) {
    return {
      sent: false,
      status: 'not_configured',
      recipient,
      error:
        'WhatsApp Cloud API is not configured (missing WHATSAPP_API_TOKEN or WHATSAPP_PHONE_NUMBER_ID in backend/.env). Automated PDF document sending requires Meta WhatsApp Cloud API credentials.',
    };
  }

  try {
    const form = new FormData();
    form.append('messaging_product', 'whatsapp');
    form.append('type', 'application/pdf');
    form.append(
      'file',
      new Blob([pdfBuffer], { type: 'application/pdf' }),
      `${quotationNumber}.pdf`
    );

    const mediaRes = await fetch(`https://graph.facebook.com/v20.0/${phoneNumberId}/media`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: form,
    });
    const mediaData = await mediaRes.json();
    if (!mediaRes.ok || !mediaData.id) {
      throw new Error(mediaData?.error?.message || 'Failed to upload PDF media to WhatsApp API.');
    }

    const msgRes = await fetch(`https://graph.facebook.com/v20.0/${phoneNumberId}/messages`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        to: recipient,
        type: 'document',
        document: {
          id: mediaData.id,
          filename: `${quotationNumber}.pdf`,
          caption: `Dear ${customerName}, please find attached Quotation ${quotationNumber} (Total: INR ${Number(grandTotal).toFixed(2)}) from Hardik Enterprises.`,
        },
      }),
    });
    const msgData = await msgRes.json();
    if (!msgRes.ok) {
      throw new Error(msgData?.error?.message || 'Failed to send WhatsApp document message.');
    }

    return {
      sent: true,
      status: 'sent',
      recipient,
      messageId: msgData?.messages?.[0]?.id || null,
      error: null,
    };
  } catch (err) {
    console.error(`[WHATSAPP ERROR] Failed to send ${quotationNumber} to ${recipient}:`, err.message);
    return {
      sent: false,
      status: 'failed',
      recipient,
      error: err.message,
    };
  }
}
