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

interface BulkDropdownOption {
  key: string;
  productId: number;
  label: string;
  size?: string;
  sleeveType?: string;
  price: number;
  isApronRange?: boolean;
}

const APRON_SLEEVE_OPTIONS = ['Half Sleeve', 'Full Sleeve'] as const;
const APRON_SIZE_RANGES: Array<{ label: string; lookupKey: string }> = [
  { label: '32–40', lookupKey: '32' },
  { label: '42–44', lookupKey: '42' },
  { label: '46–48', lookupKey: '46' },
];

export const BulkOrdersPage: React.FC = () => {
  const { lang, t } = useLanguage();
  const [products, setProducts] = useState<Product[]>([]);
  const [selectedOptionKey, setSelectedOptionKey] = useState<string>('');
  const [selectedSize, setSelectedSize] = useState<string>('');
  const [selectedColour, setSelectedColour] = useState<string>('');
  const [selectedSleeve, setSelectedSleeve] = useState<string>('');
  const [selectedFabric, setSelectedFabric] = useState<string>('');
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

  const dropdownOptions = useMemo<BulkDropdownOption[]>(() => {
    const opts: BulkDropdownOption[] = [];
    for (const p of products) {
      const displayName = translateCatalogText(p.name, lang);
      if ((p.category_slug === 'aprons' || ['HR-001', 'HR-002', 'HR-003'].includes(p.sku) || p.sku?.startsWith('HE-APR-')) && p.size_pricing) {
        for (const sleeve of APRON_SLEEVE_OPTIONS) {
          for (const range of APRON_SIZE_RANGES) {
            const unitPrice = Number(
              p.sleeve_size_pricing?.[sleeve]?.[range.lookupKey] ??
                p.size_pricing?.[range.lookupKey] ??
                p.price
            );
            opts.push({
              key: `${p.id}|${sleeve}|${range.label}`,
              productId: p.id,
              label: `${displayName} – ${sleeve} (${range.label}) — ₹${unitPrice.toLocaleString('en-IN')}`,
              size: range.label,
              sleeveType: sleeve,
              price: unitPrice,
              isApronRange: true,
            });
          }
        }
      } else {
        const unitPrice = Number(p.price);
        const detailTag = p.trim_detail ? ` – ${p.trim_detail}` : '';
        opts.push({
          key: String(p.id),
          productId: p.id,
          label: `${displayName}${detailTag} (${p.sku}) — ₹${unitPrice.toLocaleString('en-IN')}`,
          price: unitPrice,
        });
      }
    }
    return opts;
  }, [products, lang]);

  useEffect(() => {
    fetchProducts({ limit: 50 })
      .then((res) => {
        setProducts(res.products);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (dropdownOptions.length > 0 && !dropdownOptions.some((o) => o.key === selectedOptionKey)) {
      setSelectedOptionKey(dropdownOptions[0].key);
    }
  }, [dropdownOptions, selectedOptionKey]);

  const selectedOption = useMemo(
    () => dropdownOptions.find((o) => o.key === selectedOptionKey) || null,
    [dropdownOptions, selectedOptionKey]
  );

  const selectedProduct = useMemo(
    () => products.find((p) => p.id === selectedOption?.productId) || null,
    [products, selectedOption]
  );

  useEffect(() => {
    if (!selectedOption || !selectedProduct) return;
    setSelectedColour(selectedProduct.color_options?.[0] || '');
    setSelectedFabric(selectedProduct.fabric_options?.[0] || '');
    if (selectedOption.isApronRange) {
      setSelectedSize(selectedOption.size || '');
      setSelectedSleeve(selectedOption.sleeveType || '');
      return;
    }
    const firstSize =
      selectedProduct.length_options && selectedProduct.length_options.length > 0
        ? selectedProduct.length_options[0]
        : selectedProduct.size_options && selectedProduct.size_options.length > 0
          ? String(selectedProduct.size_options[0])
          : '';
    setSelectedSize(firstSize);
    setSelectedSleeve(selectedProduct.sleeve_options?.[0] || '');
  }, [selectedOption, selectedProduct]);

  const effectiveUnitPrice = useMemo(() => {
    if (selectedOption?.isApronRange) {
      return selectedOption.price;
    }
    if (!selectedProduct) return 0;
    if (selectedSize && selectedProduct.size_pricing && selectedProduct.size_pricing[selectedSize] !== undefined) {
      return Number(selectedProduct.size_pricing[selectedSize]);
    }
    return Number(selectedProduct.price || 0);
  }, [selectedOption, selectedProduct, selectedSize]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting || !selectedOption) return;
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
        items: [
          {
            productId: selectedOption.productId,
            ...(selectedSize ? { size: selectedSize } : {}),
            ...(selectedColour ? { colour: selectedColour } : {}),
            ...(selectedSleeve ? { sleeveType: selectedSleeve } : {}),
            ...(selectedFabric ? { fabricType: selectedFabric } : {}),
            quantity: qtyCheck.quantity,
          },
        ],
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
                value={selectedOptionKey}
                onChange={(e) => setSelectedOptionKey(e.target.value)}
                className="medical-input"
              >
                {dropdownOptions.map((opt) => (
                  <option key={opt.key} value={opt.key}>
                    {opt.label}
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

          {selectedProduct &&
            ((!selectedOption?.isApronRange &&
              ((selectedProduct.fabric_options && selectedProduct.fabric_options.length > 0) ||
                (selectedProduct.sleeve_options && selectedProduct.sleeve_options.length > 0) ||
                (selectedProduct.length_options && selectedProduct.length_options.length > 0) ||
                (selectedProduct.size_options && selectedProduct.size_options.length > 0))) ||
              (selectedProduct.color_options && selectedProduct.color_options.length > 0)) && (
              <div className="grid gap-4 rounded-xl border border-[#E8EEEE] bg-[#F8FAFA] p-4 sm:grid-cols-3">
                {selectedProduct.fabric_options && selectedProduct.fabric_options.length > 0 && (
                  <div>
                    <label htmlFor="bulk-fabric" className="mb-1.5 block text-xs font-semibold uppercase text-[#243B3B]">
                      Fabric / Type *
                    </label>
                    <select
                      id="bulk-fabric"
                      value={selectedFabric}
                      onChange={(e) => setSelectedFabric(e.target.value)}
                      className="medical-input"
                    >
                      {selectedProduct.fabric_options.map((fab) => (
                        <option key={fab} value={fab}>
                          {fab}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {!selectedOption?.isApronRange && selectedProduct.sleeve_options && selectedProduct.sleeve_options.length > 0 && (
                  <div>
                    <label htmlFor="bulk-sleeve" className="mb-1.5 block text-xs font-semibold uppercase text-[#243B3B]">
                      Sleeve Type *
                    </label>
                    <select
                      id="bulk-sleeve"
                      value={selectedSleeve}
                      onChange={(e) => setSelectedSleeve(e.target.value)}
                      className="medical-input"
                    >
                      {selectedProduct.sleeve_options.map((slv) => (
                        <option key={slv} value={slv}>
                          {slv}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {!selectedOption?.isApronRange && ((selectedProduct.length_options && selectedProduct.length_options.length > 0) ? (
                  <div>
                    <label htmlFor="bulk-size" className="mb-1.5 block text-xs font-semibold uppercase text-[#243B3B]">
                      {selectedProduct.option_label || 'Length'} *
                    </label>
                    <select
                      id="bulk-size"
                      value={selectedSize}
                      onChange={(e) => setSelectedSize(e.target.value)}
                      className="medical-input"
                    >
                      {selectedProduct.length_options.map((lenOpt) => {
                        const lenPrice =
                          selectedProduct.size_pricing?.[lenOpt] !== undefined
                            ? selectedProduct.size_pricing[lenOpt]
                            : selectedProduct.price;
                        return (
                          <option key={lenOpt} value={lenOpt}>
                            {lenOpt} — ₹{Number(lenPrice).toLocaleString('en-IN')}
                          </option>
                        );
                      })}
                    </select>
                  </div>
                ) : selectedProduct.size_options && selectedProduct.size_options.length > 0 && (
                  <div>
                    <label htmlFor="bulk-size" className="mb-1.5 block text-xs font-semibold uppercase text-[#243B3B]">
                      Size *
                    </label>
                    <select
                      id="bulk-size"
                      value={selectedSize}
                      onChange={(e) => setSelectedSize(e.target.value)}
                      className="medical-input"
                    >
                      {selectedProduct.size_options.map((sz) => {
                        const szStr = String(sz);
                        const szPrice =
                          selectedProduct.size_pricing?.[szStr] !== undefined
                            ? selectedProduct.size_pricing[szStr]
                            : selectedProduct.price;
                        return (
                          <option key={szStr} value={szStr}>
                            Size {szStr} — ₹{Number(szPrice).toLocaleString('en-IN')}
                          </option>
                        );
                      })}
                    </select>
                  </div>
                ))}

                {selectedProduct.color_options && selectedProduct.color_options.length > 0 && (
                  <div>
                    <label htmlFor="bulk-colour" className="mb-1.5 block text-xs font-semibold uppercase text-[#243B3B]">
                      Colour *
                    </label>
                    <select
                      id="bulk-colour"
                      value={selectedColour}
                      onChange={(e) => setSelectedColour(e.target.value)}
                      className="medical-input"
                    >
                      {selectedProduct.color_options.map((col) => (
                        <option key={col} value={col}>
                          {col}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="flex flex-col justify-center">
                  <span className="text-[11px] font-semibold uppercase text-[#647878]">Unit Price</span>
                  <span className="font-heading text-lg font-bold text-[#208080]">
                    ₹{effectiveUnitPrice.toLocaleString('en-IN')}
                  </span>
                </div>
              </div>
            )}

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

          <button type="submit" disabled={submitting || !selectedOption} className="btn-primary w-full gap-2 py-3.5 font-semibold">
            {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : t.bulk.submitBtn}
          </button>
        </form>
      </div>
    </div>
  );
};
