import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ChevronDown, Search, SlidersHorizontal, X } from 'lucide-react';
import { fetchCategories, fetchProducts } from '../api/client';
import { ErrorMessage } from '../components/ErrorMessage';
import { ProductGridSkeleton } from '../components/LoadingSkeleton';
import { ProductCard } from '../components/ProductCard';
import { ProductFilters, type FilterDraft } from '../components/ProductFilters';
import { SeoHead } from '../components/SeoHead';
import { useLanguage } from '../context/LanguageContext';
import type { Category, Product } from '../types';

export const ShopPage: React.FC = () => {
  const { t } = useLanguage();
  const [searchParams, setSearchParams] = useSearchParams();
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [availableSizes, setAvailableSizes] = useState<string[]>([]);
  const [availableColours, setAvailableColours] = useState<string[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filtersOpen, setFiltersOpen] = useState(false);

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
      setError(t.shop.loadError);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProducts();
  }, [q, category, size, colour, sort, minPrice, maxPrice, inStock, page]);

  const appliedDraft: FilterDraft = {
    categories: category ? category.split(',').filter(Boolean) : [],
    sizes: size ? size.split(',').filter(Boolean) : [],
    colours: colour ? colour.split(',').filter(Boolean) : [],
    minPrice,
    maxPrice,
    inStock,
  };

  const activeFilterCount =
    appliedDraft.categories.length +
    appliedDraft.sizes.length +
    appliedDraft.colours.length +
    (minPrice ? 1 : 0) +
    (maxPrice ? 1 : 0) +
    (inStock ? 1 : 0);

  const handleApplyFilters = (draft: FilterDraft) => {
    const next = new URLSearchParams(searchParams);
    if (draft.categories.length) next.set('category', draft.categories.join(','));
    else next.delete('category');

    if (draft.sizes.length) next.set('size', draft.sizes.join(','));
    else next.delete('size');

    if (draft.colours.length) next.set('colour', draft.colours.join(','));
    else next.delete('colour');

    if (draft.minPrice) next.set('minPrice', draft.minPrice);
    else next.delete('minPrice');

    if (draft.maxPrice) next.set('maxPrice', draft.maxPrice);
    else next.delete('maxPrice');

    if (draft.inStock) next.set('inStock', 'true');
    else next.delete('inStock');

    next.delete('page');
    setSearchParams(next);
  };

  const clearAllFilters = () => {
    setSearchInput('');
    setSearchParams({});
  };

  const updateParam = (key: string, value: string) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== 'page') next.delete('page');
    setSearchParams(next);
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateParam('q', searchInput.trim());
  };

  return (
    <div className="bg-[#F8FAFA]/35 py-10">
      <SeoHead
        title="Shop Medical Aprons, Scrubs & Hospital Linen | Hardik Enterprises"
        description="Browse cotton and T/C medical aprons, OT scrub suits, hospital bedsheets, and healthcare textiles with transparent INR pricing."
        canonicalPath="/shop"
      />
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h1 className="font-heading text-3xl font-bold text-[#243B3B] sm:text-4xl">
              {t.shop.title}
            </h1>
            <p className="mt-1 text-sm text-[#647878]">
              {loading
                ? t.shop.loading
                : `${total} ${total === 1 ? t.shop.productAvailable : t.shop.productsAvailable}`}
            </p>
          </div>
        </div>

        {/* Unified Search + Filters Button + Sort Toolbar */}
        <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center">
          <form onSubmit={handleSearchSubmit} className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#647878]" />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder={t.shop.searchPlaceholder}
              aria-label={t.shop.searchPlaceholder}
              className="medical-input py-3 pl-10 pr-4"
            />
          </form>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setFiltersOpen((v) => !v)}
              aria-expanded={filtersOpen}
              className={`inline-flex items-center gap-2 rounded-xl border px-4 py-3 text-sm font-medium transition-colors ${
                filtersOpen || activeFilterCount > 0
                  ? 'border-[#30B0C0] bg-[#E0F0F0] text-[#208080]'
                  : 'border-[#E8EEEE] bg-white text-[#243B3B] hover:border-[#30B0C0]'
              }`}
            >
              <SlidersHorizontal className="h-4 w-4" />
              <span>{t.shop.filtersButton}</span>
              {activeFilterCount > 0 && (
                <span className="flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#30B0C0] px-1.5 text-[11px] font-semibold text-white">
                  {activeFilterCount}
                </span>
              )}
              <ChevronDown className={`h-4 w-4 transition-transform ${filtersOpen ? 'rotate-180' : ''}`} />
            </button>

            <select
              value={sort}
              onChange={(e) => updateParam('sort', e.target.value)}
              aria-label="Sort products"
              className="medical-input w-full py-3 sm:w-52"
            >
              <option value="newest">{t.shop.sortFeatured}</option>
              <option value="price_asc">{t.shop.sortPriceAsc}</option>
              <option value="price_desc">{t.shop.sortPriceDesc}</option>
              <option value="name_asc">{t.shop.sortNameAsc}</option>
            </select>

            {(activeFilterCount > 0 || q) && (
              <button
                type="button"
                onClick={clearAllFilters}
                className="inline-flex items-center gap-1 rounded-xl border border-[#E8EEEE] bg-white px-3 py-3 text-xs font-medium text-[#208080] hover:bg-[#E0F0F0]/50"
              >
                <X className="h-3.5 w-3.5" />
                {t.shop.clearAll}
              </button>
            )}
          </div>
        </div>

        {/* Collapsible Popover / Responsive Filter Panel */}
        {filtersOpen && (
          <div className="mb-8">
            <ProductFilters
              categories={categories}
              availableSizes={availableSizes}
              availableColours={availableColours}
              applied={appliedDraft}
              onApply={handleApplyFilters}
              onClearAll={clearAllFilters}
              onClose={() => setFiltersOpen(false)}
            />
          </div>
        )}

        {/* Full-Width Expanded Product Grid */}
        {error && (
          <div className="mb-6">
            <ErrorMessage message={error} onRetry={loadProducts} />
          </div>
        )}

        {loading ? (
          <ProductGridSkeleton count={6} columnsClass="grid gap-7 sm:grid-cols-2 lg:grid-cols-3" />
        ) : products.length === 0 ? (
          <div className="medical-card p-12 text-center">
            <h3 className="mb-2 font-heading text-lg font-semibold text-[#243B3B]">
              {t.shop.noMatchTitle}
            </h3>
            <p className="mb-5 text-sm text-[#647878]">{t.shop.noMatchDesc}</p>
            <button type="button" onClick={clearAllFilters} className="btn-secondary">
              {t.shop.clearAll}
            </button>
          </div>
        ) : (
          <>
            <div className="grid gap-7 sm:grid-cols-2 lg:grid-cols-3">
              {products.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>

            {totalPages > 1 && (
              <div className="mt-10 flex items-center justify-center gap-3">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => updateParam('page', String(page - 1))}
                  className="btn-secondary px-4 py-2 text-xs disabled:opacity-50"
                >
                  {t.shop.previous}
                </button>
                <span className="px-3 text-xs font-medium text-[#243B3B]">
                  {t.shop.pageOf
                    .replace('{page}', String(page))
                    .replace('{totalPages}', String(totalPages))}
                </span>
                <button
                  type="button"
                  disabled={page >= totalPages}
                  onClick={() => updateParam('page', String(page + 1))}
                  className="btn-secondary px-4 py-2 text-xs disabled:opacity-50"
                >
                  {t.shop.next}
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};
