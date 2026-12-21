import PDFDocument from 'pdfkit';

function round2(n) {
  return Math.round(Number(n) * 100) / 100;
}

export function calculateQuotationTotals({
  items = [],
  discountAmount = 0,
  gstPercentage = 0,
  deliveryCharges = 0,
  customisationCharges = 0,
}) {
  const normalizedItems = items.map((item) => {
    const qty = Number(item.quantity);
    const price = Number(item.unitPrice ?? item.unit_price ?? 0);
    if (!Number.isInteger(qty) || qty <= 0) {
      throw new Error(`Invalid quantity for ${item.productName || 'item'}`);
    }
    if (!Number.isFinite(price) || price < 0) {
      throw new Error(`Invalid unit price for ${item.productName || 'item'}`);
    }
    const lineTotal = round2(qty * price);
    return {
      productId: item.productId || item.product_id || null,
      productName: String(item.productName || item.product_name || '').trim(),
      sku: item.sku ? String(item.sku).trim() : null,
      variantDetails: item.variantDetails || item.variant_details || 'Standard',
      quantity: qty,
      unitPrice: round2(price),
      lineTotal,
    };
  });

  const subtotal = round2(normalizedItems.reduce((s, i) => s + i.lineTotal, 0));
  const discount = round2(Math.max(0, Number(discountAmount) || 0));
  const customisation = round2(Math.max(0, Number(customisationCharges) || 0));
  const delivery = round2(Math.max(0, Number(deliveryCharges) || 0));
  const gstPct = round2(Math.max(0, Number(gstPercentage) || 0));

  const taxableAmount = round2(Math.max(0, subtotal - discount + customisation));
  const gstAmount = round2((taxableAmount * gstPct) / 100);
  const grandTotal = round2(taxableAmount + gstAmount + delivery);

  return {
    items: normalizedItems,
    subtotal,
    discountAmount: discount,
    customisationCharges: customisation,
    taxableAmount,
    gstPercentage: gstPct,
    gstAmount,
    deliveryCharges: delivery,
    grandTotal,
  };
}

