-- 02_foundation_seed.sql: System Configuration & Store State Baseline Reference
-- Authoritative IAM users are provisioned dynamically via Migration 010/024/029 when missing.
-- Non-repetitive: ON CONFLICT DO NOTHING ensures existing configuration is preserved.

INSERT INTO system_configuration (id, config_key, config_value, last_updated) VALUES
  ('CFG-UI-001', 'layout_template', 'emerald', CURRENT_TIMESTAMP),
  ('CFG-THM-002', 'active_theme', 'theme-organic-emerald', CURRENT_TIMESTAMP),
  ('CFG-IND-003', 'industry', 'spices_condiments', CURRENT_TIMESTAMP),
  ('CFG-CUR-004', 'store_currency', 'LKR', CURRENT_TIMESTAMP),
  ('CFG-LNG-005', 'default_language', 'en', CURRENT_TIMESTAMP),
  ('CFG-LNG-006', 'supported_languages', '["en", "si", "ta"]', CURRENT_TIMESTAMP),
  ('CFG-TAX-007', 'tax_rate_percentage', '0', CURRENT_TIMESTAMP),
  ('CFG-SHP-008', 'free_shipping_threshold_lkr', '5000', CURRENT_TIMESTAMP)
ON CONFLICT (config_key) DO NOTHING;
