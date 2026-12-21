import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Filter, Search, SlidersHorizontal, X } from 'lucide-react';
import { fetchCategories, fetchProducts } from '../api/client';
import { ProductCard } from '../components/ProductCard';
import type { Category, Product } from '../types';

export const ShopPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showFilters, setShowFilters] = useState(false);

  const q = searchParams.get('q') || '';
  const category = searchParams.get('category') || '';
  const sort = searchParams.get('sort') || 'newest';
  const minPrice = searchParams.get('minPrice') || '';
  const maxPrice = searchParams.get('maxPrice') || '';
  const inStock = searchParams.get('inStock') === 'true';
  const page = Number(searchParams.get('page') || '1');

  const [searchInput, setSearchInput] = useState(q);

  useEffect(() => {
    setSearchInput(q);
  }, [q]);

  useEffect(() => {
    fetchCategories().then(setCategories).catch(() => {});
  }, []);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        setLoading(true);
        const res = await fetchProducts({
          q,
          category,
          sort,
          minPrice,
          maxPrice,
          inStock,
          page,
          limit: 12,
        });
        if (!active) return;
        setProducts(res.products);
        setTotal(res.pagination.total);
        setTotalPages(res.pagination.totalPages);
        setError(null);
      } catch {
        if (!active) return;
        setError('Unable to load products from the server.');
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [q, category, sort, minPrice, maxPrice, inStock, page]);

  const updateParam = (key: string, value: string) => {
    const next = new URLSearchParams(searchParams);
    if (value) {
      next.set(key, value);
    } else {
      next.delete(key);
    }
    if (key !== 'page') next.delete('page');
    setSearchParams(next);
  };

  const clearAllFilters = () => {
    setSearchInput('');
    setSearchParams({});
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateParam('q', searchInput.trim());
  };

  return (
    <div className="bg-[#F8FAFA] py-10">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h1 className="font-heading text-3xl font-bold text-[#243B3B] sm:text-4xl">
              Medical Apparel Catalogue
            </h1>
            <p className="mt-1 text-sm text-[#647878]">
              {loading ? 'Loading products...' : `${total} ${total === 1 ? 'product' : 'products'} available`}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setShowFilters((v) => !v)}
              className="btn-secondary gap-2 lg:hidden"
            >
              <SlidersHorizontal className="h-4 w-4" />
              Filters
            </button>
            <select
              value={sort}
              onChange={(e) => updateParam('sort', e.target.value)}
              aria-label="Sort products"
              className="medical-input w-48"
            >
              <option value="newest">Sort: Featured &amp; Newest</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="name_asc">Name: A to Z</option>
            </select>
          </div>
        </div>

        <div className="grid gap-8 lg:grid-cols-12">
          {/* Sidebar Filters */}
          <aside className={`lg:col-span-3 ${showFilters ? 'block' : 'hidden lg:block'}`}>
            <div className="medical-card space-y-6 p-5">
              <div className="flex items-center justify-between">
                <h2 className="flex items-center gap-2 font-heading text-base font-semibold text-[#243B3B]">
                  <Filter className="h-4 w-4 text-[#30B0C0]" />
                  Filter Products
                </h2>
                {(q || category || minPrice || maxPrice || inStock) && (
                  <button
                    type="button"
                    onClick={clearAllFilters}
                    className="flex items-center gap-1 text-xs font-medium text-[#208080] hover:underline"
                  >
                    <X className="h-3.5 w-3.5" />
                    Reset
                  </button>
                )}
              </div>

              <form onSubmit={handleSearchSubmit}>
                <label className="mb-1.5 block text-xs font-semibold uppercase text-[#243B3B]">
                  Search
                </label>
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#647878]" />
                  <input
                    type="search"
                    value={searchInput}
                    onChange={(e) => setSearchInput(e.target.value)}
                    placeholder="Name or SKU..."
                    className="medical-input pl-9"
                  />
                </div>
              </form>

              <div>
                <p className="mb-2 text-xs font-semibold uppercase text-[#243B3B]">Category</p>
                <div className="space-y-1">
                  <button
                    type="button"
                    onClick={() => updateParam('category', '')}
                    className={`w-full rounded-lg px-3 py-2 text-left text-sm transition-colors ${
                      !category ? 'bg-[#E0F0F0] font-semibold text-[#208080]' : 'text-[#647878] hover:bg-[#F8FAFA]'
                    }`}
                  >
                    All Categories
                  </button>
                  {categories.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => updateParam('category', cat.slug)}
                      className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm transition-colors ${
                        category === cat.slug
                          ? 'bg-[#E0F0F0] font-semibold text-[#208080]'
                          : 'text-[#647878] hover:bg-[#F8FAFA]'
                      }`}
                    >
                      <span className="truncate">{cat.name}</span>
                      {typeof cat.product_count === 'number' && (
                        <span className="text-xs opacity-75">{cat.product_count}</span>
                      )}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="mb-2 text-xs font-semibold uppercase text-[#243B3B]">Price Range (₹)</p>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="number"
                    min="0"
                    placeholder="Min"
                    value={minPrice}
                    onChange={(e) => updateParam('minPrice', e.target.value)}
                    className="medical-input px-3 py-2 text-xs"
                  />
                  <input
                    type="number"
                    min="0"
                    placeholder="Max"
                    value={maxPrice}
                    onChange={(e) => updateParam('maxPrice', e.target.value)}
                    className="medical-input px-3 py-2 text-xs"
                  />
                </div>
              </div>

              <label className="flex cursor-pointer items-center gap-2.5 text-sm text-[#243B3B]">
                <input
                  type="checkbox"
                  checked={inStock}
                  onChange={(e) => updateParam('inStock', e.target.checked ? 'true' : '')}
                  className="h-4 w-4 rounded border-[#E8EEEE] text-[#30B0C0] focus:ring-[#30B0C0]"
                />
                In-stock items only
              </label>
            </div>
          </aside>

          {/* Product Grid */}
          <div className="lg:col-span-9">
            {error && (
              <div className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                {error}
              </div>
            )}

            {loading ? (
              <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="h-80 animate-pulse rounded-[14px] border border-[#E8EEEE] bg-white" />
                ))}
              </div>
            ) : products.length === 0 ? (
              <div className="medical-card p-12 text-center">
                <h3 className="mb-2 font-heading text-lg font-semibold text-[#243B3B]">
                  No matching products found
                </h3>
                <p className="mb-5 text-sm text-[#647878]">
                  Try adjusting your search keywords, category, or price filters.
                </p>
                <button type="button" onClick={clearAllFilters} className="btn-secondary">
                  Clear All Filters
                </button>
              </div>
            ) : (
              <>
                <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
                  {products.map((product) => (
                    <ProductCard key={product.id} product={product} />
                  ))}
                </div>

                {totalPages > 1 && (
                  <div className="mt-10 flex items-center justify-center gap-2">
                    <button
                      type="button"
                      disabled={page <= 1}
                      onClick={() => updateParam('page', String(page - 1))}
                      className="btn-secondary px-4 py-2 text-xs disabled:opacity-50"
                    >
                      Previous
                    </button>
                    <span className="px-3 text-xs font-medium text-[#243B3B]">
                      Page {page} of {totalPages}
                    </span>
                    <button
                      type="button"
                      disabled={page >= totalPages}
                      onClick={() => updateParam('page', String(page + 1))}
                      className="btn-secondary px-4 py-2 text-xs disabled:opacity-50"
                    >
                      Next
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
