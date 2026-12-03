import {
  COMMERCIAL_PLANS,
  validateAndResolvePlan
} from '../core/environment';
import {
  recordTransactionalAuditLog
} from '../database/repositories/auditLogRepository';
import { DbTransactionClient } from '../database/transaction';
import {
  type ProvisionVendorOptions,
  type ProvisionVendorResult,
  type VendorLifecycleStatus,
  ensureSystemHostTenant
} from './tenantProvisioningHostHelper';

export interface PreparedVendorAdmin {
  userId: string;
  adminEmail: string;
  adminName: string;
  passwordHash: string;
  expiresAt: Date | null;
  mustChangePassword: boolean;
}

export interface ExecuteVendorProvisionArgs {
  options: ProvisionVendorOptions;
  sql: any;
  requireTransactionalPool: boolean;
  tenantId: string;
  systemUid: string;
  storeName: string;
  resolvedPlan: ReturnType<typeof validateAndResolvePlan>['plan'];
  planDef: (typeof COMMERCIAL_PLANS)[keyof typeof COMMERCIAL_PLANS];
  trialEndsAt: string;
  preparedAdmin: PreparedVendorAdmin | null;
  normalizedDomain?: string;
  lifecycleStatus: VendorLifecycleStatus;
  rawInvitationToken?: string;
  invitationHash?: string;
  invitationExpiresAt?: string;
}

