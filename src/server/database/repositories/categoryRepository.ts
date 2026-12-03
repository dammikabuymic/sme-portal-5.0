import { isUseNeon, getNeonSql, getCachedDb, readDatabase, writeDatabase } from '../../kernel';
import { isProductionEnvironment } from '../../core/environment';
import { queryCategoriesFast } from '../../core/catalogIndexCache';
import { getCategoryCache, setCategoryCache, invalidateCategoryCache } from '../../core/categoryCache';
import { isForeignSampleCategory, resolveAuthoritativeIndustry } from '../../core/industryAuthority';
import { CategoryEntity } from './catalogTypes';
import { CANONICAL_SYSTEM_TENANT_ID, generateCategoryId, normalizeCustomId, isDuplicateCustomId, resolveCanonicalTenantId } from '../../../utils/idGenerator';
import { assertStoreOnboardingCompleted } from '../../middleware/tenantGuard';

export class CategoryRepository {
  /**
   * Helper to normalize localized strings or objects
   */
  public static parseJsonOrValue(val: any): any {
    if (!val) return val;
    if (typeof val === 'string') {
      try {
        return JSON.parse(val);
      } catch {
        return val;
      }
    }
    return val;
  }

  /**
   * List categories with server-side tenant isolation and lightweight application cache
   */
  static async listCategories(tenantId: string = 'default-tenant'): Promise<CategoryEntity[]> {
    const neonSql = isUseNeon() ? getNeonSql() : null;
    const activeInd = await resolveAuthoritativeIndustry(neonSql);

    // 1. Check application-level cache (0ms latency, zero database round-trips)
    const cached = getCategoryCache(tenantId, activeInd);
    if (cached) {
      return cached.categories;
    }

    let categories: CategoryEntity[] = [];

    if (neonSql) {
      const dbTenantId = resolveCanonicalTenantId(tenantId);
      try {
        const rows = (dbTenantId && dbTenantId !== CANONICAL_SYSTEM_TENANT_ID)
          ? await neonSql`
              SELECT * FROM categories 
              WHERE tenant_id = ${dbTenantId}
              ORDER BY id ASC
            `
          : await neonSql`
              SELECT * FROM categories 
              ORDER BY id ASC
            `;
        categories = rows
          .map((cat: any) => ({
            id: cat.id,
            customId: cat.custom_id || cat.customId || undefined,
            name: this.parseJsonOrValue(cat.name),
            description: this.parseJsonOrValue(cat.description) || '',
            image: cat.image || '',
            icon: cat.icon || undefined,
            visualType: (cat.visual_type === 'image' || cat.visualType === 'image') ? 'image' : 'icon',
            tenantId: cat.tenant_id || tenantId,
            createdAt: cat.created_at ? new Date(cat.created_at).toISOString() : new Date().toISOString(),
            isSampleSeed: Boolean(cat.is_sample_seed),
            seedIdentifier: cat.seed_identifier || undefined,
            seedIndustryId: cat.seed_industry_id || undefined,
            seedBatchId: cat.seed_batch_id || undefined,
            templateVersion: cat.template_version || undefined,
            isCustomized: Boolean(cat.is_customized)
          }))
          .filter((cat: CategoryEntity) => !isForeignSampleCategory(cat, activeInd, tenantId));

        setCategoryCache(tenantId, categories, 300000, activeInd);
        return categories;
      } catch (err: any) {
        console.error('[CategoryRepository] Error querying categories from Neon:', err.message);
        if (isProductionEnvironment()) {
          throw new Error('FAIL_CLOSED: Failed to query categories from PostgreSQL: ' + err.message);
        }
      }
    } else if (isProductionEnvironment()) {
      throw new Error('FAIL_CLOSED: Authoritative Neon PostgreSQL database connection is unavailable in production.');
    }

    const db = getCachedDb() || readDatabase();
    categories = queryCategoriesFast(db, tenantId);

    // 2. Cache categories for high-throughput concurrent storefront reads
    if (categories.length > 0) {
      setCategoryCache(tenantId, categories, 300000, activeInd);
    }

    return categories;
  }

