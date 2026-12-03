import { getCachedDb, readDatabase, writeDatabase, isUseNeon, getNeonSql } from '../kernel';
import { isProductionEnvironment } from '../core/environment';
import { ReturnRequest, Order } from '../../types';
import { generateReturnId, resolveCanonicalTenantId } from '../../utils/idGenerator';
import {
  assertStoreOnboardingCompleted,
  createOnboardingError,
  resolveStrictCallerTenant
} from '../middleware/tenantGuard';
export { type UpdateReturnParams, updateReturnRequestService } from './returnsUpdateHelper';

export function createServiceError(status: number, code: string, message: string): Error & { status: number; statusCode: number; code: string } {
  const err = new Error(message) as Error & { status: number; statusCode: number; code: string };
  err.status = status;
  err.statusCode = status;
  err.code = code;
  return err;
}

export interface SubmitReturnParams {
  body: any;
  authUser?: any;
  headerTenant?: string | null;
  queryTenant?: string | null;
}

export async function submitReturnRequestService(params: SubmitReturnParams): Promise<{
  returnRequest: ReturnRequest;
}> {
  const { body, authUser, headerTenant, queryTenant } = params;
  const { orderId, customerEmail, items, reason, customerNotes } = body || {};

  if (!orderId || !customerEmail || !Array.isArray(items) || items.length === 0 || !reason) {
    throw createServiceError(
      400,
      'VALIDATION_FAILED',
      'Order ID, customer email, at least one item, and return reason are required.'
    );
  }

  const normalizedEmail = String(customerEmail).trim().toLowerCase();

  if (authUser?.role === 'SuperAdmin') {
    throw createServiceError(
      403,
      'FORBIDDEN_SEPARATION_OF_DUTIES',
      'SuperAdmin cannot perform merchant return operations.'
    );
  }

  if (authUser && authUser.role === 'Customer') {
    const tokenEmail = (authUser.email || '').toLowerCase().trim();
    if (tokenEmail !== normalizedEmail) {
      throw createServiceError(
        403,
        'FORBIDDEN_OWNERSHIP',
        'Access denied: You can only submit return requests for your own orders.'
      );
    }
  }

  const { tenantId: strictClientTenant, isSuperAdmin } = resolveStrictCallerTenant({
    user: authUser && authUser.role !== 'Customer' ? authUser : undefined,
    headerTenant,
    queryTenant,
    bodyTenant: body?.tenantId
  });

  const isProd = isProductionEnvironment();
  const useNeon = isUseNeon();
  const neonSql = getNeonSql();

  const db = getCachedDb() || readDatabase();
  const ordersList: Order[] = db.orders || [];
  let targetOrder: any = ordersList.find(o => o.id === orderId);

  if (!targetOrder && useNeon && neonSql) {
    try {
      const rows = await neonSql`SELECT * FROM orders WHERE id = ${orderId} LIMIT 1`;
      if (rows && rows.length > 0) {
        const row = rows[0];
        targetOrder = {
          id: row.id,
          customerEmail: row.customer_email || row.customerEmail,
          customerName: row.customer_name || row.customerName,
          fulfillment_status: row.fulfillment_status,
          status: row.status,
          createdAt: row.created_at || row.createdAt,
          tenantId: row.tenant_id || row.tenantId,
          items: typeof row.items === 'string' ? JSON.parse(row.items) : (row.items || [])
        };
      }
    } catch (e: any) {
      if (isProd) {
        throw createServiceError(500, 'DURABLE_READ_FAILED', `Failed to query durable order record: ${e.message}`);
      }
    }
  }

  if (!targetOrder) {
    throw createServiceError(404, 'ORDER_NOT_FOUND', `Order '${orderId}' not found.`);
  }

  const orderRawTenant = targetOrder.tenantId || targetOrder.tenant_id;
  const authoritativeTenantId = resolveCanonicalTenantId(orderRawTenant || strictClientTenant);

  const clientSupplied = headerTenant || queryTenant || body?.tenantId;
  if (!isSuperAdmin && clientSupplied && resolveCanonicalTenantId(clientSupplied) !== authoritativeTenantId) {
    throw createOnboardingError(
      403,
      'CROSS_TENANT_FORBIDDEN',
      'Access denied: Order belongs to a different merchant tenant.'
    );
  }
  if (
    authUser &&
    authUser.role !== 'SuperAdmin' &&
    authUser.role !== 'Customer' &&
    authUser.tenantId &&
    resolveCanonicalTenantId(authUser.tenantId) !== authoritativeTenantId
  ) {
    throw createOnboardingError(
      403,
      'CROSS_TENANT_FORBIDDEN',
      'Access denied: You cannot submit return requests for another merchant tenant.'
    );
  }

  if (!isSuperAdmin) {
    await assertStoreOnboardingCompleted(authoritativeTenantId, 'submitting return requests');
  }

  if ((targetOrder.customerEmail || '').toLowerCase().trim() !== normalizedEmail) {
    throw createServiceError(
      403,
      'UNAUTHORIZED_ORDER_RETURN',
      'This order does not belong to the specified customer email account.'
    );
  }

  const isDelivered = targetOrder.fulfillment_status === 'delivered' || targetOrder.status === 'delivered';
  if (!isDelivered) {
    throw createServiceError(
      400,
      'INELIGIBLE_ORDER_STATUS',
      `Order #${orderId} cannot be returned because it has not yet reached 'delivered' status (current status: ${targetOrder.fulfillment_status || targetOrder.status}).`
    );
  }

  const policy = db.config?.returnPolicy || {
    enabled: true,
    windowDays: 14,
    restockingFeePercentage: 0,
    allowDefective: true,
    allowChangeOfMind: true,
    requireProofImages: false
  };

  if (targetOrder.createdAt) {
    const orderDate = new Date(targetOrder.createdAt).getTime();
    const daysSinceOrder = (Date.now() - orderDate) / (1000 * 60 * 60 * 24);
    if (daysSinceOrder > (policy.windowDays || 14)) {
      throw createServiceError(
        400,
        'RETURN_WINDOW_EXPIRED',
        `The return request window of ${policy.windowDays || 14} days has expired for this order.`
      );
    }
  }

  if (!Array.isArray(db.returnRequests)) {
    db.returnRequests = [];
  }
  const existingActiveReturn = db.returnRequests.find(
    (r: any) => r.orderId === orderId && ['requested', 'under_review', 'approved'].includes(r.status)
  );
  if (existingActiveReturn) {
    throw createServiceError(
      409,
      'DUPLICATE_RETURN_REQUEST',
      `An active return request (${existingActiveReturn.id}) already exists for Order #${orderId} with status '${existingActiveReturn.status}'.`
    );
  }

  if (useNeon && neonSql) {
    try {
      const existingRows = await neonSql`
        SELECT id, status FROM return_requests
        WHERE order_id = ${orderId} AND status IN ('requested', 'under_review', 'approved')
        LIMIT 1
      `;
      if (existingRows && existingRows.length > 0) {
        throw createServiceError(
          409,
          'DUPLICATE_RETURN_REQUEST',
          `An active return request (${existingRows[0].id}) already exists for Order #${orderId} with status '${existingRows[0].status}'.`
        );
      }
    } catch (e: any) {
      if (e?.statusCode === 409) throw e;
    }
  }

  let totalEstimatedRefund = 0;
  const validatedItems: any[] = [];

  for (const requestedItem of items) {
    const orderItem = (targetOrder.items || []).find(
      (oi: any) =>
        oi.productId === requestedItem.productId &&
        (!requestedItem.variantSku ||
          oi.selectedVariantSku === requestedItem.variantSku ||
          oi.variantSku === requestedItem.variantSku)
    );

    if (!orderItem) {
      throw createServiceError(
        400,
        'ITEM_NOT_IN_ORDER',
        `Item '${requestedItem.name || requestedItem.productId}' was not found in Order #${orderId}.`
      );
    }

    const reqQty = Number(requestedItem.quantity) || 1;
    if (reqQty <= 0 || reqQty > orderItem.quantity) {
      throw createServiceError(
        400,
        'INVALID_RETURN_QUANTITY',
        `Invalid return quantity (${reqQty}) for item '${orderItem.name}'. Purchased quantity was ${orderItem.quantity}.`
      );
    }

    const unitPrice = orderItem.unitPrice || orderItem.price || 0;
    const lineRefund = unitPrice * reqQty;
    totalEstimatedRefund += lineRefund;

    validatedItems.push({
      productId: orderItem.productId,
      variantSku: requestedItem.variantSku || orderItem.selectedVariantSku || orderItem.variantSku,
      name: typeof orderItem.name === 'string' ? orderItem.name : (orderItem.name as any)?.en || 'Item',
      quantity: reqQty,
      unitPrice,
      reason: requestedItem.reason || reason
    });
  }

  const isChangeOfMind = String(reason).toLowerCase().includes('mind') || String(reason).toLowerCase().includes('unwanted');
  const restockingFeePercent = isChangeOfMind ? (policy.restockingFeePercentage || 0) : 0;
  const restockingFee = Math.round((totalEstimatedRefund * restockingFeePercent) / 100);
  const finalEstimatedRefund = Math.max(0, totalEstimatedRefund - restockingFee);

  const returnId = generateReturnId();
  const newReturn: ReturnRequest = {
    id: returnId,
    orderId,
    customerEmail: normalizedEmail,
    customerName: targetOrder.customerName,
    items: validatedItems,
    reason,
    customerNotes: customerNotes ? String(customerNotes).trim() : undefined,
    estimatedRefund: finalEstimatedRefund,
    confirmedRefund: 0,
    status: 'requested',
    refundStatus: 'pending',
    isRestocked: false,
    tenantId: authoritativeTenantId,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };

  if (useNeon && neonSql) {
    try {
      await neonSql`
        INSERT INTO return_requests (
          id, order_id, customer_email, customer_name, items, reason, customer_notes,
          estimated_refund, confirmed_refund, status, refund_status, is_restocked,
          tenant_id, created_at, updated_at
        ) VALUES (
          ${newReturn.id}, ${newReturn.orderId}, ${newReturn.customerEmail}, ${newReturn.customerName || null},
          ${JSON.stringify(newReturn.items)}, ${newReturn.reason}, ${newReturn.customerNotes || null},
          ${newReturn.estimatedRefund}, 0, 'requested', 'pending', false,
          ${authoritativeTenantId}, ${newReturn.createdAt}, ${newReturn.updatedAt}
        )
      `;
    } catch (e: any) {
      if (isProd) {
        throw createServiceError(500, 'DURABLE_PERSISTENCE_FAILED', `Durable return request persistence failed: ${e.message}`);
      }
      console.warn('[Returns] Relational insert notice:', e.message);
    }
  }

  db.returnRequests.unshift(newReturn);
  await writeDatabase(db);

  return { returnRequest: newReturn };
}


