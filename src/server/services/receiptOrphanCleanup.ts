import { getNeonSql, isUseNeon, getCachedDb, readDatabase } from '../kernel';
import { getCloudinaryConfig, destroyCloudinaryAsset } from './cloudinaryService';
import { bankSlipMemoryStore, isAssetReferencedInSlips } from './bankSlipService';
import { resolveCanonicalTenantId } from '../../utils/idGenerator';
import { assertStoreOnboardingCompleted, resolveTenantOnboardingState } from '../middleware/tenantGuard';

const ORPHAN_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;
const CLAIM_LEASE_MS = 15 * 60 * 1000; // 15-minute lease lock
const PROTECTED_MEDIA_FOLDER_PREFIXES = ['web-', 'product', 'diagram', 'branding', 'cms', 'avatar', 'slider'];

function shouldUsePostgres(): boolean {
  return Boolean(isUseNeon() && getNeonSql());
}

/**
 * Orphan Upload Cleaner (>7 days stale unregistered uploads with 15-min claim lease lock).
 * Skips any upload already referenced in bank_slips and skips non-slip media folders.
 */
export async function processExpiredOrphanUploads(options: {
  nowMs?: number;
  destroyFn?: typeof destroyCloudinaryAsset;
  tenantId?: string;
} = {}): Promise<{ claimed: number; cleaned: number; skippedReferenced: number }> {
  if (options.tenantId !== undefined) {
    await assertStoreOnboardingCompleted(options.tenantId, 'cleaning expired orphan uploads');
  }

  const nowMs = options.nowMs ?? Date.now();
  const cutoffIso = new Date(nowMs - ORPHAN_MAX_AGE_MS).toISOString();
  const leaseExpiryIso = new Date(nowMs - CLAIM_LEASE_MS).toISOString();
  const destroyImpl = options.destroyFn || destroyCloudinaryAsset;
  const cloudCheck = getCloudinaryConfig();

  if (!cloudCheck.configured || !cloudCheck.config) {
    return { claimed: 0, cleaned: 0, skippedReferenced: 0 };
  }

  const canonicalFilterTenant = options.tenantId ? resolveCanonicalTenantId(options.tenantId) : null;
  let claimed = 0;
  let cleaned = 0;
  let skippedReferenced = 0;

  if (shouldUsePostgres()) {
    const sql = getNeonSql();
    const rows = await sql`
      UPDATE pending_uploads
      SET status = 'CLEANUP_PROCESSING',
          claim_lease_at = NOW(),
          updated_at = NOW()
      WHERE id IN (
        SELECT id FROM pending_uploads
        WHERE status IN ('PENDING', 'UPLOADED', 'FAILED')
          AND created_at < ${cutoffIso}
          AND (claim_lease_at IS NULL OR claim_lease_at < ${leaseExpiryIso})
        ORDER BY created_at ASC
        LIMIT 25
      )
      RETURNING *;
    `;

    for (const upl of rows) {
      if (upl.order_id) {
        try {
          const ordRows = await sql`SELECT tenant_id FROM orders WHERE id = ${upl.order_id} LIMIT 1;`;
          const uplTenant = ordRows?.[0]?.tenant_id;
          if (uplTenant) {
            if (canonicalFilterTenant && resolveCanonicalTenantId(uplTenant) !== canonicalFilterTenant) {
              await sql`UPDATE pending_uploads SET status = 'UPLOADED', claim_lease_at = NULL WHERE id = ${upl.id};`;
              continue;
            }
            const tenantState = await resolveTenantOnboardingState(uplTenant);
            if (!tenantState.completed) {
              await sql`UPDATE pending_uploads SET status = 'UPLOADED', claim_lease_at = NULL WHERE id = ${upl.id};`;
              skippedReferenced++;
              continue;
            }
          }
        } catch {}
      }

      claimed++;
      const pubIdLower = String(upl.cloudinary_public_id || '').toLowerCase();
      if (PROTECTED_MEDIA_FOLDER_PREFIXES.some((p) => pubIdLower.startsWith(p))) {
        await sql`UPDATE pending_uploads SET status = 'FAILED', last_error = 'SKIPPED_PROTECTED_FOLDER', claim_lease_at = NULL WHERE id = ${upl.id};`;
        skippedReferenced++;
        continue;
      }

      const referenced = await isAssetReferencedInSlips(upl.cloudinary_public_id);
      if (referenced) {
        await sql`UPDATE pending_uploads SET status = 'REGISTERED', claim_lease_at = NULL, updated_at = NOW() WHERE id = ${upl.id};`;
        skippedReferenced++;
        continue;
      }

      try {
        await destroyImpl(upl.cloudinary_public_id, cloudCheck.config, {
          resourceType: upl.resource_type === 'raw' ? 'raw' : 'image'
        });
        await sql`UPDATE pending_uploads SET status = 'CLEANED', claim_lease_at = NULL, updated_at = NOW() WHERE id = ${upl.id};`;
        cleaned++;
      } catch (err: any) {
        await sql`UPDATE pending_uploads SET status = 'FAILED', last_error = ${err.message}, claim_lease_at = NULL, updated_at = NOW() WHERE id = ${upl.id};`;
      }
    }

    return { claimed, cleaned, skippedReferenced };
  }

  // Memory mode
  const db = getCachedDb() || readDatabase();
  for (const upl of bankSlipMemoryStore.pendingUploads.values()) {
    const createdMs = new Date(upl.created_at).getTime();
    const leaseMs = upl.claim_lease_at ? new Date(upl.claim_lease_at).getTime() : 0;
    const isClaimable =
      (upl.status === 'PENDING' || upl.status === 'UPLOADED' || upl.status === 'FAILED') &&
      createdMs < nowMs - ORPHAN_MAX_AGE_MS &&
      (!upl.claim_lease_at || leaseMs < nowMs - CLAIM_LEASE_MS);

    if (!isClaimable) continue;

    if (upl.order_id) {
      const ord = (db?.orders || []).find((o: any) => o.id === upl.order_id);
      const uplTenant = ord?.tenantId || ord?.tenant_id;
      if (uplTenant) {
        if (canonicalFilterTenant && resolveCanonicalTenantId(uplTenant) !== canonicalFilterTenant) {
          continue;
        }
        const tenantState = await resolveTenantOnboardingState(uplTenant);
        if (!tenantState.completed) {
          skippedReferenced++;
          continue;
        }
      }
    }

    upl.status = 'CLEANUP_PROCESSING';
    upl.claim_lease_at = new Date(nowMs).toISOString();
    upl.updated_at = upl.claim_lease_at;
    claimed++;

    const pubLower = (upl.cloudinary_public_id || '').toLowerCase();
    const folderLower = (upl.folder || '').toLowerCase();
    if (PROTECTED_MEDIA_FOLDER_PREFIXES.some((p) => pubLower.startsWith(p) || folderLower.startsWith(p))) {
      upl.status = 'FAILED';
      upl.last_error = 'SKIPPED_PROTECTED_FOLDER';
      upl.claim_lease_at = null;
      skippedReferenced++;
      continue;
    }

    const referenced = await isAssetReferencedInSlips(upl.cloudinary_public_id);
    if (referenced) {
      upl.status = 'REGISTERED';
      upl.claim_lease_at = null;
      skippedReferenced++;
      continue;
    }

    try {
      await destroyImpl(upl.cloudinary_public_id, cloudCheck.config, { resourceType: upl.resource_type });
      upl.status = 'CLEANED';
      upl.claim_lease_at = null;
      cleaned++;
    } catch (err: any) {
      upl.status = 'FAILED';
      upl.last_error = err.message;
      upl.claim_lease_at = null;
    }
  }

  return { claimed, cleaned, skippedReferenced };
}
