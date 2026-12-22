import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, PackageCheck } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { translateCatalogText } from '../i18n/translations';
import { getProductImageSrcSet } from '../utils/imageSeo';
import type { Product } from '../types';

interface ProductCardProps {
  product: Product;
}

export const ProductCard: React.FC<ProductCardProps> = ({ product }) => {
  const { lang, t } = useLanguage();
  const [imgError, setImgError] = useState(false);
  const inStock = (product.total_stock ?? 0) > 0 && (product.available_variant_count ?? 1) > 0;
  const displayName = translateCatalogText(product.name, lang);
  const displayCategory = translateCatalogText(product.category_name, lang) || 'Medical Apparel';

  return (
    <article className="medical-card group flex flex-col overflow-hidden transition-transform duration-200 hover:-translate-y-0.5">
      <Link to={`/products/${product.slug}`} className="relative block aspect-[5/4] overflow-hidden bg-white">
        {product.image_url && !imgError ? (
          <img
            src={product.image_url}
            srcSet={getProductImageSrcSet(product.image_url)}
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            alt={product.image_alt || `${displayName} by Hardik Enterprises (${product.sku})`}
            title={product.image_alt || displayName}
            width={800}
            height={640}
            loading="lazy"
            decoding="async"
            onError={() => setImgError(true)}
            className="h-full w-full object-contain p-2 transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#F8FAFA] to-[#E0F0F0]/50 p-8 text-center">
            <PackageCheck className="mb-3 h-12 w-12 text-[#30B0C0]" />
            <span className="text-xs font-medium uppercase tracking-wider text-[#208080]">
              {displayCategory}
            </span>
          </div>
        )}
        <span
          className={`absolute right-3.5 top-3.5 rounded-full px-3 py-1 text-xs font-medium ${
            inStock ? 'bg-[#E0F0F0] text-[#208080]' : 'bg-amber-50 text-amber-700'
          }`}
        >
          {inStock ? t.product.available : t.product.onEnquiry}
        </span>
      </Link>

      <div className="flex flex-1 flex-col p-6">
        <div className="mb-1.5 flex items-center justify-between gap-2 text-xs text-[#647878]">
          <span className="truncate font-medium text-[#208080]">{displayCategory}</span>
          <span className="shrink-0 font-mono text-[11px]">{product.sku}</span>
        </div>

        <Link to={`/products/${product.slug}`}>
          <h3 className="mb-2 font-heading text-[19px] font-semibold leading-snug text-[#243B3B] transition-colors group-hover:text-[#208080]">
            {displayName}
          </h3>
        </Link>

        {product.short_description && (
          <p className="mb-5 line-clamp-2 text-sm text-[#647878]">{product.short_description}</p>
        )}

        <div className="mt-auto flex items-center justify-between border-t border-[#E8EEEE] pt-4">
          <div>
            <span className="font-heading text-xl font-bold text-[#243B3B]">
              ₹{Number(product.price).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
            </span>
            <p className="text-[11px] text-[#647878]">{t.product.exclGst}</p>
          </div>
          <Link
            to={`/products/${product.slug}`}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#E0F0F0] px-4 py-2.5 text-xs font-semibold text-[#208080] transition-colors hover:bg-[#30B0C0] hover:text-white"
          >
            {t.product.viewDetails}
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </article>
  );
};
