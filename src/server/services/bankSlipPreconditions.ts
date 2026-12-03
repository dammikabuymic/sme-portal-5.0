import { getNeonSql, isUseNeon, getCachedDb, readDatabase } from '../kernel';
import { getCloudinaryConfig, CloudinaryConfig } from './cloudinaryService';
import { OrderRepository } from '../database/repositories/orderRepository';
import { resolveTenantOnboardingState } from '../middleware/tenantGuard';
import { resolveCanonicalTenantId } from '../../utils/idGenerator';
import { validateSlipFileContent } from './bankSlipValidationService';

export function isValidSlipAttachment(slipUrl?: string | null, status?: string | null): boolean {
  if (status && String(status).trim().toUpperCase() === 'REJECTED') return false;
  if (!slipUrl || typeof slipUrl !== 'string') return false;
  const trimmed = slipUrl.trim();
  const lower = trimmed.toLowerCase();
  if (!trimmed || lower === 'null' || lower === 'undefined' || trimmed === '[DELETED_AFTER_RETENTION]') {
    return false;
  }
  if (lower.includes('unsplash.com') || lower.includes('placeholder.com') || lower.includes('example.com')) {
    return false;
  }
  return true;
}

export async function validateSlipUrlOrData(slipUrl?: string | null, fileName?: string): Promise<{
  valid: boolean;
  code?: string;
  message?: string;
  isDataUri?: boolean;
}> {
  if (!isValidSlipAttachment(slipUrl)) {
    return { valid: false, code: 'MISSING_ATTACHMENT', message: 'A valid non-placeholder bank slip document is required.' };
  }
  const trimmed = String(slipUrl).trim();
  if (trimmed.startsWith('data:')) {
    const check = await validateSlipFileContent({ dataUri: trimmed, fileName });
    if (!check.valid) {
      return { valid: false, code: check.code, message: check.message, isDataUri: true };
    }
    return { valid: true, isDataUri: true };
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') {
      return { valid: false, code: 'INVALID_SLIP_URL', message: 'Slip URL must use HTTPS protocol.' };
    }
    if (parsed.hostname.toLowerCase() !== 'res.cloudinary.com') {
      return { valid: false, code: 'INVALID_SLIP_URL', message: 'Slip URL must originate from authoritative Cloudinary CDN.' };
    }
    return { valid: true, isDataUri: false };
  } catch {
    return { valid: false, code: 'INVALID_SLIP_URL', message: 'Malformed bank slip URL.' };
  }
}

export function normalizeBankReference(rawRef?: string | null): { valid: boolean; normalized: string; message?: string } {
  const cleaned = String(rawRef || '').trim().toUpperCase();
  if (!cleaned || cleaned.length < 2 || cleaned.length > 255) {
    return {
      valid: false,
      normalized: cleaned,
      message: 'Bank payment reference must be between 2 and 255 characters.'
    };
  }
  if (/[\x00-\x1F\x7F]/.test(cleaned)) {
    return {
      valid: false,
      normalized: cleaned,
      message: 'Bank payment reference contains invalid control characters.'
    };
  }
  return { valid: true, normalized: cleaned };
}

export function validateExactPaymentAmount(
  submittedLkr: number | string | undefined | null,
  orderTotalLkr: number | string | undefined | null
): { valid: boolean; submittedCents: number; expectedCents: number; message?: string } {
  const submittedNum = Number(submittedLkr);
  const expectedNum = Number(orderTotalLkr);
  if (!Number.isFinite(submittedNum) || submittedNum <= 0 || !Number.isFinite(expectedNum) || expectedNum <= 0) {
    return {
      valid: false,
      submittedCents: 0,
      expectedCents: Math.round((expectedNum || 0) * 100),
      message: 'Submitted payment amount and order total must be positive LKR amounts.'
    };
  }
  const submittedCents = Math.round(submittedNum * 100);
  const expectedCents = Math.round(expectedNum * 100);
  if (submittedCents !== expectedCents) {
    return {
      valid: false,
      submittedCents,
      expectedCents,
      message: `Amount mismatch: submitted LKR ${(submittedCents / 100).toFixed(2)} does not match exact order total LKR ${(expectedCents / 100).toFixed(2)}.`
    };
  }
  return { valid: true, submittedCents, expectedCents };
}

/**
 * Shared DB Precondition Validator before invoking external Cloudinary storage.
 * Eliminates Express vs Edge worker drift and prevents orphan files in Cloudinary.
 */
