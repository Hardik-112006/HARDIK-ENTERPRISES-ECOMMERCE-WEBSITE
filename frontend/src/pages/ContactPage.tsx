import React, { useEffect, useState } from 'react';
import { Mail, MapPin, MessageCircle, Phone, Send } from 'lucide-react';
import { fetchPublicSettings } from '../api/client';
import { SeoHead } from '../components/SeoHead';
import { useLanguage } from '../context/LanguageContext';
import type { SiteSettings } from '../types';

export const ContactPage: React.FC = () => {
  const { t } = useLanguage();
  const [settings, setSettings] = useState<SiteSettings | null>(null);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    fetchPublicSettings().then(setSettings).catch(() => {});
  }, []);

  const waDigits = (settings?.whatsapp_number || '918756263490').replace(/\D/g, '');
  const displayPhone = settings?.business_phone || '+91 87562 63490';
  const displayEmail = settings?.business_email || 'surabhaitalwar1979@gmail.com';

  const handleQuickWhatsAppContact = (e: React.FormEvent) => {
    e.preventDefault();
    const text = [
      `Hello Hardik Enterprises,`,
      `Name: ${name.trim()}`,
      `Phone: ${phone.trim()}`,
      `Message: ${message.trim()}`,
    ].join('\n');
    window.open(`https://wa.me/${waDigits}?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="bg-[#F8FAFA]/35 py-14">
      <SeoHead
        title="Contact Hardik Enterprises | Medical Aprons & Wholesale Enquiries"
        description="Contact Hardik Enterprises at +91 87562 63490 or surabhaitalwar1979@gmail.com for medical aprons, hospital uniforms, and bulk linen quotes."
        canonicalPath="/contact"
      />
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <h1 className="mb-3 font-heading text-3xl font-bold text-[#243B3B] sm:text-4xl">{t.contact.title}</h1>
        <p className="mb-10 text-sm text-[#647878] sm:text-base">{t.contact.subtitle}</p>

        <div className="grid gap-6 md:grid-cols-2">
          <div className="medical-card flex flex-col justify-between space-y-6 p-7">
            <div className="space-y-5">
              <h2 className="font-heading text-xl font-semibold text-[#243B3B]">{t.contact.detailsTitle}</h2>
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
              <div className="flex items-start gap-3">
                <MapPin className="mt-1 h-5 w-5 text-[#30B0C0]" />
                <div>
                  <p className="text-xs font-semibold uppercase text-[#243B3B]">{t.contact.addressLabel}</p>
                  <p className="text-sm text-[#647878]">
                    {settings?.business_address || 'Medical Apparel & Healthcare Textile Division, India'}
                  </p>
                </div>
              </div>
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
            <h2 className="font-heading text-xl font-semibold text-[#243B3B]">{t.contact.formTitle}</h2>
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
            <button type="submit" className="btn-primary w-full gap-2">
              <Send className="h-4 w-4" />
              {t.contact.sendWhatsapp}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
