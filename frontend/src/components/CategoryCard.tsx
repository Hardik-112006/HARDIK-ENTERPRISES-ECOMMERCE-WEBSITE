import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { translateCatalogText } from '../i18n/translations';
import type { Category } from '../types';

interface CategoryCardProps {
  category: Category;
}

export const CategoryCard: React.FC<CategoryCardProps> = ({ category }) => {
  const { lang, t } = useLanguage();
  const count = category.product_count ?? 0;

  return (
    <Link
      to={`/categories/${category.slug}`}
      className="medical-card group flex flex-col justify-between p-6 transition-all hover:border-[#30B0C0]"
    >
      <div>
        <div className="mb-3 flex items-center justify-between">
          <span className="inline-flex rounded-lg bg-[#E0F0F0] px-2.5 py-1 text-xs font-semibold text-[#208080]">
            {count} {count === 1 ? t.product.productCountSingle : t.product.productCountPlural}
          </span>
          <ArrowRight className="h-4 w-4 text-[#647878] transition-transform group-hover:translate-x-1 group-hover:text-[#30B0C0]" />
        </div>
        <h3 className="font-heading text-lg font-semibold text-[#243B3B] group-hover:text-[#208080]">
          {translateCatalogText(category.name, lang)}
        </h3>
        {category.description && (
          <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[#647878]">
            {translateCatalogText(category.description, lang)}
          </p>
        )}
      </div>
    </Link>
  );
};
