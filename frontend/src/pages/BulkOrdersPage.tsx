import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, ExternalLink, Loader2, MessageCircle } from 'lucide-react';
import { fetchProducts, submitEnquiry } from '../api/client';
import { SeoHead } from '../components/SeoHead';
import { useLanguage } from '../context/LanguageContext';
import { translateCatalogText } from '../i18n/translations';
import type { EnquiryResult, Product } from '../types';

export function validateBulkQuantity(rawValue: string, messages: { qtyRequired: string; qtyInteger: string; qtyPositive: string }) {
  const trimmed = rawValue.trim();
  if (!trimmed) {
    return { valid: false as const, error: messages.qtyRequired };
  }
  const num = Number(trimmed);
  if (!Number.isFinite(num) || !Number.isInteger(num)) {
    return { valid: false as const, error: messages.qtyInteger };
  }
  if (num < 20) {
    return { valid: false as const, error: messages.qtyPositive };
  }
  return { valid: true as const, quantity: num };
}

export const BulkOrdersPage: React.FC = () => {
  const { lang, t } = useLanguage();
  const [products, setProducts] = useState<Product[]>([]);
  const [selectedProductId, setSelectedProductId] = useState<number>(0);
  const [quantityInput, setQuantityInput] = useState<string>('50');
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
      setError(t.bulk.orgRequired);
      return;
    }

    const qtyCheck = validateBulkQuantity(quantityInput, t.bulk);
    if (!qtyCheck.valid) {
      setError(qtyCheck.error);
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
        items: [{ productId: selectedProductId, quantity: qtyCheck.quantity }],
      });
      setResult(res);
    } catch (err: any) {
      setError(err?.response?.data?.message || t.bulk.unableSubmit);
    } finally {
      setSubmitting(false);
    }
  };

  if (result) {
    return (
      <div className="bg-[#F8FAFA]/35 py-14">
        <div className="mx-auto max-w-2xl px-4">
          <div className="medical-card p-8 text-center">
            <CheckCircle2 className="mx-auto mb-3 h-12 w-12 text-[#208080]" />
            <h1 className="mb-2 font-heading text-2xl font-bold text-[#243B3B]">{t.bulk.successTitle}</h1>
            <p className="mb-4 text-sm text-[#647878]">
              {t.bulk.reference}: <strong className="font-mono text-[#208080]">{result.enquiry.referenceCode}</strong>
            </p>
            <p className="mb-5 text-xs text-[#647878]">{t.checkout.whatsappHint}</p>
            <a
              href={result.whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-primary inline-flex gap-2"
            >
              <MessageCircle className="h-4 w-4" />
              {t.checkout.continueWhatsapp}
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#F8FAFA]/35 py-12">
      <SeoHead
        title="Bulk Orders & Wholesale Medical Aprons | Hardik Enterprises"
        description="Request wholesale quotations for medical aprons, OT scrub suits, and hospital bedsheets for hospitals, clinics, and institutions."
        canonicalPath="/bulk-orders"
      />
      <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
        <h1 className="mb-2 font-heading text-3xl font-bold text-[#243B3B]">{t.bulk.title}</h1>
        <p className="mb-8 text-sm text-[#647878]">{t.bulk.subtitle}</p>

        <form onSubmit={handleSubmit} className="medical-card space-y-5 p-6 sm:p-8" noValidate>
          {error && (
            <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-700">
              {error}
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="bulk-contact-person" className="mb-1.5 block text-xs font-semibold uppercase text-[#243B3B]">
                {t.bulk.contactPerson}
              </label>
              <input id="bulk-contact-person" type="text" required value={name} onChange={(e) => setName(e.target.value)} className="medical-input" />
            </div>
            <div>
              <label htmlFor="bulk-org-name" className="mb-1.5 block text-xs font-semibold uppercase text-[#243B3B]">
                {t.bulk.orgName}
              </label>
              <input id="bulk-org-name" type="text" required value={businessName} onChange={(e) => setBusinessName(e.target.value)} className="medical-input" />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="bulk-phone" className="mb-1.5 block text-xs font-semibold uppercase text-[#243B3B]">{t.bulk.phone}</label>
              <input id="bulk-phone" type="tel" required value={phone} onChange={(e) => setPhone(e.target.value)} className="medical-input" />
            </div>
            <div>
              <label htmlFor="bulk-email" className="mb-1.5 block text-xs font-semibold uppercase text-[#243B3B]">{t.bulk.email}</label>
              <input id="bulk-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="medical-input" />
            </div>
            <div>
              <label htmlFor="bulk-city" className="mb-1.5 block text-xs font-semibold uppercase text-[#243B3B]">{t.bulk.city}</label>
              <input id="bulk-city" type="text" value={city} onChange={(e) => setCity(e.target.value)} className="medical-input" />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label htmlFor="bulk-product" className="mb-1.5 block text-xs font-semibold uppercase text-[#243B3B]">
                {t.bulk.primaryProduct}
              </label>
              <select
                id="bulk-product"
                value={selectedProductId}
                onChange={(e) => setSelectedProductId(Number(e.target.value))}
                className="medical-input"
              >
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {translateCatalogText(p.name, lang)} ({p.sku}) — ₹{Number(p.price).toLocaleString('en-IN')}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="bulk-quantity" className="mb-1.5 block text-xs font-semibold uppercase text-[#243B3B]">
                {t.bulk.estimatedQty}
              </label>
              <input
                id="bulk-quantity"
                type="number"
                min={20}
                step={1}
                value={quantityInput}
                onChange={(e) => {
                  const val = e.target.value;
                  setQuantityInput(val);
                  const check = validateBulkQuantity(val, t.bulk);
                  if (!check.valid) {
                    setError(check.error);
                  } else if (
                    error === t.bulk.qtyPositive ||
                    error === t.bulk.qtyRequired ||
                    error === t.bulk.qtyInteger
                  ) {
                    setError(null);
                  }
                }}
                className="medical-input"
              />
            </div>
          </div>

          <div>
            <label htmlFor="bulk-customisation" className="mb-1.5 block text-xs font-semibold uppercase text-[#243B3B]">
              {t.bulk.customisation}
            </label>
            <textarea
              id="bulk-customisation"
              rows={4}
              value={customerMessage}
              onChange={(e) => setCustomerMessage(e.target.value)}
              placeholder={t.bulk.customPlaceholder}
              className="medical-input"
            />
          </div>

          <button type="submit" disabled={submitting || !selectedProductId} className="btn-primary w-full gap-2 py-3.5 font-semibold">
            {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : t.bulk.submitBtn}
          </button>
        </form>
      </div>
    </div>
  );
};
