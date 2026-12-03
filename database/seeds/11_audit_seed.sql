-- 11_audit_seed.sql: Baseline Audit Trail & System Verification Records (Schema-aligned & Idempotent)
-- Logical IDs (`AUD-*`, `PAL-*`) bound to canonical tenants (`TNT-SYS-001`, `TNT-DEF-001`), payments, and orders.
-- Non-repetitive: ON CONFLICT DO NOTHING preserves existing audit entries.

INSERT INTO audit_logs (id, username, action, details, user_email, user_role, tenant_id) VALUES
  ('AUD-SEED-0001', 'Platform Super Administrator', 'DATABASE_SEED_INITIALIZED', 'Initial authoritative schema and seed records loaded across all domain modules.', 'superadmin@ceylonorganics.com', 'SuperAdmin', 'TNT-SYS-001'),
  ('AUD-INIT-0002', 'Store Owner Admin', 'STORE_INITIALIZED', 'Ceylon Organics (Pvt) Ltd initialized under pro tier plan.', 'admin@ceylonorganics.com', 'MerchantAdmin', 'TNT-DEF-001')
ON CONFLICT (id) DO NOTHING;

INSERT INTO payment_audit_logs (id, audit_uid, payment_id, order_id, tenant_id, previous_state, new_state, provider_id, transaction_id, actor, reason)
SELECT 'PAL-PHR-2607-1001', 'PAL-PHR-2607-1001', 'PAY-PHR-2607-1001', 'ORD-2607-1001', 'TNT-DEF-001', 'CREATED', 'PAID', 'payhere', 'TXN-PH-99281', 'SYSTEM', 'Initial reference settlement'
WHERE NOT EXISTS (SELECT 1 FROM payment_audit_logs WHERE audit_uid = 'PAL-PHR-2607-1001');
