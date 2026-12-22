import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, MapPin, Phone, Stethoscope } from 'lucide-react';
import { fetchCategories, fetchPublicSettings } from '../api/client';
import { useLanguage } from '../context/LanguageContext';
import { translateCatalogText } from '../i18n/translations';
import type { Category, SiteSettings } from '../types';

export const Footer: React.FC = () => {
  const { lang, t } = useLanguage();
  const [categories, setCategories] = useState<Category[]>([]);
  const [settings, setSettings] = useState<SiteSettings | null>(null);

  useEffect(() => {
    fetchCategories().then(setCategories).catch(() => {});
    fetchPublicSettings().then(setSettings).catch(() => {});
  }, []);

  const displayPhone = settings?.business_phone || '+91 87562 63490';
  const displayEmail = settings?.business_email || 'surabhaitalwar1979@gmail.com';

  return (
    <footer className="relative z-10 border-t border-[#E8EEEE] bg-[#F8FAFA]/90 backdrop-blur-[2px]">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-4">
          <div>
            <Link to="/" className="mb-4 flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#30B0C0] text-white">
                <Stethoscope className="h-5 w-5" />
              </div>
              <span className="font-heading text-lg font-bold text-[#243B3B]">
                {settings?.company_name || 'Hardik Enterprises'}
              </span>
            </Link>
            <p className="text-sm leading-relaxed text-[#647878]">{t.footer.tagline}</p>
          </div>

          <div>
            <h4 className="mb-4 font-heading text-sm font-semibold uppercase tracking-wider text-[#243B3B]">
              {t.footer.categoriesTitle}
            </h4>
            <ul className="space-y-2 text-sm">
              {categories.slice(0, 8).map((cat) => (
                <li key={cat.id}>
                  <Link to={`/categories/${cat.slug}`} className="text-[#647878] transition-colors hover:text-[#208080]">
                    {translateCatalogText(cat.name, lang)}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="mb-4 font-heading text-sm font-semibold uppercase tracking-wider text-[#243B3B]">
              {t.footer.quickLinksTitle}
            </h4>
            <ul className="space-y-2 text-sm">
              <li><Link to="/shop" className="text-[#647878] hover:text-[#208080]">{t.footer.allProducts}</Link></li>
              <li><Link to="/bulk-orders" className="text-[#647878] hover:text-[#208080]">{t.footer.bulkQuotes}</Link></li>
              <li><Link to="/guides" className="text-[#647878] hover:text-[#208080]">Buying Guides</Link></li>
              <li><Link to="/about" className="text-[#647878] hover:text-[#208080]">{t.footer.aboutUs}</Link></li>
              <li><Link to="/contact" className="text-[#647878] hover:text-[#208080]">{t.footer.contactUs}</Link></li>
              <li><Link to="/privacy-policy" className="text-[#647878] hover:text-[#208080]">{t.footer.privacy}</Link></li>
              <li><Link to="/terms" className="text-[#647878] hover:text-[#208080]">{t.footer.terms}</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="mb-4 font-heading text-sm font-semibold uppercase tracking-wider text-[#243B3B]">
              {t.footer.contactTitle}
            </h4>
            <ul className="space-y-3 text-sm text-[#647878]">
              <li className="flex items-start gap-2.5">
                <Phone className="mt-0.5 h-4 w-4 shrink-0 text-[#30B0C0]" />
                <a href={`tel:+${displayPhone.replace(/\D/g, '')}`} className="transition-colors hover:text-[#208080]">
                  {displayPhone}
                </a>
              </li>
              <li className="flex items-start gap-2.5">
                <Mail className="mt-0.5 h-4 w-4 shrink-0 text-[#30B0C0]" />
                <a href={`mailto:${displayEmail}`} className="break-all transition-colors hover:text-[#208080]">
                  {displayEmail}
                </a>
              </li>
              <li className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#30B0C0]" />
                <span>
                  {settings?.business_address || 'Medical Apparel & Healthcare Textile Division, India'}
                </span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-[#E8EEEE] pt-6 text-xs text-[#647878] sm:flex-row">
          <p>&copy; {new Date().getFullYear()} {settings?.company_name || 'Hardik Enterprises'}. {t.footer.rights}</p>
          <p>{t.cart.gstNote}</p>
        </div>
      </div>
    </footer>
  );
};
