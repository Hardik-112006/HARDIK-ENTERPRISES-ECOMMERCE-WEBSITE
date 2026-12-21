import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  Building2,
  CheckCircle2,
  Factory,
  MessageSquareText,
  ShieldCheck,
  Truck,
} from 'lucide-react';
import { fetchCategories, fetchProducts } from '../api/client';
import { CategoryCard } from '../components/CategoryCard';
import { ErrorMessage } from '../components/ErrorMessage';
import { CategoryGridSkeleton, ProductGridSkeleton } from '../components/LoadingSkeleton';
import { ProductCard } from '../components/ProductCard';
import type { Category, Product } from '../types';

export const HomePage: React.FC = () => {
  const [categories, setCategories] = useState<Category[]>([]);
  const [featuredProducts, setFeaturedProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        setLoading(true);
        const [cats, prods] = await Promise.all([
          fetchCategories(),
          fetchProducts({ featured: true, limit: 8 }),
        ]);
        if (!active) return;
        setCategories(cats);
        setFeaturedProducts(prods.products);
        setError(null);
      } catch {
        if (!active) return;
        setError('Unable to load catalogue data from the server right now.');
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  return (
    <div>
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-b from-[#F8FAFA] to-white py-16 sm:py-24">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
          <div className="lg:col-span-7">
            <span className="mb-4 inline-flex items-center gap-2 rounded-full bg-[#E0F0F0] px-3.5 py-1.5 text-xs font-semibold text-[#208080]">
              <ShieldCheck className="h-4 w-4" />
              B2B &amp; B2C Medical Apparel Manufacturer
            </span>
            <h1 className="mb-5 font-heading text-[38px] font-bold leading-tight text-[#243B3B] sm:text-[46px]">
              Professional Medical Apparel for Every Healthcare Environment.
            </h1>
            <p className="mb-8 max-w-2xl text-base leading-relaxed text-[#647878] sm:text-lg">
              Explore OT wear, surgical gowns, hospital uniforms and healthcare essentials designed for healthcare professionals and institutions.
            </p>
            <div className="flex flex-wrap items-center gap-4">
              <Link to="/shop" className="btn-primary gap-2 px-6 py-3 text-sm font-semibold">
                Explore Products
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link to="/bulk-orders" className="btn-secondary px-6 py-3 text-sm font-semibold">
                Request a Bulk Quote
              </Link>
            </div>
            <div className="mt-10 grid grid-cols-3 gap-6 border-t border-[#E8EEEE] pt-6">
              <div>
                <p className="font-heading text-2xl font-bold text-[#243B3B]">8</p>
                <p className="text-xs text-[#647878]">Core Medical Categories</p>
              </div>
              <div>
                <p className="font-heading text-2xl font-bold text-[#243B3B]">B2B + B2C</p>
                <p className="text-xs text-[#647878]">Direct &amp; Institutional Supply</p>
              </div>
              <div>
                <p className="font-heading text-2xl font-bold text-[#243B3B]">Guest</p>
                <p className="text-xs text-[#647878]">No-Login Enquiry Cart</p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="relative overflow-hidden rounded-[22px] border border-[#E8EEEE] bg-gradient-to-br from-[#E0F0F0] via-white to-[#F8FAFA] p-8 shadow-card">
              <div className="space-y-4">
                <div className="flex items-center gap-3 rounded-2xl border border-[#E8EEEE] bg-white p-4">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#E0F0F0] text-[#208080]">
                    <Factory className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="font-heading text-sm font-semibold text-[#243B3B]">
                      Consistent Stitching &amp; Sizing
                    </h3>
                    <p className="text-xs text-[#647878]">
                      Tailored for clinical comfort across shifts.
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3 rounded-2xl border border-[#E8EEEE] bg-white p-4">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#E0F0F0] text-[#208080]">
                    <Building2 className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="font-heading text-sm font-semibold text-[#243B3B]">
                      Hospital &amp; Clinic Ready
                    </h3>
                    <p className="text-xs text-[#647878]">
                      Transparent pricing with structured quotation flow.
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3 rounded-2xl border border-[#E8EEEE] bg-white p-4">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#E0F0F0] text-[#208080]">
                    <MessageSquareText className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="font-heading text-sm font-semibold text-[#243B3B]">
                      Instant WhatsApp Handoff
                    </h3>
                    <p className="text-xs text-[#647878]">
                      Submit your cart enquiry and connect directly.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Category Shortcuts */}
      <section className="bg-white py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <h2 className="font-heading text-[30px] font-bold text-[#243B3B] sm:text-[34px]">
                Product Categories
              </h2>
              <p className="mt-1 text-sm text-[#647878]">
                Browse our complete range of medical garments, surgical wear, and hospital linen.
              </p>
            </div>
            <Link to="/shop" className="text-sm font-semibold text-[#208080] hover:text-[#30B0C0]">
              View All Products &rarr;
            </Link>
          </div>

          {error && (
            <div className="mb-6">
              <ErrorMessage message={error} onRetry={() => window.location.reload()} />
            </div>
          )}

          {loading ? (
            <CategoryGridSkeleton count={8} />
          ) : categories.length > 0 ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {categories.map((cat) => (
                <CategoryCard key={cat.id} category={cat} />
              ))}
            </div>
          ) : (
            !error && (
              <div className="rounded-xl border border-[#E8EEEE] bg-[#F8FAFA] p-8 text-center text-sm text-[#647878]">
                No product categories are currently available.
              </div>
            )
          )}
        </div>
      </section>

      {/* Featured Products */}
      <section className="bg-[#F8FAFA] py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <h2 className="font-heading text-[30px] font-bold text-[#243B3B] sm:text-[34px]">
                Featured Medical Apparel
              </h2>
              <p className="mt-1 text-sm text-[#647878]">
                Live listings from our PostgreSQL product catalogue.
              </p>
            </div>
            <Link to="/shop" className="btn-secondary">
              Browse Full Catalogue
            </Link>
          </div>

          {loading ? (
            <ProductGridSkeleton count={4} columnsClass="grid gap-6 sm:grid-cols-2 lg:grid-cols-4" />
          ) : featuredProducts.length > 0 ? (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {featuredProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          ) : (
            <div className="rounded-xl border border-[#E8EEEE] bg-white p-8 text-center text-sm text-[#647878]">
              No featured products found in the database.
            </div>
          )}
        </div>
      </section>

      {/* Why Choose Us & Manufacturing Overview */}
      <section className="bg-white py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-12 text-center">
            <h2 className="font-heading text-[30px] font-bold text-[#243B3B] sm:text-[34px]">
              Why Healthcare Institutions Choose Hardik Enterprises
            </h2>
            <p className="mx-auto mt-2 max-w-2xl text-sm text-[#647878]">
              Designed for durability, clinical practicality, and straightforward procurement.
            </p>
          </div>

          <div className="grid gap-6 md:grid-cols-3">
            <div className="medical-card p-6">
              <Award className="mb-4 h-8 w-8 text-[#30B0C0]" />
              <h3 className="mb-2 font-heading text-lg font-semibold text-[#243B3B]">
                Quality-Focused Manufacturing
              </h3>
              <p className="text-sm leading-relaxed text-[#647878]">
                Every batch is checked for seam strength, breathable fabric comfort, and reliable sizing across OT scrubs, aprons, and hospital linen.
              </p>
            </div>
            <div className="medical-card p-6">
              <CheckCircle2 className="mb-4 h-8 w-8 text-[#30B0C0]" />
              <h3 className="mb-2 font-heading text-lg font-semibold text-[#243B3B]">
                Transparent Enquiry Workflow
              </h3>
              <p className="text-sm leading-relaxed text-[#647878]">
                Build your requirement list without creating an account, review visible prices, and receive a reference number with instant WhatsApp follow-up.
              </p>
            </div>
            <div className="medical-card p-6">
              <Truck className="mb-4 h-8 w-8 text-[#30B0C0]" />
              <h3 className="mb-2 font-heading text-lg font-semibold text-[#243B3B]">
                Bulk &amp; Institutional Support
              </h3>
              <p className="text-sm leading-relaxed text-[#647878]">
                Dedicated support for hospitals, nursing homes, clinics, and distributors requiring custom quantities or recurring linen supply.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Manufacturing Overview */}
      <section className="border-t border-[#E8EEEE] bg-white py-16">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
          <div className="lg:col-span-6">
            <span className="mb-2 inline-block text-xs font-semibold uppercase tracking-wider text-[#208080]">
              Manufacturing Overview
            </span>
            <h2 className="mb-4 font-heading text-[30px] font-bold text-[#243B3B] sm:text-[34px]">
              Built for Clinical Shifts, Laundering &amp; Institutional Scale
            </h2>
            <p className="mb-6 text-sm leading-relaxed text-[#647878]">
              From operating theatre scrub suits and surgical gowns to hospital bedsheets and nurse uniforms, Hardik Enterprises focuses on practical garment patterns, reinforced seams, and clear pre-order specification confirmation.
            </p>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div className="rounded-xl border border-[#E8EEEE] bg-[#F8FAFA] p-4">
                <p className="font-heading font-semibold text-[#243B3B]">Standardised Sizing</p>
                <p className="mt-1 text-xs text-[#647878]">Consistent S to XL &amp; One-Size options.</p>
              </div>
              <div className="rounded-xl border border-[#E8EEEE] bg-[#F8FAFA] p-4">
                <p className="font-heading font-semibold text-[#243B3B]">Direct Quotation</p>
                <p className="mt-1 text-xs text-[#647878]">Transparent unit prices with bulk support.</p>
              </div>
            </div>
          </div>
          <div className="lg:col-span-6">
            <div className="rounded-[22px] border border-[#E8EEEE] bg-[#F8FAFA] p-8">
              <h3 className="mb-4 font-heading text-lg font-semibold text-[#243B3B]">
                4-Step Procurement Workflow
              </h3>
              <ol className="space-y-3 text-sm text-[#647878]">
                <li className="flex gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#30B0C0] text-xs font-bold text-white">1</span>
                  <span>Browse categories, inspect prices, and choose required sizes &amp; colours.</span>
                </li>
                <li className="flex gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#30B0C0] text-xs font-bold text-white">2</span>
                  <span>Add multiple items to your guest enquiry cart—no login required.</span>
                </li>
                <li className="flex gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#30B0C0] text-xs font-bold text-white">3</span>
                  <span>Submit your contact details to generate an official enquiry reference.</span>
                </li>
                <li className="flex gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#30B0C0] text-xs font-bold text-white">4</span>
                  <span>Continue immediately on WhatsApp for fabric, GST, and dispatch confirmation.</span>
                </li>
              </ol>
            </div>
          </div>
        </div>
      </section>

      {/* Bulk Order CTA */}
      <section className="bg-[#F8FAFA] py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col items-start justify-between gap-8 rounded-[22px] border border-[#E8EEEE] bg-white p-8 shadow-card md:flex-row md:items-center md:p-12">
            <div className="max-w-2xl">
              <span className="mb-2 inline-block text-xs font-semibold uppercase tracking-wider text-[#208080]">
                Institutional Procurement
              </span>
              <h2 className="font-heading text-2xl font-bold text-[#243B3B] sm:text-3xl">
                Need Bulk Medical Apparel for Your Hospital or Clinic?
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#647878]">
                Share your organisation details, required garment categories, and estimated quantities for a tailored quotation.
              </p>
            </div>
            <Link to="/bulk-orders" className="btn-primary shrink-0 px-7 py-3.5 text-sm font-semibold">
              Request a Bulk Quote
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
};
