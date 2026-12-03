-- 03_merchant_seed.sql: Multi-Tenant Profiles, Payment/Logistics Provider Configs & Staff
-- Logical composite IDs (`TNT-SYS-001`, `TNT-DEF-001`, `TPC-*`, `STF-*`) aligned with parent FKs.
-- Non-repetitive: ON CONFLICT DO NOTHING prevents overwriting existing tenant/staff configs.

INSERT INTO tenants (id, system_uid, name, plan_type, status, trial_ends_at, max_couriers, max_products, allowed_couriers, allowed_payment_methods, features) VALUES
  ('TNT-SYS-001', 'TNT-SYS-001', 'Ceylon Organics Platform Host', 'enterprise', 'active', '2099-12-31 23:59:59', 10, 10000, '["koombiyo", "domex", "pronto", "slpost"]'::jsonb, '["payhere", "webxpay", "koko", "cod", "bank_transfer"]'::jsonb, '{"onlineIpga": true, "whatsappCheckout": true, "codSmsOtp": true, "serviceBooking": true, "bnplWidgets": true, "b2bQuotes": true, "codRemittance": true, "customSmsGateway": true}'::jsonb),
  ('TNT-DEF-001', 'TNT-DEF-001', 'Ceylon Organics (Pvt) Ltd', 'pro', 'active', '2027-12-31 23:59:59', 5, 2000, '["koombiyo", "domex", "pronto"]'::jsonb, '["payhere", "koko", "cod", "bank_transfer"]'::jsonb, '{"onlineIpga": true, "whatsappCheckout": true, "codSmsOtp": true, "serviceBooking": false, "bnplWidgets": true, "b2bQuotes": false, "codRemittance": true, "customSmsGateway": false}'::jsonb)
ON CONFLICT (id) DO NOTHING;

INSERT INTO tenant_provider_configs (id, system_uid, tenant_id, provider_id, category, environment, merchant_id, secret_reference, enabled) VALUES
  ('TPC-PAY-PHR-01', 'TPC-PAY-PHR-01', 'TNT-DEF-001', 'payhere', 'payment', 'sandbox', '1211111', 'PAYHERE_SECRET_DEFAULT', true),
  ('TPC-PAY-KOK-02', 'TPC-PAY-KOK-02', 'TNT-DEF-001', 'koko', 'payment', 'sandbox', 'KOKO-TEST-MERCHANT-01', 'KOKO_API_KEY_DEFAULT', true),
  ('TPC-LOG-KMB-03', 'TPC-LOG-KMB-03', 'TNT-DEF-001', 'koombiyo', 'logistics', 'sandbox', 'KOOMBIYO-SME-009', 'KOOMBIYO_API_KEY_DEFAULT', true),
  ('TPC-LOG-DMX-04', 'TPC-LOG-DMX-04', 'TNT-DEF-001', 'domex', 'logistics', 'sandbox', 'DOMEX-LK-883', 'DOMEX_API_KEY_DEFAULT', true)
ON CONFLICT (tenant_id, provider_id, environment) DO NOTHING;

INSERT INTO staff (id, name, email, role, phone, active, is_active, tenant_id) VALUES
  ('STF-ADM-0001', 'Admin Ceylon Organics', 'admin@ceylonorganics.lk', 'MerchantAdmin', '0771234567', true, true, 'TNT-DEF-001'),
  ('STF-MGR-0002', 'Store Operations Manager', 'manager@ceylonorganics.lk', 'Staff', '0719876543', true, true, 'TNT-DEF-001')
ON CONFLICT (id) DO NOTHING;
