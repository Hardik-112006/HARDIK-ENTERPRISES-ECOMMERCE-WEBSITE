import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, ExternalLink, Loader2, MessageCircle, ShieldCheck } from 'lucide-react';
import { getGuestSessionId, submitEnquiry } from '../api/client';
import { SeoHead } from '../components/SeoHead';
import { useCart } from '../context/CartContext';
import { useLanguage } from '../context/LanguageContext';
import { translateCatalogText } from '../i18n/translations';
import type { EnquiryResult } from '../types';

export const CheckoutPage: React.FC = () => {
  const { items, totalItems, subtotal, clearCart } = useCart();
  const { lang, t } = useLanguage();

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [businessName, setBusinessName] = useState('');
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
    return `he-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  }, [items.length]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting || items.length === 0) return;

    setError(null);
    if (name.trim().length < 2) {
      setError(t.checkout.nameError);
      return;
    }
    if (!/^[+\d\s()-]{7,30}$/.test(phone.trim())) {
      setError(t.checkout.phoneError);
      return;
    }

    try {
      setSubmitting(true);
      const response = await submitEnquiry({
        name: name.trim(),
        phone: phone.trim(),
        businessName: businessName.trim(),
        email: email.trim(),
        city: city.trim(),
        customerMessage: customerMessage.trim(),
        enquiryType: 'standard',
        sessionId: getGuestSessionId(),
        idempotencyKey,
        items: items.map((item) => ({
          productId: item.productId,
          variantId: item.variantId,
          size: item.size,
          colour: item.colour,
          sleeveType: item.sleeveType,
          fabricType: item.fabricType,
          quantity: item.quantity,
        })),
      });

      setResult(response);
      clearCart();
      if (response.whatsappUrl) {
        window.open(response.whatsappUrl, '_blank', 'noopener,noreferrer');
      }
    } catch (err: any) {
      setError(err?.response?.data?.message || t.checkout.submitError);
    } finally {
      setSubmitting(false);
    }
  };

  if (result) {
    return (
      <div className="bg-[#F8FAFA]/35 py-14">
        <div className="mx-auto max-w-2xl px-4">
          <div className="medical-card p-8 text-center sm:p-10">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-[#E0F0F0] text-[#208080]">
              <CheckCircle2 className="h-8 w-8" />
            </div>
            <h1 className="mb-2 font-heading text-2xl font-bold text-[#243B3B] sm:text-3xl">
              {t.checkout.successTitle}
            </h1>
            <p className="mb-6 text-sm text-[#647878]">{t.checkout.successSubtitle}</p>

            <div className="mb-4 rounded-2xl border border-[#E8EEEE] bg-[#F8FAFA] p-5 text-left text-sm">
              <div className="flex justify-between py-1.5">
                <span className="text-[#647878]">{t.checkout.referenceLabel}</span>
                <span className="font-mono font-bold text-[#208080]">{result.enquiry.referenceCode}</span>
              </div>
              <div className="flex justify-between py-1.5">
                <span className="text-[#647878]">{t.cart.totalPieces}</span>
                <span className="font-semibold text-[#243B3B]">{result.enquiry.totalQuantity}</span>
              </div>
              <div className="flex justify-between py-1.5">
                <span className="text-[#647878]">{t.checkout.serverSubtotalLabel}</span>
                <span className="font-heading font-bold text-[#243B3B]">
                  ₹{Number(result.enquiry.subtotal).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                </span>
              </div>
              <div className="flex justify-between py-1.5">
                <span className="text-[#647878]">{t.checkout.notificationLabel}</span>
                <span className="text-xs font-medium text-[#208080]">
                  {result.emailNotification.sent ? t.checkout.emailSent : t.checkout.emailQueued}
                </span>
              </div>
            </div>

            <p className="mb-5 text-xs text-[#647878]">{t.checkout.whatsappHint}</p>

            <div className="flex flex-col gap-3 sm:flex-row sm:justify-center">
              <a
                href={result.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-primary gap-2 px-6 py-3 font-semibold"
              >
                <MessageCircle className="h-4 w-4" />
                {t.checkout.continueWhatsapp}
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
              <Link to="/shop" className="btn-secondary px-6 py-3 font-semibold">
                {t.checkout.browseMore}
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="bg-[#F8FAFA]/35 py-16">
        <div className="mx-auto max-w-xl px-4 text-center">
          <div className="medical-card p-10">
            <h1 className="mb-2 font-heading text-2xl font-bold text-[#243B3B]">{t.checkout.noItemsTitle}</h1>
            <p className="mb-6 text-sm text-[#647878]">{t.checkout.noItemsDesc}</p>
            <Link to="/shop" className="btn-primary">
              {t.checkout.goToShop}
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#F8FAFA]/35 py-10">
      <SeoHead title="Checkout | Hardik Enterprises" description="Submit your medical apparel order request." noindex />
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Link to="/cart" className="mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-[#208080] hover:underline">
          <ArrowLeft className="h-4 w-4" />
          {t.checkout.backToCart}
        </Link>

        <h1 className="mb-2 font-heading text-3xl font-bold text-[#243B3B]">{t.checkout.title}</h1>
        <p className="mb-8 text-sm text-[#647878]">{t.checkout.subtitle}</p>

        <div className="grid gap-8 lg:grid-cols-12">
          <form onSubmit={handleSubmit} className="medical-card space-y-5 p-6 sm:p-8 lg:col-span-7">
            <h2 className="font-heading text-xl font-semibold text-[#243B3B]">{t.checkout.formTitle}</h2>

            {error && (
              <div className="rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-700">
                {error}
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase text-[#243B3B]">
                  {t.checkout.fullName}
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={t.checkout.namePlaceholder}
                  className="medical-input"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase text-[#243B3B]">
                  {t.checkout.phoneLabel}
                </label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder={t.checkout.phonePlaceholder}
                  className="medical-input"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase text-[#243B3B]">
                  {t.checkout.businessLabel}
                </label>
                <input
                  type="text"
                  value={businessName}
                  onChange={(e) => setBusinessName(e.target.value)}
                  placeholder={t.checkout.businessPlaceholder}
                  className="medical-input"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase text-[#243B3B]">
                  {t.checkout.emailLabel}
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={t.checkout.emailPlaceholder}
                  className="medical-input"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase text-[#243B3B]">
                {t.checkout.cityLabel}
              </label>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder={t.checkout.cityPlaceholder}
                className="medical-input"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase text-[#243B3B]">
                {t.checkout.notesLabel}
              </label>
              <textarea
                rows={3}
                value={customerMessage}
                onChange={(e) => setCustomerMessage(e.target.value)}
                placeholder={t.checkout.notesPlaceholder}
                className="medical-input"
              />
            </div>

            <div className="flex items-center gap-2 text-xs text-[#647878]">
              <ShieldCheck className="h-4 w-4 text-[#30B0C0]" />
              <span>{t.checkout.serverNote}</span>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="btn-primary w-full gap-2 py-3.5 text-sm font-semibold"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  {t.checkout.submittingBtn}
                </>
              ) : (
                t.checkout.submitBtn
              )}
            </button>
          </form>

          <aside className="lg:col-span-5">
            <div className="medical-card p-6">
              <h2 className="mb-4 font-heading text-lg font-semibold text-[#243B3B]">
                {t.checkout.summaryTitle} ({totalItems} {totalItems === 1 ? t.common.piece : t.common.pieces})
              </h2>
              <div className="divide-y divide-[#E8EEEE]">
                {items.map((item) => (
                  <div key={`${item.productId}-${item.variantId}-${item.sleeveType || ''}`} className="flex items-center justify-between gap-3 py-3 text-sm">
                    <div className="flex items-center gap-3">
                      {item.imageUrl && (
                        <img
                          src={item.imageUrl}
                          alt={translateCatalogText(item.name, lang)}
                          className="h-12 w-12 shrink-0 rounded-lg border border-[#E8EEEE] bg-white object-contain p-0.5"
                        />
                      )}
                      <div>
                        <p className="font-medium text-[#243B3B]">{translateCatalogText(item.name, lang)}</p>
                        <p className="text-xs text-[#647878]">
                          {item.size} / {item.colour}{item.sleeveType ? ` / ${item.sleeveType}` : ''}{item.fabricType ? ` / ${item.fabricType}` : ''} &times; {item.quantity}
                        </p>
                      </div>
                    </div>
                    <p className="shrink-0 font-semibold text-[#243B3B]">
                      ₹{(item.unitPrice * item.quantity).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </p>
                  </div>
                ))}
              </div>
              <div className="mt-4 border-t border-[#E8EEEE] pt-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-[#647878]">{t.cart.estimatedSubtotal}</span>
                  <span className="font-heading text-xl font-bold text-[#208080]">
                    ₹{subtotal.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                  </span>
                </div>
                <p className="mt-1 text-xs text-[#647878]">{t.product.exclApplicableGst}</p>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
};
