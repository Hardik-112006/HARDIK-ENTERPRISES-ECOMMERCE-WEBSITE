import React from 'react';
import { Filter, Search, X } from 'lucide-react';
import type { Category } from '../types';

interface ProductFiltersProps {
  categories: Category[];
  availableSizes: string[];
  availableColours: string[];
  searchInput: string;
  onSearchInputChange: (val: string) => void;
  onSearchSubmit: (e: React.FormEvent) => void;
  selectedCategory: string;
  selectedSize: string;
  selectedColour: string;
  minPrice: string;
  maxPrice: string;
  inStock: boolean;
  onFilterChange: (key: string, value: string) => void;
  onReset: () => void;
  hasActiveFilters: boolean;
}

export const ProductFilters: React.FC<ProductFiltersProps> = ({
  categories,
  availableSizes,
  availableColours,
  searchInput,
  onSearchInputChange,
  onSearchSubmit,
  selectedCategory,
  selectedSize,
  selectedColour,
  minPrice,
  maxPrice,
  inStock,
  onFilterChange,
  onReset,
  hasActiveFilters,
}) => {
  return (
    <div className="medical-card space-y-6 p-5">
      <div className="flex items-center justify-between">
        <h2 className="flex items-center gap-2 font-heading text-base font-semibold text-[#243B3B]">
          <Filter className="h-4 w-4 text-[#30B0C0]" />
          Filter Products
        </h2>
        {hasActiveFilters && (
          <button
            type="button"
            onClick={onReset}
            className="flex items-center gap-1 text-xs font-medium text-[#208080] hover:underline"
          >
            <X className="h-3.5 w-3.5" />
            Reset
          </button>
        )}
      </div>

      <form onSubmit={onSearchSubmit}>
        <label className="mb-1.5 block text-xs font-semibold uppercase text-[#243B3B]">
          Search
        </label>
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#647878]" />
          <input
            type="search"
            value={searchInput}
            onChange={(e) => onSearchInputChange(e.target.value)}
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
            onClick={() => onFilterChange('category', '')}
            className={`w-full rounded-lg px-3 py-2 text-left text-sm transition-colors ${
              !selectedCategory
                ? 'bg-[#E0F0F0] font-semibold text-[#208080]'
                : 'text-[#647878] hover:bg-[#F8FAFA]'
            }`}
          >
            All Categories
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => onFilterChange('category', cat.slug)}
              className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm transition-colors ${
                selectedCategory === cat.slug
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

      {availableSizes.length > 0 && (
        <div>
          <label htmlFor="filter-size" className="mb-1.5 block text-xs font-semibold uppercase text-[#243B3B]">
            Size
          </label>
          <select
            id="filter-size"
            value={selectedSize}
            onChange={(e) => onFilterChange('size', e.target.value)}
            className="medical-input py-2 text-xs"
          >
            <option value="">All Sizes</option>
            {availableSizes.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
      )}

      {availableColours.length > 0 && (
        <div>
          <label htmlFor="filter-colour" className="mb-1.5 block text-xs font-semibold uppercase text-[#243B3B]">
            Colour
          </label>
          <select
            id="filter-colour"
            value={selectedColour}
            onChange={(e) => onFilterChange('colour', e.target.value)}
            className="medical-input py-2 text-xs"
          >
            <option value="">All Colours</option>
            {availableColours.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
      )}

      <div>
        <p className="mb-2 text-xs font-semibold uppercase text-[#243B3B]">Price Range (₹)</p>
        <div className="grid grid-cols-2 gap-2">
          <input
            type="number"
            min="0"
            placeholder="Min"
            value={minPrice}
            onChange={(e) => onFilterChange('minPrice', e.target.value)}
            className="medical-input px-3 py-2 text-xs"
          />
          <input
            type="number"
            min="0"
            placeholder="Max"
            value={maxPrice}
            onChange={(e) => onFilterChange('maxPrice', e.target.value)}
            className="medical-input px-3 py-2 text-xs"
          />
        </div>
      </div>

      <label className="flex cursor-pointer items-center gap-2.5 text-sm text-[#243B3B]">
        <input
          type="checkbox"
          checked={inStock}
          onChange={(e) => onFilterChange('inStock', e.target.checked ? 'true' : '')}
          className="h-4 w-4 rounded border-[#E8EEEE] text-[#30B0C0] focus:ring-[#30B0C0]"
        />
        In-stock items only
      </label>
    </div>
  );
};
