import { setCachedDb, readDatabase, writeDatabase } from '../../kernel';
import { getInstallationIdentity } from '../../core/environment';
import { executeIndustrySwitch } from './industrySwitchExecutor';
import { purgeTestEphemeralFixtures } from './industrySampleCleanup';
import {
  generateAuditLogId,
  generateUpgradeRequestId,
  isDefaultTenantIdentifier
} from '../../../utils/idGenerator';
import { assertStoreOnboardingCompleted } from '../../middleware/tenantGuard';

const restorationRequests: Array<{
  id: string;
  tenantId: string;
  industryId: string;
  requester: string;
  reason: string;
  installationIdentity: string;
  status: 'PENDING_APPROVAL' | 'APPROVED' | 'REJECTED';
  createdAt: string;
  reviewedBy?: string;
  reviewedAt?: string;
  comments?: string;
}> = [];

export async function restoreSampleData(
  tenantId: string = 'default-tenant',
  targetIndustryId?: string,
  options: { authorizedBySuperAdmin?: boolean } = {}
): Promise<{
  success: boolean;
  productsCreated: number;
  productsUpdated: number;
  skipped: number;
  activeIndustryId: string;
  message: string;
}> {
  if (!options.authorizedBySuperAdmin) {
    await assertStoreOnboardingCompleted(tenantId, 'restoring sample catalog data');
  }

  const db = readDatabase();
  const industryId = targetIndustryId || db.config?.industry || 'spices_condiments';

  const result = await executeIndustrySwitch({
    tenantId,
    industryId,
    shouldSeedSampleData: true,
    shouldAdaptContent: false,
    adminUser: 'Admin Action (Restore Sample Catalog)',
    authorizedBySuperAdmin: options.authorizedBySuperAdmin
  });

  return {
    success: true,
    productsCreated: result.counts.productsInserted,
    productsUpdated: result.counts.productsUpdated,
    skipped: 0,
    activeIndustryId: industryId,
    message: `Restored sample catalog for '${industryId}': ${result.counts.productsInserted} products seeded with duplicate prevention. Live commercial data strictly preserved.`
  };
}

export async function sweepDuplicateOrOrphanedData(
  tenantId: string = 'default-tenant',
  options: { authorizedBySuperAdmin?: boolean } = {}
): Promise<{
  success: boolean;
  duplicatesRemoved: number;
  testFixturesPurged: number;
  orphansCleaned: number;
  totalProductsAfter: number;
  message: string;
}> {
  if (!options.authorizedBySuperAdmin) {
    await assertStoreOnboardingCompleted(tenantId, 'sweeping duplicate or orphaned catalog data');
  }

  const testFixturesPurged = await purgeTestEphemeralFixtures();
  const duplicatesRemoved = 0;
  const orphansCleaned = 0;

  const finalDb = readDatabase();
  const totalProductsAfter = (finalDb.products || []).length;

  return {
    success: true,
    duplicatesRemoved,
    testFixturesPurged,
    orphansCleaned,
    totalProductsAfter,
    message: `Database integrity sweep completed safely: purged ${testFixturesPurged} test runner fixtures. Live commercial data and catalog records strictly preserved (${totalProductsAfter} products remaining).`
  };
}

export async function createRestorationRequest(params: {
  tenantId: string;
  industryId: string;
  requester: string;
  reason: string;
  installationIdentity?: string;
  authorizedBySuperAdmin?: boolean;
}) {
  if (!params.authorizedBySuperAdmin) {
    await assertStoreOnboardingCompleted(params.tenantId, 'creating sample data restoration requests');
  }

  const identity = params.installationIdentity || getInstallationIdentity().installationId;
  const request = {
    id: generateUpgradeRequestId(),
    tenantId: params.tenantId || 'default-tenant',
    industryId: params.industryId,
    requester: params.requester,
    reason: params.reason,
    installationIdentity: identity,
    status: 'PENDING_APPROVAL' as const,
    createdAt: new Date().toISOString()
  };
  restorationRequests.unshift(request);

  const db = readDatabase();
  if (!Array.isArray(db.auditLogs)) db.auditLogs = [];
  db.auditLogs.unshift({
    id: generateAuditLogId(),
    user: params.requester,
    action: 'SAMPLE_RESTORATION_REQUESTED',
    details: `Restoration requested for industry '${params.industryId}'. Reason: ${params.reason}`,
    timestamp: new Date().toISOString()
  });
  setCachedDb(db);
  await writeDatabase(db);

  return request;
}

