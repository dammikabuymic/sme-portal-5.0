export function sanitizeProductContract(prod: any) {
  if (!prod) return null;
  const parseJsonIfString = (val: any, fallback: any) => {
    if (typeof val === 'string') {
      try { return JSON.parse(val); } catch (e) { return fallback; }
    }
    return val ?? fallback;
  };

  const images = Array.isArray(prod.images) ? prod.images : parseJsonIfString(prod.images, []);
  const reviews = Array.isArray(prod.reviews) ? prod.reviews : parseJsonIfString(prod.reviews, []);
  const variants = Array.isArray(prod.variants) ? prod.variants : parseJsonIfString(prod.variants, []);
  const badges = Array.isArray(prod.badges) ? prod.badges : parseJsonIfString(prod.badges, []);
  const attributes = typeof prod.attributes === 'object' && prod.attributes !== null ? prod.attributes : parseJsonIfString(prod.attributes, {});

  return {
    id: String(prod.id || ''),
    customId: prod.customId || prod.custom_id ? String(prod.customId || prod.custom_id) : undefined,
    sku: String(prod.sku || prod.id || ''),
    name: typeof prod.name === 'string' ? parseJsonIfString(prod.name, { en: prod.name }) : (prod.name || { en: '' }),
    description: typeof prod.description === 'string' ? parseJsonIfString(prod.description, { en: prod.description }) : (prod.description || { en: '' }),
    categoryId: String(prod.categoryId || prod.category_id || ''),
    price: Number(prod.price || 0),
    discountPrice: prod.discountPrice !== undefined ? Number(prod.discountPrice) : (prod.discount_price !== undefined ? Number(prod.discount_price) : undefined),
    images: Array.isArray(images) ? images : [],
    stock: Number(prod.stock || 0),
    isFeatured: Boolean(prod.isFeatured ?? prod.is_featured),
    rating: Number(prod.rating || 5),
    reviews: Array.isArray(reviews) ? reviews : [],
    weight: prod.weight !== undefined ? Number(prod.weight) : 0.2,
    variants: Array.isArray(variants) ? variants : [],
    attributes: typeof attributes === 'object' && attributes !== null ? attributes : {},
    badges: Array.isArray(badges) ? badges : [],
    notes: prod.notes || undefined,
    additionalInfo: prod.additionalInfo || undefined
  };
}
