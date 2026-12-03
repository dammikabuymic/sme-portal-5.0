import { getCachedDb, readDatabase, writeDatabase, isUseNeon, getNeonSql } from '../kernel';
import { isProductionEnvironment } from '../core/environment';
import { ReturnRequest, Product } from '../../types';
import { resolveCanonicalTenantId } from '../../utils/idGenerator';
import { assertStoreOnboardingCompleted, createOnboardingError } from '../middleware/tenantGuard';
import { createServiceError } from './returnsService';

export interface UpdateReturnParams {
  id: string;
  body: any;
  callerUser?: any;
  callerTenant?: string | null;
}

export async function updateReturnRequestService(params: UpdateReturnParams): Promise<{
  returnRequest: ReturnRequest;
}> {
  const { id, body, callerUser, callerTenant } = params;
  if (callerUser?.role === 'SuperAdmin') {
    throw createServiceError(
      403,
      'FORBIDDEN_SEPARATION_OF_DUTIES',
      'SuperAdmin cannot perform merchant return operations.'
    );
  }
  const { status, adminNotes, rejectionReason, confirmedRefund, restockInventory, refundMethod } = body || {};
  const validTransitions = ['requested', 'under_review', 'approved', 'rejected', 'goods_received', 'refund_completed'];

  if (status && !validTransitions.includes(status)) {
    throw createServiceError(
      400,
      'INVALID_STATUS_TRANSITION',
      `Invalid return status '${status}'. Must be one of: ${validTransitions.join(', ')}`
    );
  }

  if (status === 'rejected' && !rejectionReason && !body?.notes) {
    throw createServiceError(
      400,
      'REJECTION_REASON_REQUIRED',
      'A rejection reason is required when rejecting a return request.'
    );
  }

  const isProd = isProductionEnvironment();
  const useNeon = isUseNeon();
  const neonSql = getNeonSql();

  if (isProd && (!useNeon || !neonSql)) {
    throw createServiceError(
      503,
      'DATABASE_UNAVAILABLE',
      'Authoritative database connection is unavailable in production.'
    );
  }

  let existingRecord: any = null;
  if (useNeon && neonSql) {
    try {
      const rows = await neonSql`SELECT * FROM return_requests WHERE id = ${id} LIMIT 1`;
      if (rows && rows.length > 0) {
        existingRecord = rows[0];
      }
    } catch (e: any) {
      if (isProd) {
        throw createServiceError(500, 'DURABLE_READ_FAILED', `Failed to query durable return record: ${e.message}`);
      }
    }
  }

  const db = getCachedDb() || readDatabase();
  if (!Array.isArray(db.returnRequests)) db.returnRequests = [];
  let itemIndex = db.returnRequests.findIndex((r: any) => r.id === id);

  if (itemIndex === -1 && !existingRecord) {
    throw createServiceError(404, 'RETURN_NOT_FOUND', `Return request '${id}' not found.`);
  }

  const memoryRecord = itemIndex !== -1 ? db.returnRequests[itemIndex] : null;
  const rawRecordTenant = existingRecord?.tenant_id || memoryRecord?.tenantId;
  const authoritativeRecordTenant = resolveCanonicalTenantId(rawRecordTenant || callerTenant || callerUser?.tenantId || '');

  const isSuperAdmin = callerUser?.role === 'SuperAdmin';
  if (!isSuperAdmin) {
    const resolvedCallerTenant = callerUser?.tenantId || callerTenant;
    if (!resolvedCallerTenant) {
      throw createOnboardingError(
        403,
        'STORE_SETUP_REQUIRED',
        'STORE_SETUP_REQUIRED: Store setup must be completed before updating return requests.'
      );
    }
    if (rawRecordTenant && resolveCanonicalTenantId(resolvedCallerTenant) !== authoritativeRecordTenant) {
      throw createOnboardingError(
        403,
        'CROSS_TENANT_FORBIDDEN',
        'Access denied: Return request belongs to a different merchant tenant.'
      );
    }
    await assertStoreOnboardingCompleted(authoritativeRecordTenant, 'updating return requests and restocking inventory');
  }

  if (itemIndex === -1 && existingRecord) {
    const hydrated: ReturnRequest = {
      id: existingRecord.id,
      orderId: existingRecord.order_id,
      customerEmail: existingRecord.customer_email,
      customerName: existingRecord.customer_name,
      items: typeof existingRecord.items === 'string' ? JSON.parse(existingRecord.items) : (existingRecord.items || []),
      reason: existingRecord.reason,
      customerNotes: existingRecord.customer_notes,
      adminNotes: existingRecord.admin_notes,
      rejectionReason: existingRecord.rejection_reason,
      estimatedRefund: Number(existingRecord.estimated_refund) || 0,
      confirmedRefund: Number(existingRecord.confirmed_refund) || 0,
      status: existingRecord.status,
      refundStatus: existingRecord.refund_status,
      isRestocked: Boolean(existingRecord.is_restocked),
      tenantId: authoritativeRecordTenant,
      createdAt: existingRecord.created_at,
      updatedAt: existingRecord.updated_at
    };
    db.returnRequests.push(hydrated);
    itemIndex = db.returnRequests.length - 1;
  }

  const returnReq = db.returnRequests[itemIndex];
  const updatedAt = new Date().toISOString();

  if (status) returnReq.status = status;
  if (adminNotes !== undefined) returnReq.adminNotes = adminNotes;
  if (rejectionReason !== undefined) returnReq.rejectionReason = rejectionReason;

  if (restockInventory && !returnReq.isRestocked) {
    for (const item of returnReq.items) {
      const prod = (db.products || []).find((p: Product) => p.id === item.productId);
      if (prod) {
        if (item.variantSku && Array.isArray(prod.variants)) {
          const variant = prod.variants.find((v: any) => v.sku === item.variantSku);
          if (variant) {
            variant.stock = (variant.stock || 0) + item.quantity;
          }
        }
        prod.stock = (prod.stock || 0) + item.quantity;
      }
    }
    returnReq.isRestocked = true;
  }

  if (status === 'refund_completed') {
    const finalRefundAmount = confirmedRefund !== undefined ? Number(confirmedRefund) : returnReq.estimatedRefund;
    returnReq.confirmedRefund = finalRefundAmount;
    returnReq.refundStatus = 'manual_refund_recorded';
    returnReq.adminNotes = `${returnReq.adminNotes ? returnReq.adminNotes + ' | ' : ''}Confirmed Refund LKR ${finalRefundAmount.toLocaleString()} recorded via ${refundMethod || 'Store Credit/Manual Bank Transfer'}.`;
  }

  returnReq.updatedAt = updatedAt;

  if (useNeon && neonSql) {
    try {
      await neonSql`
        UPDATE return_requests
        SET status = ${returnReq.status},
            admin_notes = ${returnReq.adminNotes || null},
            rejection_reason = ${returnReq.rejectionReason || null},
            confirmed_refund = ${returnReq.confirmedRefund || 0},
            refund_status = ${returnReq.refundStatus},
            is_restocked = ${returnReq.isRestocked || false},
            updated_at = ${updatedAt}
        WHERE id = ${id}
      `;
    } catch (e: any) {
      if (isProd) {
        throw createServiceError(500, 'DURABLE_UPDATE_FAILED', `Failed to update durable return record: ${e.message}`);
      }
      console.warn('[Returns] Relational update notice:', e.message);
    }
  }

  await writeDatabase(db);

  return { returnRequest: returnReq };
}
