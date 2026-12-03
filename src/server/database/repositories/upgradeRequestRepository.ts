import { getCachedDb, getNeonSql, isUseNeon, readDatabase, writeDatabase } from '../../kernel';
import {
  COMMERCIAL_PLANS,
  CommercialPlan,
  isProductionEnvironment,
  validateAndResolvePlan
} from '../../core/environment';
import {
  CANONICAL_DEFAULT_TENANT_ID,
  generateAuditLogId,
  generateDeterministicSystemId,
  generateUpgradeRequestId,
  ID_PREFIX,
  isDefaultTenantIdentifier,
  resolveCanonicalTenantId
} from '../../../utils/idGenerator';
import { ConfigurationRepository } from './configurationRepository';
import { withDatabaseTransaction } from '../transaction';
import { recordTransactionalAuditLog } from './auditLogRepository';
import {
  PlatformUpgradeRequest,
  UpgradeRequestedLimits,
  UpgradeRequestType
} from './upgradeRequestTypes';
import {
  buildPlanFeatureLimits,
  applyTenantEntitlementsRecord
} from './upgradeEntitlementService';

export type { PlatformUpgradeRequest, UpgradeRequestedLimits, UpgradeRequestType };
export { buildPlanFeatureLimits };

const SYSTEM_CONFIG_KEY = 'PLATFORM_UPGRADE_REQUESTS';

export class UpgradeRequestRepository {
  private static normalizeList(raw: unknown): PlatformUpgradeRequest[] {
    if (!Array.isArray(raw)) return [];
    return raw.filter((item): item is PlatformUpgradeRequest => Boolean(item && typeof item === 'object' && item.id));
  }

  private static async readAllRequests(): Promise<PlatformUpgradeRequest[]> {
    const sql = getNeonSql();
    if (sql && isUseNeon()) {
      try {
        const rows = await sql`
          SELECT config_value FROM system_configuration
          WHERE config_key = ${SYSTEM_CONFIG_KEY}
          LIMIT 1;
        `;
        if (rows && rows.length > 0 && rows[0].config_value) {
          const parsed = JSON.parse(String(rows[0].config_value));
          const list = this.normalizeList(parsed);
          const db = getCachedDb() || readDatabase();
          if (db) {
            db.adminUpgradeRequests = list;
          }
          return list;
        }
      } catch (err: any) {
        if (isProductionEnvironment()) {
          throw new Error('FAIL_CLOSED: Failed to read upgrade requests from PostgreSQL: ' + err.message);
        }
      }
    }
    const db = getCachedDb() || readDatabase();
    return this.normalizeList(db?.adminUpgradeRequests);
  }

  private static async persistAllRequests(requests: PlatformUpgradeRequest[]): Promise<void> {
    const serialized = JSON.stringify(requests);
    const sql = getNeonSql();
    if (sql && isUseNeon()) {
      const cfgId = generateDeterministicSystemId(ID_PREFIX.CONFIG, SYSTEM_CONFIG_KEY);
      await sql`
        INSERT INTO system_configuration (id, config_key, config_value, last_updated)
        VALUES (${cfgId}, ${SYSTEM_CONFIG_KEY}, ${serialized}, CURRENT_TIMESTAMP)
        ON CONFLICT (config_key) DO UPDATE
        SET id = COALESCE(system_configuration.id, EXCLUDED.id),
            config_value = ${serialized},
            last_updated = CURRENT_TIMESTAMP;
      `;
    } else if (isProductionEnvironment()) {
      throw new Error('FAIL_CLOSED: Authoritative PostgreSQL database connection is required to persist upgrade requests.');
    }

    const db = getCachedDb() || readDatabase();
    if (db) {
      db.adminUpgradeRequests = requests;
      await writeDatabase(db).catch(() => {});
    }
  }

  static async listRequests(filter?: { tenantId?: string; status?: string }): Promise<PlatformUpgradeRequest[]> {
    let list = await this.readAllRequests();
    if (filter?.tenantId) {
      const canonical = resolveCanonicalTenantId(filter.tenantId);
      list = list.filter((r) => resolveCanonicalTenantId(r.tenantId) === canonical || r.tenantId === filter.tenantId);
    }
    if (filter?.status) {
      const targetStatus = filter.status.trim().toLowerCase();
      list = list.filter((r) => r.status.toLowerCase() === targetStatus);
    }
    return list;
  }

