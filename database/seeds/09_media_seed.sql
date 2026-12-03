-- 09_media_seed.sql: Media Library Assets (Schema-aligned & Idempotent)
-- Logical date-coded IDs (`MED-2607-0001`..`0003`) bound to tenant `TNT-DEF-001`.
-- Non-repetitive: ON CONFLICT DO NOTHING prevents overwriting existing media records.

INSERT INTO media_assets (id, public_id, url, secure_url, format, bytes, width, height, folder, tenant_id) VALUES
  ('MED-2607-0001', 'ceylon-organics/ceylon_cinnamon_quills', 'https://images.unsplash.com/photo-1509358271058-acd22cc93898?auto=format&fit=crop&q=80&w=600', 'https://images.unsplash.com/photo-1509358271058-acd22cc93898?auto=format&fit=crop&q=80&w=600', 'jpg', 124800, 600, 600, 'ceylon-organics', 'TNT-DEF-001'),
  ('MED-2607-0002', 'ceylon-organics/matale_black_pepper', 'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?auto=format&fit=crop&q=80&w=600', 'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?auto=format&fit=crop&q=80&w=600', 'jpg', 98400, 600, 600, 'ceylon-organics', 'TNT-DEF-001'),
  ('MED-2607-0003', 'ceylon-organics/silver_tips_tea', 'https://images.unsplash.com/photo-1576092768241-dec231879fc3?auto=format&fit=crop&q=80&w=600', 'https://images.unsplash.com/photo-1576092768241-dec231879fc3?auto=format&fit=crop&q=80&w=600', 'jpg', 153200, 600, 600, 'ceylon-organics', 'TNT-DEF-001')
ON CONFLICT (id) DO NOTHING;
