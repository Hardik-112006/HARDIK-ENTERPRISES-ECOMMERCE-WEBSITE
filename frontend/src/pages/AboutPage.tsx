import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { CheckCircle2, Factory, Mail, MapPin, MessageCircle, Phone, Send, ShieldCheck, Users } from 'lucide-react';
import { fetchPublicSettings, submitContactEnquiry } from '../api/client';
import { SeoHead } from '../components/SeoHead';
import { useLanguage } from '../context/LanguageContext';
import type { SiteSettings } from '../types';

export const AboutPage: React.FC = () => {
  const { t } = useLanguage();
  const { hash } = useLocation();
  const [settings, setSettings] = useState<SiteSettings | null>(null);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    fetchPublicSettings().then(setSettings).catch(() => {});
  }, []);

  useEffect(() => {
    if (hash === '#contact') {
      const el = document.getElementById('contact');
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
  }, [hash]);

  const waDigits = (settings?.whatsapp_number || '918756263490').replace(/\D/g, '');
  const displayPhone = settings?.business_phone || '+91 87562 63490';
  const displayEmail = settings?.business_email || 'surabhaitalwar1979@gmail.com';

  const handleQuickWhatsAppContact = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setSubmitError(null);
    let waUrl = `https://wa.me/${waDigits}?text=${encodeURIComponent(
      `Hello Hardik Enterprises,\nName: ${name.trim()}\nPhone: ${phone.trim()}\nMessage: ${message.trim()}`
    )}`;
    try {
      const res = await submitContactEnquiry({
        name: name.trim(),
        phone: phone.trim(),
        message: message.trim(),
      });
      setSubmittedRef(res.enquiry.referenceCode);
      if (res.whatsappUrl) waUrl = res.whatsappUrl;
      setName('');
      setPhone('');
      setMessage('');
    } catch (err: any) {
      setSubmitError(err?.response?.data?.message || 'Could not save enquiry, opening WhatsApp.');
    } finally {
      setSubmitting(false);
    }
    window.open(waUrl, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="bg-white/40 py-14">
      <SeoHead
        title="About Hardik Enterprises | Medical Apparel & Hospital Linen Supplier"
        description="Learn about Hardik Enterprises—supplying cotton & T/C medical aprons, OT scrub suits, and hospital bedsheets across India. Contact us at +91 87562 63490 or surabhaitalwar1979@gmail.com."
        canonicalPath="/about"
      />
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <span className="mb-3 inline-block rounded-full bg-[#E0F0F0] px-3 py-1 text-xs font-semibold text-[#208080]">
          {t.about.badge}
        </span>
        <h1 className="mb-5 font-heading text-3xl font-bold text-[#243B3B] sm:text-4xl">{t.about.title}</h1>
        <p className="mb-10 text-base leading-relaxed text-[#647878]">{t.about.intro}</p>

        <div className="mb-12 grid gap-6 md:grid-cols-3">
          <div className="medical-card p-6">
            <Factory className="mb-3 h-7 w-7 text-[#30B0C0]" />
            <h2 className="mb-2 font-heading text-lg font-semibold text-[#243B3B]">{t.about.card1Title}</h2>
            <p className="text-sm text-[#647878]">{t.about.card1Desc}</p>
          </div>
          <div className="medical-card p-6">
            <ShieldCheck className="mb-3 h-7 w-7 text-[#30B0C0]" />
            <h2 className="mb-2 font-heading text-lg font-semibold text-[#243B3B]">{t.about.card2Title}</h2>
            <p className="text-sm text-[#647878]">{t.about.card2Desc}</p>
          </div>
          <div className="medical-card p-6">
            <Users className="mb-3 h-7 w-7 text-[#30B0C0]" />
            <h2 className="mb-2 font-heading text-lg font-semibold text-[#243B3B]">{t.about.card3Title}</h2>
            <p className="text-sm text-[#647878]">{t.about.card3Desc}</p>
          </div>
        </div>

        <div className="rounded-[20px] border border-[#E8EEEE] bg-[#F8FAFA] p-8">
          <h2 className="mb-4 font-heading text-2xl font-bold text-[#243B3B]">{t.about.missionTitle}</h2>
          <ul className="space-y-3 text-sm text-[#647878]">
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#30B0C0]" />
              <span>{t.about.mission1}</span>
            </li>
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#30B0C0]" />
              <span>{t.about.mission2}</span>
            </li>
          </ul>
          <div className="mt-6">
            <Link to="/shop" className="btn-primary">
              {t.about.cta}
            </Link>
          </div>
        </div>

        {/* Contact Section merged from standalone Contact page */}
        <section id="contact" className="mt-14 scroll-mt-24">
          <h2 className="mb-3 font-heading text-2xl font-bold text-[#243B3B] sm:text-3xl">{t.contact.title}</h2>
          <p className="mb-8 text-sm text-[#647878] sm:text-base">{t.contact.subtitle}</p>

          <div className="grid gap-6 md:grid-cols-2">
            <div className="medical-card flex flex-col justify-between space-y-6 p-7">
              <div className="space-y-5">
                <h3 className="font-heading text-xl font-semibold text-[#243B3B]">{t.contact.detailsTitle}</h3>
                <div className="flex items-start gap-3">
                  <Phone className="mt-1 h-5 w-5 text-[#30B0C0]" />
                  <div>
                    <p className="text-xs font-semibold uppercase text-[#243B3B]">{t.contact.phoneLabel}</p>
                    <a
                      href={`tel:+${displayPhone.replace(/\D/g, '')}`}
                      className="text-sm text-[#647878] transition-colors hover:text-[#208080]"
                    >
                      {displayPhone}
                    </a>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Mail className="mt-1 h-5 w-5 text-[#30B0C0]" />
                  <div>
                    <p className="text-xs font-semibold uppercase text-[#243B3B]">{t.contact.emailLabel}</p>
                    <a
                      href={`mailto:${displayEmail}`}
                      className="break-all text-sm text-[#647878] transition-colors hover:text-[#208080]"
                    >
                      {displayEmail}
                    </a>
                  </div>
                </div>
                {settings?.business_address && (
                  <div className="flex items-start gap-3">
                    <MapPin className="mt-1 h-5 w-5 text-[#30B0C0]" />
                    <div>
                      <p className="text-xs font-semibold uppercase text-[#243B3B]">{t.contact.addressLabel}</p>
                      <p className="text-sm text-[#647878]">{settings.business_address}</p>
                    </div>
                  </div>
                )}
              </div>

              <a
                href={`https://wa.me/${waDigits}?text=${encodeURIComponent('Hello Hardik Enterprises, I would like to know more about your medical apparel products.')}`}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-secondary gap-2 text-center"
              >
                <MessageCircle className="h-4 w-4" />
                {t.contact.whatsappBtn}
              </a>
            </div>

            <form onSubmit={handleQuickWhatsAppContact} className="medical-card space-y-4 p-7">
              <h3 className="font-heading text-xl font-semibold text-[#243B3B]">{t.contact.formTitle}</h3>
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase text-[#243B3B]">
                  {t.contact.yourName}
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={t.contact.yourNamePlaceholder}
                  className="medical-input"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase text-[#243B3B]">
                  {t.contact.phoneInput}
                </label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 87562 63490"
                  className="medical-input"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase text-[#243B3B]">
                  {t.contact.messageLabel}
                </label>
                <textarea
                  rows={4}
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder={t.contact.messagePlaceholder}
                  className="medical-input"
                />
              </div>
              {submittedRef && (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
                  Enquiry saved! Reference: <strong className="font-mono">{submittedRef}</strong>
                </div>
              )}
              {submitError && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
                  {submitError}
                </div>
              )}
              <button type="submit" disabled={submitting} className="btn-primary w-full gap-2">
                <Send className="h-4 w-4" />
                {submitting ? 'Saving...' : t.contact.sendWhatsapp}
              </button>
            </form>
          </div>
        </section>
      </div>
    </div>
  );
};
