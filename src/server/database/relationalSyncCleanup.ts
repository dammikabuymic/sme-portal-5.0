import { DEFAULT_TEMPLATE_ID, resolveCanonicalTemplateId } from '../../utils/templateHelper';
import { generateIndustryGlossary } from '../../utils/industry/industrySeedHelpers';
import { getIndustryProfile } from '../../data/industryProfiles';
import { isForeignSampleCategory, isForeignSampleProduct } from '../core/industryAuthority';
import { generateDeterministicSystemId, ID_PREFIX } from '../../utils/idGenerator';

export async function reconcileTemplateGlossaryAndIndustrySamples(
  neonSql: any,
  db: any,
  authoritativeIndustry: string
): Promise<void> {
  const sysConfigArr = Array.isArray(db.systemConfiguration) ? db.systemConfiguration : [];
  const sysConfiguredVal = sysConfigArr.find((item: any) => item.config_key === 'template_configured')?.config_value;
  const sysTheme = sysConfigArr.find((item: any) => item.config_key === 'layout_template' || item.config_key === 'active_theme')?.config_value;
  const userSelectedSiteTmpl = (db.siteTemplates || []).find((t: any) => t.is_user_selected);
  const activeSiteTmpl = (db.siteTemplates || []).find((t: any) => t.is_active);
  const candidateRaw =
    userSelectedSiteTmpl?.template_id ||
    sysTheme ||
    activeSiteTmpl?.template_id ||
    db.config?.layoutTemplate ||
    db.config?.activeThemeLayout;
  const candidateResolved = candidateRaw ? resolveCanonicalTemplateId(candidateRaw, db.siteTemplates) : DEFAULT_TEMPLATE_ID;

  let resolvedTemplateConfigured: boolean;
  if (sysConfiguredVal === 'true' || db.config?.templateConfigured === true || Boolean(userSelectedSiteTmpl)) {
    resolvedTemplateConfigured = true;
  } else if (sysConfiguredVal === 'false' || db.config?.templateConfigured === false) {
    resolvedTemplateConfigured = Boolean(sysTheme && resolveCanonicalTemplateId(sysTheme, db.siteTemplates) !== DEFAULT_TEMPLATE_ID && sysConfiguredVal !== 'false');
  } else {
    resolvedTemplateConfigured = candidateResolved !== DEFAULT_TEMPLATE_ID;
  }

  const finalTemplateId = resolvedTemplateConfigured ? candidateResolved : DEFAULT_TEMPLATE_ID;
  if (db.config) {
    db.config.templateConfigured = resolvedTemplateConfigured;
    db.config.layoutTemplate = finalTemplateId;
    db.config.activeThemeLayout = finalTemplateId;
  }

  if (sysConfiguredVal === undefined || (resolvedTemplateConfigured && !userSelectedSiteTmpl && (db.siteTemplates || []).length > 0)) {
    try {
      await neonSql`
        INSERT INTO system_configuration (id, config_key, config_value, last_updated)
        VALUES (${generateDeterministicSystemId(ID_PREFIX.CONFIG, 'template_configured')}, 'template_configured', ${resolvedTemplateConfigured ? 'true' : 'false'}, CURRENT_TIMESTAMP)
        ON CONFLICT (config_key) DO UPDATE SET config_value = EXCLUDED.config_value, last_updated = CURRENT_TIMESTAMP;
      `;
      if (resolvedTemplateConfigured) {
        await neonSql`UPDATE site_templates SET is_active = (template_id = ${finalTemplateId}), is_user_selected = (template_id = ${finalTemplateId}), updated_at = CURRENT_TIMESTAMP`;
        if (Array.isArray(db.siteTemplates)) {
          db.siteTemplates = db.siteTemplates.map((t: any) => ({
            ...t,
            is_active: t.template_id === finalTemplateId,
            is_user_selected: t.template_id === finalTemplateId
          }));
        }
      }
    } catch {}
  }

  const sysThemeMode = sysConfigArr.find((item: any) => item.config_key === 'theme_mode')?.config_value;
  if (sysThemeMode && (sysThemeMode === 'light' || sysThemeMode === 'dark') && db.config) {
    db.config.themeMode = sysThemeMode;
  }
  if (authoritativeIndustry && db.config) {
    db.config.industry = authoritativeIndustry;
    db.config.industrySector = authoritativeIndustry;
  }
  if (db.config?.aboutImage && !db.config?.aboutImageUrl) {
    db.config.aboutImageUrl = db.config.aboutImage;
  }

  const resolvedInd = db.config?.industry || authoritativeIndustry || 'spices_condiments';
  if (
    !Array.isArray(db.glossary) ||
    db.glossary.length === 0 ||
    (resolvedInd !== 'spices_condiments' && db.glossary.every((g: any) => String(g.id || '').startsWith('gloss-spices_condiments') || /cinnamon|piperine|curcumin|cardamom/i.test(`${g.term || ''} ${JSON.stringify(g.definition || '')}`)))
  ) {
    db.glossary = generateIndustryGlossary(getIndustryProfile(resolvedInd));
  }

  if (resolvedInd !== 'spices_condiments') {
    db.products = (db.products || []).filter((p: any) => !isForeignSampleProduct(p, resolvedInd));
    db.categories = (db.categories || []).filter((c: any) => !isForeignSampleCategory(c, resolvedInd));
    try {
      await neonSql`
        DELETE FROM products
        WHERE (
          id IN ('prod-cinnamon', 'PRD-SPIC-0001')
          OR sku = 'OM-SP-CIN-01'
          OR custom_id = 'OM-SP-CIN-01'
          OR name->>'en' IN (
            'Organic Ceylon Cinnamon',
            'Organic Ceylon Alba Cinnamon (True Cinnamon)',
            'Organic Ceylon Whole Black Pepper 100g',
            'Handpicked Ceylon Silver Tips White Tea 50g',
            'Extra Virgin Cold-Pressed Coconut Oil 500ml'
          )
          OR seed_identifier IN (
            'prod-cinnamon',
            'seed-baseline-prod-cinnamon',
            'seed-baseline-prod-pepper',
            'seed-baseline-prod-white-tea',
            'seed-baseline-prod-coconut-oil'
          )
          OR (
            (
              id IN ('PRD-SPIC-0002', 'PRD-TEAS-0003', 'PRD-COCO-0004')
              OR sku IN ('CY-CIN-01', 'CY-PEP-02', 'CY-TEA-03', 'CY-COC-04')
            )
            AND (
              COALESCE(is_customized, FALSE) = FALSE
              OR COALESCE(is_sample_seed, FALSE) = TRUE
              OR COALESCE(name->>'en', '') IN (
                '',
                'Organic Ceylon Alba Cinnamon (True Cinnamon)',
                'Organic Ceylon Whole Black Pepper 100g',
                'Handpicked Ceylon Silver Tips White Tea 50g',
                'Extra Virgin Cold-Pressed Coconut Oil 500ml'
              )
            )
          )
          OR (
            category_id IN ('cat-spices', 'CAT-SPIC-001', 'cat-herbs', 'cat-tea', 'cat-teas', 'CAT-TEAS-002', 'cat-coconut', 'CAT-COCO-003')
            AND (COALESCE(is_customized, FALSE) = FALSE OR COALESCE(is_sample_seed, FALSE) = TRUE)
          )
        )
          AND (seed_industry_id = 'spices_condiments' OR seed_industry_id IS NULL OR is_sample_seed = TRUE OR is_customized = TRUE);
      `;
      await neonSql`
        DELETE FROM categories
        WHERE (
          id IN ('cat-spices', 'CAT-SPIC-001', 'cat-herbs', 'cat-tea', 'cat-teas', 'cat-coconut')
          OR seed_identifier IN ('cat-spices', 'cat-herbs', 'seed-baseline-cat-spices', 'seed-baseline-cat-tea', 'seed-baseline-cat-coconut')
          OR (
            id IN ('CAT-TEAS-002', 'CAT-COCO-003')
            AND (
              COALESCE(is_customized, FALSE) = FALSE
              OR COALESCE(is_sample_seed, FALSE) = TRUE
              OR COALESCE(name->>'en', '') IN ('', 'Ceylon Spices', 'Artisanal Ceylon Tea', 'Organic Coconut Products')
            )
          )
        )
          AND (seed_industry_id = 'spices_condiments' OR seed_industry_id IS NULL OR is_sample_seed = TRUE OR is_customized = TRUE)
          AND id NOT IN (SELECT DISTINCT category_id FROM products WHERE category_id IS NOT NULL);
      `;
    } catch {}
  } else {
    try {
      await neonSql`
        UPDATE products
        SET is_sample_seed = TRUE, is_customized = FALSE, seed_industry_id = 'spices_condiments'
        WHERE (
          id IN ('prod-cinnamon', 'PRD-SPIC-0001')
          OR sku IN ('OM-SP-CIN-01', 'CY-CIN-01', 'CY-PEP-02', 'CY-TEA-03', 'CY-COC-04')
          OR custom_id = 'OM-SP-CIN-01'
          OR name->>'en' IN (
            'Organic Ceylon Cinnamon',
            'Organic Ceylon Alba Cinnamon (True Cinnamon)',
            'Organic Ceylon Whole Black Pepper 100g',
            'Handpicked Ceylon Silver Tips White Tea 50g',
            'Extra Virgin Cold-Pressed Coconut Oil 500ml'
          )
        )
          AND is_customized = TRUE;
      `;
      await neonSql`
        UPDATE categories
        SET is_sample_seed = TRUE, is_customized = FALSE, seed_industry_id = 'spices_condiments'
        WHERE id IN ('CAT-SPIC-001', 'CAT-TEAS-002', 'CAT-COCO-003')
          AND name->>'en' IN ('Ceylon Spices', 'Artisanal Ceylon Tea', 'Organic Coconut Products')
          AND is_customized = TRUE;
      `;
    } catch {}
  }
}
