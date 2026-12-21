import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, ExternalLink, Loader2, MessageCircle, ShieldCheck } from 'lucide-react';
import { submitEnquiry } from '../api/client';
import { useCart } from '../context/CartContext';
import type { EnquiryResult } from '../types';

export const CheckoutPage: React.FC = () => {
  const { items, totalItems, subtotal, clearCart } = useCart();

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
      setError('Please enter your full name.');
      return;
    }
    if (!/^[+\d\s()-]{7,30}$/.test(phone.trim())) {
      setError('Please enter a valid phone number.');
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
        idempotencyKey,
        items: items.map((item) => ({
          productId: item.productId,
          variantId: item.variantId,
          quantity: item.quantity,
        })),
      });

      setResult(response);
      clearCart();
      if (response.whatsappUrl) {
        window.open(response.whatsappUrl, '_blank', 'noopener,noreferrer');
      }
    } catch (err: any) {
      const msg =
        err?.response?.data?.message ||
        'Could not submit your enquiry. Please check your details and try again.';
      setError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  if (result) {
    return (
      <div className="bg-[#F8FAFA] py-14">
        <div className="mx-auto max-w-2xl px-4">
          <div className="medical-card p-8 text-center sm:p-10">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-[#E0F0F0] text-[#208080]">
              <CheckCircle2 className="h-8 w-8" />
            </div>
            <h1 className="mb-2 font-heading text-2xl font-bold text-[#243B3B] sm:text-3xl">
              Enquiry Submitted Successfully
            </h1>
            <p className="mb-6 text-sm text-[#647878]">
              Thank you! Your enquiry has been saved with Hardik Enterprises.
            </p>

            <div className="mb-6 rounded-2xl border border-[#E8EEEE] bg-[#F8FAFA] p-5 text-left text-sm">
              <div className="flex justify-between py-1.5">
                <span className="text-[#647878]">Enquiry Reference</span>
                <span className="font-mono font-bold text-[#208080]">
                  {result.enquiry.referenceCode}
                </span>
              </div>
              <div className="flex justify-between py-1.5">
                <span className="text-[#647878]">Total Pieces</span>
                <span className="font-semibold text-[#243B3B]">{result.enquiry.totalQuantity}</span>
              </div>
              <div className="flex justify-between py-1.5">
                <span className="text-[#647878]">Server-Verified Subtotal</span>
                <span className="font-heading font-bold text-[#243B3B]">
                  ₹{Number(result.enquiry.subtotal).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                </span>
              </div>
              <div className="flex justify-between py-1.5">
                <span className="text-[#647878]">Notification Status</span>
                <span className="text-xs font-medium text-[#208080]">
                  {result.emailNotification.sent
                    ? 'Business email sent'
                    : 'Saved in system (email queued/logged)'}
                </span>
              </div>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:justify-center">
              <a
                href={result.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-primary gap-2 px-6 py-3 font-semibold"
              >
                <MessageCircle className="h-4 w-4" />
                Continue on WhatsApp
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
              <Link to="/shop" className="btn-secondary px-6 py-3 font-semibold">
                Browse More Products
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="bg-[#F8FAFA] py-16">
        <div className="mx-auto max-w-xl px-4 text-center">
          <div className="medical-card p-10">
            <h1 className="mb-2 font-heading text-2xl font-bold text-[#243B3B]">
              No Items in Your Cart
            </h1>
            <p className="mb-6 text-sm text-[#647878]">
              Add medical apparel items to your cart before proceeding to enquiry checkout.
            </p>
            <Link to="/shop" className="btn-primary">
              Go to Shop
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#F8FAFA] py-10">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Link to="/cart" className="mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-[#208080] hover:underline">
          <ArrowLeft className="h-4 w-4" />
          Back to Cart
        </Link>

        <h1 className="mb-2 font-heading text-3xl font-bold text-[#243B3B]">
          Enquiry Checkout
        </h1>
        <p className="mb-8 text-sm text-[#647878]">
          No account required. Enter your contact details to submit your enquiry and connect on WhatsApp.
        </p>

        <div className="grid gap-8 lg:grid-cols-12">
          <form onSubmit={handleSubmit} className="medical-card space-y-5 p-6 sm:p-8 lg:col-span-7">
            <h2 className="font-heading text-xl font-semibold text-[#243B3B]">
              Contact &amp; Organisation Details
            </h2>

            {error && (
              <div className="rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-700">
                {error}
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase text-[#243B3B]">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Dr. Rahul Sharma"
                  className="medical-input"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase text-[#243B3B]">
                  Phone / WhatsApp Number *
                </label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="e.g. +91 87562 63490"
                  className="medical-input"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase text-[#243B3B]">
                  Hospital / Business Name
                </label>
                <input
                  type="text"
                  value={businessName}
                  onChange={(e) => setBusinessName(e.target.value)}
                  placeholder="Optional for individuals"
                  className="medical-input"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase text-[#243B3B]">
                  Email Address
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Optional"
                  className="medical-input"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase text-[#243B3B]">
                City / Location
              </label>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="e.g. Mumbai, Pune, Ahmedabad"
                className="medical-input"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase text-[#243B3B]">
                Additional Notes / Customisation
              </label>
              <textarea
                rows={3}
                value={customerMessage}
                onChange={(e) => setCustomerMessage(e.target.value)}
                placeholder="Any specific fabric, embroidery, or delivery timeline requirements..."
                className="medical-input"
              />
            </div>

            <div className="flex items-center gap-2 text-xs text-[#647878]">
              <ShieldCheck className="h-4 w-4 text-[#30B0C0]" />
              <span>Prices and availability are revalidated securely on the server upon submission.</span>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="btn-primary w-full gap-2 py-3.5 text-sm font-semibold"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Submitting Enquiry...
                </>
              ) : (
                'Submit Enquiry & Open WhatsApp'
              )}
            </button>
          </form>

          <aside className="lg:col-span-5">
            <div className="medical-card p-6">
              <h2 className="mb-4 font-heading text-lg font-semibold text-[#243B3B]">
                Enquiry Summary ({totalItems} {totalItems === 1 ? 'piece' : 'pieces'})
              </h2>
              <div className="divide-y divide-[#E8EEEE]">
                {items.map((item) => (
                  <div key={`${item.productId}-${item.variantId}`} className="flex justify-between gap-3 py-3 text-sm">
                    <div>
                      <p className="font-medium text-[#243B3B]">{item.name}</p>
                      <p className="text-xs text-[#647878]">
                        {item.size} / {item.colour} &times; {item.quantity}
                      </p>
                    </div>
                    <p className="shrink-0 font-semibold text-[#243B3B]">
                      ₹{(item.unitPrice * item.quantity).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </p>
                  </div>
                ))}
              </div>
              <div className="mt-4 border-t border-[#E8EEEE] pt-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-[#647878]">Estimated Subtotal</span>
                  <span className="font-heading text-xl font-bold text-[#208080]">
                    ₹{subtotal.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                  </span>
                </div>
                <p className="mt-1 text-xs text-[#647878]">Excl. applicable GST &amp; freight.</p>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
};
