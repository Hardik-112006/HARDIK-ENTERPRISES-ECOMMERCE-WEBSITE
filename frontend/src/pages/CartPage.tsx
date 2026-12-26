import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Minus, PackageCheck, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { SeoHead } from '../components/SeoHead';
import { useLanguage } from '../context/LanguageContext';
import { translateCatalogText } from '../i18n/translations';

export const CartPage: React.FC = () => {
  const { items, totalItems, subtotal, updateQuantity, removeItem } = useCart();
  const { lang, t } = useLanguage();

  if (items.length === 0) {
    return (
      <div className="bg-[#F8FAFA]/35 py-16">
        <SeoHead title="My Cart | Hardik Enterprises" description="Review your selected medical apparel items." noindex />
        <div className="mx-auto max-w-2xl px-4 text-center">
          <div className="medical-card p-10">
            <ShoppingBag className="mx-auto mb-4 h-12 w-12 text-[#30B0C0]" />
            <h1 className="mb-2 font-heading text-2xl font-bold text-[#243B3B]">{t.cart.emptyTitle}</h1>
            <p className="mb-6 text-sm text-[#647878]">{t.cart.emptyDesc}</p>
            <Link to="/shop" className="btn-primary gap-2">
              {t.cart.exploreProducts}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#F8FAFA]/35 py-10">
      <SeoHead title="My Cart | Hardik Enterprises" description="Review your selected medical apparel items." noindex />
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <h1 className="mb-2 font-heading text-3xl font-bold text-[#243B3B]">{t.cart.title}</h1>
        <p className="mb-8 text-sm text-[#647878]">{t.cart.subtitle}</p>

        <div className="grid gap-8 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-8">
            {items.map((item) => {
              const displayName = translateCatalogText(item.name, lang);
              return (
                <div
                  key={`${item.productId}-${item.variantId}-${item.sleeveType || ''}`}
                  className="medical-card flex flex-col gap-4 p-5 sm:flex-row sm:items-center"
                >
                  <div className="h-20 w-24 shrink-0 overflow-hidden rounded-xl border border-[#E8EEEE] bg-white p-1">
                    {item.imageUrl ? (
                      <img src={item.imageUrl} alt={displayName} className="h-full w-full object-contain" />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center">
                        <PackageCheck className="h-8 w-8 text-[#30B0C0]" />
                      </div>
                    )}
                  </div>

                  <div className="flex-1">
                    <Link
                      to={`/products/${item.slug}`}
                      className="font-heading text-base font-semibold text-[#243B3B] hover:text-[#208080]"
                    >
                      {displayName}
                    </Link>
                    <p className="mt-0.5 font-mono text-xs text-[#647878]">SKU: {item.sku}</p>
                    <div className="mt-1.5 flex flex-wrap gap-2 text-xs">
                      <span className="rounded-md bg-[#E0F0F0] px-2 py-0.5 font-medium text-[#208080]">
                        {t.product.size}: {item.size}
                      </span>
                      <span className="rounded-md bg-[#F8FAFA] px-2 py-0.5 font-medium text-[#243B3B]">
                        {t.product.colour}: {item.colour}
                      </span>
                      {item.sleeveType && (
                        <span className="rounded-md bg-[#E0F0F0]/70 px-2 py-0.5 font-medium text-[#208080]">
                          {item.sleeveType}
                        </span>
                      )}
                      {item.fabricType && (
                        <span className="rounded-md bg-[#E0F0F0]/70 px-2 py-0.5 font-medium text-[#208080]">
                          {item.fabricType}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-4 sm:flex-col sm:items-end">
                    <div className="text-right">
                      <p className="font-heading text-base font-bold text-[#243B3B]">
                        ₹{(item.unitPrice * item.quantity).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                      </p>
                      <p className="text-xs text-[#647878]">
                        ₹{item.unitPrice.toLocaleString('en-IN', { minimumFractionDigits: 2 })} {t.cart.perPiece}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <div className="flex items-center rounded-xl border border-[#E8EEEE] bg-white">
                        <button
                          type="button"
                          aria-label={`Decrease quantity for ${displayName}`}
                          onClick={() =>
                            updateQuantity(
                              item.productId,
                              item.variantId,
                              Math.max(item.minOrderQuantity || 1, item.quantity - 1),
                              item.sleeveType
                            )
                          }
                          className="p-2 text-[#243B3B] hover:bg-[#F8FAFA]"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="w-10 text-center text-xs font-semibold text-[#243B3B]">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          aria-label={`Increase quantity for ${displayName}`}
                          onClick={() => updateQuantity(item.productId, item.variantId, item.quantity + 1, item.sleeveType)}
                          className="p-2 text-[#243B3B] hover:bg-[#F8FAFA]"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <button
                        type="button"
                        aria-label={`Remove ${displayName}`}
                        onClick={() => removeItem(item.productId, item.variantId, item.sleeveType)}
                        className="rounded-xl border border-[#E8EEEE] p-2 text-red-500 transition-colors hover:bg-red-50"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <aside className="lg:col-span-4">
            <div className="medical-card sticky top-24 space-y-4 p-6">
              <h2 className="font-heading text-lg font-semibold text-[#243B3B]">{t.cart.summaryTitle}</h2>
              <div className="space-y-2 border-b border-[#E8EEEE] pb-4 text-sm">
                <div className="flex justify-between">
                  <span className="text-[#647878]">{t.cart.totalPieces}</span>
                  <span className="font-semibold text-[#243B3B]">{totalItems}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#647878]">{t.cart.estimatedSubtotal}</span>
                  <span className="font-heading text-lg font-bold text-[#208080]">
                    ₹{subtotal.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                  </span>
                </div>
              </div>
              <p className="text-xs leading-relaxed text-[#647878]">{t.cart.gstNote}</p>
              <Link to="/checkout" className="btn-primary w-full gap-2 py-3 text-center font-semibold">
                {t.cart.proceedCheckout}
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link to="/shop" className="btn-secondary w-full text-center text-xs">
                {t.cart.continueBrowsing}
              </Link>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
};
