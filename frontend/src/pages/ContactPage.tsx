import React, { useEffect, useState } from 'react';
import { Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { fetchPublicSettings } from '../api/client';
import type { SiteSettings } from '../types';

export const ContactPage: React.FC = () => {
  const [settings, setSettings] = useState<SiteSettings | null>(null);

  useEffect(() => {
    fetchPublicSettings().then(setSettings).catch(() => {});
  }, []);

  const waDigits = (settings?.whatsapp_number || '919876543210').replace(/\D/g, '');

  return (
    <div className="bg-[#F8FAFA] py-14">
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <h1 className="mb-3 font-heading text-3xl font-bold text-[#243B3B] sm:text-4xl">
          Contact Hardik Enterprises
        </h1>
        <p className="mb-10 text-sm text-[#647878] sm:text-base">
          Reach out to our team for product specifications, sample requests, or institutional quotations.
        </p>

        <div className="grid gap-6 md:grid-cols-2">
          <div className="medical-card space-y-5 p-7">
            <h2 className="font-heading text-xl font-semibold text-[#243B3B]">Business Contact Details</h2>
            <div className="flex items-start gap-3">
              <Phone className="mt-1 h-5 w-5 text-[#30B0C0]" />
              <div>
                <p className="text-xs font-semibold uppercase text-[#243B3B]">Phone</p>
                <p className="text-sm text-[#647878]">{settings?.business_phone || '+91 98765 43210'}</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Mail className="mt-1 h-5 w-5 text-[#30B0C0]" />
              <div>
                <p className="text-xs font-semibold uppercase text-[#243B3B]">Email</p>
                <p className="text-sm text-[#647878]">{settings?.business_email || 'info@hardikenterprises.com'}</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <MapPin className="mt-1 h-5 w-5 text-[#30B0C0]" />
              <div>
                <p className="text-xs font-semibold uppercase text-[#243B3B]">Address</p>
                <p className="text-sm text-[#647878]">
                  {settings?.business_address || 'Medical Apparel & Healthcare Textile Division, India'}
                </p>
              </div>
            </div>
          </div>

          <div className="medical-card flex flex-col justify-between p-7">
            <div>
              <h2 className="mb-2 font-heading text-xl font-semibold text-[#243B3B]">
                Direct WhatsApp Support
              </h2>
              <p className="mb-6 text-sm text-[#647878]">
                Prefer a quick chat? Message our sales desk directly on WhatsApp or submit a structured enquiry from our Shop or Bulk Orders page.
              </p>
            </div>
            <a
              href={`https://wa.me/${waDigits}?text=${encodeURIComponent('Hello Hardik Enterprises, I would like to enquire about your medical apparel products.')}`}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-primary gap-2 text-center"
            >
              <MessageCircle className="h-4 w-4" />
              Chat on WhatsApp
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};
