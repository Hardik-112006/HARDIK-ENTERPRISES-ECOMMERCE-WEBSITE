import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Globe, Menu, Search, ShoppingBag, Stethoscope, X } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useLanguage } from '../context/LanguageContext';
import type { Language } from '../i18n/translations';

export const Navbar: React.FC = () => {
  const { totalItems } = useCart();
  const { lang, setLang, t } = useLanguage();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = searchTerm.trim();
    setMobileOpen(false);
    navigate(trimmed ? `/shop?q=${encodeURIComponent(trimmed)}` : '/shop');
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#E8EEEE] bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
        {/* 1. Leftmost Brand Section — UNCHANGED */}
        <Link to="/" className="flex shrink-0 items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#30B0C0] text-white shadow-sm">
            <Stethoscope className="h-5 w-5" />
          </div>
          <div>
            <span className="block font-heading text-lg font-bold leading-tight text-[#243B3B]">
              Hardik Enterprises
            </span>
            <span className="block text-[11px] font-medium tracking-wide text-[#208080]">
              Medical Apparel &amp; Linen
            </span>
          </div>
        </Link>

        {/* 2. Search Bar (wider, vertically aligned) */}
        <form onSubmit={handleSearchSubmit} className="hidden flex-1 max-w-md items-center md:flex">
          <div className="relative w-full">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#647878]" />
            <input
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder={t.nav.searchPlaceholder}
              aria-label={t.nav.searchPlaceholder}
              className="w-full rounded-xl border border-[#E8EEEE] bg-[#F8FAFA] py-2 pl-10 pr-4 text-sm text-[#243B3B] placeholder-[#647878]/70 transition-colors focus:border-[#30B0C0] focus:bg-white focus:outline-none"
            />
          </div>
        </form>

        {/* 3-6. Navigation Links: Shop | Bulk Orders | About Us | Contact */}
        <nav className="hidden shrink-0 items-center gap-5 lg:flex">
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

        {/* 7. My Cart & 8. Language Selector */}
        <div className="flex shrink-0 items-center gap-2.5">
          <Link
            to="/cart"
            aria-label={t.nav.myCart}
            className="relative flex items-center gap-2 rounded-xl border border-[#E8EEEE] bg-[#F8FAFA] px-3.5 py-2 text-sm font-medium text-[#243B3B] transition-colors hover:border-[#30B0C0] hover:bg-[#E0F0F0]/50"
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

      {/* Responsive Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="border-t border-[#E8EEEE] bg-white px-4 py-4 lg:hidden">
          <form onSubmit={handleSearchSubmit} className="mb-4">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#647878]" />
              <input
                type="search"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder={t.nav.searchPlaceholder}
                className="medical-input pl-9"
              />
            </div>
          </form>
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
