import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { fetchCategoryBySlug } from '../api/client';
import { ProductCard } from '../components/ProductCard';
import type { Category, Product } from '../types';

export const CategoryPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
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
        setError('Category not found or unable to load products.');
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
    <div className="bg-[#F8FAFA] py-12">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Link to="/shop" className="mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-[#208080] hover:underline">
          <ArrowLeft className="h-4 w-4" />
          Back to All Products
        </Link>

        {loading ? (
          <div className="space-y-6">
            <div className="h-24 animate-pulse rounded-[14px] bg-white" />
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="h-80 animate-pulse rounded-[14px] bg-white" />
              ))}
            </div>
          </div>
        ) : error || !category ? (
          <div className="medical-card p-10 text-center">
            <h1 className="mb-2 font-heading text-2xl font-bold text-[#243B3B]">Category Unavailable</h1>
            <p className="mb-5 text-sm text-[#647878]">{error}</p>
            <Link to="/shop" className="btn-primary">
              Browse All Products
            </Link>
          </div>
        ) : (
          <>
            <div className="medical-card mb-8 p-7">
              <h1 className="font-heading text-3xl font-bold text-[#243B3B]">{category.name}</h1>
              {category.description && (
                <p className="mt-2 max-w-3xl text-sm text-[#647878]">{category.description}</p>
              )}
            </div>

            {products.length === 0 ? (
              <div className="medical-card p-10 text-center text-sm text-[#647878]">
                No active products in this category right now.
              </div>
            ) : (
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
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
