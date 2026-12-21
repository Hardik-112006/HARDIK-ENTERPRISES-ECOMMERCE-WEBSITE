import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ChevronDown, Menu, Search, ShoppingBag, Stethoscope, X } from 'lucide-react';
import { fetchCategories } from '../api/client';
import { useCart } from '../context/CartContext';
import type { Category } from '../types';

export const Navbar: React.FC = () => {
  const { totalItems } = useCart();
  const navigate = useNavigate();
  const [categories, setCategories] = useState<Category[]>([]);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [catOpen, setCatOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    fetchCategories()
      .then(setCategories)
      .catch(() => setCategories([]));
  }, []);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = searchTerm.trim();
    setMobileOpen(false);
    navigate(trimmed ? `/shop?q=${encodeURIComponent(trimmed)}` : '/shop');
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#E8EEEE] bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
        <Link to="/" className="flex items-center gap-2.5">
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

        <nav className="hidden items-center gap-6 lg:flex">
          <Link to="/" className="text-sm font-medium text-[#243B3B] transition-colors hover:text-[#30B0C0]">
            Home
          </Link>
          <Link to="/shop" className="text-sm font-medium text-[#243B3B] transition-colors hover:text-[#30B0C0]">
            Shop
          </Link>

          <div
            className="relative"
            onMouseEnter={() => setCatOpen(true)}
            onMouseLeave={() => setCatOpen(false)}
          >
            <button
              type="button"
              onClick={() => setCatOpen((v) => !v)}
              className="flex items-center gap-1 text-sm font-medium text-[#243B3B] transition-colors hover:text-[#30B0C0]"
            >
              Categories
              <ChevronDown className="h-4 w-4" />
            </button>
            {catOpen && categories.length > 0 && (
              <div className="absolute left-0 top-full w-64 pt-2">
                <div className="medical-card p-2">
                  {categories.map((cat) => (
                    <Link
                      key={cat.id}
                      to={`/categories/${cat.slug}`}
                      onClick={() => setCatOpen(false)}
                      className="flex items-center justify-between rounded-lg px-3 py-2 text-sm text-[#243B3B] transition-colors hover:bg-[#E0F0F0] hover:text-[#208080]"
                    >
                      <span>{cat.name}</span>
                      {typeof cat.product_count === 'number' && (
                        <span className="text-xs text-[#647878]">{cat.product_count}</span>
                      )}
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>

          <Link to="/bulk-orders" className="text-sm font-medium text-[#243B3B] transition-colors hover:text-[#30B0C0]">
            Bulk Orders
          </Link>
          <Link to="/about" className="text-sm font-medium text-[#243B3B] transition-colors hover:text-[#30B0C0]">
            About Us
          </Link>
          <Link to="/contact" className="text-sm font-medium text-[#243B3B] transition-colors hover:text-[#30B0C0]">
            Contact
          </Link>
        </nav>

        <div className="flex items-center gap-3">
          <form onSubmit={handleSearchSubmit} className="hidden items-center md:flex">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#647878]" />
              <input
                type="search"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search scrubs, gowns..."
                aria-label="Search products"
                className="w-48 rounded-xl border border-[#E8EEEE] bg-[#F8FAFA] py-2 pl-9 pr-3 text-xs text-[#243B3B] placeholder-[#647878]/70 transition-all focus:w-56 focus:border-[#30B0C0] focus:bg-white focus:outline-none"
              />
            </div>
          </form>

          <Link
            to="/cart"
            aria-label="Shopping Cart"
            className="relative flex items-center gap-2 rounded-xl border border-[#E8EEEE] bg-[#F8FAFA] px-3.5 py-2 text-sm font-medium text-[#243B3B] transition-colors hover:border-[#30B0C0] hover:bg-[#E0F0F0]/50"
          >
            <ShoppingBag className="h-4 w-4 text-[#208080]" />
            <span className="hidden sm:inline">Enquiry Cart</span>
            {totalItems > 0 && (
              <span className="flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#30B0C0] px-1.5 text-[11px] font-semibold text-white">
                {totalItems}
              </span>
            )}
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Toggle navigation menu"
            className="rounded-xl border border-[#E8EEEE] p-2 text-[#243B3B] lg:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="border-t border-[#E8EEEE] bg-white px-4 py-4 lg:hidden">
          <form onSubmit={handleSearchSubmit} className="mb-4">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#647878]" />
              <input
                type="search"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search products or SKU..."
                className="medical-input pl-9"
              />
            </div>
          </form>
          <div className="flex flex-col space-y-2">
            <Link to="/" onClick={() => setMobileOpen(false)} className="rounded-lg px-3 py-2 text-sm font-medium text-[#243B3B] hover:bg-[#F8FAFA]">
              Home
            </Link>
            <Link to="/shop" onClick={() => setMobileOpen(false)} className="rounded-lg px-3 py-2 text-sm font-medium text-[#243B3B] hover:bg-[#F8FAFA]">
              All Products
            </Link>
            <Link to="/bulk-orders" onClick={() => setMobileOpen(false)} className="rounded-lg px-3 py-2 text-sm font-medium text-[#243B3B] hover:bg-[#F8FAFA]">
              Bulk Orders
            </Link>
            <Link to="/about" onClick={() => setMobileOpen(false)} className="rounded-lg px-3 py-2 text-sm font-medium text-[#243B3B] hover:bg-[#F8FAFA]">
              About Us
            </Link>
            <Link to="/contact" onClick={() => setMobileOpen(false)} className="rounded-lg px-3 py-2 text-sm font-medium text-[#243B3B] hover:bg-[#F8FAFA]">
              Contact Us
            </Link>
            {categories.length > 0 && (
              <div className="border-t border-[#E8EEEE] pt-2">
                <p className="px-3 py-1 text-xs font-semibold uppercase tracking-wider text-[#647878]">
                  Categories
                </p>
                <div className="grid grid-cols-2 gap-1">
                  {categories.map((cat) => (
                    <Link
                      key={cat.id}
                      to={`/categories/${cat.slug}`}
                      onClick={() => setMobileOpen(false)}
                      className="rounded-lg px-3 py-1.5 text-xs font-medium text-[#208080] hover:bg-[#E0F0F0]"
                    >
                      {cat.name}
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
};