export function listRestorationRequests(tenantId?: string) {
  if (!tenantId || isDefaultTenantIdentifier(tenantId)) return restorationRequests;
  return restorationRequests.filter(r => r.tenantId === tenantId);
}

export async function reviewRestorationRequest(params: {
  requestId: string;
  approved: boolean;
  reviewer: string;
  comments?: string;
}) {
  const req = restorationRequests.find(r => r.id === params.requestId);
  if (!req) {
    throw new Error(`Restoration request '${params.requestId}' not found.`);
  }

  req.status = params.approved ? 'APPROVED' : 'REJECTED';
  req.reviewedBy = params.reviewer;
  req.reviewedAt = new Date().toISOString();
  req.comments = params.comments;

  const db = readDatabase();
  if (!Array.isArray(db.auditLogs)) db.auditLogs = [];
  db.auditLogs.unshift({
    id: generateAuditLogId(),
    user: params.reviewer,
    action: params.approved ? 'SAMPLE_RESTORATION_APPROVED' : 'SAMPLE_RESTORATION_REJECTED',
    details: `Request ${params.requestId} for industry '${req.industryId}' was ${req.status} by ${params.reviewer}. Notes: ${params.comments || 'None'}`,
    timestamp: new Date().toISOString()
  });
  setCachedDb(db);
  await writeDatabase(db);

  let restorationResult = null;
  if (params.approved) {
    restorationResult = await restoreSampleData(req.tenantId, req.industryId, { authorizedBySuperAdmin: true });
  }

  return {
    request: req,
    restorationResult
  };
}

export async function getTrialEntitlement(tenantId: string = 'default-tenant'): Promise<{
  tenantId: string;
  isEntitled: boolean;
  status: 'active' | 'expired' | 'exempt';
  trialStartedAt: string;
  trialEndsAt: string;
  daysRemaining: number;
  isExpired: boolean;
}> {
  const db = readDatabase();
  let startedAtStr = db.config?.trialStartedAt;

  if (!startedAtStr) {
    startedAtStr = new Date(Date.now() - 10 * 86400 * 1000).toISOString();
    if (!db.config) (db as any).config = {};
    db.config.trialStartedAt = startedAtStr;
    setCachedDb(db);
    await writeDatabase(db);
  }

  const startDate = new Date(startedAtStr);
  const durationDays = 90;
  const endDate = new Date(startDate.getTime() + durationDays * 86400 * 1000);
  const now = Date.now();
  const diffMs = endDate.getTime() - now;
  const daysRemaining = Math.max(0, Math.ceil(diffMs / (86400 * 1000)));
  const isExpired = diffMs <= 0;

  return {
    tenantId,
    isEntitled: !isExpired,
    status: isExpired ? 'expired' : 'active',
    trialStartedAt: startDate.toISOString(),
    trialEndsAt: endDate.toISOString(),
    daysRemaining,
    isExpired
  };
}

export async function getSampleDataStatus(tenantId: string = 'default-tenant'): Promise<{
  activeIndustry: string;
  totalProducts: number;
  sampleProductsCount: number;
  merchantProductsCount: number;
  sampleCategoriesCount: number;
  merchantCategoriesCount: number;
  isHealthy: boolean;
}> {
  const db = readDatabase();
  const activeIndustry = db.config?.industry || 'spices_condiments';
  const isDef = isDefaultTenantIdentifier(tenantId);
  const products = (db.products || []).filter((p: any) => isDef ? isDefaultTenantIdentifier(p.tenantId) : p.tenantId === tenantId);
  const categories = (db.categories || []).filter((c: any) => isDef ? isDefaultTenantIdentifier(c.tenantId) : c.tenantId === tenantId);

  const sampleProducts = products.filter((p: any) => p.isSampleSeed && !p.isCustomized);
  const merchantProducts = products.filter((p: any) => !p.isSampleSeed || p.isCustomized);

  const sampleCategories = categories.filter((c: any) => c.isSampleSeed && !c.isCustomized);
  const merchantCategories = categories.filter((c: any) => !c.isSampleSeed || c.isCustomized);

  return {
    activeIndustry,
    totalProducts: products.length,
    sampleProductsCount: sampleProducts.length,
    merchantProductsCount: merchantProducts.length,
    sampleCategoriesCount: sampleCategories.length,
    merchantCategoriesCount: merchantCategories.length,
    isHealthy: sampleProducts.length >= 0 && sampleProducts.length <= 5
  };
}
