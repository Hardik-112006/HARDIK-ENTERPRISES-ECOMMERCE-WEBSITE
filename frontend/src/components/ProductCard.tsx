import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, PackageCheck } from 'lucide-react';
import type { Product } from '../types';

interface ProductCardProps {
  product: Product;
}

export const ProductCard: React.FC<ProductCardProps> = ({ product }) => {
  const inStock = (product.total_stock ?? 0) > 0 && (product.available_variant_count ?? 1) > 0;

  return (
    <article className="medical-card group flex flex-col overflow-hidden transition-transform duration-200 hover:-translate-y-0.5">
      <Link to={`/products/${product.slug}`} className="relative block aspect-[4/3] overflow-hidden bg-[#F8FAFA]">
        {product.image_url ? (
          <img
            src={product.image_url}
            alt={product.name}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
            loading="lazy"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#F8FAFA] to-[#E0F0F0]/50 p-6 text-center">
            <PackageCheck className="mb-2 h-10 w-10 text-[#30B0C0]" />
            <span className="text-xs font-medium uppercase tracking-wider text-[#208080]">
              {product.category_name || 'Medical Apparel'}
            </span>
          </div>
        )}
        <span
          className={`absolute right-3 top-3 rounded-full px-2.5 py-1 text-[11px] font-medium ${
            inStock ? 'bg-[#E0F0F0] text-[#208080]' : 'bg-amber-50 text-amber-700'
          }`}
        >
          {inStock ? 'Available' : 'On Enquiry'}
        </span>
      </Link>

      <div className="flex flex-1 flex-col p-5">
        <div className="mb-1 flex items-center justify-between gap-2 text-xs text-[#647878]">
          <span className="truncate font-medium text-[#208080]">{product.category_name}</span>
          <span className="shrink-0 font-mono text-[11px]">{product.sku}</span>
        </div>

        <Link to={`/products/${product.slug}`}>
          <h3 className="mb-1.5 font-heading text-[18px] font-semibold leading-snug text-[#243B3B] transition-colors group-hover:text-[#208080]">
            {product.name}
          </h3>
        </Link>

        {product.short_description && (
          <p className="mb-4 line-clamp-2 text-sm text-[#647878]">{product.short_description}</p>
        )}

        <div className="mt-auto flex items-center justify-between border-t border-[#E8EEEE] pt-4">
          <div>
            <span className="font-heading text-lg font-bold text-[#243B3B]">
              ₹{Number(product.price).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
            </span>
            <p className="text-[11px] text-[#647878]">Excl. GST</p>
          </div>
          <Link
            to={`/products/${product.slug}`}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#E0F0F0] px-3.5 py-2 text-xs font-semibold text-[#208080] transition-colors hover:bg-[#30B0C0] hover:text-white"
          >
            View Details
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </article>
  );
};
