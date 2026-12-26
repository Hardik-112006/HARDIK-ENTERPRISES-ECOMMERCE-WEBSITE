import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Check, ChevronRight, Maximize2, Minus, PackageCheck, Plus, ShoppingBag, X } from 'lucide-react';
import { fetchProductBySlug } from '../api/client';
import { SeoHead } from '../components/SeoHead';
import { useCart } from '../context/CartContext';
import { useLanguage } from '../context/LanguageContext';
import { translateCatalogText } from '../i18n/translations';
import { getProductImageSrcSet } from '../utils/imageSeo';
import type { Product, ProductImage, ProductVariant } from '../types';

const COLOUR_SWATCH_MAP: Record<string, string> = {
  white: '#FFFFFF',
  green: '#2E8B57',
  'light green': '#86EFAC',
  blue: '#2563EB',
  'sky blue': '#38BDF8',
  'light blue': '#60A5FA',
  'dark blue': '#1E3A8A',
  'navy blue': '#172554',
  'blue check': '#60A5FA',
  'pink check': '#F472B6',
  maroon: '#800000',
  red: '#DC2626',
  pink: '#EC4899',
  standard: '#30B0C0',
};

export const ProductDetailsPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const { addItem } = useCart();
  const { lang, t } = useLanguage();

  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedVariant, setSelectedVariant] = useState<ProductVariant | null>(null);
  const [selectedSleeve, setSelectedSleeve] = useState<string>('');
  const [selectedFabric, setSelectedFabric] = useState<string>('');
  const [activeImage, setActiveImage] = useState<ProductImage | null>(null);
  const [imgError, setImgError] = useState(false);
  const [zoomOpen, setZoomOpen] = useState(false);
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
        const imgs = data.images || [];
        const primaryColourLc = imgs[0]?.colour?.toLowerCase();
        const variants = data.variants || [];
        const firstAvailable =
          (primaryColourLc &&
            variants.find(
              (v) => v.is_available && v.stock_quantity > 0 && v.colour.toLowerCase() === primaryColourLc
            )) ||
          variants.find((v) => v.is_available && v.stock_quantity > 0) ||
          variants[0] ||
          null;
        setSelectedVariant(firstAvailable);
        const firstSleeve = data.sleeve_options?.[0] || '';
        setSelectedSleeve(firstSleeve);
        setSelectedFabric(data.fabric_options?.[0] || '');
        const sleeveLc = firstSleeve.toLowerCase();
        const sleeveSlug = sleeveLc.replace(/\s+/g, '-');
        const matchesSleeve = (im: ProductImage) =>
          !sleeveLc ||
          im.image_url.toLowerCase().includes(sleeveSlug) ||
          im.image_alt?.toLowerCase().includes(sleeveLc);
        const firstSizeLc = (firstAvailable?.size || '').toLowerCase();
        const matchesSize = (im: ProductImage) => {
          if (!firstSizeLc) return false;
          if (firstSizeLc === 'string' || firstSizeLc === 'elastic') {
            return (
              im.image_url.toLowerCase().includes(firstSizeLc) ||
              (im.image_alt?.toLowerCase().includes(firstSizeLc) ?? false)
            );
          }
          if (firstSizeLc.includes('door') || firstSizeLc.includes('6/3')) {
            return (
              im.image_url.toLowerCase().includes('track') ||
              im.image_url.toLowerCase().includes('door') ||
              (im.image_alt?.toLowerCase().includes('track') ?? false)
            );
          }
          if (firstSizeLc.includes('3-fold')) {
            return (
              im.image_url.toLowerCase().includes('three-fold') ||
              (im.image_alt?.toLowerCase().includes('3-fold') ?? false)
            );
          }
          return false;
        };
        const colourImgs = firstAvailable
          ? imgs.filter(
              (im) =>
                im.colour?.toLowerCase() === firstAvailable.colour.toLowerCase() ||
                (firstAvailable.colour.toLowerCase() === 'standard' && imgs.length > 0)
            )
          : imgs;
        const pool = colourImgs.length > 0 ? colourImgs : imgs;
        const matchedImg =
          pool.find((im) => matchesSleeve(im) && matchesSize(im)) ||
          pool.find(matchesSize) ||
          pool.find(matchesSleeve) ||
          pool[0] ||
          null;
        setActiveImage(matchedImg);
        setImgError(false);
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
  const images = product?.images || [];
  const uniqueSizes = useMemo(() => [...new Set(variants.map((v) => v.size))], [variants]);
  const uniqueColours = useMemo(() => [...new Set(variants.map((v) => v.colour))], [variants]);

  const findImageForSelection = (colour: string, sleeve?: string, size?: string) => {
    const lc = colour.toLowerCase();
    const sleeveLc = (sleeve || '').toLowerCase();
    const sleeveSlug = sleeveLc.replace(/\s+/g, '-');
    const sizeLc = (size || '').toLowerCase();

    const matchesSleeve = (im: ProductImage) =>
      !sleeveLc ||
      im.image_url.toLowerCase().includes(sleeveSlug) ||
      (im.image_alt?.toLowerCase().includes(sleeveLc) ?? false);

    const matchesSize = (im: ProductImage) => {
      if (!sizeLc) return false;
      if (sizeLc === 'string' || sizeLc === 'elastic') {
        return (
          im.image_url.toLowerCase().includes(sizeLc) ||
          (im.image_alt?.toLowerCase().includes(sizeLc) ?? false)
        );
      }
      if (sizeLc.includes('door') || sizeLc.includes('6/3')) {
        return (
          im.image_url.toLowerCase().includes('track') ||
          im.image_url.toLowerCase().includes('door') ||
          (im.image_alt?.toLowerCase().includes('track') ?? false)
        );
      }
      if (sizeLc.includes('3-fold')) {
        return (
          im.image_url.toLowerCase().includes('three-fold') ||
          (im.image_alt?.toLowerCase().includes('3-fold') ?? false)
        );
      }
      return false;
    };

    const colourMatches = images.filter(
      (im) =>
        im.colour?.toLowerCase() === lc ||
        (lc === 'navy blue' && im.colour?.toLowerCase() === 'dark blue') ||
        (lc === 'dark blue' && im.colour?.toLowerCase() === 'navy blue')
    );

    const pool =
      colourMatches.length > 0
        ? colourMatches
        : lc === 'standard' && images.length > 0
          ? images
          : [];

    if (pool.length > 0) {
      const exactBoth = sleeveLc && sizeLc ? pool.find((im) => matchesSleeve(im) && matchesSize(im)) : undefined;
      if (exactBoth) return exactBoth;
      if (sizeLc) {
        const bySize = pool.find(matchesSize);
        if (bySize) return bySize;
        if ((sizeLc.includes('door') || sizeLc.includes('6/3')) && pool.length > 1) {
          return pool[1];
        }
      }
      if (sleeveLc) {
        const bySleeve = pool.find(matchesSleeve);
        if (bySleeve) return bySleeve;
      }
      return pool[0];
    }
    if (sleeveLc) {
      return images.find(matchesSleeve);
    }
    return undefined;
  };

  const syncImageForSelection = (colour: string, sleeve?: string, size?: string) => {
    const match = findImageForSelection(colour, sleeve, size);
    if (match) {
      setActiveImage(match);
      setImgError(false);
    }
  };

  const handleSelectSize = (size: string) => {
    if (!variants.length) return;
    const match =
      variants.find((v) => v.size === size && v.colour === selectedVariant?.colour) ||
      variants.find((v) => v.size === size);
    if (match) {
      setSelectedVariant(match);
      syncImageForSelection(match.colour, selectedSleeve, match.size);
    }
  };

  const handleSelectColour = (colour: string) => {
    if (!variants.length) return;
    const match =
      variants.find((v) => v.colour === colour && v.size === selectedVariant?.size) ||
      variants.find((v) => v.colour === colour);
    if (match) {
      setSelectedVariant(match);
      syncImageForSelection(colour, selectedSleeve, match.size);
    }
  };

  const handleSelectSleeve = (sleeve: string) => {
    setSelectedSleeve(sleeve);
    syncImageForSelection(selectedVariant?.colour || '', sleeve, selectedVariant?.size);
  };

  const isVariantSelectable = Boolean(
    selectedVariant && selectedVariant.is_available && selectedVariant.stock_quantity > 0
  );

  const minQty = Math.max(1, product?.min_order_quantity || 1);
  const maxStock = selectedVariant?.stock_quantity ?? 0;

  const activeUnitPrice = useMemo(() => {
    if (!product) return 0;
    if (selectedVariant) {
      const sleeveMap = selectedSleeve ? product.sleeve_size_pricing?.[selectedSleeve] : undefined;
      if (sleeveMap && sleeveMap[selectedVariant.size] !== undefined) {
        return Number(sleeveMap[selectedVariant.size]);
      }
      if (product.size_pricing && product.size_pricing[selectedVariant.size] !== undefined) {
        return Number(product.size_pricing[selectedVariant.size]);
      }
    }
    if (selectedVariant?.price !== undefined) {
      return Number(selectedVariant.price);
    }
    return Number(product.price);
  }, [product, selectedVariant, selectedSleeve]);

  const handleAddToCart = () => {
    if (!product || !selectedVariant || !isVariantSelectable) return;
    addItem({
      productId: product.id,
      slug: product.slug,
      name: product.name,
      sku: product.sku,
      imageUrl: activeImage?.image_url || product.image_url,
      variantId: selectedVariant.id,
      size: selectedVariant.size,
      colour: selectedVariant.colour,
      sleeveType: selectedSleeve || undefined,
      fabricType: selectedFabric || undefined,
      unitPrice: activeUnitPrice,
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

  const mainImageUrl = activeImage?.image_url || product.image_url;
  const mainImageAlt = activeImage?.image_alt || product.image_alt || `${displayName} (${product.sku})`;
  const hasExactColourPhoto =
    !selectedVariant ||
    images.length === 0 ||
    Boolean(findImageForSelection(selectedVariant.colour, selectedSleeve, selectedVariant.size));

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
            ...(mainImageUrl ? { image: mainImageUrl.startsWith('http') ? mainImageUrl : `${window.location.origin}${mainImageUrl}` } : {}),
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
          {/* Gallery */}
          <div className="space-y-4 lg:col-span-6">
            <div className="relative overflow-hidden rounded-[22px] border border-[#E8EEEE] bg-white shadow-card">
              {mainImageUrl && !imgError ? (
                <>
                  <img
                    src={mainImageUrl}
                    srcSet={getProductImageSrcSet(mainImageUrl)}
                    sizes="(max-width: 1024px) 100vw, 50vw"
                    alt={mainImageAlt}
                    title={mainImageAlt}
                    width={800}
                    height={640}
                    fetchPriority="high"
                    onError={() => setImgError(true)}
                    className="aspect-[5/4] w-full cursor-zoom-in bg-white object-contain p-3"
                    onClick={() => setZoomOpen(true)}
                  />
                  <button
                    type="button"
                    onClick={() => setZoomOpen(true)}
                    aria-label="Zoom product image"
                    className="absolute bottom-3 right-3 rounded-xl bg-white/90 p-2 text-[#243B3B] shadow-sm hover:bg-white"
                  >
                    <Maximize2 className="h-4 w-4" />
                  </button>
                </>
              ) : (
                <div className="flex aspect-[5/4] flex-col items-center justify-center bg-gradient-to-br from-[#F8FAFA] to-[#E0F0F0]/60 p-10 text-center">
                  <PackageCheck className="mb-3 h-16 w-16 text-[#30B0C0]" />
                  <p className="font-heading text-base font-semibold text-[#208080]">{displayName}</p>
                  <p className="mt-1 text-xs text-[#647878]">SKU: {product.sku}</p>
                </div>
              )}
            </div>

            {!hasExactColourPhoto && selectedVariant && (
              <p className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
                Dedicated photo for <strong>{selectedVariant.colour}</strong> is pending; showing primary reference photograph.
              </p>
            )}

            {images.length > 1 && (
              <div className="flex flex-wrap gap-3">
                {images.map((img) => {
                  const isActive = activeImage?.image_id === img.image_id;
                  return (
                    <button
                      key={img.image_id}
                      type="button"
                      onClick={() => {
                        setActiveImage(img);
                        setImgError(false);
                      }}
                      className={`overflow-hidden rounded-xl border-2 transition-all ${
                        isActive ? 'border-[#30B0C0] ring-2 ring-[#30B0C0]/30' : 'border-[#E8EEEE] hover:border-[#30B0C0]/60'
                      }`}
                    >
                      <img
                        src={img.image_url}
                        srcSet={getProductImageSrcSet(img.image_url)}
                        sizes="80px"
                        alt={img.image_alt}
                        width={80}
                        height={64}
                        loading="lazy"
                        className="h-16 w-20 bg-white object-contain p-1"
                      />
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Details */}
          <div className="medical-card p-6 sm:p-8 lg:col-span-6">
            <div className="mb-2 flex flex-wrap items-center gap-3">
              <span className="rounded-full bg-[#E0F0F0] px-3 py-1 text-xs font-semibold text-[#208080]">
                {displayCategory}
              </span>
              <span className="font-mono text-xs text-[#647878]">SKU: {product.sku}</span>
            </div>

            <h1 className="mb-3 font-heading text-3xl font-bold text-[#243B3B]">{displayName}</h1>

            <div className="mb-5 flex items-baseline gap-3">
              <span className="font-heading text-3xl font-bold text-[#208080]">
                ₹{activeUnitPrice.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
              </span>
              <span className="text-xs text-[#647878]">{t.product.exclApplicableGst}</span>
            </div>

            {product.description && (
              <p className="mb-6 text-sm leading-relaxed text-[#647878]">{product.description}</p>
            )}

            {variants.length > 0 && (
              <div className="mb-6 space-y-5 rounded-2xl border border-[#E8EEEE] bg-[#F8FAFA] p-5">
                {product.fabric_options && product.fabric_options.length > 0 && (
                  <div>
                    <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#243B3B]">
                      Fabric / Type: <span className="text-[#208080]">{selectedFabric}</span>
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {product.fabric_options.map((fab) => {
                        const active = selectedFabric === fab;
                        return (
                          <button
                            key={fab}
                            type="button"
                            onClick={() => setSelectedFabric(fab)}
                            className={`rounded-xl border px-4 py-2 text-xs font-semibold transition-colors ${
                              active
                                ? 'border-[#30B0C0] bg-[#30B0C0] text-white'
                                : 'border-[#E8EEEE] bg-white text-[#243B3B] hover:border-[#30B0C0]'
                            }`}
                          >
                            {fab}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {product.sleeve_options && product.sleeve_options.length > 0 && (
                  <div>
                    <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#243B3B]">
                      Sleeve Type: <span className="text-[#208080]">{selectedSleeve}</span>
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {product.sleeve_options.map((slv) => {
                        const active = selectedSleeve === slv;
                        return (
                          <button
                            key={slv}
                            type="button"
                            onClick={() => handleSelectSleeve(slv)}
                            className={`rounded-xl border px-4 py-2 text-xs font-semibold transition-colors ${
                              active
                                ? 'border-[#30B0C0] bg-[#30B0C0] text-white'
                                : 'border-[#E8EEEE] bg-white text-[#243B3B] hover:border-[#30B0C0]'
                            }`}
                          >
                            {slv}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div>
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#243B3B]">
                    {product.option_label || t.product.size}: <span className="text-[#208080]">{selectedVariant?.size}</span>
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
                      const swatchHex = COLOUR_SWATCH_MAP[colour.toLowerCase()] || '#CBD5E1';
                      return (
                        <button
                          key={colour}
                          type="button"
                          onClick={() => handleSelectColour(colour)}
                          className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors ${
                            active
                              ? 'border-[#30B0C0] bg-[#30B0C0] text-white'
                              : 'border-[#E8EEEE] bg-white text-[#243B3B] hover:border-[#30B0C0]'
                          }`}
                        >
                          <span
                            className="h-3.5 w-3.5 rounded-full border border-black/15"
                            style={{ backgroundColor: swatchHex }}
                          />
                          {colour}
                        </button>
                      );
                    })}
                  </div>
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

            {(product.fabric_details || product.short_description || product.wash_care || (product.min_order_quantity ?? 1) > 1) && (
              <div className="space-y-3 border-t border-[#E8EEEE] pt-6 text-sm">
                <h2 className="font-heading text-base font-semibold text-[#243B3B]">{t.product.specsTitle}</h2>
                {product.fabric_details && (
                  <div>
                    <span className="font-semibold text-[#243B3B]">{t.product.fabric}: </span>
                    <span className="text-[#647878]">{product.fabric_details}</span>
                  </div>
                )}
                {product.short_description && (
                  <div>
                    <span className="font-semibold text-[#243B3B]">Details: </span>
                    <span className="text-[#647878]">{product.short_description}</span>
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

      {/* Zoom Lightbox Modal */}
      {zoomOpen && mainImageUrl && (
        <div
          role="dialog"
          aria-label="Image preview"
          onClick={() => setZoomOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
        >
          <div className="relative max-w-3xl" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              onClick={() => setZoomOpen(false)}
              aria-label="Close preview"
              className="absolute -right-3 -top-3 rounded-full bg-white p-2 text-[#243B3B] shadow-md"
            >
              <X className="h-4 w-4" />
            </button>
            <img src={mainImageUrl} alt={mainImageAlt} className="max-h-[85vh] rounded-2xl bg-white object-contain" />
          </div>
        </div>
      )}
    </div>
  );
};
