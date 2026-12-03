import { isUseNeon, getNeonSql, getCachedDb, readDatabase, writeDatabase, invalidateAppCache } from '../../kernel';
import { isProductionEnvironment } from '../../core/environment';
import { ProductEntity } from './catalogTypes';
import { generateProductId, normalizeCustomId, isDuplicateCustomId, resolveCanonicalTenantId } from '../../../utils/idGenerator';
import { assertStoreOnboardingCompleted } from '../../middleware/tenantGuard';

export async function createProductRecord(
  product: Partial<ProductEntity>,
  tenantId: string = 'default-tenant'
): Promise<ProductEntity> {
  await assertStoreOnboardingCompleted(tenantId, 'creating products');
  invalidateAppCache('catalog_prods:');
  const id = product.id || generateProductId();
  const customId = normalizeCustomId(product.customId);
  const sku = product.sku || `SKU-${id.slice(0, 12)}`;
  const nameJson = typeof product.name === 'string' ? { en: product.name } : (product.name || { en: 'Product' });
  const descJson = typeof product.description === 'string' ? { en: product.description } : (product.description || { en: '' });
  const imagesJson = Array.isArray(product.images) && product.images.length > 0
    ? product.images
    : ['https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&q=80&w=800'];
  const price = Number(product.price || 0);
  const discountPrice = product.discountPrice ? Number(product.discountPrice) : null;
  const stock = Number(product.stock ?? 100);
  const categoryId = product.categoryId || 'organic-foods';
  const isFeatured = Boolean(product.isFeatured);
  const rating = Number(product.rating || 5);
  const reviewsJson = Array.isArray(product.reviews) ? product.reviews : [];
  const variantsJson = Array.isArray(product.variants) ? product.variants : [];
  const attributesJson = product.attributes || {};
  const notesJson = product.notes || {};
  const additionalInfoJson = product.additionalInfo || {};
  const badgesStr = Array.isArray(product.badges) ? product.badges.join(',') : (product.badges || 'IN_STOCK');
  const weight = product.weight ? Number(product.weight) : null;
  const now = new Date().toISOString();

  const dbCheck = getCachedDb() || readDatabase();
  if (customId && Array.isArray(dbCheck?.products) && isDuplicateCustomId(dbCheck.products, customId, id, tenantId)) {
    throw new Error(`DUPLICATE_CUSTOM_ID: Product custom ID '${customId}' is already assigned in tenant '${tenantId}'.`);
  }

  const entity: ProductEntity = {
    id,
    customId,
    sku,
    name: nameJson,
    description: descJson,
    categoryId,
    price,
    discountPrice: discountPrice || undefined,
    images: imagesJson,
    stock,
    isFeatured,
    rating,
    reviews: reviewsJson,
    variants: variantsJson,
    attributes: attributesJson,
    notes: notesJson,
    additionalInfo: additionalInfoJson,
    badges: Array.isArray(product.badges) ? product.badges : ['IN_STOCK'],
    weight: weight || undefined,
    tenantId,
    createdAt: now,
    isSampleSeed: product.isSampleSeed ?? false,
    seedIndustryId: product.seedIndustryId || undefined,
    seedBatchId: product.seedBatchId || undefined,
    isCustomized: product.isCustomized ?? true
  };

  if (isUseNeon() && getNeonSql()) {
    const neonSql = getNeonSql();
    const dbTenantId = resolveCanonicalTenantId(tenantId);
    try {
      if (customId) {
        const dupRows = await neonSql`
          SELECT id FROM products
          WHERE tenant_id = ${dbTenantId} AND UPPER(custom_id) = ${customId} AND id != ${id}
          LIMIT 1;
        `;
        if (dupRows && dupRows.length > 0) {
          throw new Error(`DUPLICATE_CUSTOM_ID: Product custom ID '${customId}' is already assigned.`);
        }
      }
      await neonSql`
        INSERT INTO products (
          id, custom_id, name, description, category_id, price, discount_price, images, 
          stock, is_featured, rating, reviews, sku, weight, variants, 
          attributes, notes, additional_info, badges, tenant_id,
          is_sample_seed, seed_industry_id, seed_batch_id, is_customized, created_at
        ) VALUES (
          ${id},
          ${customId || null},
          ${JSON.stringify(nameJson)},
          ${JSON.stringify(descJson)},
          ${categoryId},
          ${price},
          ${discountPrice},
          ${JSON.stringify(imagesJson)},
          ${stock},
          ${isFeatured},
          ${rating},
          ${JSON.stringify(reviewsJson)},
          ${sku},
          ${weight},
          ${JSON.stringify(variantsJson)},
          ${JSON.stringify(attributesJson)},
          ${JSON.stringify(notesJson)},
          ${JSON.stringify(additionalInfoJson)},
          ${badgesStr},
          ${dbTenantId},
          ${entity.isSampleSeed || false},
          ${entity.seedIndustryId || null},
          ${entity.seedBatchId || null},
          ${entity.isCustomized ?? true},
          CURRENT_TIMESTAMP
        )
        ON CONFLICT (id) DO UPDATE SET
          custom_id = EXCLUDED.custom_id,
          name = EXCLUDED.name,
          description = EXCLUDED.description,
          category_id = EXCLUDED.category_id,
          price = EXCLUDED.price,
          discount_price = EXCLUDED.discount_price,
          images = EXCLUDED.images,
          stock = EXCLUDED.stock,
          is_featured = EXCLUDED.is_featured,
          rating = EXCLUDED.rating,
          sku = EXCLUDED.sku,
          weight = EXCLUDED.weight,
          variants = EXCLUDED.variants,
          badges = EXCLUDED.badges,
          is_sample_seed = EXCLUDED.is_sample_seed,
          seed_industry_id = EXCLUDED.seed_industry_id,
          seed_batch_id = EXCLUDED.seed_batch_id,
          is_customized = EXCLUDED.is_customized,
          updated_at = CURRENT_TIMESTAMP;
      `;
    } catch (err: any) {
      if (err.message?.includes('DUPLICATE_CUSTOM_ID')) {
        throw err;
      }
      console.error('[CatalogRepository] Error inserting product into Neon:', err.message);
      if (isProductionEnvironment()) {
        throw new Error('FAIL_CLOSED: Failed to create product in PostgreSQL: ' + err.message);
      }
    }
  } else if (isProductionEnvironment()) {
    throw new Error('FAIL_CLOSED: Authoritative Neon PostgreSQL database connection is unavailable in production.');
  }

  const db = getCachedDb() || readDatabase();
  if (!Array.isArray(db.products)) db.products = [];
  const canonicalTenantId = resolveCanonicalTenantId(tenantId);
  const existingIndex = db.products.findIndex((p: any) => p.id === entity.id && resolveCanonicalTenantId(p.tenantId) === canonicalTenantId);
  if (existingIndex >= 0) {
    db.products[existingIndex] = entity;
  } else {
    db.products.unshift(entity);
  }
  await writeDatabase(db);

  return entity;
}

