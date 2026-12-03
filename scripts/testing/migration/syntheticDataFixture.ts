import { AUTHORITATIVE_BUSINESS_TABLES } from '../../../src/server/services/databaseMigrationService';

export function getSyntheticSourceData(): Record<string, any[]> {
  const data: Record<string, any[]> = {
    schema_migrations: [
      { id: 1, version: '001', name: 'baseline', executed_at: '2026-09-01T00:00:00Z' },
      { id: 2, version: '011', name: 'environment_audit', executed_at: '2026-09-01T00:00:00Z' }
    ],
    system_configuration: [
      { config_key: 'site_name', config_value: 'Ceylon Organics SME', is_secret: false, category: 'GENERAL' },
      { config_key: 'default_currency', config_value: 'LKR', is_secret: false, category: 'COMMERCE' }
    ],
    site_templates: [
      { template_id: 'emerald', template_number: 1, template_name: 'High-Density Grid', is_active: true }
    ],
    industries: [
      { industry_id: 'agri_organic', name: 'Organic Spices & Teas', is_active: true }
    ],
    districts: [
      { id: 'colombo', name: 'Colombo', province: 'Western', delivery_charge: 350, is_active: true },
      { id: 'kandy', name: 'Kandy', province: 'Central', delivery_charge: 450, is_active: true }
    ],
    users: [
      { id: 'usr-superadmin-01', email: 'superadmin@ceylonorganics.lk', name: 'System SuperAdmin', role: 'SuperAdmin', tenant_id: 'system' },
      { id: 'usr-merchant-01', email: 'owner@spicegarden.lk', name: 'Spice Garden Admin', role: 'MerchantAdmin', tenant_id: 'tenant-spice' }
    ],
    categories: [
      { id: 'cat-spices', name: 'Organic Ceylon Spices', slug: 'spices', tenant_id: 'tenant-spice' },
      { id: 'cat-tea', name: 'Pure Ceylon Teas', slug: 'tea', tenant_id: 'tenant-spice' }
    ],
    products: [
      { id: 'prod-cinnamon-100g', name: 'Ceylon Alba Cinnamon 100g', price: 1850, stock: 45, sku: 'CIN-ALBA-100', tenant_id: 'tenant-spice' },
      { id: 'prod-black-pepper', name: 'Organic Crushed Black Pepper', price: 950, stock: 80, sku: 'PEP-CRUSH-150', tenant_id: 'tenant-spice' }
    ],
    customers: [
      { id: 'cust-syn-001', name: 'Nimal Perera', email: 'nimal.test@example.com', phone: '+94770001122', tenant_id: 'tenant-spice' },
      { id: 'cust-syn-002', name: 'Sunil Fernando', email: 'sunil.test@example.com', phone: '+94719998877', tenant_id: 'tenant-spice' }
    ],
    orders: [
      { id: 'ord-syn-101', order_no: 'ORD-2026-001', customer_id: 'cust-syn-001', total_amount: 3700, payment_status: 'PAID', tenant_id: 'tenant-spice' },
      { id: 'ord-syn-102', order_no: 'ORD-2026-002', customer_id: 'cust-syn-002', total_amount: 1900, payment_status: 'PAID', tenant_id: 'tenant-spice' }
    ],
    payments: [
      { id: 'pay-syn-101', order_id: 'ord-syn-101', amount: 3700, provider: 'payhere', status: 'PAID', reference: 'REF-PH-991' },
      { id: 'pay-syn-102', order_id: 'ord-syn-102', amount: 1900, provider: 'genie', status: 'PAID', reference: 'REF-GE-992' }
    ],
    coupons: [
      { id: 'coup-welcome10', code: 'WELCOME10', discount_type: 'PERCENTAGE', discount_value: 10, is_active: true }
    ],
    audit_logs: [
      { id: 'aud-001', action: 'SYSTEM_BOOTSTRAP', user_id: 'system', timestamp: '2026-09-01T00:00:00Z' }
    ]
  };

  // Populate remaining business tables with clean empty sets
  for (const t of AUTHORITATIVE_BUSINESS_TABLES) {
    if (!data[t]) {
      data[t] = [];
    }
  }

  return data;
}