  /**
   * Create or update category in PostgreSQL
   */
  static async saveCategory(category: Partial<CategoryEntity>, tenantId: string = 'default-tenant'): Promise<CategoryEntity> {
    await assertStoreOnboardingCompleted(tenantId, 'saving categories');
    const id = category.id || generateCategoryId();
    const customId = normalizeCustomId(category.customId);
    const nameJson = typeof category.name === 'string' ? { en: category.name } : (category.name || { en: 'Category' });
    const descJson = typeof category.description === 'string' ? { en: category.description } : (category.description || { en: '' });
    const image = category.image || '';
    const icon = category.icon ? String(category.icon).trim() : undefined;
    const visualType: 'icon' | 'image' = category.visualType === 'image' ? 'image' : 'icon';

    const dbCheck = getCachedDb() || readDatabase();
    if (customId && Array.isArray(dbCheck?.categories) && isDuplicateCustomId(dbCheck.categories, customId, id, tenantId)) {
      throw new Error(`DUPLICATE_CUSTOM_ID: Category custom ID '${customId}' is already assigned in tenant '${tenantId}'.`);
    }

    const entity: CategoryEntity = {
      id,
      customId,
      name: nameJson,
      description: descJson,
      image,
      icon,
      visualType,
      tenantId,
      createdAt: category.createdAt || new Date().toISOString(),
      isSampleSeed: category.isSampleSeed ?? false,
      seedIndustryId: category.seedIndustryId || undefined,
      seedBatchId: category.seedBatchId || undefined,
      isCustomized: category.isCustomized ?? true
    };

    if (isUseNeon() && getNeonSql()) {
      const neonSql = getNeonSql();
      const dbTenantId = resolveCanonicalTenantId(tenantId);
      try {
        await neonSql`ALTER TABLE categories ADD COLUMN IF NOT EXISTS icon VARCHAR(100);`;
        await neonSql`ALTER TABLE categories ADD COLUMN IF NOT EXISTS visual_type VARCHAR(20) DEFAULT 'icon';`;
        if (customId) {
          const dupRows = await neonSql`
            SELECT id FROM categories
            WHERE tenant_id = ${dbTenantId} AND UPPER(custom_id) = ${customId} AND id != ${id}
            LIMIT 1;
          `;
          if (dupRows && dupRows.length > 0) {
            throw new Error(`DUPLICATE_CUSTOM_ID: Category custom ID '${customId}' is already assigned.`);
          }
        }
        await neonSql`
          INSERT INTO categories (
            id, custom_id, name, description, image, icon, visual_type, tenant_id,
            is_sample_seed, seed_industry_id, seed_batch_id, is_customized, created_at
          ) VALUES (
            ${id},
            ${customId || null},
            ${JSON.stringify(nameJson)},
            ${JSON.stringify(descJson)},
            ${image},
            ${icon || null},
            ${visualType},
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
            image = EXCLUDED.image,
            icon = EXCLUDED.icon,
            visual_type = EXCLUDED.visual_type,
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
        console.error('[CategoryRepository] Error saving category in Neon:', err.message);
        if (isProductionEnvironment()) {
          throw new Error('FAIL_CLOSED: Failed to save category to PostgreSQL: ' + err.message);
        }
      }
    } else if (isProductionEnvironment()) {
      throw new Error('FAIL_CLOSED: Authoritative Neon PostgreSQL database connection is unavailable in production.');
    }

    const db = getCachedDb() || readDatabase();
    if (!Array.isArray(db.categories)) db.categories = [];
    const idx = db.categories.findIndex((c: any) => c.id === id);
    if (idx >= 0) {
      db.categories[idx] = entity;
    } else {
      db.categories.push(entity);
    }
    await writeDatabase(db);

    // Invalidate category cache on mutation
    invalidateCategoryCache(tenantId);

    return entity;
  }

  /**
   * Delete category from PostgreSQL
   */
  static async deleteCategory(id: string, tenantId: string = 'default-tenant'): Promise<boolean> {
    await assertStoreOnboardingCompleted(tenantId, 'deleting categories');
    if (isUseNeon() && getNeonSql()) {
      const neonSql = getNeonSql();
      const dbTenantId = resolveCanonicalTenantId(tenantId);
      try {
        await neonSql`
          DELETE FROM categories 
          WHERE id = ${id} AND tenant_id = ${dbTenantId};
        `;
      } catch (err: any) {
        console.error('[CategoryRepository] Error deleting category from Neon:', err.message);
        if (isProductionEnvironment()) {
          throw new Error('FAIL_CLOSED: Failed to delete category from PostgreSQL: ' + err.message);
        }
      }
    } else if (isProductionEnvironment()) {
      throw new Error('FAIL_CLOSED: Authoritative Neon PostgreSQL database connection is unavailable in production.');
    }

    const db = getCachedDb() || readDatabase();
    if (Array.isArray(db.categories)) {
      const canonicalTenantId = resolveCanonicalTenantId(tenantId);
      db.categories = db.categories.filter((c: any) => !(c.id === id && resolveCanonicalTenantId(c.tenantId) === canonicalTenantId));
      await writeDatabase(db);
    }

    // Invalidate category cache on deletion
    invalidateCategoryCache(tenantId);

    return true;
  }
}