export async function runVendorProvisionTransactionLogic(
  args: ExecuteVendorProvisionArgs,
  q: (queryText: string, params?: any[]) => Promise<any[]>,
  txClient?: DbTransactionClient
): Promise<ProvisionVendorResult> {
  const {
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
  } = args;

  if (requireTransactionalPool && !txClient?.isTransactional) {
    throw Object.assign(
      new Error('TRANSACTION_UNAVAILABLE: Vendor provisioning requires an active ACID PostgreSQL transaction in production and Cloudflare Workers.'),
      { code: 'TRANSACTION_UNAVAILABLE' }
    );
  }

  // 1. Check if tenant already exists before inserting so existing installations are never modified or downgraded
  const existingRows = await q(
    `SELECT id, system_uid, plan_type, onboarding_status
     FROM tenants
     WHERE id = $1 OR system_uid = $2
     LIMIT 1;`,
    [tenantId, tenantId]
  );

  if (existingRows && existingRows.length > 0) {
    const existing = existingRows[0];
    const { plan: existingPlan } = validateAndResolvePlan(existing.plan_type);
    return {
      success: Boolean(options.allowExistingIdempotent),
      created: false,
      alreadyExists: true,
      tenantId: String(existing.id),
      systemUid: String(existing.system_uid || systemUid),
      onboardingStatus: String(existing.onboarding_status || ''),
      planType: existingPlan,
      code: 'TENANT_ALREADY_EXISTS',
      error: `Vendor tenant '${existing.id}' already exists with onboarding status '${existing.onboarding_status}'. Existing installations cannot be re-provisioned or reset.`
    };
  }

  // 2. Ensure admin email is not already bound to another tenant before inserting tenant
  if (preparedAdmin) {
    const existingUsers = await q(
      `SELECT id, tenant_id FROM users WHERE LOWER(TRIM(email)) = $1 LIMIT 1;`,
      [preparedAdmin.adminEmail]
    );
    if (existingUsers && existingUsers.length > 0) {
      throw Object.assign(
        new Error(`Administrator email '${preparedAdmin.adminEmail}' is already assigned to another tenant.`),
        { code: 'ADMIN_EMAIL_ALREADY_EXISTS' }
      );
    }
  }

  // 3. Ensure technical SuperAdmin host tenant remains COMPLETED
  await ensureSystemHostTenant(txClient || sql);

  // 4. Explicitly insert onboarding_status = 'PENDING_SETUP'
  const insertedRows = await q(
    `INSERT INTO tenants (
      system_uid, id, name, plan_type, status, trial_ends_at,
      max_couriers, max_products, allowed_couriers, allowed_payment_methods, features,
      onboarding_status, onboarding_completed_at, setup_template_version
    ) VALUES (
      $1, $2, $3, $4, 'active', $5,
      $6, $7, $8::jsonb, $9::jsonb, $10::jsonb,
      'PENDING_SETUP', NULL, NULL
    )
    ON CONFLICT (id) DO NOTHING
    RETURNING id, system_uid, onboarding_status;`,
    [
      systemUid,
      tenantId,
      storeName,
      resolvedPlan,
      trialEndsAt,
      planDef.quotas.maxCouriers,
      planDef.quotas.maxProducts,
      JSON.stringify(planDef.quotas.allowedCouriers),
      JSON.stringify(planDef.quotas.allowedPaymentMethods),
      JSON.stringify(planDef.features)
    ]
  );

  if (!insertedRows || insertedRows.length === 0) {
    const raceRows = await q(
      `SELECT id, system_uid, plan_type, onboarding_status
       FROM tenants
       WHERE id = $1 OR system_uid = $2
       LIMIT 1;`,
      [tenantId, tenantId]
    );
    const existing = raceRows?.[0];
    const { plan: existingPlan } = validateAndResolvePlan(existing?.plan_type);
    return {
      success: Boolean(options.allowExistingIdempotent),
      created: false,
      alreadyExists: true,
      tenantId: String(existing?.id || tenantId),
      systemUid: String(existing?.system_uid || systemUid),
      onboardingStatus: String(existing?.onboarding_status || ''),
      planType: existingPlan,
      code: 'TENANT_ALREADY_EXISTS',
      error: `Vendor tenant '${tenantId}' was concurrently provisioned.`
    };
  }

  let createdTenantInAttempt = false;
  let createdUserIdInAttempt: string | null = null;

  try {
    createdTenantInAttempt = true;

    // 5. Persist optional central lifecycle, domain, and onboarding invitation metadata when requested
    if (normalizedDomain !== undefined || invitationHash !== undefined || options.lifecycleStatus !== undefined) {
      await q(
        `UPDATE tenants
         SET domain = COALESCE($2, domain),
             lifecycle_status = $3,
             provisioned_by = $4,
             onboarding_invitation_token = COALESCE($5, onboarding_invitation_token),
             onboarding_invitation_expires_at = COALESCE($6::timestamptz, onboarding_invitation_expires_at)
         WHERE id = $1;`,
        [
          tenantId,
          normalizedDomain || null,
          lifecycleStatus,
          options.actorId || 'SYSTEM',
          invitationHash || null,
          invitationExpiresAt || null
        ]
      );
    }

    // 6. Atomically create MerchantAdmin account in the same transaction
    let provisionedAdmin: ProvisionVendorResult['merchantAdminUser'] | undefined = undefined;
    if (preparedAdmin) {
      await q(
        `INSERT INTO users (
          id, tenant_id, email, name, role, password_hash, must_change_password, password_expires_at, is_active
        ) VALUES (
          $1, $2, $3, $4, 'MerchantAdmin', $5, $6, $7, TRUE
        )
        ON CONFLICT (email) DO NOTHING;`,
        [
          preparedAdmin.userId,
          tenantId,
          preparedAdmin.adminEmail,
          preparedAdmin.adminName,
          preparedAdmin.passwordHash,
          preparedAdmin.mustChangePassword,
          preparedAdmin.expiresAt
        ]
      );

      const userRows = await q(
        `SELECT id, email, role, tenant_id, must_change_password
         FROM users
         WHERE LOWER(TRIM(email)) = $1
         LIMIT 1;`,
        [preparedAdmin.adminEmail]
      );

      if (!userRows || userRows.length === 0) {
        throw Object.assign(
          new Error(`Failed to persist MerchantAdmin account '${preparedAdmin.adminEmail}' for tenant '${tenantId}'.`),
          { code: 'ADMIN_CREATION_FAILED' }
        );
      }

      createdUserIdInAttempt = String(userRows[0].id);

      provisionedAdmin = {
        id: String(userRows[0].id),
        email: String(userRows[0].email),
        role: 'MerchantAdmin',
        tenantId: String(userRows[0].tenant_id),
        mustChangePassword: Boolean(userRows[0].must_change_password)
      };
    }

    // 7. Record authoritative schema-compliant provisioning audit log (never swallow SQL errors)
    await recordTransactionalAuditLog(q, {
      actorId: options.actorId,
      actorEmail: options.actorEmail,
      actorRole: options.actorRole,
      action: 'NEW_VENDOR_PROVISIONED',
      entityType: 'tenant',
      entityId: tenantId,
      tenantId,
      details: {
        onboardingStatus: 'PENDING_SETUP',
        lifecycleStatus,
        planType: resolvedPlan,
        adminCreated: Boolean(provisionedAdmin),
        invitationIssued: Boolean(rawInvitationToken),
        domain: normalizedDomain || null
      }
    });

    return {
      success: true,
      created: true,
      alreadyExists: false,
      tenantId,
      systemUid,
      onboardingStatus: 'PENDING_SETUP',
      lifecycleStatus,
      planType: resolvedPlan,
      ...(normalizedDomain ? { domain: normalizedDomain } : {}),
      ...(rawInvitationToken && invitationExpiresAt
        ? {
            invitation: {
              token: rawInvitationToken,
              expiresAt: invitationExpiresAt,
              onboardingPath: `/onboarding?tenantId=${encodeURIComponent(tenantId)}&invite=${encodeURIComponent(rawInvitationToken)}`
            }
          }
        : {}),
      merchantAdminUser: provisionedAdmin
    };
  } catch (stepErr: any) {
    // Compensating cleanup is permitted ONLY in non-production, non-Cloudflare local/test HTTP mode.
    // Production and Cloudflare Workers MUST rely strictly on real PostgreSQL ACID ROLLBACK.
    if (!requireTransactionalPool && !txClient?.isTransactional) {
      if (createdUserIdInAttempt) {
        await q(`DELETE FROM users WHERE id = $1;`, [createdUserIdInAttempt]).catch(() => {});
      }
      if (createdTenantInAttempt) {
        await q(`DELETE FROM tenants WHERE id = $1;`, [tenantId]).catch(() => {});
      }
    }
    throw stepErr;
  }
}
