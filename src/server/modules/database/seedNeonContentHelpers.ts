import { StoreDatabase } from '../../../types';
import { INITIAL_DATABASE } from '../../../data';
import {
  ID_PREFIX,
  generateDeterministicSystemId,
  resolveCanonicalTenantId
} from '../../../utils/idGenerator';
import {
  SEED_MEDIA_ASSETS,
  SEED_SITE_TEMPLATES,
  SEED_STATIC_TRANSLATIONS,
  SEED_TRANSLATION_GLOSSARY,
  SEED_TRANSLATION_MEMORY
} from '../../database/seedManifest';
import { tableHasRows } from './seedNeonLookupHelpers';

export async function seedContentMediaLocalizationAudit(
  neonSql: any,
  freshSeed: StoreDatabase,
  onlyIfEmpty: boolean
): Promise<Record<string, number>> {
  const counts: Record<string, number> = {};

  if (!onlyIfEmpty || !(await tableHasRows(neonSql, 'site_templates'))) {
    counts.site_templates = 0;
    const templates = Array.isArray(freshSeed.siteTemplates) && freshSeed.siteTemplates.length > 0
      ? freshSeed.siteTemplates
      : SEED_SITE_TEMPLATES;
    for (const tmpl of templates) {
      const t: any = tmpl;
      const canonicalId = t.template_id === 'minimalist' && (!t.id || t.id === 'TPL-02-MNM')
        ? 'TPL-02-MIN'
        : (t.id || SEED_SITE_TEMPLATES.find((s) => s.template_id === t.template_id)?.id || generateDeterministicSystemId(ID_PREFIX.TEMPLATE, t.template_id));
      try {
        try {
          await neonSql`
            INSERT INTO site_templates (id, template_id, template_number, template_name, template_ref, base_layout, description, is_active, settings, content_config)
            VALUES (
              ${canonicalId},
              ${t.template_id},
              ${Number(t.template_number || 1)},
              ${t.template_name},
              ${t.template_ref || 'REF'},
              ${t.base_layout || t.template_id || 'emerald'},
              ${t.description || null},
              ${Boolean(t.is_active)},
              ${JSON.stringify(t.settings || {})},
              ${JSON.stringify(t.content_config || {})}
            )
            ON CONFLICT (id) DO NOTHING
          `;
        } catch {
          await neonSql`
            INSERT INTO site_templates (id, template_id, template_number, template_name, template_ref, description, is_active, settings, content_config)
            VALUES (
              ${canonicalId},
              ${t.template_id},
              ${Number(t.template_number || 1)},
              ${t.template_name},
              ${t.template_ref || 'REF'},
              ${t.description || null},
              ${Boolean(t.is_active)},
              ${JSON.stringify(t.settings || {})},
              ${JSON.stringify(t.content_config || {})}
            )
            ON CONFLICT (id) DO NOTHING
          `;
        }
        counts.site_templates++;
      } catch {}
    }
  }

  if (!onlyIfEmpty || !(await tableHasRows(neonSql, 'media_assets'))) {
    counts.media_assets = 0;
    const assets = Array.isArray(freshSeed.mediaAssets) && freshSeed.mediaAssets.length > 0
      ? freshSeed.mediaAssets
      : SEED_MEDIA_ASSETS;
    for (const m of assets) {
      try {
        await neonSql`
          INSERT INTO media_assets (id, public_id, url, secure_url, format, bytes, width, height, folder, tenant_id)
          VALUES (
            ${m.id},
            ${m.publicId},
            ${m.url},
            ${m.secureUrl || m.url},
            ${m.format || 'jpg'},
            ${m.bytes ?? null},
            ${m.width ?? null},
            ${m.height ?? null},
            ${m.folder || 'ceylon-organics'},
            ${resolveCanonicalTenantId(m.tenantId)}
          )
          ON CONFLICT (id) DO NOTHING
        `;
        counts.media_assets++;
      } catch {}
    }
  }

  if (!onlyIfEmpty || !(await tableHasRows(neonSql, 'glossary'))) {
    counts.glossary = 0;
    const glossaryList = Array.isArray(freshSeed.glossary) && freshSeed.glossary.length > 0
      ? freshSeed.glossary
      : (INITIAL_DATABASE.glossary || []);
    for (const item of glossaryList) {
      try {
        await neonSql`
          INSERT INTO glossary (id, term, definition, category)
          VALUES (${item.id}, ${item.term}, ${JSON.stringify(item.definition)}, ${item.category || null})
          ON CONFLICT (id) DO NOTHING
        `;
        counts.glossary++;
      } catch {}
    }
  }

  if (!onlyIfEmpty || !(await tableHasRows(neonSql, 'translation_glossary'))) {
    counts.translation_glossary = 0;
    const tGlossary = Array.isArray(freshSeed.translationGlossary) && freshSeed.translationGlossary.length > 0
      ? freshSeed.translationGlossary
      : SEED_TRANSLATION_GLOSSARY;
    for (let i = 0; i < tGlossary.length; i++) {
      const g: any = tGlossary[i];
      const gId = g.id || SEED_TRANSLATION_GLOSSARY[i]?.id || generateDeterministicSystemId(ID_PREFIX.TRANSLATION_GLOSSARY, g.term_en || g.term_si);
      try {
        await neonSql`
          INSERT INTO translation_glossary (id, term_si, term_en, term_ta)
          VALUES (${gId}, ${g.term_si}, ${g.term_en}, ${g.term_ta || null})
          ON CONFLICT (id) DO NOTHING
        `;
        counts.translation_glossary++;
      } catch {}
    }
  }

  if (!onlyIfEmpty || !(await tableHasRows(neonSql, 'static_translations'))) {
    counts.static_translations = 0;
    const sTrans = Array.isArray(freshSeed.staticTranslations) && freshSeed.staticTranslations.length > 0
      ? freshSeed.staticTranslations
      : SEED_STATIC_TRANSLATIONS;
    for (let i = 0; i < sTrans.length; i++) {
      const s: any = sTrans[i];
      const sId = s.id || SEED_STATIC_TRANSLATIONS[i]?.id || generateDeterministicSystemId(ID_PREFIX.STATIC_TRANSLATION, s.key);
      try {
        await neonSql`
          INSERT INTO static_translations (id, key, en, si, ta)
          VALUES (${sId}, ${s.key}, ${s.en}, ${s.si || ''}, ${s.ta || null})
          ON CONFLICT (id) DO NOTHING
        `;
        counts.static_translations++;
      } catch {}
    }
  }

  if (!onlyIfEmpty || !(await tableHasRows(neonSql, 'translation_memory'))) {
    counts.translation_memory = 0;
    const tMem = Array.isArray(freshSeed.translationMemory) && freshSeed.translationMemory.length > 0
      ? freshSeed.translationMemory
      : SEED_TRANSLATION_MEMORY;
    for (const tm of tMem) {
      const item: any = tm;
      try {
        await neonSql`
          INSERT INTO translation_memory (id, language_from, language_to, source_text, translated_text, confidence, source, translation_source, version)
          VALUES (
            ${item.id},
            ${item.language_from},
            ${item.language_to},
            ${item.source_text},
            ${item.translated_text},
            ${Number(item.confidence ?? 0.99)},
            ${item.source || 'seed'},
            ${item.translation_source || item.source || 'seed'},
            ${Number(item.version ?? 1)}
          )
          ON CONFLICT (id) DO NOTHING
        `;
        counts.translation_memory++;
      } catch {}
    }
  }

  if (!onlyIfEmpty || !(await tableHasRows(neonSql, 'audit_logs'))) {
    counts.audit_logs = 0;
    const auditList = Array.isArray(freshSeed.auditLogs) && freshSeed.auditLogs.length > 0
      ? freshSeed.auditLogs
      : (INITIAL_DATABASE.auditLogs || []);
    for (const log of auditList) {
      const l: any = log;
      try {
        await neonSql`
          INSERT INTO audit_logs (id, username, action, details, user_email, user_role, tenant_id, created_at)
          VALUES (
            ${l.id},
            ${l.user || l.username || 'System'},
            ${l.action},
            ${l.details || null},
            ${l.userEmail || l.user_email || null},
            ${l.userRole || l.user_role || null},
            ${resolveCanonicalTenantId(l.tenantId)},
            ${l.timestamp ? new Date(l.timestamp) : new Date()}
          )
          ON CONFLICT (id) DO NOTHING
        `;
        counts.audit_logs++;
      } catch {}
    }
  }

  return counts;
}
