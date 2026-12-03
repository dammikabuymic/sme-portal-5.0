import { getDbPool, getNeonSql, isUseNeon, logSanitizedEvent } from '../kernel';
import {
  COMMERCIAL_PLANS,
  isCloudflareEdgeRuntime,
  isProductionEnvironment,
  validateAndResolvePlan
} from '../core/environment';
import {
  CANONICAL_DEFAULT_TENANT_ID,
  CANONICAL_SYSTEM_TENANT_ID,
  ID_PREFIX,
  generateDeterministicSystemId,
  generateRawUuid,
  generateUserId,
  isValidStandardSystemId,
  resolveCanonicalTenantId
} from '../../utils/idGenerator';
import { hashPassword } from './iam/iamCrypto';
import { getPasswordExpiryDays } from './iam/iamPolicy';
import { withDatabaseTransaction, DbTransactionClient } from '../database/transaction';
import {
  type VendorLifecycleStatus,
  type ProvisionVendorOptions,
  type ProvisionVendorResult,
  sha256Hex,
  generateUniqueVendorTenantId,
  ensureSystemHostTenant
} from './tenantProvisioningHostHelper';
import {
  type PreparedVendorAdmin,
  runVendorProvisionTransactionLogic
} from './tenantProvisioningTxHelper';

export {
  type VendorLifecycleStatus,
  type ProvisionVendorOptions,
  type ProvisionVendorResult,
  ensureSystemHostTenant
};

/**
 * Authoritative New Vendor Installation Provisioner.
 *
 * - Validates credentials and tenant eligibility BEFORE mutating any database tables.
 * - Executes tenant creation, MerchantAdmin account creation, and provisioning audit atomically
 *   inside a real PostgreSQL transaction (`BEGIN`/`COMMIT`/`ROLLBACK`) in production and Cloudflare Workers.
 * - Fails closed in production and Cloudflare Workers if a transactional Pool is unavailable.
 * - Explicitly initializes onboarding_status = 'PENDING_SETUP'.
 * - Never resets, downgrades, or overwrites an existing installation's onboarding status.
 */
