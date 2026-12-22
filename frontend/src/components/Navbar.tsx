import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Globe, Menu, ShoppingBag, Stethoscope, X } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useLanguage } from '../context/LanguageContext';
import type { Language } from '../i18n/translations';

export const Navbar: React.FC = () => {
  const { totalItems } = useCart();
  const { lang, setLang, t } = useLanguage();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-[#E8EEEE] bg-white">
      <div className="mx-auto flex max-w-7xl items-center gap-2 px-3 py-2.5 sm:gap-4 sm:px-6 sm:py-3 lg:gap-6 lg:px-8">
        {/* Leftmost Brand Section — UNCHANGED */}
        <Link to="/" className="flex min-w-0 shrink-0 items-center gap-2 sm:gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#30B0C0] text-white shadow-sm sm:h-10 sm:w-10">
            <Stethoscope className="h-4 w-4 sm:h-5 sm:w-5" />
          </div>
          <div className="min-w-0">
            <span className="block truncate font-heading text-[15px] font-bold leading-tight text-[#243B3B] sm:text-lg">
              Hardik Enterprises
            </span>
            <span className="block truncate text-[10px] font-medium tracking-wide text-[#208080] sm:text-[11px]">
              Medical Apparel &amp; Linen
            </span>
          </div>
        </Link>

        {/* Right-aligned group: Navigation Links + My Cart + Language Selector */}
        <div className="ml-auto flex items-center gap-2 sm:gap-4 lg:gap-6">
          <nav className="hidden items-center gap-6 lg:flex">
            <Link to="/shop" className="text-sm font-medium text-[#243B3B] transition-colors hover:text-[#30B0C0]">
              {t.nav.shop}
            </Link>
            <Link to="/bulk-orders" className="text-sm font-medium text-[#243B3B] transition-colors hover:text-[#30B0C0]">
              {t.nav.bulkOrders}
            </Link>
            <Link to="/about" className="text-sm font-medium text-[#243B3B] transition-colors hover:text-[#30B0C0]">
              {t.nav.about}
            </Link>
            <Link to="/contact" className="text-sm font-medium text-[#243B3B] transition-colors hover:text-[#30B0C0]">
              {t.nav.contact}
            </Link>
          </nav>

          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <Link
              to="/cart"
              aria-label={t.nav.myCart}
              className="relative flex items-center gap-1.5 rounded-xl border border-[#E8EEEE] bg-[#F8FAFA] px-2.5 py-2 text-sm font-medium text-[#243B3B] transition-colors hover:border-[#30B0C0] hover:bg-[#E0F0F0]/50 sm:gap-2 sm:px-3.5"
            >
              <ShoppingBag className="h-4 w-4 text-[#208080]" />
              <span className="hidden sm:inline">{t.nav.myCart}</span>
              {totalItems > 0 && (
                <span className="flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#30B0C0] px-1.5 text-[11px] font-semibold text-white">
                  {totalItems}
                </span>
              )}
            </Link>

            <div className="hidden items-center gap-1.5 rounded-xl border border-[#E8EEEE] bg-white px-2.5 py-1.5 sm:flex">
              <Globe className="h-4 w-4 text-[#208080]" />
              <select
                value={lang}
                onChange={(e) => setLang(e.target.value as Language)}
                aria-label={t.nav.languageLabel}
                className="bg-transparent text-xs font-medium text-[#243B3B] focus:outline-none"
              >
                <option value="en">English</option>
                <option value="hi">हिंदी (Hindi)</option>
              </select>
            </div>

            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              aria-label={t.nav.toggleMenu}
              className="rounded-xl border border-[#E8EEEE] p-2 text-[#243B3B] lg:hidden"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Responsive Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="border-t border-[#E8EEEE] bg-white px-4 py-4 lg:hidden">
          <div className="flex flex-col space-y-2">
            <Link to="/shop" onClick={() => setMobileOpen(false)} className="rounded-lg px-3 py-2 text-sm font-medium text-[#243B3B] hover:bg-[#F8FAFA]">
              {t.nav.shop}
            </Link>
            <Link to="/bulk-orders" onClick={() => setMobileOpen(false)} className="rounded-lg px-3 py-2 text-sm font-medium text-[#243B3B] hover:bg-[#F8FAFA]">
              {t.nav.bulkOrders}
            </Link>
            <Link to="/about" onClick={() => setMobileOpen(false)} className="rounded-lg px-3 py-2 text-sm font-medium text-[#243B3B] hover:bg-[#F8FAFA]">
              {t.nav.about}
            </Link>
            <Link to="/contact" onClick={() => setMobileOpen(false)} className="rounded-lg px-3 py-2 text-sm font-medium text-[#243B3B] hover:bg-[#F8FAFA]">
              {t.nav.contact}
            </Link>
            <Link to="/cart" onClick={() => setMobileOpen(false)} className="rounded-lg px-3 py-2 text-sm font-medium text-[#208080] hover:bg-[#E0F0F0]/50">
              {t.nav.myCart} ({totalItems})
            </Link>
            <div className="flex items-center justify-between border-t border-[#E8EEEE] pt-3">
              <span className="text-xs font-semibold uppercase text-[#647878]">{t.nav.languageLabel}</span>
              <select
                value={lang}
                onChange={(e) => setLang(e.target.value as Language)}
                aria-label={t.nav.languageLabel}
                className="rounded-lg border border-[#E8EEEE] bg-[#F8FAFA] px-2.5 py-1.5 text-xs font-medium text-[#243B3B]"
              >
                <option value="en">English</option>
                <option value="hi">हिंदी (Hindi)</option>
              </select>
            </div>
          </div>
        </div>
      )}
    </header>
  );
};
