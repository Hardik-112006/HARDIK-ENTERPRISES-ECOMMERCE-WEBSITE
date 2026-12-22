import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Check, ChevronRight, Minus, PackageCheck, Plus, ShoppingBag } from 'lucide-react';
import { fetchProductBySlug } from '../api/client';
import { SeoHead } from '../components/SeoHead';
import { useCart } from '../context/CartContext';
import { useLanguage } from '../context/LanguageContext';
import { translateCatalogText } from '../i18n/translations';
import type { Product, ProductVariant } from '../types';

export const ProductDetailsPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const { addItem } = useCart();
  const { lang, t } = useLanguage();

  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedVariant, setSelectedVariant] = useState<ProductVariant | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [addedFeedback, setAddedFeedback] = useState(false);

  useEffect(() => {
    if (!slug) return;
    let active = true;
    async function load() {
      try {
        setLoading(true);
        const data = await fetchProductBySlug(slug!);
        if (!active) return;
        setProduct(data);
        const variants = data.variants || [];
        const firstAvailable =
          variants.find((v) => v.is_available && v.stock_quantity > 0) || variants[0] || null;
        setSelectedVariant(firstAvailable);
        setQuantity(Math.max(1, data.min_order_quantity || 1));
        setError(null);
      } catch {
        if (!active) return;
        setError(t.product.notFoundTitle);
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [slug]);

  const variants = product?.variants || [];
  const uniqueSizes = useMemo(() => [...new Set(variants.map((v) => v.size))], [variants]);
  const uniqueColours = useMemo(() => [...new Set(variants.map((v) => v.colour))], [variants]);

  const handleSelectSize = (size: string) => {
    if (!variants.length) return;
    const match =
      variants.find((v) => v.size === size && v.colour === selectedVariant?.colour) ||
      variants.find((v) => v.size === size);
    if (match) setSelectedVariant(match);
  };

  const handleSelectColour = (colour: string) => {
    if (!variants.length) return;
    const match =
      variants.find((v) => v.colour === colour && v.size === selectedVariant?.size) ||
      variants.find((v) => v.colour === colour);
    if (match) setSelectedVariant(match);
  };

  const isVariantSelectable = Boolean(
    selectedVariant && selectedVariant.is_available && selectedVariant.stock_quantity > 0
  );

  const minQty = Math.max(1, product?.min_order_quantity || 1);
  const maxStock = selectedVariant?.stock_quantity ?? 0;

  const handleAddToCart = () => {
    if (!product || !selectedVariant || !isVariantSelectable) return;
    addItem({
      productId: product.id,
      slug: product.slug,
      name: product.name,
      sku: product.sku,
      imageUrl: product.image_url,
      variantId: selectedVariant.id,
      size: selectedVariant.size,
      colour: selectedVariant.colour,
      unitPrice: Number(product.price),
      quantity: Math.max(minQty, quantity),
      minOrderQuantity: minQty,
      maxStock,
    });
    setAddedFeedback(true);
    setTimeout(() => setAddedFeedback(false), 3000);
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-2">
          <div className="aspect-[4/3] animate-pulse rounded-[22px] bg-[#F8FAFA]" />
          <div className="space-y-4">
            <div className="h-8 w-2/3 animate-pulse rounded bg-[#F8FAFA]" />
            <div className="h-6 w-1/3 animate-pulse rounded bg-[#F8FAFA]" />
            <div className="h-32 animate-pulse rounded bg-[#F8FAFA]" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <h1 className="mb-2 font-heading text-2xl font-bold text-[#243B3B]">{t.product.notFoundTitle}</h1>
        <p className="mb-6 text-sm text-[#647878]">{error}</p>
        <Link to="/shop" className="btn-primary">
          {t.product.returnToShop}
        </Link>
      </div>
    );
  }

  const displayName = translateCatalogText(product.name, lang);
  const displayCategory = translateCatalogText(product.category_name, lang);
  const productUrl = `${window.location.origin}/products/${product.slug}`;
  const productMetaTitle = `${product.name}${product.fabric_details ? ` (${product.fabric_details})` : ''} - ${product.sku} | Hardik Enterprises`;
  const productMetaDesc = `Buy ${product.name} (${product.sku}) at ₹${Number(product.price).toFixed(2)}. ${[product.short_description, product.category_name].filter(Boolean).join(' · ')}.`;

  return (
    <div className="bg-white/40 py-10">
      <SeoHead
        title={productMetaTitle}
        description={productMetaDesc}
        canonicalPath={`/products/${product.slug}`}
        ogType="product"
        jsonLd={[
          {
            '@context': 'https://schema.org',
            '@type': 'Product',
            name: product.name,
            sku: product.sku,
            description: productMetaDesc,
            category: product.category_name || 'Medical Apparel',
            brand: { '@type': 'Brand', name: 'Hardik Enterprises' },
            offers: {
              '@type': 'Offer',
              url: productUrl,
              priceCurrency: 'INR',
              price: Number(product.price).toFixed(2),
              availability: 'https://schema.org/InStock',
            },
          },
          {
            '@context': 'https://schema.org',
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'Home', item: `${window.location.origin}/` },
              { '@type': 'ListItem', position: 2, name: 'Shop', item: `${window.location.origin}/shop` },
              ...(product.category_slug
                ? [{ '@type': 'ListItem', position: 3, name: product.category_name, item: `${window.location.origin}/categories/${product.category_slug}` }]
                : []),
              { '@type': 'ListItem', position: product.category_slug ? 4 : 3, name: product.name, item: productUrl },
            ],
          },
        ]}
      />
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <nav aria-label="Breadcrumb" className="mb-8 flex flex-wrap items-center gap-2 text-xs text-[#647878]">
          <Link to="/" className="hover:text-[#208080]">{t.common.home}</Link>
          <ChevronRight className="h-3.5 w-3.5" />
          <Link to="/shop" className="hover:text-[#208080]">{t.common.shop}</Link>
          {product.category_slug && (
            <>
              <ChevronRight className="h-3.5 w-3.5" />
              <Link to={`/categories/${product.category_slug}`} className="hover:text-[#208080]">
                {displayCategory}
              </Link>
            </>
          )}
          <ChevronRight className="h-3.5 w-3.5" />
          <span className="font-medium text-[#243B3B]">{displayName}</span>
        </nav>

        <div className="grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <div className="overflow-hidden rounded-[22px] border border-[#E8EEEE] bg-[#F8FAFA]">
              {product.image_url ? (
                <img src={product.image_url} alt={displayName} className="aspect-[4/3] w-full object-cover" />
              ) : (
                <div className="flex aspect-[4/3] flex-col items-center justify-center bg-gradient-to-br from-[#F8FAFA] to-[#E0F0F0]/60 p-10 text-center">
                  <PackageCheck className="mb-3 h-16 w-16 text-[#30B0C0]" />
                  <p className="font-heading text-base font-semibold text-[#208080]">{displayName}</p>
                  <p className="mt-1 text-xs text-[#647878]">SKU: {product.sku}</p>
                </div>
              )}
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="mb-2 flex flex-wrap items-center gap-3">
              <span className="rounded-full bg-[#E0F0F0] px-3 py-1 text-xs font-semibold text-[#208080]">
                {displayCategory}
              </span>
              <span className="font-mono text-xs text-[#647878]">SKU: {product.sku}</span>
            </div>

            <h1 className="mb-3 font-heading text-3xl font-bold text-[#243B3B]">{displayName}</h1>

            <div className="mb-5 flex items-baseline gap-3">
              <span className="font-heading text-3xl font-bold text-[#208080]">
                ₹{Number(product.price).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
              </span>
              <span className="text-xs text-[#647878]">{t.product.exclApplicableGst}</span>
            </div>

            {product.description && (
              <p className="mb-6 text-sm leading-relaxed text-[#647878]">{product.description}</p>
            )}

            {variants.length > 0 && (
              <div className="mb-6 space-y-5 rounded-2xl border border-[#E8EEEE] bg-[#F8FAFA] p-5">
                <div>
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#243B3B]">
                    {t.product.size}: <span className="text-[#208080]">{selectedVariant?.size}</span>
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {uniqueSizes.map((size) => {
                      const active = selectedVariant?.size === size;
                      return (
                        <button
                          key={size}
                          type="button"
                          onClick={() => handleSelectSize(size)}
                          className={`rounded-xl border px-4 py-2 text-xs font-semibold transition-colors ${
                            active
                              ? 'border-[#30B0C0] bg-[#30B0C0] text-white'
                              : 'border-[#E8EEEE] bg-white text-[#243B3B] hover:border-[#30B0C0]'
                          }`}
                        >
                          {size}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#243B3B]">
                    {t.product.colour}: <span className="text-[#208080]">{selectedVariant?.colour}</span>
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {uniqueColours.map((colour) => {
                      const active = selectedVariant?.colour === colour;
                      return (
                        <button
                          key={colour}
                          type="button"
                          onClick={() => handleSelectColour(colour)}
                          className={`rounded-xl border px-4 py-2 text-xs font-semibold transition-colors ${
                            active
                              ? 'border-[#30B0C0] bg-[#30B0C0] text-white'
                              : 'border-[#E8EEEE] bg-white text-[#243B3B] hover:border-[#30B0C0]'
                          }`}
                        >
                          {colour}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex items-center justify-between border-t border-[#E8EEEE] pt-3 text-xs">
                  <span className="text-[#647878]">{t.product.availability}</span>
                  {isVariantSelectable ? (
                    <span className="font-semibold text-[#208080]">
                      {t.product.inStockCount.replace('{count}', String(selectedVariant?.stock_quantity ?? 0))}
                    </span>
                  ) : (
                    <span className="font-semibold text-amber-700">{t.product.currentlyUnavailable}</span>
                  )}
                </div>
              </div>
            )}

            <div className="mb-8 flex flex-wrap items-center gap-4">
              <div className="flex items-center rounded-xl border border-[#E8EEEE] bg-white">
                <button
                  type="button"
                  aria-label="Decrease quantity"
                  onClick={() => setQuantity((q) => Math.max(minQty, q - 1))}
                  className="p-3 text-[#243B3B] hover:bg-[#F8FAFA]"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <input
                  type="number"
                  min={minQty}
                  max={maxStock > 0 ? maxStock : undefined}
                  value={quantity}
                  onChange={(e) => {
                    const val = Number.parseInt(e.target.value, 10) || minQty;
                    setQuantity(Math.max(minQty, maxStock > 0 ? Math.min(val, maxStock) : val));
                  }}
                  aria-label="Quantity"
                  className="w-16 border-x border-[#E8EEEE] py-2.5 text-center text-sm font-semibold text-[#243B3B] focus:outline-none"
                />
                <button
                  type="button"
                  aria-label="Increase quantity"
                  onClick={() =>
                    setQuantity((q) => (maxStock > 0 ? Math.min(maxStock, q + 1) : q + 1))
                  }
                  className="p-3 text-[#243B3B] hover:bg-[#F8FAFA]"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>

              <button
                type="button"
                disabled={!isVariantSelectable}
                onClick={handleAddToCart}
                className="btn-primary flex-1 gap-2 py-3.5 text-sm font-semibold"
              >
                {addedFeedback ? (
                  <>
                    <Check className="h-4 w-4" />
                    {t.product.addedToCart}
                  </>
                ) : (
                  <>
                    <ShoppingBag className="h-4 w-4" />
                    {t.product.addToCart}
                  </>
                )}
              </button>
            </div>

            {addedFeedback && (
              <div className="mb-6 flex items-center justify-between rounded-xl border border-[#30B0C0]/40 bg-[#E0F0F0]/60 px-4 py-3 text-sm text-[#243B3B]">
                <span>{t.product.addedBanner}</span>
                <Link to="/cart" className="font-semibold text-[#208080] underline">
                  {t.product.viewCart}
                </Link>
              </div>
            )}

            {(product.fabric_details || product.wash_care || (product.min_order_quantity ?? 1) > 1) && (
              <div className="space-y-3 border-t border-[#E8EEEE] pt-6 text-sm">
                <h2 className="font-heading text-base font-semibold text-[#243B3B]">{t.product.specsTitle}</h2>
                {product.fabric_details && (
                  <div>
                    <span className="font-semibold text-[#243B3B]">{t.product.fabric}: </span>
                    <span className="text-[#647878]">{product.fabric_details}</span>
                  </div>
                )}
                {product.wash_care && (
                  <div>
                    <span className="font-semibold text-[#243B3B]">{t.product.washCare}: </span>
                    <span className="text-[#647878]">{product.wash_care}</span>
                  </div>
                )}
                {(product.min_order_quantity ?? 1) > 1 && (
                  <div>
                    <span className="font-semibold text-[#243B3B]">{t.product.moq}: </span>
                    <span className="text-[#647878]">
                      {product.min_order_quantity} {t.product.pieces}
                    </span>
                  </div>
                )}
              </div>
            )}

            <div className="mt-6 rounded-xl border border-[#E8EEEE] bg-[#F8FAFA] p-4 text-xs text-[#647878]">
              {t.product.bulkPrompt}{' '}
              <Link to="/bulk-orders" className="font-semibold text-[#208080] hover:underline">
                {t.product.bulkLink}
              </Link>
              .
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
