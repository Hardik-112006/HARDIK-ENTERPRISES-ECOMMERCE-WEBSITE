import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, ExternalLink, Loader2, MessageCircle } from 'lucide-react';
import { fetchProducts, submitEnquiry } from '../api/client';
import type { EnquiryResult, Product } from '../types';

export const BulkOrdersPage: React.FC = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [selectedProductId, setSelectedProductId] = useState<number>(0);
  const [quantity, setQuantity] = useState<number>(50);
  const [name, setName] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [city, setCity] = useState('');
  const [customerMessage, setCustomerMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<EnquiryResult | null>(null);

  const idempotencyKey = useMemo(() => {
    if (typeof crypto !== 'undefined' && crypto.randomUUID) {
      return crypto.randomUUID();
    }
    return `he-bulk-${Date.now()}`;
  }, []);

  useEffect(() => {
    fetchProducts({ limit: 50 })
      .then((res) => {
        setProducts(res.products);
        if (res.products.length > 0) {
          setSelectedProductId(res.products[0].id);
        }
      })
      .catch(() => {});
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting || !selectedProductId) return;
    setError(null);

    if (!businessName.trim()) {
      setError('Hospital or organisation name is required for bulk enquiries.');
      return;
    }

    try {
      setSubmitting(true);
      const res = await submitEnquiry({
        name: name.trim(),
        businessName: businessName.trim(),
        phone: phone.trim(),
        email: email.trim(),
        city: city.trim(),
        customerMessage: customerMessage.trim(),
        enquiryType: 'bulk',
        idempotencyKey,
        items: [{ productId: selectedProductId, variantId: 0, quantity }],
      });
      setResult(res);
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Unable to submit bulk enquiry.');
    } finally {
      setSubmitting(false);
    }
  };

  if (result) {
    return (
      <div className="bg-[#F8FAFA] py-14">
        <div className="mx-auto max-w-2xl px-4">
          <div className="medical-card p-8 text-center">
            <CheckCircle2 className="mx-auto mb-3 h-12 w-12 text-[#208080]" />
            <h1 className="mb-2 font-heading text-2xl font-bold text-[#243B3B]">
              Bulk Enquiry Received
            </h1>
            <p className="mb-4 text-sm text-[#647878]">
              Reference: <strong className="font-mono text-[#208080]">{result.enquiry.referenceCode}</strong>
            </p>
            <a
              href={result.whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-primary inline-flex gap-2"
            >
              <MessageCircle className="h-4 w-4" />
              Continue on WhatsApp
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#F8FAFA] py-12">
      <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
        <h1 className="mb-2 font-heading text-3xl font-bold text-[#243B3B]">
          Bulk Orders &amp; Institutional Quotations
        </h1>
        <p className="mb-8 text-sm text-[#647878]">
          Request a tailored quotation for hospitals, nursing homes, clinics, and distributors.
        </p>

        <form onSubmit={handleSubmit} className="medical-card space-y-5 p-6 sm:p-8">
          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-700">
              {error}
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase text-[#243B3B]">
                Contact Person *
              </label>
              <input type="text" required value={name} onChange={(e) => setName(e.target.value)} className="medical-input" />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase text-[#243B3B]">
                Hospital / Organisation Name *
              </label>
              <input type="text" required value={businessName} onChange={(e) => setBusinessName(e.target.value)} className="medical-input" />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase text-[#243B3B]">
                Phone *
              </label>
              <input type="tel" required value={phone} onChange={(e) => setPhone(e.target.value)} className="medical-input" />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase text-[#243B3B]">
                Email
              </label>
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="medical-input" />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase text-[#243B3B]">
                City
              </label>
              <input type="text" value={city} onChange={(e) => setCity(e.target.value)} className="medical-input" />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs font-semibold uppercase text-[#243B3B]">
                Primary Product *
              </label>
              <select
                value={selectedProductId}
                onChange={(e) => setSelectedProductId(Number(e.target.value))}
                className="medical-input"
              >
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.sku}) — ₹{Number(p.price).toLocaleString('en-IN')}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase text-[#243B3B]">
                Estimated Quantity *
              </label>
              <input
                type="number"
                min={1}
                required
                value={quantity}
                onChange={(e) => setQuantity(Math.max(1, Number(e.target.value) || 1))}
                className="medical-input"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase text-[#243B3B]">
              Customisation / Logo Embroidery / Size Breakdown
            </label>
            <textarea
              rows={4}
              value={customerMessage}
              onChange={(e) => setCustomerMessage(e.target.value)}
              placeholder="Share required sizes, colours, logo printing/embroidery, and delivery schedule..."
              className="medical-input"
            />
          </div>

          <button type="submit" disabled={submitting || !selectedProductId} className="btn-primary w-full gap-2 py-3.5 font-semibold">
            {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Submit Bulk Quote Request'}
          </button>
        </form>
      </div>
    </div>
  );
};
