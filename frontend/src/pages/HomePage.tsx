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
import { SeoHead } from '../components/SeoHead';
import { useLanguage } from '../context/LanguageContext';
import type { Category, Product } from '../types';

export const HomePage: React.FC = () => {
  const { t } = useLanguage();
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
        setError(t.home.loadError);
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  const homeJsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'Organization',
      name: 'Hardik Enterprises',
      url: window.location.origin,
      telephone: '+91 87562 63490',
      email: 'surabhaitalwar1979@gmail.com',
    },
    {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: 'Hardik Enterprises',
      url: window.location.origin,
      potentialAction: {
        '@type': 'SearchAction',
        target: `${window.location.origin}/shop?q={search_term_string}`,
        'query-input': 'required name=search_term_string',
      },
    },
  ];

  return (
    <div>
      <SeoHead
        title="Hardik Enterprises | Medical Aprons & Hospital Supplies"
        description="Explore quality medical aprons, hospital uniforms, scrubs, bedsheets and healthcare textiles at Hardik Enterprises. Discover our product collection."
        canonicalPath="/"
        jsonLd={homeJsonLd}
      />
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-b from-[#F8FAFA]/40 to-white/35 py-16 sm:py-24">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
          <div className="lg:col-span-7">
            <span className="mb-4 inline-flex items-center gap-2 rounded-full bg-[#E0F0F0] px-3.5 py-1.5 text-xs font-semibold text-[#208080]">
              <ShieldCheck className="h-4 w-4" />
              {t.home.badge}
            </span>
            <h1 className="mb-5 font-heading text-[36px] font-bold leading-tight text-[#243B3B] sm:text-[46px]">
              {t.home.heroTitle}
            </h1>
            <p className="mb-8 max-w-2xl text-base leading-relaxed text-[#647878] sm:text-lg">
              {t.home.heroSubtitle}
            </p>
            <div className="flex flex-wrap items-center gap-4">
              <Link to="/shop" className="btn-primary gap-2 px-6 py-3 text-sm font-semibold">
                {t.home.exploreCta}
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link to="/bulk-orders" className="btn-secondary px-6 py-3 text-sm font-semibold">
                {t.home.bulkCta}
              </Link>
            </div>
            <div className="mt-10 grid grid-cols-1 gap-4 border-t border-[#E8EEEE] pt-6 sm:grid-cols-3 sm:gap-6">
              <div>
                <p className="font-heading text-2xl font-bold text-[#243B3B]">8</p>
                <p className="text-xs text-[#647878]">{t.home.statCategories}</p>
              </div>
              <div>
                <p className="font-heading text-2xl font-bold text-[#243B3B]">B2B + B2C</p>
                <p className="text-xs text-[#647878]">{t.home.statSupply}</p>
              </div>
              <div>
                <p className="font-heading text-2xl font-bold text-[#243B3B]">{t.home.statGuest}</p>
                <p className="text-xs text-[#647878]">{t.home.statCart}</p>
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
                    <h3 className="font-heading text-sm font-semibold text-[#243B3B]">{t.home.feature1Title}</h3>
                    <p className="text-xs text-[#647878]">{t.home.feature1Desc}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 rounded-2xl border border-[#E8EEEE] bg-white p-4">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#E0F0F0] text-[#208080]">
                    <Building2 className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="font-heading text-sm font-semibold text-[#243B3B]">{t.home.feature2Title}</h3>
                    <p className="text-xs text-[#647878]">{t.home.feature2Desc}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 rounded-2xl border border-[#E8EEEE] bg-white p-4">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#E0F0F0] text-[#208080]">
                    <MessageSquareText className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="font-heading text-sm font-semibold text-[#243B3B]">{t.home.feature3Title}</h3>
                    <p className="text-xs text-[#647878]">{t.home.feature3Desc}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Category Shortcuts */}
      <section className="bg-white/35 py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <h2 className="font-heading text-[30px] font-bold text-[#243B3B] sm:text-[34px]">
                {t.home.categoriesTitle}
              </h2>
              <p className="mt-1 text-sm text-[#647878]">{t.home.categoriesSubtitle}</p>
            </div>
            <Link to="/shop" className="text-sm font-semibold text-[#208080] hover:text-[#30B0C0]">
              {t.home.viewAllProducts}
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
                {t.home.noCategories}
              </div>
            )
          )}
        </div>
      </section>

      {/* Featured Products */}
      <section className="bg-[#F8FAFA]/40 py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <h2 className="font-heading text-[30px] font-bold text-[#243B3B] sm:text-[34px]">
                {t.home.featuredTitle}
              </h2>
              <p className="mt-1 text-sm text-[#647878]">{t.home.featuredSubtitle}</p>
            </div>
            <Link to="/shop" className="btn-secondary">
              {t.home.browseFullCatalogue}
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
              {t.home.noFeatured}
            </div>
          )}
        </div>
      </section>

      {/* Why Choose Us */}
      <section className="bg-white/35 py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-12 text-center">
            <h2 className="font-heading text-[30px] font-bold text-[#243B3B] sm:text-[34px]">
              {t.home.whyTitle}
            </h2>
            <p className="mx-auto mt-2 max-w-2xl text-sm text-[#647878]">{t.home.whySubtitle}</p>
          </div>

          <div className="grid gap-6 md:grid-cols-3">
            <div className="medical-card p-6">
              <Award className="mb-4 h-8 w-8 text-[#30B0C0]" />
              <h3 className="mb-2 font-heading text-lg font-semibold text-[#243B3B]">{t.home.why1Title}</h3>
              <p className="text-sm leading-relaxed text-[#647878]">{t.home.why1Desc}</p>
            </div>
            <div className="medical-card p-6">
              <CheckCircle2 className="mb-4 h-8 w-8 text-[#30B0C0]" />
              <h3 className="mb-2 font-heading text-lg font-semibold text-[#243B3B]">{t.home.why2Title}</h3>
              <p className="text-sm leading-relaxed text-[#647878]">{t.home.why2Desc}</p>
            </div>
            <div className="medical-card p-6">
              <Truck className="mb-4 h-8 w-8 text-[#30B0C0]" />
              <h3 className="mb-2 font-heading text-lg font-semibold text-[#243B3B]">{t.home.why3Title}</h3>
              <p className="text-sm leading-relaxed text-[#647878]">{t.home.why3Desc}</p>
            </div>
          </div>
        </div>
      </section>

      {/* Manufacturing Overview */}
      <section className="border-t border-[#E8EEEE] bg-white/35 py-16">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
          <div className="lg:col-span-6">
            <span className="mb-2 inline-block text-xs font-semibold uppercase tracking-wider text-[#208080]">
              {t.home.mfgBadge}
            </span>
            <h2 className="mb-4 font-heading text-[30px] font-bold text-[#243B3B] sm:text-[34px]">
              {t.home.mfgTitle}
            </h2>
            <p className="mb-6 text-sm leading-relaxed text-[#647878]">{t.home.mfgDesc}</p>
            <div className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
              <div className="rounded-xl border border-[#E8EEEE] bg-[#F8FAFA] p-4">
                <p className="font-heading font-semibold text-[#243B3B]">{t.home.mfgBox1Title}</p>
                <p className="mt-1 text-xs text-[#647878]">{t.home.mfgBox1Desc}</p>
              </div>
              <div className="rounded-xl border border-[#E8EEEE] bg-[#F8FAFA] p-4">
                <p className="font-heading font-semibold text-[#243B3B]">{t.home.mfgBox2Title}</p>
                <p className="mt-1 text-xs text-[#647878]">{t.home.mfgBox2Desc}</p>
              </div>
            </div>
          </div>
          <div className="lg:col-span-6">
            <div className="rounded-[22px] border border-[#E8EEEE] bg-[#F8FAFA] p-8">
              <h3 className="mb-4 font-heading text-lg font-semibold text-[#243B3B]">{t.home.workflowTitle}</h3>
              <ol className="space-y-3 text-sm text-[#647878]">
                <li className="flex gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#30B0C0] text-xs font-bold text-white">1</span>
                  <span>{t.home.step1}</span>
                </li>
                <li className="flex gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#30B0C0] text-xs font-bold text-white">2</span>
                  <span>{t.home.step2}</span>
                </li>
                <li className="flex gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#30B0C0] text-xs font-bold text-white">3</span>
                  <span>{t.home.step3}</span>
                </li>
                <li className="flex gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#30B0C0] text-xs font-bold text-white">4</span>
                  <span>{t.home.step4}</span>
                </li>
              </ol>
            </div>
          </div>
        </div>
      </section>

      {/* Bulk Order CTA */}
      <section className="bg-[#F8FAFA]/40 py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col items-start justify-between gap-8 rounded-[22px] border border-[#E8EEEE] bg-white p-8 shadow-card md:flex-row md:items-center md:p-12">
            <div className="max-w-2xl">
              <span className="mb-2 inline-block text-xs font-semibold uppercase tracking-wider text-[#208080]">
                {t.home.bulkSectionBadge}
              </span>
              <h2 className="font-heading text-2xl font-bold text-[#243B3B] sm:text-3xl">
                {t.home.bulkSectionTitle}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#647878]">{t.home.bulkSectionDesc}</p>
            </div>
            <Link to="/bulk-orders" className="btn-primary shrink-0 px-7 py-3.5 text-sm font-semibold">
              {t.home.bulkCta}
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
};
