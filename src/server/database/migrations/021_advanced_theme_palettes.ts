import { Migration } from '../migrations';

export const migration021AdvancedThemePalettes: Migration = {
  version: '021',
  name: 'advanced_theme_palettes_and_tenant_settings',
  up: async (sql: any) => {
    // 1. Ensure store_config table exists and can store advanced template settings with dual mode palettes
    await sql`
      CREATE TABLE IF NOT EXISTS store_config (
        id VARCHAR(50) PRIMARY KEY DEFAULT 'default',
        data JSONB NOT NULL DEFAULT '{}'::jsonb,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `;

    // 2. Ensure site_templates table exists
    await sql`
      CREATE TABLE IF NOT EXISTS site_templates (
        template_id VARCHAR(64) PRIMARY KEY,
        template_number INTEGER NOT NULL,
        template_name VARCHAR(255) NOT NULL,
        template_ref VARCHAR(64) NOT NULL,
        description TEXT,
        is_active BOOLEAN DEFAULT FALSE,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `;

    // 3. Ensure tenant_settings or store_config expansion columns if needed
    try {
      await sql`
        ALTER TABLE store_config 
        ADD COLUMN IF NOT EXISTS light_palette JSONB DEFAULT '{}'::jsonb,
        ADD COLUMN IF NOT EXISTS dark_palette JSONB DEFAULT '{}'::jsonb;
      `;
    } catch {}

    // 4. Insert default site templates if empty
    let hasSiteTemplateIdCol = false;
    try {
      const colInfo = await sql`
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'site_templates' AND column_name = 'id'
        LIMIT 1;
      `;
      hasSiteTemplateIdCol = Array.isArray(colInfo) && colInfo.length > 0;
    } catch {
      hasSiteTemplateIdCol = false;
    }

    if (hasSiteTemplateIdCol) {
      await sql`
        INSERT INTO site_templates (id, template_id, template_number, template_name, template_ref, description, is_active)
        VALUES 
          ('TPL-01-EMR', 'emerald', 1, 'High-Density Essentials Grid', 'REF #01', 'High-density grid layout optimized for essential retail', TRUE),
          ('TPL-02-MIN', 'minimalist', 2, 'Minimalist High-End Showcase', 'REF #02', 'Minimalist high-end boutique aesthetic', FALSE),
          ('TPL-03-SAG', 'sage', 3, 'Social-First Conversational Catalog', 'REF #03', 'Social-first conversational catalog layout', FALSE),
          ('TPL-04-SPC', 'spice', 4, 'The Editorial Storyteller', 'REF #04', 'Editorial storytelling layout for artisan crafts', FALSE),
          ('TPL-05-GLD', 'gold', 5, 'The Classic Dynamic Boutique', 'REF #05', 'Classic dynamic boutique design', FALSE),
          ('TPL-06-NRD', 'nordic', 6, 'Nordic Raw Harvest Cabin', 'REF #06', 'Nordic raw harvest architectural design', FALSE),
          ('TPL-07-AMB', 'amber', 7, 'Amber Monospace Laboratory', 'REF #07', 'Amber monospace laboratory specifications', FALSE),
          ('TPL-08-RYL', 'royal', 8, 'Royal Court Saffron Heritage', 'REF #08', 'Royal court saffron heritage reserve', FALSE),
          ('TPL-09-OCN', 'ocean', 9, 'Ocean Breeze Sea Spa', 'REF #09', 'Ocean breeze restorative spa layout', FALSE),
          ('TPL-10-VNT', 'vintage', 10, 'Vintage Apothecary Catalog', 'REF #10', 'Vintage time-tested apothecary catalog', FALSE)
        ON CONFLICT (template_id) DO NOTHING;
      `;
    } else {
      await sql`
        INSERT INTO site_templates (template_id, template_number, template_name, template_ref, description, is_active)
        VALUES 
          ('emerald', 1, 'High-Density Essentials Grid', 'REF #01', 'High-density grid layout optimized for essential retail', TRUE),
          ('minimalist', 2, 'Minimalist High-End Showcase', 'REF #02', 'Minimalist high-end boutique aesthetic', FALSE),
          ('sage', 3, 'Social-First Conversational Catalog', 'REF #03', 'Social-first conversational catalog layout', FALSE),
          ('spice', 4, 'The Editorial Storyteller', 'REF #04', 'Editorial storytelling layout for artisan crafts', FALSE),
          ('gold', 5, 'The Classic Dynamic Boutique', 'REF #05', 'Classic dynamic boutique design', FALSE),
          ('nordic', 6, 'Nordic Raw Harvest Cabin', 'REF #06', 'Nordic raw harvest architectural design', FALSE),
          ('amber', 7, 'Amber Monospace Laboratory', 'REF #07', 'Amber monospace laboratory specifications', FALSE),
          ('royal', 8, 'Royal Court Saffron Heritage', 'REF #08', 'Royal court saffron heritage reserve', FALSE),
          ('ocean', 9, 'Ocean Breeze Sea Spa', 'REF #09', 'Ocean breeze restorative spa layout', FALSE),
          ('vintage', 10, 'Vintage Apothecary Catalog', 'REF #10', 'Vintage time-tested apothecary catalog', FALSE)
        ON CONFLICT (template_id) DO NOTHING;
      `;
    }
  }
};
