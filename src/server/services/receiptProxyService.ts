import { getNeonSql, isUseNeon, getCachedDb, readDatabase } from '../kernel';
import { getCloudinaryConfig } from './cloudinaryService';
import {
  hasReceiptViewPermission,
  isSuperAdminUser,
  bankSlipMemoryStore
} from './bankSlipService';
import { resolveTenantOnboardingState } from '../middleware/tenantGuard';
import { resolveCanonicalTenantId } from '../../utils/idGenerator';
import { fetchReceiptFromCandidateUrls } from './receiptProxyFetcher';

export interface ReceiptProxyRequest {
  caller: { id: string; email?: string; role: string; tenantId?: string };
  url?: string;
  slipId?: string;
  download?: boolean;
  fetchFn?: typeof fetch;
  contextEnv?: Record<string, any> | null;
}

export interface ReceiptProxyResponse {
  ok: boolean;
  statusCode: number;
  code?: string;
  message?: string;
  body?: Uint8Array;
  contentType?: string;
  contentDisposition?: string;
  cacheControl?: string;
}

function isRetentionDeleted(url?: string | null, deletionStatus?: string | null): boolean {
  if (deletionStatus && String(deletionStatus).toUpperCase() === 'DELETED') return true;
  if (url && String(url).trim() === '[DELETED_AFTER_RETENTION]') return true;
  return false;
}

export function extractCloudinaryPublicIdFromUrl(
  rawUrl: string
): { resourceType: 'image' | 'raw'; publicId: string; format?: string } | null {
  try {
    const parsed = new URL(rawUrl);
    const segments = parsed.pathname.split('/').filter(Boolean);
    // Expected: /<cloudName>/<resource_type>/upload/(optional transforms)/(v12345)/<folder...>/<file>
    const uploadIdx = segments.findIndex((s) => s === 'upload' || s === 'authenticated' || s === 'private');
    if (uploadIdx < 1) return null;

    const rType = segments[uploadIdx - 1] === 'raw' ? 'raw' : 'image';
    let rest = segments.slice(uploadIdx + 1);
    // Strip version segment v123456
    if (rest.length > 0 && /^v\d+$/.test(rest[0])) {
      rest = rest.slice(1);
    } else if (rest.length > 1 && /^v\d+$/.test(rest[1])) {
      // Strip single transformation segment before v12345
      rest = rest.slice(2);
    }
    if (rest.length === 0) return null;

    const fullPath = decodeURIComponent(rest.join('/'));
    const lastDot = fullPath.lastIndexOf('.');
    const ext = lastDot > 0 ? fullPath.slice(lastDot + 1).toLowerCase() : undefined;
    // For 'raw', Cloudinary public_id INCLUDES extension (e.g. bank_deposit_slips/slip_123.pdf)
    // For 'image', Cloudinary public_id EXCLUDES extension
    const publicId = rType === 'raw' ? fullPath : (lastDot > 0 ? fullPath.slice(0, lastDot) : fullPath);

    return { resourceType: rType, publicId, format: ext };
  } catch {
    return null;
  }
}

/**
 * Authenticated Delivery Proxy for Protected Cloudinary Bank Slips (PDF, PNG, JPG).
 * Enforces RBAC + Separation of Duties, SSRF Tenant Pinning, 410 Retention Gate,
 * Multi-Candidate Signed ACL Fallback, and Upstream Magic-Byte Sniffing.
 */
