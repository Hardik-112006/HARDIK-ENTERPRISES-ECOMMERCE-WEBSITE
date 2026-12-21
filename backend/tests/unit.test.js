import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { calculateLineTotal, calculateSubtotal } from '../src/services/pricingService.js';
import { validateEnquiryPayload } from '../src/validators/enquiryValidator.js';
import { buildWhatsAppUrl } from '../src/services/whatsappService.js';
import { buildEnquiriesCsv, escapeCsvCell } from '../src/controllers/adminEnquiryController.js';

describe('Pricing Service', () => {
  it('calculates line total accurately on server', () => {
    assert.equal(calculateLineTotal(899, 5), 4495);
    assert.equal(calculateLineTotal(199.5, 3), 598.5);
  });

  it('rejects negative prices or zero quantities', () => {
    assert.throws(() => calculateLineTotal(-10, 2));
    assert.throws(() => calculateLineTotal(100, 0));
  });

  it('calculates subtotal from multiple lines', () => {
    const subtotal = calculateSubtotal([{ lineTotal: 899 }, { lineTotal: 1598 }]);
    assert.equal(subtotal, 2497);
  });
});

describe('Enquiry Validator', () => {
  it('accepts a valid guest enquiry payload', () => {
    const result = validateEnquiryPayload({
      name: 'Dr. Rahul Sharma',
      businessName: 'ABC Hospital',
      phone: '+91 9876543210',
      email: 'rahul@abchospital.com',
      city: 'Mumbai',
      items: [{ productId: 1, variantId: 2, quantity: 5 }],
    });
    assert.equal(result.success, true);
  });

  it('rejects empty items or invalid phone', () => {
    const result = validateEnquiryPayload({
      name: 'A',
      phone: '123',
      items: [],
    });
    assert.equal(result.success, false);
  });
});

describe('WhatsApp URL Builder', () => {
  it('builds a valid wa.me URL with encoded enquiry summary', () => {
    const url = buildWhatsAppUrl({
      whatsappNumber: '+91 98765-43210',
      referenceCode: 'HE-2026-0001',
      customerName: 'Rahul Sharma',
      businessName: 'ABC Hospital',
      phone: '9876543210',
      items: [{ productNameSnapshot: 'Unisex OT Scrub Suit', variantSnapshot: 'M / Teal', quantity: 5 }],
      subtotal: 4495,
    });
    assert.ok(url.startsWith('https://wa.me/919876543210?text='));
    assert.ok(decodeURIComponent(url).includes('HE-2026-0001'));
    assert.ok(decodeURIComponent(url).includes('Unisex OT Scrub Suit'));
  });
});

describe('CSV Exporter', () => {
  it('escapes commas and quotes per RFC 4180', () => {
    assert.equal(escapeCsvCell('ABC, Hospital'), '"ABC, Hospital"');
    assert.equal(escapeCsvCell('Quote "Test"'), '"Quote ""Test"""');
  });

  it('builds CSV with headers, rows, and 0.00 effective value for cancelled enquiries', () => {
    const csv = buildEnquiriesCsv([
      {
        reference_code: 'HE-2026-0001',
        status: 'quotation_sent',
        customer_name: 'Rahul',
        business_name: 'Hospital A',
        product_summary: 'OT Scrub Suit x 50',
        total_quantity: 50,
        quotation_number: 'QT-2026-0001',
        original_quotation_value: 50000,
        effective_quoted_value: 50000,
        created_at: '2026-01-01T00:00:00.000Z',
      },
      {
        reference_code: 'HE-2026-0002',
        status: 'cancelled',
        customer_name: 'Priya',
        business_name: 'Hospital C',
        product_summary: 'Surgical Gown x 20',
        total_quantity: 20,
        quotation_number: 'QT-2026-0002',
        original_quotation_value: 20000,
        effective_quoted_value: 0,
        created_at: '2026-01-02T00:00:00.000Z',
      },
    ]);
    assert.ok(csv.includes('Enquiry ID,Customer Name,Organisation,Product,Quantity,Enquiry Status,Quotation Number,Original Quotation Value,Effective Quoted Value,Enquiry Date'));
    assert.ok(csv.includes('HE-2026-0001,Rahul,Hospital A,OT Scrub Suit x 50,50,quotation_sent,QT-2026-0001,50000.00,50000.00'));
    assert.ok(csv.includes('HE-2026-0002,Priya,Hospital C,Surgical Gown x 20,20,cancelled,QT-2026-0002,20000.00,0.00'));
  });
});