export function generateQuotationPdfBuffer({ quotation, items, settings }) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', margin: 42 });
    const chunks = [];
    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    const companyName = settings?.company_name || 'Hardik Enterprises';
    const businessPhone = settings?.business_phone || '+91 87562 63490';
    const businessEmail = settings?.business_email || 'surabhaitalwar1979@gmail.com';
    const businessAddress =
      settings?.business_address || 'Medical Apparel & Healthcare Textile Division, India';

    // Header Banner
    doc.rect(42, 40, 511, 68).fill('#F8FAFA');
    doc.fillColor('#208080').fontSize(20).font('Helvetica-Bold').text(companyName, 54, 52);
    doc
      .fillColor('#647878')
      .fontSize(9)
      .font('Helvetica')
      .text(businessAddress, 54, 76, { width: 290 })
      .text(`Phone: ${businessPhone}  |  Email: ${businessEmail}`, 54, 90);

    doc
      .fillColor('#243B3B')
      .fontSize(16)
      .font('Helvetica-Bold')
      .text('QUOTATION', 370, 52, { align: 'right', width: 170 });
    doc
      .fillColor('#208080')
      .fontSize(10)
      .font('Helvetica-Bold')
      .text(quotation.quotation_number, 370, 74, { align: 'right', width: 170 });
    doc
      .fillColor('#647878')
      .fontSize(8.5)
      .font('Helvetica')
      .text(`Version ${quotation.version || 1}`, 370, 89, { align: 'right', width: 170 });

    // Customer & Quotation Meta
    let y = 124;
    doc.strokeColor('#E8EEEE').lineWidth(1).moveTo(42, y).lineTo(553, y).stroke();
    y += 12;

    doc.fillColor('#243B3B').fontSize(9.5).font('Helvetica-Bold').text('QUOTATION TO:', 42, y);
    doc.font('Helvetica').fillColor('#243B3B').text(quotation.customer_name, 42, y + 14);
    let custY = y + 27;
    if (quotation.organisation_name) {
      doc.fillColor('#647878').text(quotation.organisation_name, 42, custY);
      custY += 13;
    }
    if (quotation.contact_person && quotation.contact_person !== quotation.customer_name) {
      doc.fillColor('#647878').text(`Attn: ${quotation.contact_person}`, 42, custY);
      custY += 13;
    }
    doc.fillColor('#647878').text(`WhatsApp / Phone: ${quotation.customer_whatsapp}`, 42, custY);
    custY += 13;
    if (quotation.customer_email) {
      doc.text(`Email: ${quotation.customer_email}`, 42, custY);
      custY += 13;
    }
    if (quotation.city) {
      doc.text(`City: ${quotation.city}`, 42, custY);
      custY += 13;
    }

    const qDate = quotation.quotation_date
      ? new Date(quotation.quotation_date).toISOString().slice(0, 10)
      : new Date().toISOString().slice(0, 10);
    const vDate = quotation.valid_until
      ? new Date(quotation.valid_until).toISOString().slice(0, 10)
      : '15 Days from Date';

    doc
      .fillColor('#243B3B')
      .font('Helvetica-Bold')
      .text('Quotation Date:', 350, y)
      .font('Helvetica')
      .text(qDate, 455, y, { align: 'right', width: 98 });
    doc
      .font('Helvetica-Bold')
      .text('Valid Until:', 350, y + 15)
      .font('Helvetica')
      .text(vDate, 455, y + 15, { align: 'right', width: 98 });
    if (quotation.enquiry_reference) {
      doc
        .font('Helvetica-Bold')
        .text('Enquiry Ref:', 350, y + 30)
        .font('Helvetica')
        .text(quotation.enquiry_reference, 455, y + 30, { align: 'right', width: 98 });
    }

    // Table Header
    y = Math.max(custY + 14, y + 60);
    doc.rect(42, y, 511, 22).fill('#208080');
    doc.fillColor('#FFFFFF').fontSize(8.5).font('Helvetica-Bold');
    doc.text('#', 48, y + 7, { width: 20 });
    doc.text('Product & Variant', 70, y + 7, { width: 195 });
    doc.text('SKU', 270, y + 7, { width: 65 });
    doc.text('Qty', 340, y + 7, { width: 40, align: 'right' });
    doc.text('Unit Price', 390, y + 7, { width: 70, align: 'right' });
    doc.text('Total (INR)', 470, y + 7, { width: 76, align: 'right' });

    y += 26;
    doc.font('Helvetica').fontSize(8.5);
    items.forEach((item, idx) => {
      if (y > 700) {
        doc.addPage();
        y = 50;
      }
      const desc = item.variant_details
        ? `${item.product_name} (${item.variant_details})`
        : item.product_name;
      doc.fillColor('#243B3B').text(String(idx + 1), 48, y, { width: 20 });
      doc.text(desc, 70, y, { width: 195 });
      doc.fillColor('#647878').text(item.sku || '-', 270, y, { width: 65 });
      doc.fillColor('#243B3B').text(String(item.quantity), 340, y, { width: 40, align: 'right' });
      doc.text(Number(item.unit_price).toFixed(2), 390, y, { width: 70, align: 'right' });
      doc.text(Number(item.line_total).toFixed(2), 470, y, { width: 76, align: 'right' });

      y += 20;
      doc.strokeColor('#E8EEEE').lineWidth(0.5).moveTo(42, y - 4).lineTo(553, y - 4).stroke();
    });

    // Totals Block
    y += 10;
    const summaryRows = [
      ['Subtotal', Number(quotation.subtotal).toFixed(2)],
      ['Discount', `- ${Number(quotation.discount_amount).toFixed(2)}`],
      ['Customisation / Embroidery', Number(quotation.customisation_charges).toFixed(2)],
      ['Taxable Amount', Number(quotation.taxable_amount).toFixed(2)],
      [`GST (${Number(quotation.gst_percentage).toFixed(1)}%)`, Number(quotation.gst_amount).toFixed(2)],
      ['Delivery Charges', Number(quotation.delivery_charges).toFixed(2)],
    ];

    summaryRows.forEach(([label, val]) => {
      doc.fillColor('#647878').font('Helvetica').fontSize(8.5).text(label, 330, y, { width: 130 });
      doc.fillColor('#243B3B').text(`INR ${val}`, 465, y, { width: 85, align: 'right' });
      y += 15;
    });

    doc.rect(325, y + 2, 228, 24).fill('#E0F0F0');
    doc
      .fillColor('#208080')
      .font('Helvetica-Bold')
      .fontSize(10.5)
      .text('GRAND TOTAL', 333, y + 9, { width: 120 });
    doc.text(`INR ${Number(quotation.grand_total).toFixed(2)}`, 455, y + 9, {
      width: 90,
      align: 'right',
    });

    // Terms & Signature
    y += 42;
    if (quotation.payment_terms || quotation.delivery_timeline || quotation.notes) {
      doc.fillColor('#243B3B').font('Helvetica-Bold').fontSize(9).text('Terms & Notes', 42, y);
      y += 14;
      doc.font('Helvetica').fontSize(8.5).fillColor('#647878');
      if (quotation.payment_terms) {
        doc.text(`Payment Terms: ${quotation.payment_terms}`, 42, y, { width: 500 });
        y += 14;
      }
      if (quotation.delivery_timeline) {
        doc.text(`Delivery Timeline: ${quotation.delivery_timeline}`, 42, y, { width: 500 });
        y += 14;
      }
      if (quotation.notes) {
        doc.text(`Notes: ${quotation.notes}`, 42, y, { width: 500 });
        y += 14;
      }
    }

    y = Math.max(y + 24, 710);
    doc
      .fillColor('#243B3B')
      .font('Helvetica-Bold')
      .fontSize(9)
      .text(`For ${companyName}`, 380, y, { align: 'right', width: 170 });
    doc
      .fillColor('#647878')
      .font('Helvetica')
      .fontSize(8)
      .text('Authorised Signatory', 380, y + 28, { align: 'right', width: 170 });

    doc.end();
  });
}
