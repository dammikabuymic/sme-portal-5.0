import { getNeonSql, logSanitizedEvent } from '../kernel';
import { generateDeterministicSystemId, generateSystemId, ID_PREFIX, resolveCanonicalTenantId } from '../../utils/idGenerator';

export interface TenantProviderConfig {
  tenantId: string;
  providerId: string;
  category: 'payment' | 'logistics';
  environment: 'sandbox' | 'production';
  merchantId?: string;
  hasSecret: boolean;
  enabled: boolean;
  updatedAt: string;
}

export class ProviderConfigService {
  /**
   * Retrieves provider configurations for a given tenant.
   * NEVER returns raw secret values to the client.
   */
  static async getTenantConfigs(tenantId = 'default'): Promise<TenantProviderConfig[]> {
    const sql = getNeonSql();
    if (!sql) return [];

    const canonicalTenantId = resolveCanonicalTenantId(tenantId);
    try {
      const rows = await sql`
        SELECT tenant_id, provider_id, category, environment, merchant_id, secret_reference, enabled, updated_at
        FROM tenant_provider_configs
        WHERE tenant_id = ${canonicalTenantId} OR tenant_id = ${tenantId};
      `;

      return rows.map((r: any) => ({
        tenantId: String(r.tenant_id),
        providerId: String(r.provider_id),
        category: r.category as any,
        environment: r.environment as any,
        merchantId: r.merchant_id ? String(r.merchant_id) : undefined,
        hasSecret: !!r.secret_reference,
        enabled: Boolean(r.enabled),
        updatedAt: r.updated_at ? new Date(r.updated_at).toISOString() : new Date().toISOString()
      }));
    } catch (err: any) {
      console.warn('[ProviderConfigService] Error fetching tenant provider configs:', err.message);
      return [];
    }
  }

  /**
   * Updates or inserts a tenant provider configuration.
   * Encrypts/masks secret references before saving.
   */
  static async saveTenantConfig(
    tenantId: string,
    providerId: string,
    category: 'payment' | 'logistics',
    environment: 'sandbox' | 'production',
    enabled: boolean,
    merchantId?: string,
    secret?: string
  ): Promise<boolean> {
    const sql = getNeonSql();
    if (!sql) return false;

    // Non-reversible cryptographic digest pointer (never base64 of secret plaintext)
    let secretRef: string | null = null;
    if (secret) {
      if (typeof crypto !== 'undefined' && crypto.subtle) {
        const hashBuf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(secret));
        const hashHex = Array.from(new Uint8Array(hashBuf)).map(b => b.toString(16).padStart(2, '0')).join('');
        secretRef = `sec_ref_${hashHex.substring(0, 16)}`;
      } else {
        secretRef = `sec_ref_${generateSystemId(ID_PREFIX.SECRET)}`;
      }
    }

    const canonicalTenantId = resolveCanonicalTenantId(tenantId);
    const configUid = generateDeterministicSystemId(ID_PREFIX.TENANT_PROVIDER_CONFIG, `${canonicalTenantId}:${providerId}:${environment}`);
    try {
      await sql`
        INSERT INTO tenant_provider_configs (
          id, system_uid, tenant_id, provider_id, category, environment, merchant_id, secret_reference, enabled, updated_at
        ) VALUES (
          ${configUid}, ${configUid}, ${canonicalTenantId}, ${providerId}, ${category}, ${environment}, ${merchantId || null}, ${secretRef}, ${enabled}, CURRENT_TIMESTAMP
        )
        ON CONFLICT (tenant_id, provider_id, environment)
        DO UPDATE SET
          id = COALESCE(tenant_provider_configs.id, EXCLUDED.id),
          system_uid = COALESCE(tenant_provider_configs.system_uid, EXCLUDED.system_uid),
          enabled = ${enabled},
          merchant_id = COALESCE(${merchantId || null}, tenant_provider_configs.merchant_id),
          secret_reference = COALESCE(${secretRef}, tenant_provider_configs.secret_reference),
          updated_at = CURRENT_TIMESTAMP;
      `;

      logSanitizedEvent('info', 'tenant_provider_config_updated', `Tenant '${tenantId}' updated config for '${providerId}' (${environment})`, {
        tenantId,
        providerId,
        environment,
        enabled
      });

      return true;
    } catch (err: any) {
      console.error('[ProviderConfigService] Error saving tenant provider config:', err.message);
      return false;
    }
  }
}
