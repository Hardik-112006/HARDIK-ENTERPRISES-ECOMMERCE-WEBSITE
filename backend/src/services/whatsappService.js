import { env } from '../config/env.js';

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
  const digits = String(whatsappNumber || env.whatsappNumber || '919876543210').replace(/\D/g, '');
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
