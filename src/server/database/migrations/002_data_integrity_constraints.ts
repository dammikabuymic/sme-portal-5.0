import { Migration } from '../migrations';

export const migration002Constraints: Migration = {
  version: '002',
  name: 'data_integrity_unique_constraints',
  up: async (sql: any) => {
    console.log('[Migration 002] Cleaning customer duplicate emails...');
    await sql`
      DELETE FROM customers a
      WHERE a.ctid <> (
        SELECT min(b.ctid)
        FROM customers b
        WHERE a.email = b.email
      );
    `;

    console.log('[Migration 002] Cleaning product duplicate SKUs...');
    await sql`
      DELETE FROM products a
      WHERE a.ctid <> (
        SELECT min(b.ctid)
        FROM products b
        WHERE a.sku = b.sku
      );
    `;

    console.log('[Migration 002] Cleaning staff duplicate emails...');
    await sql`
      DELETE FROM staff a
      WHERE a.ctid <> (
        SELECT min(b.ctid)
        FROM staff b
        WHERE a.email = b.email
      );
    `;

    console.log('[Migration 002] Adding unique constraint to customers (email)...');
    await sql`
      DO $$
      BEGIN
        IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'unique_customer_email') THEN
          ALTER TABLE customers ADD CONSTRAINT unique_customer_email UNIQUE (email);
        END IF;
      END $$;
    `;

    console.log('[Migration 002] Adding unique constraint to products (sku)...');
    await sql`
      DO $$
      BEGIN
        IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'unique_product_sku') THEN
          ALTER TABLE products ADD CONSTRAINT unique_product_sku UNIQUE (sku);
        END IF;
      END $$;
    `;

    console.log('[Migration 002] Adding unique constraint to staff (email)...');
    await sql`
      DO $$
      BEGIN
        IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'unique_staff_email') THEN
          ALTER TABLE staff ADD CONSTRAINT unique_staff_email UNIQUE (email);
        END IF;
      END $$;
    `;
  }
};
