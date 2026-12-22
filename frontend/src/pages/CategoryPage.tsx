import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { fetchCategoryBySlug } from '../api/client';
import { ProductCard } from '../components/ProductCard';
import { SeoHead } from '../components/SeoHead';
import { useLanguage } from '../context/LanguageContext';
import { translateCatalogText } from '../i18n/translations';
import type { Category, Product } from '../types';

export const CategoryPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const { lang, t } = useLanguage();
  const [category, setCategory] = useState<Category | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!slug) return;
    let active = true;
    async function load() {
      try {
        setLoading(true);
        const res = await fetchCategoryBySlug(slug!);
        if (!active) return;
        setCategory(res.category);
        setProducts(res.products);
        setError(null);
      } catch {
        if (!active) return;
        setError(t.product.categoryUnavailable);
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [slug]);

  return (
    <div className="bg-[#F8FAFA]/35 py-12">
      {category && (
        <SeoHead
          title={`${category.name} — Medical & Hospital Supplies | Hardik Enterprises`}
          description={`Shop ${category.name} at Hardik Enterprises. Explore ${products.length} active products with transparent INR pricing and bulk order support.`}
          canonicalPath={`/categories/${category.slug}`}
          jsonLd={{
            '@context': 'https://schema.org',
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'Home', item: `${window.location.origin}/` },
              { '@type': 'ListItem', position: 2, name: 'Shop', item: `${window.location.origin}/shop` },
              { '@type': 'ListItem', position: 3, name: category.name, item: `${window.location.origin}/categories/${category.slug}` },
            ],
          }}
        />
      )}
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Link to="/shop" className="mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-[#208080] hover:underline">
          <ArrowLeft className="h-4 w-4" />
          {t.product.backToAll}
        </Link>

        {loading ? (
          <div className="space-y-6">
            <div className="h-24 animate-pulse rounded-[14px] bg-white" />
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="h-80 animate-pulse rounded-[14px] bg-white" />
              ))}
            </div>
          </div>
        ) : error || !category ? (
          <div className="medical-card p-10 text-center">
            <h1 className="mb-2 font-heading text-2xl font-bold text-[#243B3B]">{t.product.categoryUnavailable}</h1>
            <p className="mb-5 text-sm text-[#647878]">{error}</p>
            <Link to="/shop" className="btn-primary">
              {t.product.browseAll}
            </Link>
          </div>
        ) : (
          <>
            <div className="medical-card mb-8 p-7">
              <h1 className="font-heading text-3xl font-bold text-[#243B3B]">
                {translateCatalogText(category.name, lang)}
              </h1>
              {category.description && (
                <p className="mt-2 max-w-3xl text-sm text-[#647878]">
                  {translateCatalogText(category.description, lang)}
                </p>
              )}
            </div>

            {products.length === 0 ? (
              <div className="medical-card p-10 text-center text-sm text-[#647878]">
                {t.product.noCategoryProducts}
              </div>
            ) : (
              <div className="grid gap-7 sm:grid-cols-2 lg:grid-cols-3">
                {products.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};
