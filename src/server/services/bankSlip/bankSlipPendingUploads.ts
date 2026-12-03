import { getNeonSql, getCachedDb, readDatabase } from '../../kernel';
import { isProductionEnvironment } from '../../core/environment';
import {
  getCloudinaryConfig,
  destroyCloudinaryAsset,
  CloudinaryConfig
} from '../cloudinaryService';
import { resolveCanonicalTenantId } from '../../../utils/idGenerator';
import { assertStoreOnboardingCompleted } from '../../middleware/tenantGuard';
import {
  bankSlipMemoryStore,
  createServiceError,
  shouldUsePostgres,
  type InMemoryPendingUpload
} from './bankSlipCore';

function generateUploadId(): string {
  return `UPL-${Date.now()}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
}

export async function createPendingUpload(params: {
  userId: string;
  orderId?: string | null;
  cloudinaryPublicId: string;
  resourceType: 'image' | 'raw';
  folder?: string;
  tenantId?: string;
}): Promise<InMemoryPendingUpload> {
  let targetTenant: string | undefined = params.tenantId ? String(params.tenantId).trim() : undefined;
  if (params.orderId) {
    let orderTenant: string | undefined;
    if (shouldUsePostgres()) {
      const sql = getNeonSql();
      try {
        const rows = await sql`SELECT tenant_id FROM orders WHERE id = ${params.orderId} OR custom_id = ${params.orderId} LIMIT 1;`;
        if (rows && rows.length > 0) {
          orderTenant = rows[0].tenant_id ? String(rows[0].tenant_id).trim() : undefined;
        } else {
          throw createServiceError(404, 'ORDER_NOT_FOUND', `Order '${params.orderId}' was not found.`);
        }
      } catch (err: any) {
        if (err.statusCode || err.status) throw err;
        throw createServiceError(503, 'ONBOARDING_STATUS_UNAVAILABLE', 'Database lookup failed while resolving order tenant context.');
      }
    } else {
      const db = getCachedDb() || readDatabase();
      const ord = (db?.orders || []).find((o: any) => o.id === params.orderId || o.customId === params.orderId);
      if (!ord) {
        throw createServiceError(404, 'ORDER_NOT_FOUND', `Order '${params.orderId}' was not found.`);
      }
      orderTenant = ord.tenantId || ord.tenant_id;
    }
    if (!orderTenant || !String(orderTenant).trim()) {
      throw createServiceError(403, 'CROSS_TENANT_FORBIDDEN', 'Order tenant context is missing or unresolved.');
    }
    if (targetTenant && resolveCanonicalTenantId(targetTenant) !== resolveCanonicalTenantId(orderTenant)) {
      throw createServiceError(403, 'CROSS_TENANT_FORBIDDEN', 'Access denied: Order belongs to another merchant tenant.');
    }
    targetTenant = orderTenant;
  }

  if (!targetTenant || !String(targetTenant).trim()) {
    throw createServiceError(403, 'INVALID_TENANT_CREDENTIALS', 'A valid merchant tenant identifier is required for pending uploads.');
  }

  await assertStoreOnboardingCompleted(targetTenant, 'creating bank slip uploads');

  const id = generateUploadId();
  const now = new Date().toISOString();

  if (shouldUsePostgres()) {
    const sql = getNeonSql();
    try {
      await sql`
        INSERT INTO pending_uploads (
          id, user_id, order_id, cloudinary_public_id, cloudinary_url,
          resource_type, status, created_at, updated_at
        ) VALUES (
          ${id}, ${params.userId}, ${params.orderId || null}, ${params.cloudinaryPublicId}, NULL,
          ${params.resourceType}, 'PENDING', NOW(), NOW()
        );
      `;
    } catch (err: any) {
      throw createServiceError(503, 'PENDING_UPLOAD_DB_ERROR', `Failed to record Phase-1 pending upload: ${err.message}`);
    }
  } else if (isProductionEnvironment()) {
    throw createServiceError(503, 'DATABASE_UNAVAILABLE', 'Authoritative database connection is required.');
  }

  const record: InMemoryPendingUpload = {
    id,
    user_id: params.userId,
    order_id: params.orderId || null,
    cloudinary_public_id: params.cloudinaryPublicId,
    cloudinary_url: null,
    resource_type: params.resourceType,
    status: 'PENDING',
    last_error: null,
    claim_lease_at: null,
    created_at: now,
    updated_at: now,
    registered_at: null,
    folder: params.folder
  };
  if (!shouldUsePostgres()) {
    bankSlipMemoryStore.pendingUploads.set(id, record);
  }
  return record;
}

export async function markPendingUploadUploaded(params: {
  uploadId: string;
  cloudinaryUrl: string;
  cloudinaryPublicId?: string;
  resourceType: 'image' | 'raw';
}): Promise<void> {
  if (shouldUsePostgres()) {
    const sql = getNeonSql();
    await sql`
      UPDATE pending_uploads
      SET status = 'UPLOADED',
          cloudinary_url = ${params.cloudinaryUrl},
          cloudinary_public_id = COALESCE(${params.cloudinaryPublicId || null}, cloudinary_public_id),
          resource_type = ${params.resourceType},
          updated_at = NOW()
      WHERE id = ${params.uploadId};
    `;
    return;
  }

  const rec = bankSlipMemoryStore.pendingUploads.get(params.uploadId);
  if (rec) {
    rec.status = 'UPLOADED';
    rec.cloudinary_url = params.cloudinaryUrl;
    if (params.cloudinaryPublicId) rec.cloudinary_public_id = params.cloudinaryPublicId;
    rec.resource_type = params.resourceType;
    rec.updated_at = new Date().toISOString();
  }
}

export async function markPendingUploadFailed(uploadId: string, errorMessage: string): Promise<void> {
  if (shouldUsePostgres()) {
    const sql = getNeonSql();
    try {
      await sql`
        UPDATE pending_uploads
        SET status = 'FAILED',
            last_error = ${errorMessage.slice(0, 1000)},
            updated_at = NOW()
        WHERE id = ${uploadId};
      `;
    } catch {}
    return;
  }

  const rec = bankSlipMemoryStore.pendingUploads.get(uploadId);
  if (rec) {
    rec.status = 'FAILED';
    rec.last_error = errorMessage;
    rec.updated_at = new Date().toISOString();
  }
}

export async function isAssetReferencedInSlips(publicId: string): Promise<boolean> {
  if (!publicId) return false;
  if (shouldUsePostgres()) {
    const sql = getNeonSql();
    try {
      const rows = await sql`
        SELECT id FROM bank_slips
        WHERE cloudinary_public_id = ${publicId}
           OR slip_url LIKE ${'%' + publicId + '%'}
        LIMIT 1;
      `;
      return Boolean(rows && rows.length > 0);
    } catch {
      return true;
    }
  }
  for (const s of bankSlipMemoryStore.bankSlips.values()) {
    if (s.cloudinary_public_id === publicId || (s.slip_url && s.slip_url.includes(publicId))) {
      return true;
    }
  }
  return false;
}

export async function compensateFailedUploadPersistence(params: {
  uploadId: string;
  publicId: string;
  resourceType: 'image' | 'raw';
  cloudConfig?: CloudinaryConfig;
  errorMessage: string;
  destroyFn?: typeof destroyCloudinaryAsset;
}): Promise<{ destroyed: boolean; skippedReferenced: boolean }> {
  const referenced = await isAssetReferencedInSlips(params.publicId);
  if (referenced) {
    await markPendingUploadFailed(params.uploadId, `${params.errorMessage} [COMPENSATION_SKIPPED: ASSET_REFERENCED_IN_SLIPS]`);
    return { destroyed: false, skippedReferenced: true };
  }

  let destroyed = false;
  try {
    const cfg = params.cloudConfig || getCloudinaryConfig().config;
    if (cfg) {
      const destroyImpl = params.destroyFn || destroyCloudinaryAsset;
      const res = await destroyImpl(params.publicId, cfg, { resourceType: params.resourceType });
      destroyed = res.result === 'ok';
    }
  } catch (destroyErr: any) {
    await markPendingUploadFailed(params.uploadId, `${params.errorMessage} [COMPENSATION_DESTROY_ERR: ${destroyErr.message}]`);
    return { destroyed: false, skippedReferenced: false };
  }

  await markPendingUploadFailed(params.uploadId, `${params.errorMessage} [COMPENSATION_DESTROYED=${destroyed}]`);
  return { destroyed, skippedReferenced: false };
}