export async function verifyBankSlipUploadPreconditions(params: {
  userId: string;
  userEmail?: string;
  userRole: string;
  orderId?: string | null;
  destinationAccountId?: string | null;
  tenantId?: string;
  purpose?: 'bank_slip' | 'media' | 'onboarding_logo' | string;
  contextEnv?: Record<string, any> | null;
}): Promise<{
  ok: boolean;
  statusCode: number;
  code?: string;
  message?: string;
  cloudConfig?: CloudinaryConfig;
  order?: any;
}> {
  if (params.userRole === 'SuperAdmin') {
    return {
      ok: false,
      statusCode: 403,
      code: 'FORBIDDEN_SEPARATION_OF_DUTIES',
      message: 'SuperAdmin cannot perform merchant or customer bank slip operations.'
    };
  }

  if (!params.tenantId || String(params.tenantId).trim() === '') {
    return {
      ok: false,
      statusCode: 403,
      code: 'INVALID_TENANT_CREDENTIALS',
      message: 'A valid merchant tenant identifier is required.'
    };
  }

  const canonicalTenant = resolveCanonicalTenantId(params.tenantId);
  const onboardingResolution = await resolveTenantOnboardingState(canonicalTenant);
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
      message: 'Store setup must be completed before uploading bank payment slips.'
    };
  }

  const cloudCheck = getCloudinaryConfig(params.contextEnv);
  if (!cloudCheck.configured || !cloudCheck.config) {
    return {
      ok: false,
      statusCode: 503,
      code: 'CLOUDINARY_CREDENTIALS_MISSING',
      message: cloudCheck.reason || 'Cloudinary credentials missing.'
    };
  }

  const isMediaUpload = params.purpose === 'media' || params.purpose === 'onboarding_logo';
  if (!isMediaUpload && (!params.orderId || String(params.orderId).trim() === '')) {
    return {
      ok: false,
      statusCode: 400,
      code: 'ORDER_REQUIRED_FOR_BANK_SLIP',
      message: 'Order ID is required for bank deposit slip uploads.'
    };
  }

  let resolvedOrder: any = null;

  if (params.orderId) {
    try {
      if (isUseNeon() && getNeonSql()) {
        const neonSql = getNeonSql();
        const rows = await neonSql`
          SELECT * FROM orders
          WHERE (id = ${params.orderId} OR custom_id = ${params.orderId})
          LIMIT 1;
        `;
        if (rows && rows.length > 0) {
          resolvedOrder = rows[0];
        }
      } else {
        resolvedOrder = await OrderRepository.getOrderById(params.orderId, canonicalTenant);
      }
    } catch {
      return {
        ok: false,
        statusCode: 503,
        code: 'ONBOARDING_STATUS_UNAVAILABLE',
        message: 'Database lookup failed while resolving order tenant context.'
      };
    }

    if (!resolvedOrder) {
      return {
        ok: false,
        statusCode: 404,
        code: 'ORDER_NOT_FOUND',
        message: `Order '${params.orderId}' was not found.`
      };
    }

    const orderTenant = String(resolvedOrder.tenant_id || resolvedOrder.tenantId || '').trim();
    if (!orderTenant) {
      return {
        ok: false,
        statusCode: 403,
        code: 'CROSS_TENANT_FORBIDDEN',
        message: 'Order tenant context is missing or unresolved.'
      };
    }

    if (canonicalTenant !== resolveCanonicalTenantId(orderTenant)) {
      return {
        ok: false,
        statusCode: 403,
        code: 'CROSS_TENANT_FORBIDDEN',
        message: 'Access denied: Order belongs to another merchant tenant.'
      };
    }

    const orderOnboarding = await resolveTenantOnboardingState(orderTenant);
    if (orderOnboarding.unavailable) {
      return {
        ok: false,
        statusCode: 503,
        code: 'ONBOARDING_STATUS_UNAVAILABLE',
        message: orderOnboarding.message
      };
    }
    if (!orderOnboarding.completed) {
      return {
        ok: false,
        statusCode: 403,
        code: 'STORE_SETUP_REQUIRED',
        message: 'Store setup must be completed before uploading bank payment slips.'
      };
    }

    const orderUserId = resolvedOrder.user_id || resolvedOrder.userId;
    const orderEmail = (resolvedOrder.customer_email || resolvedOrder.customerEmail || '').toLowerCase().trim();
    const userEmail = (params.userEmail || '').toLowerCase().trim();
    const isStaff = ['MerchantAdmin', 'StoreManager', 'Finance', 'Staff'].includes(params.userRole);

    if (!isStaff) {
      const ownsById = Boolean(orderUserId && params.userId && orderUserId === params.userId);
      const ownsByEmail = Boolean(userEmail && orderEmail && userEmail === orderEmail);
      if (!ownsById && !ownsByEmail) {
        return {
          ok: false,
          statusCode: 403,
          code: 'ORDER_OWNERSHIP_MISMATCH',
          message: 'You are not authorized to upload a bank slip for this order.'
        };
      }
    }
  }

  if (params.destinationAccountId) {
    const db = getCachedDb() || readDatabase();
    const bankAccounts: any[] = db?.config?.bankAccounts || [];
    if (bankAccounts.length > 0) {
      const targetAcc = bankAccounts.find(
        (acc) =>
          acc.id === params.destinationAccountId ||
          acc.accountNo === params.destinationAccountId
      );
      if (!targetAcc || targetAcc.active === false) {
        return {
          ok: false,
          statusCode: 400,
          code: 'INVALID_DESTINATION_ACCOUNT',
          message: `Destination bank account '${params.destinationAccountId}' is invalid or inactive.`
        };
      }
    }
  }

  return {
    ok: true,
    statusCode: 200,
    cloudConfig: cloudCheck.config,
    order: resolvedOrder
  };
}
