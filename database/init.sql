-- ============================================================================
-- CEYLON ORGANICS / OMNISTORE SAAS
-- AUTHORITATIVE POSTGRESQL PRODUCTION DATABASE INITIALIZATION
-- ============================================================================
-- Order of Execution (Strict Referential & Parent-Before-Child Ordering):
-- 1. Core Merchants & Multi-Tenant Root Table (tenants, provider configs, staff)
-- 2. Foundations (Migrations, IAM, System Configuration)
-- 3. Lookups & Geographical Reference Tables
-- 4. Catalog (Categories, Products, Industry Domain Attributes)
-- 5. Customers & Inquiries
-- 6. Sales (Orders, Inventory Reservations, Payments, Shipments, Returns)
-- 7. Promotions (Coupons, Referral Promoters, Promotion Events & Tracking)
-- 8. Content (Templates, Themes & Site Layouts)
-- 9. Media Assets
-- 10. Localization (Glossary, Memory & Trilingual Translations)
-- 11. Audit Logs & Webhook Replay Protection
-- 12. Cross-Module Cascading Foreign Key Constraints
-- ============================================================================

\ir schema/03_merchant.sql
\ir schema/02_foundation.sql
\ir schema/01_lookup.sql
\ir schema/04_catalog.sql
\ir schema/05_customer.sql
\ir schema/06_sales.sql
\ir schema/07_promotion.sql
\ir schema/08_content.sql
\ir schema/09_media.sql
\ir schema/10_localization.sql
\ir schema/11_audit.sql
\ir schema/12_foreign_keys.sql

\ir seeds/03_merchant_seed.sql
\ir seeds/02_foundation_seed.sql
\ir seeds/01_lookup_seed.sql
\ir seeds/04_catalog_seed.sql
\ir seeds/05_customer_seed.sql
\ir seeds/06_sales_seed.sql
\ir seeds/07_promotion_seed.sql
\ir seeds/08_content_seed.sql
\ir seeds/09_media_seed.sql
\ir seeds/10_localization_seed.sql
\ir seeds/11_audit_seed.sql
