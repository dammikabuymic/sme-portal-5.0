-- 01_lookup_seed.sql: Reference & Lookup Data (Districts, Couriers, Pickup Locations, Feature Flags)
-- Logical composite IDs (<PREFIX>-<DOMAIN_SEGMENT>-<CODE>) & canonical tenant FK ('TNT-DEF-001').
-- Non-repetitive: ON CONFLICT DO NOTHING ensures existing records are never overwritten.

INSERT INTO districts (id, name, province, delivery_available, delivery_fee, delivery_charge, delivery_time, estimated_days, is_active, tenant_id) VALUES
  ('DST-WP-CMB-01', '{"en": "Colombo", "si": "කොළඹ", "ta": "கொழும்பு"}'::jsonb, 'Western', true, 350.00, 350.00, '1-2 Days', '1-2 Days', true, 'TNT-DEF-001'),
  ('DST-WP-GMP-02', '{"en": "Gampaha", "si": "ගම්පහ", "ta": "கம்பஹா"}'::jsonb, 'Western', true, 350.00, 350.00, '1-3 Days', '1-3 Days', true, 'TNT-DEF-001'),
  ('DST-WP-KLT-03', '{"en": "Kalutara", "si": "කළුතර", "ta": "களுத்துறை"}'::jsonb, 'Western', true, 400.00, 400.00, '2-3 Days', '2-3 Days', true, 'TNT-DEF-001'),
  ('DST-CP-KND-04', '{"en": "Kandy", "si": "මහනුවර", "ta": "கண்டி"}'::jsonb, 'Central', true, 450.00, 450.00, '2-4 Days', '2-4 Days', true, 'TNT-DEF-001'),
  ('DST-CP-MTL-05', '{"en": "Matale", "si": "මාතලේ", "ta": "மாத்தளை"}'::jsonb, 'Central', true, 480.00, 480.00, '2-4 Days', '2-4 Days', true, 'TNT-DEF-001'),
  ('DST-CP-NWE-06', '{"en": "Nuwara Eliya", "si": "නුවරඑළිය", "ta": "நுவரெலியா"}'::jsonb, 'Central', true, 500.00, 500.00, '3-4 Days', '3-4 Days', true, 'TNT-DEF-001'),
  ('DST-SG-GAL-07', '{"en": "Galle", "si": "ගාල්ල", "ta": "காலி"}'::jsonb, 'Southern', true, 450.00, 450.00, '2-3 Days', '2-3 Days', true, 'TNT-DEF-001'),
  ('DST-SG-MTR-08', '{"en": "Matara", "si": "මාතර", "ta": "மாத்தறை"}'::jsonb, 'Southern', true, 480.00, 480.00, '2-4 Days', '2-4 Days', true, 'TNT-DEF-001'),
  ('DST-SG-HMB-09', '{"en": "Hambantota", "si": "හම්බන්තොට", "ta": "அம்பாந்தோட்டை"}'::jsonb, 'Southern', true, 520.00, 520.00, '3-5 Days', '3-5 Days', true, 'TNT-DEF-001'),
  ('DST-NP-JFN-10', '{"en": "Jaffna", "si": "යාපනය", "ta": "யாழ்ப்பாணம்"}'::jsonb, 'Northern', true, 580.00, 580.00, '3-5 Days', '3-5 Days', true, 'TNT-DEF-001')
ON CONFLICT (id) DO NOTHING;

INSERT INTO couriers (id, name, tracking_url, tracking_url_template, base_rate, is_active, rates, tenant_id) VALUES
  ('CRR-PRN-001', 'Pronto Lanka Courier Service', 'https://prontolanka.lk/track/{tracking_number}', 'https://prontolanka.lk/track/{tracking_number}', 350.00, true, '{"baseRate": 350, "firstKgRate": 350, "additionalKgRate": 150}'::jsonb, 'TNT-DEF-001'),
  ('CRR-DMX-002', 'Domex Express Delivery', 'https://domex.lk/tracking/{tracking_number}', 'https://domex.lk/tracking/{tracking_number}', 380.00, true, '{"baseRate": 380, "firstKgRate": 380, "additionalKgRate": 160}'::jsonb, 'TNT-DEF-001'),
  ('CRR-KMB-003', 'Koombiyo Delivery Network', 'https://koombiyodelivery.lk/track/{tracking_number}', 'https://koombiyodelivery.lk/track/{tracking_number}', 320.00, true, '{"baseRate": 320, "firstKgRate": 320, "additionalKgRate": 140}'::jsonb, 'TNT-DEF-001')
ON CONFLICT (id) DO NOTHING;

INSERT INTO pickup_locations (id, name, address, city, phone, hours, is_active, tenant_id) VALUES
  ('PCK-CMB-001', 'Ceylon Organics Flagship Store', '120, Galle Road, Colombo 03', 'Colombo', '0119876543', 'Mon-Sat 9:00 AM - 7:00 PM', true, 'TNT-DEF-001'),
  ('PCK-KND-002', 'Ceylon Organics Kandy Depot', '45, Dalada Veediya, Kandy', 'Kandy', '0812234567', 'Mon-Sat 9:00 AM - 6:00 PM', true, 'TNT-DEF-001')
ON CONFLICT (id) DO NOTHING;

INSERT INTO feature_flags (id, system_uid, feature_key, name, description, enabled, category, module_key, is_system_core, rollout_percentage, tenant_id, updated_by) VALUES
  ('FFG-CORE-001', 'FFG-CORE-001', 'core_storefront', 'Core Storefront Catalog', 'Main public catalog, category browsing, and product rendering engine', true, 'core', 'storefront', true, 100, 'TNT-DEF-001', 'System Seed'),
  ('FFG-CORE-002', 'FFG-CORE-002', 'product_management', 'Product Management Engine', 'Product CRUD, attributes, variants, and categories management', true, 'core', 'products', true, 100, 'TNT-DEF-001', 'System Seed'),
  ('FFG-CORE-003', 'FFG-CORE-003', 'order_processing', 'Orders & Fulfillment Engine', 'Order placement, status workflow, and customer fulfillment tracking', true, 'core', 'orders', true, 100, 'TNT-DEF-001', 'System Seed'),
  ('FFG-COMM-004', 'FFG-COMM-004', 'coupons_promotions', 'Coupons & Discount Promotions', 'Promotions management, discount codes, percentage & flat vouchers', true, 'commerce', 'coupons', false, 100, 'TNT-DEF-001', 'System Seed')
ON CONFLICT (feature_key) DO NOTHING;
