import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { SlidersHorizontal } from 'lucide-react';
import { fetchCategories, fetchProducts } from '../api/client';
import { ErrorMessage } from '../components/ErrorMessage';
import { ProductGridSkeleton } from '../components/LoadingSkeleton';
import { ProductCard } from '../components/ProductCard';
import { ProductFilters } from '../components/ProductFilters';
import type { Category, Product } from '../types';

export const ShopPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [availableSizes, setAvailableSizes] = useState<string[]>([]);
  const [availableColours, setAvailableColours] = useState<string[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showFilters, setShowFilters] = useState(false);

  const q = searchParams.get('q') || '';
  const category = searchParams.get('category') || '';
  const size = searchParams.get('size') || '';
  const colour = searchParams.get('colour') || '';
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

  const loadProducts = async () => {
    try {
      setLoading(true);
      const res = await fetchProducts({
        q,
        category,
        size,
        colour,
        sort,
        minPrice,
        maxPrice,
        inStock,
        page,
        limit: 12,
      });
      setProducts(res.products);
      setTotal(res.pagination.total);
      setTotalPages(res.pagination.totalPages);
      if (res.facets) {
        setAvailableSizes(res.facets.sizes || []);
        setAvailableColours(res.facets.colours || []);
      }
      setError(null);
    } catch {
      setError('Unable to load products from the server.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProducts();
  }, [q, category, size, colour, sort, minPrice, maxPrice, inStock, page]);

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

  const hasActiveFilters = Boolean(q || category || size || colour || minPrice || maxPrice || inStock);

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
          <aside className={`lg:col-span-3 ${showFilters ? 'block' : 'hidden lg:block'}`}>
            <ProductFilters
              categories={categories}
              availableSizes={availableSizes}
              availableColours={availableColours}
              searchInput={searchInput}
              onSearchInputChange={setSearchInput}
              onSearchSubmit={handleSearchSubmit}
              selectedCategory={category}
              selectedSize={size}
              selectedColour={colour}
              minPrice={minPrice}
              maxPrice={maxPrice}
              inStock={inStock}
              onFilterChange={updateParam}
              onReset={clearAllFilters}
              hasActiveFilters={hasActiveFilters}
            />
          </aside>

          <div className="lg:col-span-9">
            {error && (
              <div className="mb-6">
                <ErrorMessage message={error} onRetry={loadProducts} />
              </div>
            )}

            {loading ? (
              <ProductGridSkeleton count={6} />
            ) : products.length === 0 ? (
              <div className="medical-card p-12 text-center">
                <h3 className="mb-2 font-heading text-lg font-semibold text-[#243B3B]">
                  No matching products found
                </h3>
                <p className="mb-5 text-sm text-[#647878]">
                  Try adjusting your search keywords, category, size, colour, or price filters.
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
