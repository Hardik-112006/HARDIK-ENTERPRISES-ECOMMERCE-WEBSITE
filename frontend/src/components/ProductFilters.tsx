import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { translateCatalogText } from '../i18n/translations';
import type { Category } from '../types';

export interface FilterDraft {
  categories: string[];
  sizes: string[];
  colours: string[];
  minPrice: string;
  maxPrice: string;
  inStock: boolean;
}

interface ProductFiltersProps {
  categories: Category[];
  availableSizes: string[];
  availableColours: string[];
  applied: FilterDraft;
  onApply: (draft: FilterDraft) => void;
  onClearAll: () => void;
  onClose: () => void;
}

export const ProductFilters: React.FC<ProductFiltersProps> = ({
  categories,
  availableSizes,
  availableColours,
  applied,
  onApply,
  onClearAll,
  onClose,
}) => {
  const { lang, t } = useLanguage();
  const [draft, setDraft] = useState<FilterDraft>(applied);

  useEffect(() => {
    setDraft(applied);
  }, [applied]);

  const toggleItem = (list: string[], val: string) =>
    list.includes(val) ? list.filter((item) => item !== val) : [...list, val];

  return (
    <div
      role="dialog"
      aria-label={t.shop.filtersButton}
      className="medical-card w-full p-5 sm:p-6"
    >
      <div className="mb-4 flex items-center justify-between border-b border-[#E8EEEE] pb-3">
        <h2 className="font-heading text-base font-semibold text-[#243B3B]">
          {t.shop.filtersButton}
        </h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close filters"
          className="rounded-lg p-1 text-[#647878] hover:bg-[#F8FAFA] hover:text-[#243B3B]"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        {/* Categories (Multi-select) */}
        <div>
          <p className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-[#243B3B]">
            {t.shop.categoryLabel}
          </p>
          <div className="max-h-48 space-y-1.5 overflow-y-auto pr-1">
            {categories.map((cat) => {
              const checked = draft.categories.includes(cat.slug);
              return (
                <label
                  key={cat.id}
                  className="flex cursor-pointer items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-xs text-[#243B3B] hover:bg-[#F8FAFA]"
                >
                  <span className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        setDraft({ ...draft, categories: toggleItem(draft.categories, cat.slug) })
                      }
                      className="h-4 w-4 rounded border-[#E8EEEE] text-[#30B0C0] focus:ring-[#30B0C0]"
                    />
                    <span>{translateCatalogText(cat.name, lang)}</span>
                  </span>
                  {typeof cat.product_count === 'number' && (
                    <span className="text-[11px] text-[#647878]">{cat.product_count}</span>
                  )}
                </label>
              );
            })}
          </div>
        </div>

        {/* Sizes (Multi-select) */}
        <div>
          <p className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-[#243B3B]">
            {t.shop.sizeLabel}
          </p>
          <div className="flex flex-wrap gap-2">
            {availableSizes.map((size) => {
              const active = draft.sizes.includes(size);
              return (
                <button
                  key={size}
                  type="button"
                  onClick={() => setDraft({ ...draft, sizes: toggleItem(draft.sizes, size) })}
                  className={`rounded-xl border px-3 py-1.5 text-xs font-medium transition-colors ${
                    active
                      ? 'border-[#30B0C0] bg-[#30B0C0] text-white'
                      : 'border-[#E8EEEE] bg-[#F8FAFA] text-[#243B3B] hover:border-[#30B0C0]'
                  }`}
                >
                  {size}
                </button>
              );
            })}
          </div>
        </div>

        {/* Colours (Multi-select) */}
        <div>
          <p className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-[#243B3B]">
            {t.shop.colourLabel}
          </p>
          <div className="flex flex-wrap gap-2">
            {availableColours.map((colour) => {
              const active = draft.colours.includes(colour);
              return (
                <button
                  key={colour}
                  type="button"
                  onClick={() => setDraft({ ...draft, colours: toggleItem(draft.colours, colour) })}
                  className={`rounded-xl border px-3 py-1.5 text-xs font-medium transition-colors ${
                    active
                      ? 'border-[#30B0C0] bg-[#30B0C0] text-white'
                      : 'border-[#E8EEEE] bg-[#F8FAFA] text-[#243B3B] hover:border-[#30B0C0]'
                  }`}
                >
                  {colour}
                </button>
              );
            })}
          </div>
        </div>

        {/* Price Range & Availability */}
        <div className="space-y-4">
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#243B3B]">
              {t.shop.priceRangeLabel}
            </p>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                min="0"
                placeholder={t.shop.minPlaceholder}
                value={draft.minPrice}
                onChange={(e) => setDraft({ ...draft, minPrice: e.target.value })}
                className="medical-input px-3 py-2 text-xs"
              />
              <input
                type="number"
                min="0"
                placeholder={t.shop.maxPlaceholder}
                value={draft.maxPrice}
                onChange={(e) => setDraft({ ...draft, maxPrice: e.target.value })}
                className="medical-input px-3 py-2 text-xs"
              />
            </div>
          </div>

          <label className="flex cursor-pointer items-center gap-2.5 text-xs font-medium text-[#243B3B]">
            <input
              type="checkbox"
              checked={draft.inStock}
              onChange={(e) => setDraft({ ...draft, inStock: e.target.checked })}
              className="h-4 w-4 rounded border-[#E8EEEE] text-[#30B0C0] focus:ring-[#30B0C0]"
            />
            {t.shop.inStockOnly}
          </label>
        </div>
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-end gap-3 border-t border-[#E8EEEE] pt-4">
        <button
          type="button"
          onClick={() => {
            onClearAll();
            onClose();
          }}
          className="btn-secondary px-4 py-2 text-xs"
        >
          {t.shop.clearAll}
        </button>
        <button
          type="button"
          onClick={() => {
            onApply(draft);
            onClose();
          }}
          className="btn-primary px-5 py-2 text-xs font-semibold"
        >
          {t.shop.applyFilters}
        </button>
      </div>
    </div>
  );
};
