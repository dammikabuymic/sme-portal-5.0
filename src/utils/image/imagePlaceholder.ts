/**
 * Authoritative Image Placeholder and Fallback Utilities
 */

export const LOCAL_PRODUCT_PLACEHOLDER_PATH = '/images/placeholder-product.svg';

export const INLINE_PRODUCT_PLACEHOLDER_DATA_URI = 
  'data:image/svg+xml;utf8,' + encodeURIComponent(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400" width="400" height="400" fill="none">
  <rect width="400" height="400" fill="#F1F5F9" rx="16"/>
  <rect x="2" y="2" width="396" height="396" stroke="#E2E8F0" stroke-width="4" rx="14"/>
  <g transform="translate(140, 130)" stroke="#94A3B8" stroke-width="6" stroke-linecap="round" stroke-linejoin="round">
    <path d="M10 90 L60 40 L110 90" fill="none"/>
    <circle cx="35" cy="25" r="12" fill="#CBD5E1"/>
    <path d="M50 70 L80 40 L110 70" fill="none"/>
  </g>
  <rect x="100" y="250" width="200" height="14" rx="7" fill="#CBD5E1"/>
  <text x="200" y="315" font-family="system-ui, -apple-system, sans-serif" font-size="13" font-weight="600" fill="#94A3B8" text-anchor="middle">IMAGE UNAVAILABLE</text>
</svg>`);

export function sanitizeImageUrl(url: any): string | null {
  if (!url || typeof url !== 'string') return null;
  let trimmed = url.trim();
  if (!trimmed || trimmed === 'null' || trimmed === 'undefined' || trimmed === '[object Object]') {
    return null;
  }
  if (trimmed.startsWith('//')) {
    trimmed = `https:${trimmed}`;
  } else if (/^(images|assets|uploads)\//i.test(trimmed)) {
    trimmed = `/${trimmed}`;
  }
  // Validate protocol
  if (
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('/') ||
    trimmed.startsWith('data:image/') ||
    trimmed.startsWith('blob:')
  ) {
    return trimmed;
  }
  return null;
}

export function resolveProductImage(
  product: any,
  db?: { categories?: Array<{ id?: string; image?: string }> } | null,
  fallback?: string | null
): string {
  if (product) {
    if (Array.isArray(product.images)) {
      for (const candidate of product.images) {
        const clean = sanitizeImageUrl(candidate);
        if (clean) return clean;
      }
    }
    const directCandidates = [product.image, product.imageUrl, product.thumbnail];
    for (const candidate of directCandidates) {
      const clean = sanitizeImageUrl(candidate);
      if (clean) return clean;
    }
    if (Array.isArray(product.variants)) {
      for (const variant of product.variants) {
        const clean = sanitizeImageUrl(variant?.image);
        if (clean) return clean;
      }
    }
    if (product.categoryId && Array.isArray(db?.categories)) {
      const cat = db.categories.find((c) => c?.id === product.categoryId);
      const catImg = sanitizeImageUrl(cat?.image);
      if (catImg) return catImg;
    }
  }
  return sanitizeImageUrl(fallback) || LOCAL_PRODUCT_PLACEHOLDER_PATH;
}

export function resolveCategoryImage(
  category: any,
  db?: { products?: Array<any> } | null,
  fallback?: string | null
): string {
  const direct = sanitizeImageUrl(category?.image);
  if (direct) return direct;

  if (category?.id && Array.isArray(db?.products)) {
    const matchingProduct = db.products.find((p) => p?.categoryId === category.id);
    if (matchingProduct) {
      const resolved = resolveProductImage(matchingProduct, undefined, null);
      if (resolved !== LOCAL_PRODUCT_PLACEHOLDER_PATH) {
        return resolved;
      }
    }
  }

  return sanitizeImageUrl(fallback) || LOCAL_PRODUCT_PLACEHOLDER_PATH;
}

export function validateImageFile(file: File): { valid: boolean; error?: string } {
  const validTypes = ['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml'];
  if (!validTypes.includes(file.type)) {
    return { valid: false, error: 'Invalid file type. Only PNG, JPG, WebP, and SVG are supported.' };
  }
  if (file.size > 10 * 1024 * 1024) {
    return { valid: false, error: 'File size exceeds 10MB limit.' };
  }
  return { valid: true };
}

