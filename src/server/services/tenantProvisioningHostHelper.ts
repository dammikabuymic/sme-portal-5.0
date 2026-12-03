import { CommercialPlan } from '../core/environment';
import {
  CANONICAL_SYSTEM_TENANT_ID,
  generateRawUuid
} from '../../utils/idGenerator';

export type VendorLifecycleStatus = 'PROVISIONED' | 'ONBOARDING' | 'ACTIVE' | 'SUSPENDED' | 'ARCHIVED';

export interface ProvisionVendorOptions {
  tenantId?: string;
  generateUniqueId?: boolean;
  storeName?: string;
  planType?: string;
  domain?: string;
  lifecycleStatus?: VendorLifecycleStatus;
  issueInvitation?: boolean;
  invitationTtlDays?: number;
  merchantAdmin?: {
    email: string;
    name?: string;
    initialPassword?: string;
    mustChangePassword?: boolean;
  };
  actorId?: string;
  actorEmail?: string;
  actorRole?: string;
  allowExistingIdempotent?: boolean;
  secrets?: Record<string, any> | null;
  createPoolFn?: (connectionString: string) => any;
}

export interface ProvisionVendorResult {
  success: boolean;
  created: boolean;
  alreadyExists: boolean;
  tenantId: string;
  systemUid: string;
  onboardingStatus: string;
  lifecycleStatus?: VendorLifecycleStatus;
  planType: CommercialPlan;
  domain?: string;
  invitation?: {
    token: string;
    expiresAt: string;
    onboardingPath: string;
  };
  merchantAdminUser?: {
    id: string;
    email: string;
    role: 'MerchantAdmin';
    tenantId: string;
    mustChangePassword: boolean;
  };
  code?: string;
  error?: string;
}

export async function sha256Hex(input: string): Promise<string> {
  const bytes = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function generateUniqueVendorTenantId(): string {
  const suffix = generateRawUuid().replace(/-/g, '').slice(0, 8).toUpperCase();
  return `TNT-VND-${suffix}`;
}

/**
 * Ensures the internal SuperAdmin platform host tenant (TNT-SYS-001) exists
 * with an explicit COMPLETED onboarding_status so technical operator actions stay operational.
 */
export async function ensureSystemHostTenant(sql: any): Promise<void> {
  if (!sql) return;
  const isTx = typeof sql.query === 'function' && typeof sql !== 'function';
  const isActiveTx = Boolean(isTx && sql.isTransactional);

  const exec = async (queryText: string, params: any[]) => {
    if (isTx) return (await sql.query(queryText, params)).rows;
    if (typeof sql.query === 'function') {
      const res = await sql.query(queryText, params);
      return Array.isArray(res) ? res : (res?.rows || []);
    }
    if (typeof sql === 'function') {
      if (queryText.includes('$1')) {
        return await sql`SELECT id FROM tenants WHERE id = ${params[0]} LIMIT 1;`;
      }
    }
    return [];
  };

  try {
    const existing = isTx
      ? await exec(`SELECT id FROM tenants WHERE id = $1 LIMIT 1;`, [CANONICAL_SYSTEM_TENANT_ID])
      : typeof sql === 'function'
        ? await sql`SELECT id FROM tenants WHERE id = ${CANONICAL_SYSTEM_TENANT_ID} LIMIT 1;`
        : await exec(`SELECT id FROM tenants WHERE id = $1 LIMIT 1;`, [CANONICAL_SYSTEM_TENANT_ID]);
    if (existing && existing.length > 0) {
      return;
    }
  } catch {
    // Proceed to guarded insert below if select unsupported on minimal mock
  }

  try {
    if (isActiveTx) {
      await sql.query('SAVEPOINT sp_sys_host');
    }
    if (typeof sql === 'function') {
      await sql`
        INSERT INTO tenants (
          system_uid, id, name, plan_type, status, trial_ends_at,
          max_couriers, max_products, allowed_couriers, allowed_payment_methods, features,
          onboarding_status, onboarding_completed_at, setup_template_version
        ) VALUES (
          ${CANONICAL_SYSTEM_TENANT_ID},
          ${CANONICAL_SYSTEM_TENANT_ID},
          'Platform Operations Host',
          'enterprise',
          'active',
          '2099-12-31T23:59:59Z',
          10,
          10000,
          '["koombiyo", "domex", "pronto", "slpost"]'::jsonb,
          '["payhere", "webxpay", "koko", "cod", "bank_transfer"]'::jsonb,
          '{"onlineIpga": true, "whatsappCheckout": true, "codSmsOtp": true, "serviceBooking": true, "bnplWidgets": true, "b2bQuotes": true, "codRemittance": true, "customSmsGateway": true}'::jsonb,
          'COMPLETED',
          CURRENT_TIMESTAMP,
          '1.0.0'
        )
        ON CONFLICT (id) DO NOTHING;
      `;
    } else {
      await exec(
        `INSERT INTO tenants (
          system_uid, id, name, plan_type, status, trial_ends_at,
          max_couriers, max_products, allowed_couriers, allowed_payment_methods, features,
          onboarding_status, onboarding_completed_at, setup_template_version
        ) VALUES (
          $1, $2, 'Platform Operations Host', 'enterprise', 'active', '2099-12-31T23:59:59Z',
          10, 10000, '["koombiyo", "domex", "pronto", "slpost"]'::jsonb,
          '["payhere", "webxpay", "koko", "cod", "bank_transfer"]'::jsonb,
          '{"onlineIpga": true, "whatsappCheckout": true, "codSmsOtp": true, "serviceBooking": true, "bnplWidgets": true, "b2bQuotes": true, "codRemittance": true, "customSmsGateway": true}'::jsonb,
          'COMPLETED', CURRENT_TIMESTAMP, '1.0.0'
        ) ON CONFLICT (id) DO NOTHING;`,
        [CANONICAL_SYSTEM_TENANT_ID, CANONICAL_SYSTEM_TENANT_ID]
      );
    }
    if (isActiveTx) {
      await sql.query('RELEASE SAVEPOINT sp_sys_host');
    }
  } catch (err: any) {
    if (isActiveTx) {
      await sql.query('ROLLBACK TO SAVEPOINT sp_sys_host').catch(() => {});
    }
    if (!isActiveTx && typeof sql === 'function') {
      try {
        await sql`
          INSERT INTO tenants (system_uid, id, name, plan_type, onboarding_status)
          VALUES (${CANONICAL_SYSTEM_TENANT_ID}, ${CANONICAL_SYSTEM_TENANT_ID}, 'Platform Operations Host', 'enterprise', 'COMPLETED')
          ON CONFLICT (id) DO NOTHING;
        `;
      } catch {}
      return;
    }
    if (isActiveTx) {
      throw err;
    }
  }
}
