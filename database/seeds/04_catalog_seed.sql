-- 04_catalog_seed.sql: Product Categories, Authentic Ceylon Spices & Teas, and Industry Profiles
-- Logical system IDs (`CAT-*`, `PRD-*`, `IND-*`, `ATR-*`) paired with admin-editable `custom_id` business codes.
-- Non-repetitive: ON CONFLICT DO NOTHING ensures existing catalog & custom business IDs are preserved.

INSERT INTO categories (id, custom_id, name, description, image, tenant_id) VALUES
  ('CAT-SPIC-001', 'CAT-CEYLON-SPICES', '{"en": "Ceylon Spices", "si": "ලංකා කුළුබඩු", "ta": "இலங்கை மசாலாக்கள்"}'::jsonb, '{"en": "Authentic organic Ceylon spices from local smallholder farms.", "si": "ස්වභාවික දේශීය කුළුබඩු වර්ග.", "ta": "உண்மையான இயற்கை இலங்கை மசாலாக்கள்."}'::jsonb, 'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?auto=format&fit=crop&q=80&w=600', 'TNT-DEF-001'),
  ('CAT-TEAS-002', 'CAT-CEYLON-TEA', '{"en": "Artisanal Ceylon Tea", "si": "සුවිශේෂී තේ", "ta": "கைவினை சிலோன் தேநீர்"}'::jsonb, '{"en": "Single origin pure Ceylon high grown black and green teas.", "si": "උසස් තත්ත්වයේ නිර්මල සිලෝන් තේ.", "ta": "தூய சிலோன் தேயிலைகள்."}'::jsonb, 'https://images.unsplash.com/photo-1576092768241-dec231879fc3?auto=format&fit=crop&q=80&w=600', 'TNT-DEF-001'),
  ('CAT-COCO-003', 'CAT-ORGANIC-COCONUT', '{"en": "Organic Coconut Products", "si": "පොල් ආශ්‍රිත නිෂ්පාදන", "ta": "இயற்கை தென்னை தயாரிப்புகள்"}'::jsonb, '{"en": "Cold pressed virgin coconut oil and coconut flour.", "si": "ස්වභාවික පොල් තෙල් සහ ආශ්‍රිත නිෂ්පාදන.", "ta": "இயற்கையான தேங்காய் எண்ணெய்."}'::jsonb, 'https://images.unsplash.com/photo-1544378730-8b5104b18790?auto=format&fit=crop&q=80&w=600', 'TNT-DEF-001')
ON CONFLICT (id) DO NOTHING;

