-- 06_sales_seed.sql: Sample Orders, Payments & Shipments (Schema-aligned & Idempotent)
-- Logical date/provider-coded IDs (`ORD-2607-1001`, `PAY-PHR-2607-1001`, `SHP-PRN-2607-1001`) with verified FKs.
-- Non-repetitive: ON CONFLICT DO NOTHING & WHERE NOT EXISTS prevent overwriting or duplicating records.

INSERT INTO orders (
  id, customer_name, customer_first_name, customer_surname, customer_email, customer_phone,
  items, total, status, shipping_address, district, courier, tracking_number,
  payment_method, shipping_fee, payment_status, fulfillment_status, tenant_id
) VALUES
  (
    'ORD-2607-1001',
    'Kavindi Silva', 'Kavindi', 'Silva', 'kavindi.silva@gmail.com', '0778123456',
    '[{"productId": "PRD-SPIC-0001", "title": "Organic Ceylon Alba Cinnamon", "price": 2450, "quantity": 1, "totalPrice": 2450}]'::jsonb,
    2800.00, 'DELIVERED', 'No. 32, Flower Road, Colombo 07', 'Colombo',
    'Pronto Lanka Courier Service', 'PRN-882190',
    'payhere', 350.00, 'PAID', 'delivered', 'TNT-DEF-001'
  ),
  (
    'ORD-2607-1002',
    'Nimal Perera', 'Nimal', 'Perera', 'nimal.perera@yahoo.com', '0714987654',
    '[{"productId": "PRD-SPIC-0002", "title": "Organic Ceylon Whole Black Pepper 100g", "price": 850, "quantity": 2, "totalPrice": 1700}]'::jsonb,
    1880.00, 'CONFIRMED', '45/B, Kandy Road, Kadawatha, Gampaha', 'Gampaha',
    'Domex Express Delivery', 'DMX-331092',
    'cod', 350.00, 'PENDING', 'accepted', 'TNT-DEF-001'
  )
ON CONFLICT (id) DO NOTHING;

INSERT INTO payments (id, payment_id, order_id, tenant_id, provider, transaction_id, amount, currency, normalized_status, idempotency_key)
SELECT 'PAY-PHR-2607-1001', 'PAY-PHR-2607-1001', 'ORD-2607-1001', 'TNT-DEF-001', 'payhere', 'TXN-PH-99281', 2800.00, 'LKR', 'PAID', 'IDEM-PAY-PH-1001'
WHERE NOT EXISTS (SELECT 1 FROM payments WHERE order_id = 'ORD-2607-1001');

INSERT INTO payments (id, payment_id, order_id, tenant_id, provider, transaction_id, amount, currency, normalized_status, idempotency_key)
SELECT 'PAY-COD-2607-1002', 'PAY-COD-2607-1002', 'ORD-2607-1002', 'TNT-DEF-001', 'cod', 'COD-PENDING-1002', 1880.00, 'LKR', 'PENDING', 'IDEM-PAY-COD-1002'
WHERE NOT EXISTS (SELECT 1 FROM payments WHERE order_id = 'ORD-2607-1002');

INSERT INTO shipments (id, shipment_id, order_id, tenant_id, provider, tracking_number, tracking_url, status, shipping_cost_lkr, is_cod, cod_amount_lkr)
SELECT 'SHP-PRN-2607-1001', 'SHP-PRN-2607-1001', 'ORD-2607-1001', 'TNT-DEF-001', 'pronto', 'PRN-882190', 'https://prontolanka.lk/track/PRN-882190', 'DELIVERED', 350.00, false, 0.00
WHERE NOT EXISTS (SELECT 1 FROM shipments WHERE tracking_number = 'PRN-882190');

INSERT INTO shipments (id, shipment_id, order_id, tenant_id, provider, tracking_number, tracking_url, status, shipping_cost_lkr, is_cod, cod_amount_lkr)
SELECT 'SHP-DMX-2607-1002', 'SHP-DMX-2607-1002', 'ORD-2607-1002', 'TNT-DEF-001', 'domex', 'DMX-331092', 'https://domex.lk/tracking/DMX-331092', 'DISPATCHED', 350.00, true, 1880.00
WHERE NOT EXISTS (SELECT 1 FROM shipments WHERE tracking_number = 'DMX-331092');
