-- 07_promotion_seed.sql: Promotional Coupons, Promotion Events, Affiliate Promoters & Referral Tracking
-- Logical IDs (`CPN-*`, `PRM-*`, `PEV-*`, `TRK-*`) paired with editable business `custom_id` & strict FK linkage.
-- Non-repetitive: ON CONFLICT DO NOTHING ensures existing campaigns and custom business IDs are preserved.

INSERT INTO coupons (id, custom_id, code, name, description, discount_type, discount_value, minimum_order_amount, is_active, tenant_id) VALUES
  ('CPN-WLC-001', 'WELCOME-10', 'ORGANIC10', 'Organic Welcoming', '10% off for all organic foods', 'percentage', 10.00, 0.00, true, 'TNT-DEF-001'),
  ('CPN-HRT-002', 'HERITAGE-15', 'CEYLON15', 'Ceylon Heritage', '15% off for authentic Ceylon items', 'percentage', 15.00, 0.00, true, 'TNT-DEF-001'),
  ('CPN-HRV-003', 'HARVEST-20', 'HARVEST20', 'Harvest Season', 'Special 20% off for new seasonal arrivals', 'percentage', 20.00, 0.00, true, 'TNT-DEF-001'),
  ('CPN-FSH-004', 'FREESHIP-2K', 'FREESHIP', 'Free Shipping Surcharge Waiver', 'Free shipping on any basket above LKR 2,000', 'fixed', 350.00, 2000.00, true, 'TNT-DEF-001')
ON CONFLICT (id) DO NOTHING;

INSERT INTO referral_promoters (id, custom_id, tenant_id, name, email, mobile_no, referral_code, commission_rate, total_earnings, is_active) VALUES
  ('PRM-SAHN-001', 'AFF-SAHAN-10', 'TNT-DEF-001', 'Sahan Silva', 'sahan@gmail.com', '0771234567', 'SAHAN10', 10.00, 450.00, true),
  ('PRM-DILI-002', 'AFF-DILINI-12', 'TNT-DEF-001', 'Dilini Perera', 'dilini@gmail.com', '0719876543', 'DILINI12', 12.00, 0.00, true),
  ('PRM-PRAD-003', 'AFF-PRADEEP-15', 'TNT-DEF-001', 'Pradeep Fernando', 'pradeep@gmail.com', '0751122334', 'PRADEEP15', 15.00, 1200.00, true)
ON CONFLICT (id) DO NOTHING;

INSERT INTO promotion_events (id, custom_id, tenant_id, title, subtitle, message, badge, coupon_code, promoter_id, is_active, target_page) VALUES
  (
    'PEV-HRV-001',
    'SEASONAL-HARVEST-2026',
    'TNT-DEF-001',
    '{"en": "Seasonal Harvest Celebration", "si": "අස්වැන්න සමරන සමය", "ta": "அறுவடைத் திருவிழா சலுகை"}'::jsonb,
    '{"en": "Fresh Ceylon Spices & Single-Estate Teas"}'::jsonb,
    '{"en": "Use code HARVEST20 at checkout for 20% off new seasonal arrivals."}'::jsonb,
    '{"en": "LIMITED TIME"}'::jsonb,
    'HARVEST20',
    'PRM-SAHN-001',
    true,
    'all'
  )
ON CONFLICT (id) DO NOTHING;

INSERT INTO referral_tracking (id, promoter_id, customer_id, customer_name, order_id, order_no, order_total, coupon_code, commission_amount, status) VALUES
  ('TRK-2607-0001', 'PRM-SAHN-001', 'CST-CMB-0001', 'Kavindi Silva', 'ORD-2607-1001', '1001', 2800.00, 'SAHAN10', 280.00, 'PENDING'),
  ('TRK-2607-0002', 'PRM-PRAD-003', 'CST-GMP-0002', 'Nimal Perera', 'ORD-2607-1002', '1002', 1880.00, 'PRADEEP15', 282.00, 'PAID')
ON CONFLICT (id) DO NOTHING;
