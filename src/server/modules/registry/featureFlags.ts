import { Context, Next } from 'hono';
import { generateAuditLogId } from '../../../utils/idGenerator';

export interface FeatureFlag {
  id?: string | number;
  feature_key: string;
  name: string;
  description: string;
  enabled: boolean;
  category: 'core' | 'commerce' | 'content' | 'logistics' | 'analytics' | 'ai_tools' | 'integrations' | string;
  module_key: string;
  is_system_core: boolean;
  updated_at?: string;
  updated_by?: string;
}

export const DEFAULT_FEATURE_FLAGS: FeatureFlag[] = [
  // System Core Modules (Protected)
  { feature_key: 'core_storefront', name: 'Core Storefront Catalog', description: 'Main public catalog, category browsing, and product rendering engine', enabled: true, category: 'core', module_key: 'storefront', is_system_core: true },
  { feature_key: 'product_management', name: 'Product Management Engine', description: 'Product CRUD, attributes, variants, and categories management', enabled: true, category: 'core', module_key: 'products', is_system_core: true },
  { feature_key: 'inventory_management', name: 'Inventory & Stock Control', description: 'Real-time stock tracking, damaged stock logging, and reorder levels', enabled: true, category: 'core', module_key: 'inventory', is_system_core: true },
  { feature_key: 'order_processing', name: 'Orders & Fulfillment Engine', description: 'Order placement, status workflow, and customer fulfillment tracking', enabled: true, category: 'core', module_key: 'orders', is_system_core: true },
  { feature_key: 'customer_management', name: 'Customer Directory & CRM', description: 'Customer registration, profiles, risk scoring, and wishlists', enabled: true, category: 'core', module_key: 'customers', is_system_core: true },

  // Optional Commerce & Platform Modules
  { feature_key: 'coupons_promotions', name: 'Coupons & Discount Promotions', description: 'Promotions management, discount codes, percentage & flat vouchers', enabled: true, category: 'commerce', module_key: 'coupons', is_system_core: false },
  { feature_key: 'referral_system', name: 'Referral & Promoters Engine', description: 'Referral link tracking, promoter commissions, and tracking analytics', enabled: true, category: 'commerce', module_key: 'referrals', is_system_core: false },
  { feature_key: 'translation_cts', name: 'Central Translation Service (CTS)', description: 'Multi-language Sinhala/Tamil translation, glossary, and memory sync', enabled: true, category: 'content', module_key: 'translation', is_system_core: false },
  { feature_key: 'site_templates', name: 'Site Template Layout Engine', description: '10 preset SME layout templates, theme customization, and design control', enabled: true, category: 'content', module_key: 'templates', is_system_core: false },
  { feature_key: 'cloudinary_media', name: 'Cloudinary Media Library', description: 'Image uploads, CDN asset storage, and unused asset purging', enabled: true, category: 'content', module_key: 'media', is_system_core: false },
  { feature_key: 'logistics_delivery', name: 'Logistics & Courier Dispatch', description: 'District shipping rates, courier tracking URLs, and batch CSV dispatch sheets', enabled: true, category: 'logistics', module_key: 'logistics', is_system_core: false },
  { feature_key: 'reports_analytics', name: 'Reports & Audit CSV Export', description: 'Revenue analytics, system audit trails, and downloadable CSV logs', enabled: true, category: 'analytics', module_key: 'reports', is_system_core: false },
  { feature_key: 'hero_slider', name: 'Hero Carousel & Multi-Slide Engine', description: 'Configurable multi-slide hero carousel with customizable slide ordering and backgrounds', enabled: false, category: 'content', module_key: 'slider', is_system_core: false },

  // Future & Advanced Integrations
  { feature_key: 'ai_content_gen', name: 'Gemini AI Content Generator', description: 'AI-assisted catalog descriptors, product tags, and auto-summaries', enabled: false, category: 'ai_tools', module_key: 'ai', is_system_core: false },
  { feature_key: 'future_payment_gateway', name: 'External Payment Gateway Connector', description: 'PayHere / Stripe direct online card processing connector', enabled: false, category: 'integrations', module_key: 'payments', is_system_core: false },
  { feature_key: 'future_central_sync', name: 'Central Management Server Sync', description: 'Remote central server configuration and license connector', enabled: false, category: 'integrations', module_key: 'central_sync', is_system_core: false }
];

/**
  * Fetches feature flags from PostgreSQL relational table or falls back to in-memory/defaults.
  */
export async function getFeatureFlagsFromDb(sql?: any, cachedFlags?: FeatureFlag[]): Promise<FeatureFlag[]> {
  if (sql) {
    try {
      const rows = await sql`
        SELECT id, feature_key, name, description, enabled, category, module_key, is_system_core, updated_at, updated_by
        FROM feature_flags
        ORDER BY is_system_core DESC, category ASC, feature_key ASC;
      `;
      if (rows && rows.length > 0) {
        return rows.map((r: any) => ({
          id: r.id !== undefined && r.id !== null ? String(r.id) : undefined,
          feature_key: String(r.feature_key),
          name: String(r.name),
          description: String(r.description || ''),
          enabled: Boolean(r.enabled),
          category: String(r.category || 'general'),
          module_key: String(r.module_key || ''),
          is_system_core: Boolean(r.is_system_core),
          updated_at: r.updated_at ? new Date(r.updated_at).toISOString() : new Date().toISOString(),
          updated_by: String(r.updated_by || 'System')
        }));
      }
    } catch (err: any) {
      console.warn('[Controlled Module Registry] Could not fetch feature_flags from Neon DB (using fallback):', err.message);
    }
  }

  if (cachedFlags && cachedFlags.length > 0) {
    return cachedFlags;
  }

  return DEFAULT_FEATURE_FLAGS;
}

