import type { Migration029Utils } from './shared';

export async function runPhase4ForeignKeys(sql: any, utils: Migration029Utils, hasTenants: boolean): Promise<void> {
  const { tableExists, columnExists, constraintExists, safeExec } = utils;

  const ensureFkConstraint = async (
    constraintName: string,
    tableName: string,
    refTable: string,
    applySql: () => Promise<any>
  ) => {
    if ((await tableExists(tableName)) && (await tableExists(refTable))) {
      if (!(await constraintExists(constraintName))) {
        await safeExec(applySql, `add FK ${constraintName}`);
      }
    }
  };

  if (hasTenants) {
    await ensureFkConstraint('fk_districts_tenant', 'districts', 'tenants', () =>
      sql`ALTER TABLE districts ADD CONSTRAINT fk_districts_tenant FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE ON UPDATE CASCADE;`
    );
    await ensureFkConstraint('fk_couriers_tenant', 'couriers', 'tenants', () =>
      sql`ALTER TABLE couriers ADD CONSTRAINT fk_couriers_tenant FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE ON UPDATE CASCADE;`
    );
    await ensureFkConstraint('fk_pickup_locations_tenant', 'pickup_locations', 'tenants', () =>
      sql`ALTER TABLE pickup_locations ADD CONSTRAINT fk_pickup_locations_tenant FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE ON UPDATE CASCADE;`
    );
    await ensureFkConstraint('fk_feature_flags_tenant', 'feature_flags', 'tenants', () =>
      sql`ALTER TABLE feature_flags ADD CONSTRAINT fk_feature_flags_tenant FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE ON UPDATE CASCADE;`
    );
    await ensureFkConstraint('fk_users_tenant', 'users', 'tenants', () =>
      sql`ALTER TABLE users ADD CONSTRAINT fk_users_tenant FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE ON UPDATE CASCADE;`
    );
    if (await columnExists('store_config', 'tenant_id')) {
      await ensureFkConstraint('fk_store_config_tenant', 'store_config', 'tenants', () =>
        sql`ALTER TABLE store_config ADD CONSTRAINT fk_store_config_tenant FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE ON UPDATE CASCADE;`
      );
    }
    await ensureFkConstraint('fk_staff_tenant', 'staff', 'tenants', () =>
      sql`ALTER TABLE staff ADD CONSTRAINT fk_staff_tenant FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE ON UPDATE CASCADE;`
    );
    await ensureFkConstraint('fk_tenant_provider_configs_tenant', 'tenant_provider_configs', 'tenants', () =>
      sql`ALTER TABLE tenant_provider_configs ADD CONSTRAINT fk_tenant_provider_configs_tenant FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE ON UPDATE CASCADE;`
    );
    await ensureFkConstraint('fk_categories_tenant', 'categories', 'tenants', () =>
      sql`ALTER TABLE categories ADD CONSTRAINT fk_categories_tenant FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE ON UPDATE CASCADE;`
    );
    await ensureFkConstraint('fk_products_tenant', 'products', 'tenants', () =>
      sql`ALTER TABLE products ADD CONSTRAINT fk_products_tenant FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE ON UPDATE CASCADE;`
    );
    await ensureFkConstraint('fk_industry_seed_batches_tenant', 'industry_seed_batches', 'tenants', () =>
      sql`ALTER TABLE industry_seed_batches ADD CONSTRAINT fk_industry_seed_batches_tenant FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE ON UPDATE CASCADE;`
    );
    await ensureFkConstraint('fk_customers_tenant', 'customers', 'tenants', () =>
      sql`ALTER TABLE customers ADD CONSTRAINT fk_customers_tenant FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE ON UPDATE CASCADE;`
    );
    await ensureFkConstraint('fk_contact_inquiries_tenant', 'contact_inquiries', 'tenants', () =>
      sql`ALTER TABLE contact_inquiries ADD CONSTRAINT fk_contact_inquiries_tenant FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE ON UPDATE CASCADE;`
    );
    await ensureFkConstraint('fk_orders_tenant', 'orders', 'tenants', () =>
      sql`ALTER TABLE orders ADD CONSTRAINT fk_orders_tenant FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE ON UPDATE CASCADE;`
    );
    await ensureFkConstraint('fk_inventory_reservations_tenant', 'inventory_reservations', 'tenants', () =>
      sql`ALTER TABLE inventory_reservations ADD CONSTRAINT fk_inventory_reservations_tenant FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE ON UPDATE CASCADE;`
    );
    await ensureFkConstraint('fk_payments_tenant', 'payments', 'tenants', () =>
      sql`ALTER TABLE payments ADD CONSTRAINT fk_payments_tenant FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE ON UPDATE CASCADE;`
    );
    await ensureFkConstraint('fk_shipments_tenant', 'shipments', 'tenants', () =>
      sql`ALTER TABLE shipments ADD CONSTRAINT fk_shipments_tenant FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE ON UPDATE CASCADE;`
    );
    await ensureFkConstraint('fk_return_requests_tenant', 'return_requests', 'tenants', () =>
      sql`ALTER TABLE return_requests ADD CONSTRAINT fk_return_requests_tenant FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE ON UPDATE CASCADE;`
    );
    await ensureFkConstraint('fk_defective_stock_logs_tenant', 'defective_stock_logs', 'tenants', () =>
      sql`ALTER TABLE defective_stock_logs ADD CONSTRAINT fk_defective_stock_logs_tenant FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE ON UPDATE CASCADE;`
    );
    await ensureFkConstraint('fk_coupons_tenant', 'coupons', 'tenants', () =>
      sql`ALTER TABLE coupons ADD CONSTRAINT fk_coupons_tenant FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE ON UPDATE CASCADE;`
    );
    await ensureFkConstraint('fk_referral_promoters_tenant', 'referral_promoters', 'tenants', () =>
      sql`ALTER TABLE referral_promoters ADD CONSTRAINT fk_referral_promoters_tenant FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE ON UPDATE CASCADE;`
    );
    await ensureFkConstraint('fk_promotion_events_tenant', 'promotion_events', 'tenants', () =>
      sql`ALTER TABLE promotion_events ADD CONSTRAINT fk_promotion_events_tenant FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE ON UPDATE CASCADE;`
    );
    await ensureFkConstraint('fk_cms_localized_content_tenant', 'cms_localized_content', 'tenants', () =>
      sql`ALTER TABLE cms_localized_content ADD CONSTRAINT fk_cms_localized_content_tenant FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE ON UPDATE CASCADE;`
    );
    await ensureFkConstraint('fk_media_assets_tenant', 'media_assets', 'tenants', () =>
      sql`ALTER TABLE media_assets ADD CONSTRAINT fk_media_assets_tenant FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE ON UPDATE CASCADE;`
    );
    await ensureFkConstraint('fk_audit_logs_tenant', 'audit_logs', 'tenants', () =>
      sql`ALTER TABLE audit_logs ADD CONSTRAINT fk_audit_logs_tenant FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE ON UPDATE CASCADE;`
    );
    await ensureFkConstraint('fk_payment_audit_logs_tenant', 'payment_audit_logs', 'tenants', () =>
      sql`ALTER TABLE payment_audit_logs ADD CONSTRAINT fk_payment_audit_logs_tenant FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE ON UPDATE CASCADE;`
    );
    await ensureFkConstraint('fk_idempotency_keys_tenant', 'idempotency_keys', 'tenants', () =>
      sql`ALTER TABLE idempotency_keys ADD CONSTRAINT fk_idempotency_keys_tenant FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE ON UPDATE CASCADE;`
    );
  }

  await ensureFkConstraint('fk_password_history_user', 'password_history', 'users', () =>
    sql`ALTER TABLE password_history ADD CONSTRAINT fk_password_history_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE ON UPDATE CASCADE;`
  );
  await ensureFkConstraint('fk_migration_jobs_user', 'migration_jobs', 'users', () =>
    sql`ALTER TABLE migration_jobs ADD CONSTRAINT fk_migration_jobs_user FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL ON UPDATE CASCADE;`
  );
  await ensureFkConstraint('fk_migration_audit_logs_user', 'migration_audit_logs', 'users', () =>
    sql`ALTER TABLE migration_audit_logs ADD CONSTRAINT fk_migration_audit_logs_user FOREIGN KEY (initiator_user_id) REFERENCES users(id) ON DELETE SET NULL ON UPDATE CASCADE;`
  );
  if (await columnExists('categories', 'seed_batch_id')) {
    await ensureFkConstraint('fk_categories_seed_batch', 'categories', 'industry_seed_batches', () =>
      sql`ALTER TABLE categories ADD CONSTRAINT fk_categories_seed_batch FOREIGN KEY (seed_batch_id) REFERENCES industry_seed_batches(id) ON DELETE SET NULL ON UPDATE CASCADE;`
    );
  }
  if (await columnExists('products', 'seed_batch_id')) {
    await ensureFkConstraint('fk_products_seed_batch', 'products', 'industry_seed_batches', () =>
      sql`ALTER TABLE products ADD CONSTRAINT fk_products_seed_batch FOREIGN KEY (seed_batch_id) REFERENCES industry_seed_batches(id) ON DELETE SET NULL ON UPDATE CASCADE;`
    );
  }
  if (await columnExists('industry_product_attributes', 'industry_uid')) {
    await ensureFkConstraint('fk_industry_attr_industry', 'industry_product_attributes', 'industries', () =>
      sql`ALTER TABLE industry_product_attributes ADD CONSTRAINT fk_industry_attr_industry FOREIGN KEY (industry_uid) REFERENCES industries(id) ON DELETE CASCADE ON UPDATE CASCADE;`
    );
  }
  if (await columnExists('industry_seed_templates', 'industry_uid')) {
    await ensureFkConstraint('fk_industry_seed_templates_industry', 'industry_seed_templates', 'industries', () =>
      sql`ALTER TABLE industry_seed_templates ADD CONSTRAINT fk_industry_seed_templates_industry FOREIGN KEY (industry_uid) REFERENCES industries(id) ON DELETE CASCADE ON UPDATE CASCADE;`
    );
  }
  if (await columnExists('industry_seed_batches', 'industry_uid')) {
    await ensureFkConstraint('fk_industry_seed_batches_industry', 'industry_seed_batches', 'industries', () =>
      sql`ALTER TABLE industry_seed_batches ADD CONSTRAINT fk_industry_seed_batches_industry FOREIGN KEY (industry_uid) REFERENCES industries(id) ON DELETE SET NULL ON UPDATE CASCADE;`
    );
  }
  await ensureFkConstraint('fk_orders_user', 'orders', 'users', () =>
    sql`ALTER TABLE orders ADD CONSTRAINT fk_orders_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL ON UPDATE CASCADE;`
  );
  await ensureFkConstraint('fk_inventory_reservations_order', 'inventory_reservations', 'orders', () =>
    sql`ALTER TABLE inventory_reservations ADD CONSTRAINT fk_inventory_reservations_order FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE ON UPDATE CASCADE;`
  );
  await ensureFkConstraint('fk_inventory_reservations_product', 'inventory_reservations', 'products', () =>
    sql`ALTER TABLE inventory_reservations ADD CONSTRAINT fk_inventory_reservations_product FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE ON UPDATE CASCADE;`
  );
  await ensureFkConstraint('fk_payments_order', 'payments', 'orders', () =>
    sql`ALTER TABLE payments ADD CONSTRAINT fk_payments_order FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE ON UPDATE CASCADE;`
  );
  await ensureFkConstraint('fk_shipments_order', 'shipments', 'orders', () =>
    sql`ALTER TABLE shipments ADD CONSTRAINT fk_shipments_order FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE ON UPDATE CASCADE;`
  );
  await ensureFkConstraint('fk_return_requests_order', 'return_requests', 'orders', () =>
    sql`ALTER TABLE return_requests ADD CONSTRAINT fk_return_requests_order FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE ON UPDATE CASCADE;`
  );
  if (await columnExists('return_requests', 'replacement_order_id')) {
    await ensureFkConstraint('fk_return_requests_replacement_order', 'return_requests', 'orders', () =>
      sql`ALTER TABLE return_requests ADD CONSTRAINT fk_return_requests_replacement_order FOREIGN KEY (replacement_order_id) REFERENCES orders(id) ON DELETE SET NULL ON UPDATE CASCADE;`
    );
  }
  await ensureFkConstraint('fk_defective_stock_logs_return', 'defective_stock_logs', 'return_requests', () =>
    sql`ALTER TABLE defective_stock_logs ADD CONSTRAINT fk_defective_stock_logs_return FOREIGN KEY (return_id) REFERENCES return_requests(id) ON DELETE SET NULL ON UPDATE CASCADE;`
  );
  await ensureFkConstraint('fk_defective_stock_logs_product', 'defective_stock_logs', 'products', () =>
    sql`ALTER TABLE defective_stock_logs ADD CONSTRAINT fk_defective_stock_logs_product FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE ON UPDATE CASCADE;`
  );
  await ensureFkConstraint('fk_promotion_events_promoter', 'promotion_events', 'referral_promoters', () =>
    sql`ALTER TABLE promotion_events ADD CONSTRAINT fk_promotion_events_promoter FOREIGN KEY (promoter_id) REFERENCES referral_promoters(id) ON DELETE SET NULL ON UPDATE CASCADE;`
  );
  await ensureFkConstraint('fk_referral_tracking_promoter', 'referral_tracking', 'referral_promoters', () =>
    sql`ALTER TABLE referral_tracking ADD CONSTRAINT fk_referral_tracking_promoter FOREIGN KEY (promoter_id) REFERENCES referral_promoters(id) ON DELETE CASCADE ON UPDATE CASCADE;`
  );
  await ensureFkConstraint('fk_referral_tracking_customer', 'referral_tracking', 'customers', () =>
    sql`ALTER TABLE referral_tracking ADD CONSTRAINT fk_referral_tracking_customer FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE SET NULL ON UPDATE CASCADE;`
  );
  await ensureFkConstraint('fk_referral_tracking_order', 'referral_tracking', 'orders', () =>
    sql`ALTER TABLE referral_tracking ADD CONSTRAINT fk_referral_tracking_order FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE ON UPDATE CASCADE;`
  );
  await ensureFkConstraint('fk_audit_logs_user', 'audit_logs', 'users', () =>
    sql`ALTER TABLE audit_logs ADD CONSTRAINT fk_audit_logs_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL ON UPDATE CASCADE;`
  );
  await ensureFkConstraint('fk_payment_audit_logs_payment', 'payment_audit_logs', 'payments', () =>
    sql`ALTER TABLE payment_audit_logs ADD CONSTRAINT fk_payment_audit_logs_payment FOREIGN KEY (payment_id) REFERENCES payments(payment_id) ON DELETE CASCADE ON UPDATE CASCADE;`
  );
  await ensureFkConstraint('fk_payment_audit_logs_order', 'payment_audit_logs', 'orders', () =>
    sql`ALTER TABLE payment_audit_logs ADD CONSTRAINT fk_payment_audit_logs_order FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE ON UPDATE CASCADE;`
  );
}