INSERT INTO products (id, custom_id, name, description, category_id, price, discount_price, images, stock, is_featured, rating, sku, weight, badges, tenant_id) VALUES
  ('PRD-SPIC-0001', 'ALBA-CINNAMON-01',
   '{"en": "Organic Ceylon Alba Cinnamon (True Cinnamon)", "si": "කාබනික ඇල්බා කුරුඳු", "ta": "இயற்கை அல்ப சிலோன் இலவங்கப்பட்டை"}'::jsonb,
   '{"en": "Premium grade hand-rolled Alba quills with sweet, delicate aroma and low coumarin.", "si": "සුවඳවත් රසවත් ඉහළම තත්ත්වයේ සැබෑ ඇල්බා කුරුඳු.", "ta": "உயர்தர தூய அல்ப இலவங்கப்பட்டை."}'::jsonb,
   'CAT-SPIC-001', 2850.00, 2450.00, '["https://images.unsplash.com/photo-1509358271058-acd22cc93898?auto=format&fit=crop&q=80&w=600"]'::jsonb,
   45, true, 4.9, 'CY-CIN-01', 0.100, 'Best Seller', 'TNT-DEF-001'),
  ('PRD-SPIC-0002', 'MATALE-PEPPER-02',
   '{"en": "Organic Ceylon Whole Black Pepper 100g", "si": "කාබනික ගම්මිරිස් ඇට 100g", "ta": "இயற்கை கருப்பு மிளகு 100g"}'::jsonb,
   '{"en": "Pungent Matale grown black peppercorns with high piperine content.", "si": "මාතලේ ගම්මිරිස්.", "ta": "மாதளை கருப்பு மிளகு."}'::jsonb,
   'CAT-SPIC-001', 950.00, 850.00, '["https://images.unsplash.com/photo-1596040033229-a9821ebd058d?auto=format&fit=crop&q=80&w=600"]'::jsonb,
   70, true, 4.8, 'CY-PEP-02', 0.100, 'Fresh Harvest', 'TNT-DEF-001'),
  ('PRD-TEAS-0003', 'SILVER-TIPS-03',
   '{"en": "Handpicked Ceylon Silver Tips White Tea 50g", "si": "සිල්වර් ටිප්ස් සුදු තේ 50g", "ta": "சில்வர் டிப்ஸ் வெள்ளை தேநீர் 50g"}'::jsonb,
   '{"en": "Rare velvety silver buds, sun-dried naturally on velvet cloth at Nuwara Eliya.", "si": "නුවරඑළිය උසස් තත්ත්වයේ සුදු තේ දළු.", "ta": "அரிதான வெள்ளை தேயிலை மொட்டுகள்."}'::jsonb,
   'CAT-TEAS-002', 4200.00, 3800.00, '["https://images.unsplash.com/photo-1576092768241-dec231879fc3?auto=format&fit=crop&q=80&w=600"]'::jsonb,
   25, true, 5.0, 'CY-TEA-03', 0.050, 'Exclusive', 'TNT-DEF-001'),
  ('PRD-COCO-0004', 'VIRGIN-COCONUT-04',
   '{"en": "Extra Virgin Cold-Pressed Coconut Oil 500ml", "si": "කන්‍යා පොල් තෙල් 500ml", "ta": "கன்னி தேங்காய் எண்ணெய் 500ml"}'::jsonb,
   '{"en": "Centrifuge extracted raw coconut oil from Kurunegala organic estates.", "si": "කුරුණෑගල පොල් ත්‍රිකෝණයෙන් ස්වභාවික පොල්තෙල්.", "ta": "குருணாகல் இயற்கை தேங்காய் எண்ணெய்."}'::jsonb,
   'CAT-COCO-003', 1750.00, NULL, '["https://images.unsplash.com/photo-1544378730-8b5104b18790?auto=format&fit=crop&q=80&w=600"]'::jsonb,
   80, false, 4.7, 'CY-COC-04', 0.500, 'Pure', 'TNT-DEF-001')
ON CONFLICT (id) DO NOTHING;

INSERT INTO industries (id, system_uid, industry_id, name, description, icon_name, default_unit, is_active) VALUES
  ('IND-SPIC-001', 'IND-SPIC-001', 'spices_condiments', '{"en": "Organic Foods & Spices", "si": "කාබනික ආහාර සහ කුළුබඩු", "ta": "இயற்கை உணவுகள் & மசாலாக்கள்"}'::jsonb, '{"en": "Artisanal Ceylon herbs, spices, pure teas, and certified organic groceries.", "si": "දේශීය කාබනික නිෂ්පාදන.", "ta": "இலங்கை இயற்கை மசாலா மற்றும் மூலிகை பொருட்கள்."}'::jsonb, 'Leaf', 'g', true),
  ('IND-TEAC-002', 'IND-TEAC-002', 'tea_coffee', '{"en": "Tea & Artisanal Coffee", "si": "තේ සහ කෝපි", "ta": "தேநீர் & காபி"}'::jsonb, '{"en": "Single estate teas, specialty roasts and brewing equipment.", "si": "තේ සහ කෝපි වර්ග.", "ta": "தேயிலை மற்றும் சிறப்பு காபி."}'::jsonb, 'Coffee', 'g', true)
ON CONFLICT (industry_id) DO NOTHING;

INSERT INTO industry_product_attributes (id, attribute_id, system_uid, industry_uid, industry_id, attribute_key, attribute_label, attribute_type, options, unit) VALUES
  ('ATR-SPIC-001', 'ATR-SPIC-001', 'ATR-SPIC-001', 'IND-SPIC-001', 'spices_condiments', 'origin', '{"en": "Origin Region", "si": "නිෂ්පාදන ප්‍රදේශය", "ta": "உற்பத்தி பகுதி"}'::jsonb, 'text', '[]'::jsonb, NULL),
  ('ATR-SPIC-002', 'ATR-SPIC-002', 'ATR-SPIC-002', 'IND-SPIC-001', 'spices_condiments', 'grade', '{"en": "Harvest Grade", "si": "තත්ත්ව ශ්‍රේණිය", "ta": "தர நிலை"}'::jsonb, 'select', '["Alba", "C5 Special", "C4", "Organic Grade A"]'::jsonb, NULL)
ON CONFLICT (attribute_id) DO NOTHING;
