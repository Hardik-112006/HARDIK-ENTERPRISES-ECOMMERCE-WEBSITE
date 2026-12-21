import React, { useMemo, useState } from 'react';
import { Download, Loader2, Mail, MessageCircle, Plus, Trash2, X } from 'lucide-react';
import {
  adminCreateQuotation,
  adminSendQuotationEmail,
  adminSendQuotationWhatsApp,
  getQuotationPdfUrl,
} from '../../api/adminClient';
import type { Product } from '../../types';

interface QuotationLineItem {
  productId: number | null;
  productName: string;
  sku: string;
  variantDetails: string;
  quantity: number;
  unitPrice: number;
}

interface QuotationModalProps {
  enquiry: any;
  products: Product[];
  existingQuotation?: any;
  onClose: () => void;
  onSaved: () => Promise<void>;
}

export const QuotationModal: React.FC<QuotationModalProps> = ({
  enquiry,
  products,
  existingQuotation,
  onClose,
  onSaved,
}) => {
  const [quotationDate, setQuotationDate] = useState(
    existingQuotation?.quotation_date
      ? String(existingQuotation.quotation_date).slice(0, 10)
      : new Date().toISOString().slice(0, 10)
  );
  const [validUntil, setValidUntil] = useState(
    existingQuotation?.valid_until
      ? String(existingQuotation.valid_until).slice(0, 10)
      : new Date(Date.now() + 15 * 86400000).toISOString().slice(0, 10)
  );

  const [customerName, setCustomerName] = useState(
    existingQuotation?.customer_name || enquiry.customer_name || ''
  );
  const [contactPerson, setContactPerson] = useState(
    existingQuotation?.contact_person || enquiry.customer_name || ''
  );
  const [customerWhatsapp, setCustomerWhatsapp] = useState(
    existingQuotation?.customer_whatsapp || enquiry.phone || ''
  );
  const [customerEmail, setCustomerEmail] = useState(
    existingQuotation?.customer_email || enquiry.email || ''
  );
  const [organisationName, setOrganisationName] = useState(
    existingQuotation?.organisation_name || enquiry.business_name || ''
  );
  const [city, setCity] = useState(existingQuotation?.city || enquiry.city || '');

  const [items, setItems] = useState<QuotationLineItem[]>(() => {
    if (existingQuotation?.items?.length) {
      return existingQuotation.items.map((i: any) => ({
        productId: i.product_id || null,
        productName: i.product_name,
        sku: i.sku || '',
        variantDetails: i.variant_details || 'Standard',
        quantity: Number(i.quantity),
        unitPrice: Number(i.unit_price),
      }));
    }
    return (enquiry.items || []).map((i: any) => ({
      productId: i.product_id || null,
      productName: i.product_name_snapshot,
      sku: i.sku_snapshot || '',
      variantDetails: i.variant_snapshot || 'Standard',
      quantity: Number(i.quantity),
      unitPrice: Number(i.unit_price_snapshot),
    }));
  });

  const [discountAmount, setDiscountAmount] = useState(Number(existingQuotation?.discount_amount || 0));
  const [gstPercentage, setGstPercentage] = useState(Number(existingQuotation?.gst_percentage ?? 5));
  const [deliveryCharges, setDeliveryCharges] = useState(Number(existingQuotation?.delivery_charges || 0));
  const [customisationCharges, setCustomisationCharges] = useState(
    Number(existingQuotation?.customisation_charges || 0)
  );
  const [paymentTerms, setPaymentTerms] = useState(
    existingQuotation?.payment_terms || '50% advance, balance prior to dispatch'
  );
  const [deliveryTimeline, setDeliveryTimeline] = useState(
    existingQuotation?.delivery_timeline || '7-10 working days from order confirmation'
  );
  const [notes, setNotes] = useState(existingQuotation?.notes || '');

  const [savedQuotation, setSavedQuotation] = useState<any>(existingQuotation || null);
  const [saving, setSaving] = useState(false);
  const [sendingWa, setSendingWa] = useState(false);
  const [sendingEmail, setSendingEmail] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const calc = useMemo(() => {
    const subtotal = items.reduce((s, i) => s + Number(i.quantity || 0) * Number(i.unitPrice || 0), 0);
    const taxable = Math.max(0, subtotal - discountAmount + customisationCharges);
    const gstAmount = Math.round(((taxable * gstPercentage) / 100) * 100) / 100;
    const grandTotal = Math.round((taxable + gstAmount + deliveryCharges) * 100) / 100;
    return { subtotal, taxable, gstAmount, grandTotal };
  }, [items, discountAmount, gstPercentage, deliveryCharges, customisationCharges]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    if (items.length === 0) {
      setFeedback({ type: 'error', text: 'Add at least one product item.' });
      return;
    }
    try {
      setSaving(true);
      const res = await adminCreateQuotation(enquiry.id, {
        quotationDate,
        validUntil,
        customerName,
        contactPerson,
        customerWhatsapp,
        customerEmail,
        organisationName,
        city,
        discountAmount,
        gstPercentage,
        deliveryCharges,
        customisationCharges,
        paymentTerms,
        deliveryTimeline,
        notes,
        items,
      });
      setSavedQuotation({ ...res.quotation, items: res.items });
      setFeedback({
        type: 'success',
        text: `Quotation ${res.quotation.quotation_number} created (PDF ready).`,
      });
      await onSaved();
    } catch (err: any) {
      setFeedback({
        type: 'error',
        text: err?.response?.data?.message || 'Failed to save quotation.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleSendWhatsApp = async () => {
    if (!savedQuotation?.id) return;
    setFeedback(null);
    try {
      setSendingWa(true);
      const res = await adminSendQuotationWhatsApp(savedQuotation.id);
      setFeedback({ type: 'success', text: res.message || 'Quotation PDF sent via WhatsApp.' });
      await onSaved();
    } catch (err: any) {
      setFeedback({
        type: 'error',
        text: err?.response?.data?.message || 'WhatsApp sending failed.',
      });
    } finally {
      setSendingWa(false);
    }
  };

  const handleSendEmail = async () => {
    if (!savedQuotation?.id) return;
    setFeedback(null);
    try {
      setSendingEmail(true);
      const res = await adminSendQuotationEmail(savedQuotation.id);
      setFeedback({ type: 'success', text: res.message || 'Quotation PDF sent via Email.' });
      await onSaved();
    } catch (err: any) {
      setFeedback({
        type: 'error',
        text: err?.response?.data?.message || 'Email sending failed.',
      });
    } finally {
      setSendingEmail(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/40 p-4 py-8">
      <div className="medical-card w-full max-w-4xl p-6 sm:p-8">
        <div className="mb-5 flex items-center justify-between border-b border-[#E8EEEE] pb-4">
          <div>
            <h2 className="font-heading text-xl font-bold text-[#243B3B]">
              {savedQuotation ? `Quotation ${savedQuotation.quotation_number}` : `Create Quotation for ${enquiry.reference_code}`}
            </h2>
            <p className="text-xs text-[#647878]">
              Recipient WhatsApp &amp; Email are auto-filled from customer enquiry {enquiry.reference_code}.
            </p>
          </div>
          <button type="button" onClick={onClose} className="rounded-lg p-1.5 text-[#647878] hover:bg-[#F8FAFA]">
            <X className="h-5 w-5" />
          </button>
        </div>

        {feedback && (
          <div
            role="alert"
            className={`mb-5 rounded-xl border p-3.5 text-xs font-medium ${
              feedback.type === 'success'
                ? 'border-[#30B0C0]/40 bg-[#E0F0F0] text-[#208080]'
                : 'border-red-200 bg-red-50 text-red-700'
            }`}
          >
            {feedback.text}
          </div>
        )}

        <form onSubmit={handleSave} className="space-y-6">
          {/* Customer Details */}
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#243B3B]">Customer Name *</label>
              <input type="text" required value={customerName} onChange={(e) => setCustomerName(e.target.value)} className="medical-input py-2 text-xs" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#243B3B]">Contact Person</label>
              <input type="text" value={contactPerson} onChange={(e) => setContactPerson(e.target.value)} className="medical-input py-2 text-xs" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#243B3B]">Customer WhatsApp *</label>
              <input type="text" required value={customerWhatsapp} onChange={(e) => setCustomerWhatsapp(e.target.value)} className="medical-input py-2 text-xs" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#243B3B]">Customer Email</label>
              <input type="email" value={customerEmail} onChange={(e) => setCustomerEmail(e.target.value)} className="medical-input py-2 text-xs" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#243B3B]">Organisation / Hospital</label>
              <input type="text" value={organisationName} onChange={(e) => setOrganisationName(e.target.value)} className="medical-input py-2 text-xs" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#243B3B]">City</label>
              <input type="text" value={city} onChange={(e) => setCity(e.target.value)} className="medical-input py-2 text-xs" />
            </div>
          </div>

          {/* Dates */}
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#243B3B]">Quotation Date</label>
              <input type="date" value={quotationDate} onChange={(e) => setQuotationDate(e.target.value)} className="medical-input py-2 text-xs" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#243B3B]">Valid Until</label>
              <input type="date" value={validUntil} onChange={(e) => setValidUntil(e.target.value)} className="medical-input py-2 text-xs" />
            </div>
          </div>

          {/* Line Items */}
          <div>
            <div className="mb-2 flex items-center justify-between">
              <h3 className="font-heading text-sm font-semibold text-[#243B3B]">Quotation Products</h3>
              <button
                type="button"
                onClick={() => {
                  const first = products[0];
                  setItems([
                    ...items,
                    {
                      productId: first?.id || null,
                      productName: first?.name || 'Custom Item',
                      sku: first?.sku || '',
                      variantDetails: 'Standard',
                      quantity: 1,
                      unitPrice: Number(first?.price || 0),
                    },
                  ]);
                }}
                className="btn-secondary gap-1 px-3 py-1.5 text-xs"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Product
              </button>
            </div>
            <div className="space-y-2">
              {items.map((item, idx) => (
                <div key={idx} className="grid items-center gap-2 rounded-xl border border-[#E8EEEE] bg-[#F8FAFA] p-3 sm:grid-cols-12">
                  <div className="sm:col-span-4">
                    <select
                      value={item.productId || ''}
                      onChange={(e) => {
                        const prod = products.find((p) => p.id === Number(e.target.value));
                        const next = [...items];
                        if (prod) {
                          next[idx] = {
                            ...next[idx],
                            productId: prod.id,
                            productName: prod.name,
                            sku: prod.sku,
                            unitPrice: Number(prod.price),
                          };
                          setItems(next);
                        }
                      }}
                      className="medical-input py-1.5 text-xs"
                    >
                      <option value="">{item.productName}</option>
                      {products.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} ({p.sku})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="sm:col-span-3">
                    <input
                      type="text"
                      placeholder="Variant (Size / Colour)"
                      value={item.variantDetails}
                      onChange={(e) => {
                        const next = [...items];
                        next[idx] = { ...next[idx], variantDetails: e.target.value };
                        setItems(next);
                      }}
                      className="medical-input py-1.5 text-xs"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <input
                      type="number"
                      min={1}
                      value={item.quantity}
                      onChange={(e) => {
                        const next = [...items];
                        next[idx] = { ...next[idx], quantity: Math.max(1, Number(e.target.value) || 1) };
                        setItems(next);
                      }}
                      className="medical-input py-1.5 text-xs"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <input
                      type="number"
                      min={0}
                      step="0.01"
                      value={item.unitPrice}
                      onChange={(e) => {
                        const next = [...items];
                        next[idx] = { ...next[idx], unitPrice: Math.max(0, Number(e.target.value) || 0) };
                        setItems(next);
                      }}
                      className="medical-input py-1.5 text-xs"
                    />
                  </div>
                  <div className="flex justify-end sm:col-span-1">
                    <button
                      type="button"
                      onClick={() => setItems(items.filter((_, i) => i !== idx))}
                      className="rounded-lg p-1.5 text-red-500 hover:bg-red-50"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Charges & Totals */}
          <div className="grid gap-6 md:grid-cols-2">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#243B3B]">Discount (₹)</label>
                <input type="number" min={0} step="0.01" value={discountAmount} onChange={(e) => setDiscountAmount(Math.max(0, Number(e.target.value) || 0))} className="medical-input py-2 text-xs" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#243B3B]">GST (%)</label>
                <input type="number" min={0} max={100} step="0.1" value={gstPercentage} onChange={(e) => setGstPercentage(Math.max(0, Number(e.target.value) || 0))} className="medical-input py-2 text-xs" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#243B3B]">Delivery Charges (₹)</label>
                <input type="number" min={0} step="0.01" value={deliveryCharges} onChange={(e) => setDeliveryCharges(Math.max(0, Number(e.target.value) || 0))} className="medical-input py-2 text-xs" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#243B3B]">Customisation (₹)</label>
                <input type="number" min={0} step="0.01" value={customisationCharges} onChange={(e) => setCustomisationCharges(Math.max(0, Number(e.target.value) || 0))} className="medical-input py-2 text-xs" />
              </div>
            </div>

            <div className="rounded-xl border border-[#E8EEEE] bg-[#F8FAFA] p-4 text-xs space-y-1.5">
              <div className="flex justify-between"><span>Subtotal</span><span>₹{calc.subtotal.toFixed(2)}</span></div>
              <div className="flex justify-between"><span>Taxable Amount</span><span>₹{calc.taxable.toFixed(2)}</span></div>
              <div className="flex justify-between"><span>GST ({gstPercentage}%)</span><span>₹{calc.gstAmount.toFixed(2)}</span></div>
              <div className="flex justify-between"><span>Delivery</span><span>₹{deliveryCharges.toFixed(2)}</span></div>
              <div className="flex justify-between border-t border-[#E8EEEE] pt-2 font-heading text-sm font-bold text-[#208080]">
                <span>Final Grand Total</span>
                <span>₹{calc.grandTotal.toFixed(2)}</span>
              </div>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <input type="text" placeholder="Payment Terms" value={paymentTerms} onChange={(e) => setPaymentTerms(e.target.value)} className="medical-input py-2 text-xs" />
            <input type="text" placeholder="Delivery Timeline" value={deliveryTimeline} onChange={(e) => setDeliveryTimeline(e.target.value)} className="medical-input py-2 text-xs" />
            <input type="text" placeholder="Additional Notes" value={notes} onChange={(e) => setNotes(e.target.value)} className="medical-input py-2 text-xs" />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E8EEEE] pt-4">
            <button type="submit" disabled={saving} className="btn-primary gap-2 text-xs font-semibold">
              {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              {savedQuotation ? 'Save Revised Quotation Version' : 'Generate & Save Quotation'}
            </button>

            {savedQuotation?.id && (
              <div className="flex flex-wrap gap-2">
                <a
                  href={getQuotationPdfUrl(savedQuotation.id)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-secondary gap-1.5 px-3.5 py-2 text-xs"
                >
                  <Download className="h-3.5 w-3.5" />
                  Download PDF
                </a>
                <button
                  type="button"
                  disabled={sendingWa}
                  onClick={handleSendWhatsApp}
                  className="btn-primary gap-1.5 px-3.5 py-2 text-xs"
                >
                  {sendingWa ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <MessageCircle className="h-3.5 w-3.5" />}
                  Send Quotation on WhatsApp
                </button>
                <button
                  type="button"
                  disabled={sendingEmail}
                  onClick={handleSendEmail}
                  className="btn-secondary gap-1.5 px-3.5 py-2 text-xs"
                >
                  {sendingEmail ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Mail className="h-3.5 w-3.5" />}
                  Send Quotation via Email
                </button>
              </div>
            )}
          </div>
        </form>
      </div>
    </div>
  );
};