/**
  * Checks whether a feature is currently enabled.
  */
export function checkFeatureEnabled(featureKey: string, flagsList: FeatureFlag[]): boolean {
  const flag = flagsList.find(f => f.feature_key === featureKey);
  if (!flag) {
    // Unknown feature flags must NOT default to enabled; fail-closed and disabled by default
    return false;
  }
  return Boolean(flag.enabled);
}

/**
  * Updates a feature flag state in Neon PostgreSQL database and creates an audit log entry.
  */
export async function updateFeatureFlagInDb(
  sql: any,
  featureKey: string,
  enabled: boolean,
  updatedBy: string = 'SuperAdmin'
): Promise<{ success: boolean; flag?: FeatureFlag; message?: string }> {
  if (!sql) {
    const targetFlag = DEFAULT_FEATURE_FLAGS.find(f => f.feature_key === featureKey);
    if (!targetFlag) {
      return { success: false, message: `Feature key '${featureKey}' not found in Module Registry.` };
    }
    if (targetFlag.is_system_core && !enabled) {
      return {
        success: false,
        message: `Action Blocked: '${targetFlag.name}' is a System Core Module required for storefront operation and cannot be disabled.`
      };
    }
    targetFlag.enabled = enabled;
    targetFlag.updated_at = new Date().toISOString();
    targetFlag.updated_by = updatedBy;
    return {
      success: true,
      flag: targetFlag,
      message: `Feature '${targetFlag.name}' successfully set to ${enabled ? 'ENABLED' : 'DISABLED'}.`
    };
  }

  // 1. Fetch existing flag definition
  const existing = await sql`
    SELECT id, feature_key, name, is_system_core, enabled
    FROM feature_flags
    WHERE feature_key = ${featureKey}
    LIMIT 1;
  `;

  if (!existing || existing.length === 0) {
    return { success: false, message: `Feature key '${featureKey}' not found in Module Registry.` };
  }

  const flagRecord = existing[0];

  // 2. Safeguard system core modules against disabling
  if (flagRecord.is_system_core && !enabled) {
    return {
      success: false,
      message: `Action Blocked: '${flagRecord.name}' is a System Core Module required for storefront operation and cannot be disabled.`
    };
  }

  const oldStatus = flagRecord.enabled ? 'ENABLED' : 'DISABLED';
  const newStatus = enabled ? 'ENABLED' : 'DISABLED';

  // 3. Update feature_flags table in database
  const updatedRows = await sql`
    UPDATE feature_flags
    SET enabled = ${enabled},
        updated_at = CURRENT_TIMESTAMP,
        updated_by = ${updatedBy}
    WHERE feature_key = ${featureKey}
    RETURNING id, feature_key, name, description, enabled, category, module_key, is_system_core, updated_at, updated_by;
  `;

  const updatedFlag: FeatureFlag = {
    id: updatedRows[0]?.id !== undefined && updatedRows[0]?.id !== null ? String(updatedRows[0].id) : undefined,
    feature_key: String(updatedRows[0].feature_key),
    name: String(updatedRows[0].name),
    description: String(updatedRows[0].description || ''),
    enabled: Boolean(updatedRows[0].enabled),
    category: String(updatedRows[0].category),
    module_key: String(updatedRows[0].module_key),
    is_system_core: Boolean(updatedRows[0].is_system_core),
    updated_at: new Date(updatedRows[0].updated_at).toISOString(),
    updated_by: String(updatedRows[0].updated_by)
  };

  // 4. Record audit log entry in PostgreSQL
  try {
    const auditId = generateAuditLogId();
    const details = `Toggled feature flag '${updatedFlag.name}' (${featureKey}) from ${oldStatus} to ${newStatus}`;
    await sql`
      INSERT INTO audit_logs (id, username, action, details, created_at)
      VALUES (${auditId}, ${updatedBy}, 'FEATURE_FLAG_TOGGLED', ${details}, CURRENT_TIMESTAMP);
    `;
  } catch (auditErr: any) {
    console.warn('[Module Registry] Could not record audit_logs entry:', auditErr.message);
  }

  return { success: true, flag: updatedFlag, message: `Feature '${updatedFlag.name}' successfully set to ${newStatus}.` };
}

/**
  * Hono Middleware Guard: Enforces feature activation on backend API routes.
  */
export function createFeatureGuard(featureKey: string, getFlagsCallback: () => FeatureFlag[]) {
  return async (c: Context, next: Next) => {
    const flags = getFlagsCallback();
    const isEnabled = checkFeatureEnabled(featureKey, flags);

    if (!isEnabled) {
      const flagInfo = flags.find(f => f.feature_key === featureKey);
      const featureName = flagInfo ? flagInfo.name : featureKey;
      return c.json({
        success: false,
        error: `Module Disabled: '${featureName}' (${featureKey}) is currently disabled by SuperAdmin configuration.`,
        code: 'FEATURE_DISABLED',
        feature_key: featureKey
      }, 403);
    }

    return await next();
  };
}
