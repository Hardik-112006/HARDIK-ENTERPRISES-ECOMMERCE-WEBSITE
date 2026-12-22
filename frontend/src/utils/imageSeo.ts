/**
 * Builds a responsive WebP srcset for Hardik Enterprises product images
 * that have a companion `-400w.webp` variant.
 */
export function getProductImageSrcSet(imageUrl?: string | null): string | undefined {
  if (!imageUrl) return undefined;
  if (imageUrl.startsWith('/images/products/') && imageUrl.endsWith('.webp') && !imageUrl.endsWith('-400w.webp')) {
    const base = imageUrl.slice(0, -'.webp'.length);
    return `${base}-400w.webp 400w, ${imageUrl} 800w`;
  }
  return undefined;
}
