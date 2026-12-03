-- 05_customer_seed.sql: Customer Profiles & CRM Baseline
-- Logical city-coded IDs (`CST-CMB-0001`, etc.) aligned with products wishlist references & TNT-DEF-001.
-- Non-repetitive: ON CONFLICT DO NOTHING ensures existing customer records are never overwritten.

INSERT INTO customers (id, name, first_name, surname, email, phone, address, wishlist, risk_score, is_blacklisted, tenant_id) VALUES
  ('CST-CMB-0001', 'Kavindi Silva', 'Kavindi', 'Silva', 'kavindi.silva@gmail.com', '0778123456', 'No. 32, Flower Road, Colombo 07', '["PRD-SPIC-0001", "PRD-TEAS-0003"]'::jsonb, 5, false, 'TNT-DEF-001'),
  ('CST-GMP-0002', 'Nimal Perera', 'Nimal', 'Perera', 'nimal.perera@yahoo.com', '0714987654', '45/B, Kandy Road, Kadawatha, Gampaha', '["PRD-SPIC-0002"]'::jsonb, 8, false, 'TNT-DEF-001'),
  ('CST-MTR-0003', 'Rohan Jayasinghe', 'Rohan', 'Jayasinghe', 'rohan.j@outlook.com', '0762345678', '88, Beach Road, Mount Lavinia', '["PRD-COCO-0004"]'::jsonb, 12, false, 'TNT-DEF-001'),
  ('CST-CMB-0004', 'Anura Wijesinghe', 'Anura', 'Wijesinghe', 'customer@ceylonorganics.com', '0771234567', 'Colombo, Sri Lanka', '["PRD-SPIC-0001"]'::jsonb, 4, false, 'TNT-DEF-001')
ON CONFLICT (id) DO NOTHING;