  static async getRequestById(id: string): Promise<PlatformUpgradeRequest | null> {
    const list = await this.readAllRequests();
    return list.find((r) => r.id === id) || null;
  }

  static async createRequest(input: {
    installationId: string;
    tenantId: string;
    storeName?: string;
    requestType: UpgradeRequestType;
    currentPlan: string;
    targetPlan?: CommercialPlan;
    requestedBundle?: number;
    requestedLimits?: UpgradeRequestedLimits;
    requestedFeatures?: string[];
    requesterEmail: string;
    requesterName?: string;
    requesterRole?: string;
    note?: string;
  }): Promise<PlatformUpgradeRequest> {
    const canonicalTenantId = resolveCanonicalTenantId(input.tenantId || CANONICAL_DEFAULT_TENANT_ID);
    const existing = await this.readAllRequests();

    const record: PlatformUpgradeRequest = {
      id: generateUpgradeRequestId(),
      installationId: input.installationId,
      tenantId: canonicalTenantId,
      storeName: input.storeName,
      requestType: input.requestType,
      currentPlan: input.currentPlan,
      targetPlan: input.targetPlan,
      requestedBundle: input.requestedBundle,
      requestedLimits: input.requestedLimits,
      requestedFeatures: input.requestedFeatures,
      requesterEmail: input.requesterEmail,
      requesterName: input.requesterName,
      requesterRole: input.requesterRole,
      note: input.note ? String(input.note).trim() : undefined,
      status: 'pending',
      requestedAt: new Date().toISOString()
    };

    const nextList = [record, ...existing];
    await this.persistAllRequests(nextList);

    try {
      const db = getCachedDb() || readDatabase();
      if (db) {
        if (!Array.isArray(db.auditLogs)) db.auditLogs = [];
        db.auditLogs.unshift({
          id: generateAuditLogId(),
          user: input.requesterEmail,
          action: 'Upgrade Request Submitted',
          details: `Submitted ${input.requestType} request (${record.id}) for tenant ${canonicalTenantId}. Status: pending Super Admin review.`,
          timestamp: record.requestedAt
        });
        await writeDatabase(db).catch(() => {});
      }
    } catch {}

    return record;
  }

  static async applyTenantEntitlements(params: {
    tenantId: string;
    planType?: CommercialPlan;
    featureLimits?: Record<string, any>;
    featureFlags?: Record<string, boolean>;
    limitsActive?: boolean;
    licenseKey?: string;
    actorId?: string;
    actorEmail?: string;
    actorRole?: string;
    reason?: string;
    secrets?: Record<string, any> | null;
  }): Promise<{
    planType: CommercialPlan;
    tier: string;
    limitsActive: boolean;
    featureLimits: Record<string, number>;
  }> {
    return applyTenantEntitlementsRecord(params);
  }