export async function updateProductRecord(
  id: string,
  updates: Partial<ProductEntity>,
  getProductById: (id: string, tenantId: string) => Promise<ProductEntity | null>,
  tenantId: string = 'default-tenant'
): Promise<ProductEntity> {
  await assertStoreOnboardingCompleted(tenantId, 'updating products');
  invalidateAppCache('catalog_prods:');
  const existing = await getProductById(id, tenantId);
  if (!existing) {
    throw new Error(`Product with ID '${id}' not found`);
  }

  const resolvedCustomId = updates.customId !== undefined ? normalizeCustomId(updates.customId) : existing.customId;
  const dbCheck = getCachedDb() || readDatabase();
  if (resolvedCustomId && Array.isArray(dbCheck?.products) && isDuplicateCustomId(dbCheck.products, resolvedCustomId, existing.id, tenantId)) {
    throw new Error(`DUPLICATE_CUSTOM_ID: Product custom ID '${resolvedCustomId}' is already assigned in tenant '${tenantId}'.`);
  }

  const merged: ProductEntity = {
    ...existing,
    ...updates,
    customId: resolvedCustomId,
    id: existing.id,
    tenantId: existing.tenantId || tenantId
  };

  if (isUseNeon() && getNeonSql()) {
    const neonSql = getNeonSql();
    const dbTenantId = resolveCanonicalTenantId(tenantId);
    try {
      if (resolvedCustomId) {
        const dupRows = await neonSql`
          SELECT id FROM products
          WHERE tenant_id = ${dbTenantId} AND UPPER(custom_id) = ${resolvedCustomId} AND id != ${id}
          LIMIT 1;
        `;
        if (dupRows && dupRows.length > 0) {
          throw new Error(`DUPLICATE_CUSTOM_ID: Product custom ID '${resolvedCustomId}' is already assigned.`);
        }
      }
      const nameJson = typeof merged.name === 'string' ? { en: merged.name } : merged.name;
      const descJson = typeof merged.description === 'string' ? { en: merged.description } : merged.description;
      const badgesStr = Array.isArray(merged.badges) ? merged.badges.join(',') : (merged.badges || '');

      await neonSql`
        UPDATE products SET
          custom_id = ${resolvedCustomId || null},
          name = ${JSON.stringify(nameJson)},
          description = ${JSON.stringify(descJson)},
          category_id = ${merged.categoryId},
          price = ${Number(merged.price)},
          discount_price = ${merged.discountPrice ? Number(merged.discountPrice) : null},
          images = ${JSON.stringify(merged.images || [])},
          stock = ${Number(merged.stock)},
          is_featured = ${Boolean(merged.isFeatured)},
          rating = ${Number(merged.rating || 5)},
          sku = ${merged.sku || ''},
          weight = ${merged.weight ? Number(merged.weight) : null},
          variants = ${JSON.stringify(merged.variants || [])},
          attributes = ${JSON.stringify(merged.attributes || {})},
          notes = ${JSON.stringify(merged.notes || {})},
          additional_info = ${JSON.stringify(merged.additionalInfo || {})},
          badges = ${badgesStr},
          is_customized = ${updates.isCustomized !== undefined ? Boolean(updates.isCustomized) : Boolean(merged.isCustomized ?? true)}
        WHERE id = ${id} AND tenant_id = ${dbTenantId};
      `;
    } catch (err: any) {
      if (err.message?.includes('DUPLICATE_CUSTOM_ID')) {
        throw err;
      }
      console.error('[CatalogRepository] Error updating product in Neon:', err.message);
      if (isProductionEnvironment()) {
        throw new Error('FAIL_CLOSED: Failed to update product in PostgreSQL: ' + err.message);
      }
    }
  } else if (isProductionEnvironment()) {
    throw new Error('FAIL_CLOSED: Authoritative Neon PostgreSQL database connection is unavailable in production.');
  }

  const db = getCachedDb() || readDatabase();
  if (Array.isArray(db.products)) {
    const canonicalTenantId = resolveCanonicalTenantId(tenantId);
    db.products = db.products.map((p: any) => (p.id === id && resolveCanonicalTenantId(p.tenantId) === canonicalTenantId) ? merged : p);
    await writeDatabase(db);
  }

  return merged;
}

