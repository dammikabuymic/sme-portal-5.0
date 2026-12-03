import { Migration } from '../migrations';

export const migration013ProductCategoryIndexing: Migration = {
  version: '013',
  name: 'product_category_performance_indexing',
  up: async (sql: any) => {
    console.log('[Migration 013] Introducing high-performance composite and lookup indexes for products and categories...');

    const checkTable = async (t: string) => {
      try {
        const res = await sql`
          SELECT 1 FROM information_schema.tables 
          WHERE table_schema = 'public' AND table_name = ${t};
        `;
        return res && res.length > 0;
      } catch {
        return false;
      }
    };

    // 1. Products Indexes
    if (await checkTable('products')) {
      // Speeds up storefront and category-based lookups
      await sql`CREATE INDEX IF NOT EXISTS idx_products_tenant_category ON products(tenant_id, category_id);`;
      
      // Speeds up default sorting by created_at DESC within tenant
      await sql`CREATE INDEX IF NOT EXISTS idx_products_tenant_created ON products(tenant_id, created_at DESC);`;

      // Speeds up featured product queries on storefront homepages
      await sql`CREATE INDEX IF NOT EXISTS idx_products_tenant_featured ON products(tenant_id, is_featured, created_at DESC);`;

      // Speeds up queries filtering by stock availability
      await sql`CREATE INDEX IF NOT EXISTS idx_products_tenant_stock ON products(tenant_id, stock);`;

      // Speeds up SKU lookups scoped by tenant
      await sql`CREATE INDEX IF NOT EXISTS idx_products_tenant_sku ON products(tenant_id, sku);`;
    }

    // 2. Categories Indexes
    if (await checkTable('categories')) {
      // Speeds up category listing ordered by id per tenant
      await sql`CREATE INDEX IF NOT EXISTS idx_categories_tenant_id ON categories(tenant_id, id ASC);`;
    }

    console.log('[Migration 013] Product and category performance indexes successfully applied.');
  }
};
