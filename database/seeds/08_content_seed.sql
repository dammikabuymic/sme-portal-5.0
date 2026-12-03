-- 08_content_seed.sql: Site Themes, Layout Templates & Visual Configuration
-- Logical theme-coded IDs (`TPL-01-EMR` .. `TPL-10-VNT`).
-- Non-repetitive: ON CONFLICT DO NOTHING preserves merchant theme customizations.

INSERT INTO site_templates (id, template_id, template_number, template_name, template_ref, description, is_active, settings, content_config) VALUES
  ('TPL-01-EMR', 'emerald', 1, 'High-Density Essentials Grid', 'REF #01', 'High-density retail grid with vibrant green emerald theme', true, '{"heroBanner": true, "showCategoryGrid": true, "showTestimonials": true, "productCardStyle": "elevated"}'::jsonb, '{"industry": "spices_condiments", "version": "2.1.0"}'::jsonb),
  ('TPL-02-MIN', 'minimalist', 2, 'Minimalist High-End Showcase', 'REF #02', 'Monochrome brutalist typography grid with sharp borders', false, '{"heroBanner": true, "showCategoryGrid": true}'::jsonb, '{"version": "2.1.0"}'::jsonb),
  ('TPL-03-SAG', 'sage', 3, 'Social-First Conversational Catalog', 'REF #03', 'Soft sage green conversational layout with rounded pills and quick social chat', false, '{"heroBanner": true, "showCategoryGrid": true}'::jsonb, '{"version": "2.1.0"}'::jsonb),
  ('TPL-04-SPC', 'spice', 4, 'The Editorial Storyteller', 'REF #04', 'Warm cinnamon and spice editorial magazine showcase', false, '{"heroBanner": true, "showCategoryGrid": true}'::jsonb, '{"version": "2.1.0"}'::jsonb),
  ('TPL-05-GLD', 'gold', 5, 'The Classic Dynamic Boutique', 'REF #05', 'Luxurious obsidian black & gold traditional retail experience', false, '{"heroBanner": true, "showCategoryGrid": true}'::jsonb, '{"version": "2.1.0"}'::jsonb),
  ('TPL-06-NRD', 'nordic', 6, 'Nordic Raw Harvest Cabin', 'REF #06', 'Raw wood, clean minimalist Scandinavian harvest layout', false, '{"heroBanner": true, "showCategoryGrid": true}'::jsonb, '{"version": "2.1.0"}'::jsonb),
  ('TPL-07-AMB', 'amber', 7, 'Amber Monospace Laboratory', 'REF #07', 'Technical lab monospace data layout with rich amber highlights', false, '{"heroBanner": true, "showCategoryGrid": true}'::jsonb, '{"version": "2.1.0"}'::jsonb),
  ('TPL-08-RYL', 'royal', 8, 'Royal Court Saffron Heritage', 'REF #08', 'Majestic saffron & royal court luxury heritage portal', false, '{"heroBanner": true, "showCategoryGrid": true}'::jsonb, '{"version": "2.1.0"}'::jsonb),
  ('TPL-09-OCN', 'ocean', 9, 'Ocean Breeze Sea Spa', 'REF #09', 'Calming sea spa teal & aquamarine wellness catalog', false, '{"heroBanner": true, "showCategoryGrid": true}'::jsonb, '{"version": "2.1.0"}'::jsonb),
  ('TPL-10-VNT', 'vintage', 10, 'Vintage Apothecary Catalog', 'REF #10', 'Classic parchment & apothecary botanical remedies showcase', false, '{"heroBanner": true, "showCategoryGrid": true}'::jsonb, '{"version": "2.1.0"}'::jsonb)
ON CONFLICT (template_id) DO NOTHING;