export async function deleteProductRecord(id: string, tenantId: string = 'default-tenant'): Promise<boolean> {
  await assertStoreOnboardingCompleted(tenantId, 'deleting products');
  invalidateAppCache('catalog_prods:');
  if (isUseNeon() && getNeonSql()) {
    const neonSql = getNeonSql();
    const dbTenantId = resolveCanonicalTenantId(tenantId);
    try {
      await neonSql`
        DELETE FROM products 
        WHERE id = ${id} AND tenant_id = ${dbTenantId};
      `;
    } catch (err: any) {
      console.error('[CatalogRepository] Error deleting product from Neon:', err.message);
      if (isProductionEnvironment()) {
        throw new Error('FAIL_CLOSED: Failed to delete product from PostgreSQL: ' + err.message);
      }
    }
  } else if (isProductionEnvironment()) {
    throw new Error('FAIL_CLOSED: Authoritative Neon PostgreSQL database connection is unavailable in production.');
  }

  const db = getCachedDb() || readDatabase();
  if (Array.isArray(db.products)) {
    const canonicalTenantId = resolveCanonicalTenantId(tenantId);
    db.products = db.products.filter((p: any) => !(p.id === id && resolveCanonicalTenantId(p.tenantId) === canonicalTenantId));
    await writeDatabase(db);
  }

  return true;
}