  static async reviewRequest(
    id: string,
    review: {
      decision: 'approved' | 'rejected';
      reviewerEmail: string;
      reviewerId?: string;
      reviewNote?: string;
      overridePlan?: CommercialPlan;
      overrideLimits?: UpgradeRequestedLimits;
      overrideFeatures?: Record<string, boolean>;
    },
    secrets?: Record<string, any> | null
  ): Promise<{ success: boolean; request?: PlatformUpgradeRequest; applied?: any; error?: string; code?: string }> {
    const list = await this.readAllRequests();
    const idx = list.findIndex((r) => r.id === id);
    if (idx < 0) {
      return { success: false, code: 'REQUEST_NOT_FOUND', error: `Upgrade request '${id}' not found.` };
    }

    const reqItem = list[idx];
    if (reqItem.status !== 'pending') {
      return {
        success: false,
        code: 'ALREADY_REVIEWED',
        error: `Upgrade request '${id}' has already been ${reqItem.status}.`
      };
    }

    const reviewedAt = new Date().toISOString();
    let appliedResult: any = undefined;

    if (review.decision === 'approved') {
      const targetPlan: CommercialPlan = review.overridePlan
        ? validateAndResolvePlan(review.overridePlan).plan
        : reqItem.targetPlan
          ? validateAndResolvePlan(reqItem.targetPlan).plan
          : validateAndResolvePlan(reqItem.currentPlan).plan;

      const requestedLimits = {
        ...(reqItem.requestedLimits || {}),
        ...(review.overrideLimits || {})
      };

      if (reqItem.requestType === 'admin_quota' && reqItem.requestedBundle && !requestedLimits.adminUsers) {
        const currentCfg = await ConfigurationRepository.getConfig(reqItem.tenantId).catch(() => ({}));
        const existingAdmins = Number(
          currentCfg?.featureLimits?.adminUsers ??
            COMMERCIAL_PLANS[validateAndResolvePlan(reqItem.currentPlan).plan]?.quotas.maxAdminProfiles ??
            1
        );
        requestedLimits.adminUsers = existingAdmins + Number(reqItem.requestedBundle);
      }

      const featureFlags: Record<string, boolean> = { ...(review.overrideFeatures || {}) };
      if (Array.isArray(reqItem.requestedFeatures)) {
        for (const fKey of reqItem.requestedFeatures) {
          featureFlags[fKey] = true;
        }
      }

      appliedResult = await this.applyTenantEntitlements({
        tenantId: reqItem.tenantId,
        planType: targetPlan,
        featureLimits: requestedLimits,
        featureFlags,
        limitsActive: targetPlan === 'custom' ? false : undefined,
        actorId: review.reviewerId || 'SUPERADMIN',
        actorEmail: review.reviewerEmail,
        actorRole: 'SuperAdmin',
        reason: `Approved upgrade request ${reqItem.id}${review.reviewNote ? `: ${review.reviewNote}` : ''}`,
        secrets
      });

      const sql = getNeonSql();
      if (sql && isUseNeon()) {
        try {
          await withDatabaseTransaction(async (tx) => {
            await recordTransactionalAuditLog(tx, {
              actorId: review.reviewerId,
              actorEmail: review.reviewerEmail,
              actorRole: 'SuperAdmin',
              action: 'UPGRADE_REQUEST_APPROVED',
              entityType: 'tenant',
              entityId: reqItem.tenantId,
              tenantId: reqItem.tenantId,
              details: {
                requestId: reqItem.id,
                requestType: reqItem.requestType,
                appliedPlan: appliedResult.planType,
                appliedLimits: appliedResult.featureLimits,
                reviewNote: review.reviewNote || null
              }
            });
          }, { secrets });
        } catch {}
      }
    } else {
      const sql = getNeonSql();
      if (sql && isUseNeon()) {
        try {
          await withDatabaseTransaction(async (tx) => {
            await recordTransactionalAuditLog(tx, {
              actorId: review.reviewerId,
              actorEmail: review.reviewerEmail,
              actorRole: 'SuperAdmin',
              action: 'UPGRADE_REQUEST_REJECTED',
              entityType: 'tenant',
              entityId: reqItem.tenantId,
              tenantId: reqItem.tenantId,
              details: {
                requestId: reqItem.id,
                requestType: reqItem.requestType,
                reviewNote: review.reviewNote || null
              }
            });
          }, { secrets });
        } catch {}
      }
    }

    const updatedItem: PlatformUpgradeRequest = {
      ...reqItem,
      status: review.decision,
      reviewedBy: review.reviewerEmail,
      reviewedAt,
      reviewNote: review.reviewNote ? String(review.reviewNote).trim() : undefined,
      ...(appliedResult
        ? {
            appliedPlan: appliedResult.planType,
            appliedLimits: appliedResult.featureLimits
          }
        : {})
    };

    list[idx] = updatedItem;
    await this.persistAllRequests(list);

    try {
      const db = getCachedDb() || readDatabase();
      if (db) {
        if (review.decision === 'rejected' && isDefaultTenantIdentifier(reqItem.tenantId)) {
          db.config = { ...(db.config || {}), upgradeRequested: false };
        }
        if (!Array.isArray(db.auditLogs)) db.auditLogs = [];
        db.auditLogs.unshift({
          id: generateAuditLogId(),
          user: review.reviewerEmail,
          action: review.decision === 'approved' ? 'Upgrade Request Approved' : 'Upgrade Request Rejected',
          details: `${review.decision.toUpperCase()} request ${reqItem.id} (${reqItem.requestType}) for ${reqItem.tenantId}.${review.reviewNote ? ' Note: ' + review.reviewNote : ''}`,
          timestamp: reviewedAt
        });
        await writeDatabase(db).catch(() => {});
      }
    } catch {}

    return { success: true, request: updatedItem, applied: appliedResult };
  }
}