export async function resolveAndFetchProtectedReceipt(
  req: ReceiptProxyRequest
): Promise<ReceiptProxyResponse> {
  const { caller, url, slipId, download = false } = req;
  const fetchImpl = req.fetchFn || fetch;

  if (!caller || !caller.id) {
    return { ok: false, statusCode: 401, code: 'UNAUTHORIZED', message: 'Authentication is required to access receipts.' };
  }

  if (isSuperAdminUser(caller.role)) {
    return {
      ok: false,
      statusCode: 403,
      code: 'FORBIDDEN_SEPARATION_OF_DUTIES',
      message: 'SuperAdmin cannot access merchant or customer bank slip receipts.'
    };
  }

  if (!caller.tenantId || String(caller.tenantId).trim() === '') {
    return {
      ok: false,
      statusCode: 403,
      code: 'INVALID_TENANT_CREDENTIALS',
      message: 'Access denied: A valid merchant tenant identifier is required.'
    };
  }

  let slipRecord: any = null;
  let pendingRecord: any = null;
  let orderRecord: any = null;

  const useNeon = isUseNeon() && getNeonSql();
  const sql = useNeon ? getNeonSql() : null;

  if (slipId) {
    if (sql) {
      try {
        const rows = await sql`SELECT * FROM bank_slips WHERE id = ${slipId} LIMIT 1;`;
        if (rows && rows.length > 0) slipRecord = rows[0];
      } catch {
        return {
          ok: false,
          statusCode: 503,
          code: 'ONBOARDING_STATUS_UNAVAILABLE',
          message: 'Database lookup failed while resolving receipt tenant context.'
        };
      }
    } else {
      slipRecord = bankSlipMemoryStore.bankSlips.get(slipId) || null;
    }
    if (!slipRecord) {
      return { ok: false, statusCode: 404, code: 'SLIP_NOT_FOUND', message: `Bank slip '${slipId}' not found.` };
    }
  } else if (url) {
    if (isRetentionDeleted(url, null)) {
      return {
        ok: false,
        statusCode: 410,
        code: 'RECEIPT_RETENTION_DELETED',
        message: 'Receipt document has been permanently purged after the 7-day retention window.'
      };
    }

    if (sql) {
      try {
        const rows = await sql`SELECT * FROM bank_slips WHERE slip_url = ${url} ORDER BY uploaded_at DESC LIMIT 1;`;
        if (rows && rows.length > 0) {
          slipRecord = rows[0];
        } else {
          const pendRows = await sql`SELECT * FROM pending_uploads WHERE cloudinary_url = ${url} ORDER BY created_at DESC LIMIT 1;`;
          if (pendRows && pendRows.length > 0) pendingRecord = pendRows[0];
        }
      } catch {
        return {
          ok: false,
          statusCode: 503,
          code: 'ONBOARDING_STATUS_UNAVAILABLE',
          message: 'Database lookup failed while resolving receipt tenant context.'
        };
      }
    } else {
      for (const s of bankSlipMemoryStore.bankSlips.values()) {
        if (s.slip_url === url) {
          slipRecord = s;
          break;
        }
      }
      if (!slipRecord) {
        for (const p of bankSlipMemoryStore.pendingUploads.values()) {
          if (p.cloudinary_url === url) {
            pendingRecord = p;
            break;
          }
        }
      }
    }
  } else {
    return { ok: false, statusCode: 400, code: 'MISSING_URL', message: 'Either url or slipId parameter is required.' };
  }

  const targetUrl = String(slipRecord?.slip_url || url || '');

  // Retention 410 Check
  if (isRetentionDeleted(targetUrl, slipRecord?.receipt_deletion_status)) {
    return {
      ok: false,
      statusCode: 410,
      code: 'RECEIPT_RETENTION_DELETED',
      message: 'Receipt document has been permanently purged after the 7-day retention window.'
    };
  }

  // Resolve linked order for ownership verification
  const linkedOrderId = slipRecord?.order_id || pendingRecord?.order_id;
  if (linkedOrderId) {
    if (sql) {
      try {
        const oRows = await sql`SELECT id, tenant_id, user_id, customer_email FROM orders WHERE id = ${linkedOrderId} LIMIT 1;`;
        if (oRows && oRows.length > 0) orderRecord = oRows[0];
      } catch {
        return {
          ok: false,
          statusCode: 503,
          code: 'ONBOARDING_STATUS_UNAVAILABLE',
          message: 'Database lookup failed while resolving linked order tenant context.'
        };
      }
    } else {
      const db = getCachedDb() || readDatabase();
      orderRecord = (db?.orders || []).find((o: any) => o.id === linkedOrderId) || null;
    }
  }

  const targetTenant = slipRecord?.tenant_id || orderRecord?.tenant_id || orderRecord?.tenantId;
  if (!targetTenant || resolveCanonicalTenantId(caller.tenantId) !== resolveCanonicalTenantId(targetTenant)) {
    return {
      ok: false,
      statusCode: 403,
      code: 'CROSS_TENANT_FORBIDDEN',
      message: 'Access denied: Receipt belongs to another merchant tenant or has no tenant context.'
    };
  }

  const onboardingResolution = await resolveTenantOnboardingState(targetTenant);
  if (onboardingResolution.unavailable) {
    return {
      ok: false,
      statusCode: 503,
      code: 'ONBOARDING_STATUS_UNAVAILABLE',
      message: onboardingResolution.message
    };
  }
  if (!onboardingResolution.completed) {
    return {
      ok: false,
      statusCode: 403,
      code: 'STORE_SETUP_REQUIRED',
      message: 'Store setup must be completed before accessing bank deposit receipts.'
    };
  }

  // Ownership + RBAC Separation of Duties check
  const slipOwnerId = slipRecord?.user_id || pendingRecord?.user_id || orderRecord?.user_id || orderRecord?.userId;
  const orderOwnerEmail = (orderRecord?.customer_email || orderRecord?.customerEmail || '').toLowerCase().trim();
  const callerEmail = (caller.email || '').toLowerCase().trim();
  const isOwner = Boolean(
    (slipOwnerId && caller.id && slipOwnerId === caller.id) ||
    (callerEmail && orderOwnerEmail && callerEmail === orderOwnerEmail)
  );

  // Check JSON snapshot orders as fallback ownership locator when querying by URL
  let isFallbackOrderOwner = isOwner;
  if (!isFallbackOrderOwner && !slipRecord && !pendingRecord && targetUrl) {
    const db = getCachedDb() || readDatabase();
    const matchedOrd = (db?.orders || []).find((o: any) => o.bankSlipUrl === targetUrl);
    if (matchedOrd) {
      const mEmail = (matchedOrd.customerEmail || '').toLowerCase().trim();
      if ((matchedOrd.userId && matchedOrd.userId === caller.id) || (callerEmail && mEmail && callerEmail === mEmail)) {
        isFallbackOrderOwner = true;
      }
    }
  }

  if (isSuperAdminUser(caller.role)) {
    if (!isFallbackOrderOwner) {
      return {
        ok: false,
        statusCode: 403,
        code: 'FORBIDDEN_SEPARATION_OF_DUTIES',
        message: 'SuperAdmin cannot access merchant customer bank slip documents unless directly owned.'
      };
    }
  } else if (!hasReceiptViewPermission(caller.role)) {
    if (!isFallbackOrderOwner) {
      return {
        ok: false,
        statusCode: 403,
        code: 'FORBIDDEN',
        message: 'Access denied: you can only access your own bank deposit receipts.'
      };
    }
  }

  // SSRF & Tenant Pinning validation on targetUrl
  let parsedUrl: URL;
  try {
    parsedUrl = new URL(targetUrl);
  } catch {
    return { ok: false, statusCode: 400, code: 'INVALID_URL', message: 'Invalid receipt asset URL.' };
  }

  if (parsedUrl.protocol !== 'https:' || parsedUrl.hostname.toLowerCase() !== 'res.cloudinary.com') {
    return {
      ok: false,
      statusCode: 400,
      code: 'INVALID_URL_HOST',
      message: 'Receipt URL must strictly use HTTPS and originate from res.cloudinary.com.'
    };
  }

  const cloudCheck = getCloudinaryConfig(req.contextEnv);
  const configuredCloudName = (cloudCheck.config?.cloudName || req.contextEnv?.CLOUDINARY_CLOUD_NAME || process.env.CLOUDINARY_CLOUD_NAME || '').trim().toLowerCase();
  const pathSegments = parsedUrl.pathname.split('/').filter(Boolean);
  const urlCloudName = (pathSegments[0] || '').toLowerCase();

  if (configuredCloudName && urlCloudName !== configuredCloudName) {
    return {
      ok: false,
      statusCode: 403,
      code: 'CLOUDINARY_TENANT_MISMATCH',
      message: `Receipt URL cloud tenant '${urlCloudName}' does not match configured tenant.`
    };
  }

  const parsedAsset = extractCloudinaryPublicIdFromUrl(targetUrl);
  return fetchReceiptFromCandidateUrls({
    targetUrl,
    slipRecord,
    parsedAsset,
    cloudCheck,
    download,
    fetchImpl
  });
}