export async function provisionNewVendorInstallation(
  options: ProvisionVendorOptions = {},
  sqlOverride?: any,
  poolOverride?: any
): Promise<ProvisionVendorResult> {
  const secrets = options.secrets;
  const isProd = isProductionEnvironment(secrets);
  const isEdge = isCloudflareEdgeRuntime(secrets);
  const requireTransactionalPool = isProd || isEdge;

  const sql = sqlOverride !== undefined ? sqlOverride : (isUseNeon() ? getNeonSql() : null);
  const pool = poolOverride !== undefined
    ? poolOverride
    : (sqlOverride === undefined && isUseNeon() && !isEdge ? getDbPool(undefined, secrets) : null);

  const hasEdgeConnString = Boolean(
    isEdge &&
    isUseNeon() &&
    (secrets?.NEON_DATABASE_URL || secrets?.DATABASE_URL || process.env?.NEON_DATABASE_URL || process.env?.DATABASE_URL)
  );

  if (!sql && !pool && !options.createPoolFn && !hasEdgeConnString) {
    return {
      success: false,
      created: false,
      alreadyExists: false,
      tenantId: '',
      systemUid: '',
      onboardingStatus: '',
      planType: 'free_trial',
      code: 'DATABASE_UNAVAILABLE',
      error: 'Authoritative PostgreSQL database connection is unavailable for vendor provisioning.'
    };
  }

  if (requireTransactionalPool && poolOverride === null && !options.createPoolFn) {
    return {
      success: false,
      created: false,
      alreadyExists: false,
      tenantId: '',
      systemUid: '',
      onboardingStatus: '',
      planType: 'free_trial',
      code: 'TRANSACTION_UNAVAILABLE',
      error: 'FAIL_CLOSED: Transactional PostgreSQL connection pool is required for vendor provisioning in production and Cloudflare Workers.'
    };
  }

  const rawRequestedTenant = options.tenantId
    ? String(options.tenantId).trim()
    : (options.generateUniqueId
        ? generateUniqueVendorTenantId()
        : (process.env.MERCHANT_TENANT_ID || process.env.TENANT_ID || CANONICAL_DEFAULT_TENANT_ID).trim());

  if (!rawRequestedTenant) {
    return {
      success: false,
      created: false,
      alreadyExists: false,
      tenantId: '',
      systemUid: '',
      onboardingStatus: '',
      planType: 'free_trial',
      code: 'INVALID_TENANT_ID',
      error: 'A valid tenant identifier is required to provision a new vendor installation.'
    };
  }

  const tenantId = resolveCanonicalTenantId(rawRequestedTenant);
  if (tenantId === CANONICAL_SYSTEM_TENANT_ID) {
    return {
      success: false,
      created: false,
      alreadyExists: false,
      tenantId,
      systemUid: CANONICAL_SYSTEM_TENANT_ID,
      onboardingStatus: 'COMPLETED',
      planType: 'custom',
      code: 'RESERVED_SYSTEM_TENANT',
      error: `Tenant '${CANONICAL_SYSTEM_TENANT_ID}' is reserved for technical platform operations and cannot be provisioned as a vendor store.`
    };
  }

  // Validate merchantAdmin inputs BEFORE inserting any tenant record (prevents orphaned tenants)
  const storeName = (options.storeName || 'New Merchant Store').trim().slice(0, 120) || 'New Merchant Store';
  const systemUid = isValidStandardSystemId(tenantId, ID_PREFIX.TENANT)
    ? tenantId
    : generateDeterministicSystemId(ID_PREFIX.TENANT, tenantId, storeName);

  const rawPlan =
    options.planType ||
    secrets?.STORE_PLAN ||
    secrets?.TENANT_PLAN ||
    secrets?.WEB_SETUP_TIER ||
    process.env.STORE_PLAN ||
    process.env.TENANT_PLAN ||
    process.env.WEB_SETUP_TIER;
  const { plan: resolvedPlan } = validateAndResolvePlan(rawPlan);
  const planDef = COMMERCIAL_PLANS[resolvedPlan];
  const trialEndsAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();

  let preparedAdmin: PreparedVendorAdmin | null = null;

  if (options.merchantAdmin?.email !== undefined) {
    const adminEmail = String(options.merchantAdmin.email || '').toLowerCase().trim();
    if (!adminEmail || !adminEmail.includes('@')) {
      return {
        success: false,
        created: false,
        alreadyExists: false,
        tenantId,
        systemUid,
        onboardingStatus: '',
        planType: resolvedPlan,
        code: 'INVALID_ADMIN_EMAIL',
        error: 'A valid MerchantAdmin email address is required to provision the administrator account.'
      };
    }

    const rawPassword = options.merchantAdmin.initialPassword;
    if (!rawPassword || rawPassword.length < 8) {
      return {
        success: false,
        created: false,
        alreadyExists: false,
        tenantId,
        systemUid,
        onboardingStatus: '',
        planType: resolvedPlan,
        code: 'WEAK_OR_MISSING_PASSWORD',
        error: 'MerchantAdmin initialPassword (min 8 chars) is required prior to provisioning vendor tenant and administrator account.'
      };
    }

    const adminName = (options.merchantAdmin.name || 'Store Administrator').trim();
    const userId = generateUserId();
    const passwordHash = await hashPassword(rawPassword);
    const expiryDays = await getPasswordExpiryDays();
    const expiresAt = expiryDays > 0 ? new Date(Date.now() + expiryDays * 86400 * 1000) : null;
    const mustChangePassword = options.merchantAdmin.mustChangePassword !== false;

    preparedAdmin = {
      userId,
      adminEmail,
      adminName,
      passwordHash,
      expiresAt,
      mustChangePassword
    };
  }

  const normalizedDomain = options.domain ? String(options.domain).trim().toLowerCase().slice(0, 255) : undefined;
  const lifecycleStatus: VendorLifecycleStatus = options.lifecycleStatus || (options.issueInvitation ? 'ONBOARDING' : 'PROVISIONED');
  let rawInvitationToken: string | undefined;
  let invitationHash: string | undefined;
  let invitationExpiresAt: string | undefined;

  if (options.issueInvitation) {
    rawInvitationToken = `INV-${generateRawUuid().replace(/-/g, '')}`;
    invitationHash = await sha256Hex(rawInvitationToken);
    const ttlDays = Math.max(1, Math.min(30, Number(options.invitationTtlDays) || 7));
    invitationExpiresAt = new Date(Date.now() + ttlDays * 86400 * 1000).toISOString();
  }

  const runProvisionLogic = async (
    q: (queryText: string, params?: any[]) => Promise<any[]>,
    txClient?: DbTransactionClient
  ): Promise<ProvisionVendorResult> => runVendorProvisionTransactionLogic(
    {
      options,
      sql,
      requireTransactionalPool,
      tenantId,
      systemUid,
      storeName,
      resolvedPlan,
      planDef,
      trialEndsAt,
      preparedAdmin,
      normalizedDomain,
      lifecycleStatus,
      rawInvitationToken,
      invitationHash,
      invitationExpiresAt
    },
    q,
    txClient
  );

  try {
    let result: ProvisionVendorResult;

    if (poolOverride) {
      result = await withDatabaseTransaction(
        async (tx) => {
          const txQuery = async (text: string, params: any[] = []) => {
            const res = await tx.query(text, params);
            return res.rows || [];
          };
          return runProvisionLogic(txQuery, tx);
        },
        { poolOverride }
      );
    } else if (sqlOverride === undefined || requireTransactionalPool) {
      if (poolOverride === null && !options.createPoolFn) {
        throw Object.assign(
          new Error('TRANSACTION_UNAVAILABLE: Non-transactional execution is prohibited in production and Cloudflare Workers.'),
          { code: 'TRANSACTION_UNAVAILABLE' }
        );
      }
      result = await withDatabaseTransaction(
        async (tx) => {
          const txQuery = async (text: string, params: any[] = []) => {
            const res = await tx.query(text, params);
            return res.rows || [];
          };
          return runProvisionLogic(txQuery, tx);
        },
        { secrets, createPoolFn: options.createPoolFn }
      );
    } else {
      // Strictly non-production, non-Cloudflare explicit stateless test SQL path
      const directQuery = async (text: string, params: any[] = []) => {
        if (typeof sql.query === 'function') {
          const res = await sql.query(text, params);
          return Array.isArray(res) ? res : (res?.rows || []);
        }
        throw new Error('DATABASE_QUERY_UNSUPPORTED');
      };
      result = await runProvisionLogic(directQuery);
    }

    if (result.created) {
      logSanitizedEvent('info', 'new_vendor_provisioned', `Provisioned new vendor installation '${tenantId}' with status PENDING_SETUP`, {
        tenantId,
        planType: resolvedPlan,
        onboardingStatus: 'PENDING_SETUP'
      });
    }

    return result;
  } catch (err: any) {
    const code = err?.code || 'PROVISIONING_FAILED';
    return {
      success: false,
      created: false,
      alreadyExists: false,
      tenantId,
      systemUid,
      onboardingStatus: '',
      planType: resolvedPlan,
      code,
      error: err?.message || 'Vendor provisioning transaction failed and was rolled back.'
    };
  }
}
