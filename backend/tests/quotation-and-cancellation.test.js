import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { calculateQuotationTotals, generateQuotationPdfBuffer } from '../src/services/quotationService.js';
import { normalizeIndianWhatsAppNumber, sendQuotationPdfViaWhatsApp } from '../src/services/whatsappService.js';

describe('Quotation Calculations, PDF & WhatsApp Normalization', () => {
  it('calculates subtotal, discount, customisation, GST, and grand total accurately', () => {
    const totals = calculateQuotationTotals({
      items: [
        { productId: 1, productName: 'OT Scrub Suit', sku: 'HE-OT-001', quantity: 10, unitPrice: 1000 },
        { productId: 2, productName: 'Doctor Apron', sku: 'HE-DA-001', quantity: 5, unitPrice: 500 },
      ],
      discountAmount: 500,
      customisationCharges: 1000,
      gstPercentage: 5,
      deliveryCharges: 300,
    });

    // subtotal = 10000 + 2500 = 12500
    // taxable = 12500 - 500 + 1000 = 13000
    // gst = 13000 * 5% = 650
    // grandTotal = 13000 + 650 + 300 = 13950
    assert.equal(totals.subtotal, 12500);
    assert.equal(totals.taxableAmount, 13000);
    assert.equal(totals.gstAmount, 650);
    assert.equal(totals.grandTotal, 13950);
  });

  it('generates a valid binary PDF buffer for a quotation', async () => {
    const pdf = await generateQuotationPdfBuffer({
      quotation: {
        quotation_number: 'QT-2026-0001',
        version: 1,
        quotation_date: '2026-12-22',
        valid_until: '2027-01-06',
        customer_name: 'Dr. Rahul Sharma',
        organisation_name: 'ABC Hospital',
        customer_whatsapp: '+91 87562 63490',
        customer_email: 'rahul@abchospital.com',
        city: 'Mumbai',
        enquiry_reference: 'HE-2026-0001',
        subtotal: 12500,
        discount_amount: 500,
        customisation_charges: 1000,
        taxable_amount: 13000,
        gst_percentage: 5,
        gst_amount: 650,
        delivery_charges: 300,
        grand_total: 13950,
        payment_terms: '50% advance',
        delivery_timeline: '7 days',
      },
      items: [
        {
          product_name: 'OT Scrub Suit',
          sku: 'HE-OT-001',
          variant_details: 'M / Teal',
          quantity: 10,
          unit_price: 1000,
          line_total: 10000,
        },
      ],
      settings: {
        company_name: 'Hardik Enterprises',
        business_phone: '+91 87562 63490',
        business_email: 'surabhaitalwar1979@gmail.com',
      },
    });

    assert.ok(Buffer.isBuffer(pdf));
    assert.ok(pdf.length > 1000);
    assert.equal(pdf.subarray(0, 5).toString('utf8'), '%PDF-');
  });

  it('normalizes Indian WhatsApp phone numbers and never fakes success when Cloud API is unconfigured', async () => {
    assert.equal(normalizeIndianWhatsAppNumber('8756263490'), '918756263490');
    assert.equal(normalizeIndianWhatsAppNumber('+91 87562 63490'), '918756263490');
    assert.equal(normalizeIndianWhatsAppNumber('08756263490'), '918756263490');
    assert.equal(normalizeIndianWhatsAppNumber('123'), null);

    const res = await sendQuotationPdfViaWhatsApp({
      customerPhone: '9876501234',
      quotationNumber: 'QT-2026-0001',
      pdfBuffer: Buffer.from('%PDF-1.4'),
      customerName: 'Hospital A',
      grandTotal: 50000,
    });
    assert.equal(res.sent, false);
    assert.equal(res.recipient, '919876501234');
    assert.equal(res.status, 'not_configured');
  });
});
