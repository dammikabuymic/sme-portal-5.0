-- 10_localization_seed.sql: Glossaries, Memory & Static Translations (Sinhala/Tamil/English)
-- Logical domain-coded IDs (`GLS-*`, `TGL-*`, `STT-*`, `TLM-*`).
-- Non-repetitive: ON CONFLICT DO NOTHING ensures customized translations are not overwritten.

INSERT INTO glossary (id, term, definition, category) VALUES
  ('GLS-STND-001', 'Alba Cinnamon Grade', '{"en": "Ultra-thin hand-rolled true Ceylon cinnamon quills (6mm diameter) with sweet aroma and trace coumarin.", "si": "සැබෑ ලංකා ඇල්බා කුරුඳු ශ්‍රේණිය.", "ta": "உயர்தர அல்ப சிலோன் இலவங்கப்பட்டை தரம்."}'::jsonb, 'Standards'),
  ('GLS-CERT-002', 'USDA & EU Organic Certified', '{"en": "Cultivated without synthetic pesticides or chemical fertilizers under certified regenerative farming.", "si": "සහතික කළ කාබනික වගා ප්‍රමිතිය.", "ta": "சான்றளிக்கப்பட்ட இயற்கை வேளாண்மை முறை."}'::jsonb, 'Certification')
ON CONFLICT (id) DO NOTHING;

INSERT INTO translation_glossary (id, term_si, term_en, term_ta) VALUES
  ('TGL-SI-001', 'ලංකා කුරුඳු', 'Ceylon Cinnamon', 'சிலோன் இலவங்கப்பட்டை'),
  ('TGL-SI-002', 'ගම්මිරිස්', 'Black Pepper', 'கருப்பு மிளகு'),
  ('TGL-SI-003', 'භාණ්ඩ ලැබුණු පසු මුදල් ගෙවීම', 'Cash on Delivery', 'பொருட்கள் கிடைத்தவுடன் பணம் செலுத்துதல்')
ON CONFLICT (id) DO NOTHING;

INSERT INTO static_translations (id, key, en, si, ta) VALUES
  ('STT-NAV-001', 'nav.home', 'Home', 'මුල් පිටුව', 'முகப்பு'),
  ('STT-CRT-002', 'cart.checkout', 'Proceed to Checkout', 'මිලදී ගැනීම සම්පූර්ණ කරන්න', 'செக் அவுட்டுக்கு தொடரவும்')
ON CONFLICT (key) DO NOTHING;

INSERT INTO translation_memory (id, language_from, language_to, source_text, translated_text, confidence, source, translation_source, version) VALUES
  ('TLM-SIEN-001', 'si', 'en', 'කුරුඳු', 'Ceylon Cinnamon', 0.99, 'seed', 'seed', 1),
  ('TLM-SIEN-002', 'si', 'en', 'තේ', 'Ceylon Tea', 0.99, 'seed', 'seed', 1)
ON CONFLICT (id) DO NOTHING;
