import { globalProviderRegistry } from '../providers/registry';
import { transitionPaymentState } from '../providers/stateMachine';
import { getTenantFromDb, resolveTenantOnboardingState } from '../middleware/tenantGuard';
import { getNeonSql, isUseNeon } from '../kernel';
import { 
  CheckoutItemInput, 
  CalculatedCheckoutItem, 
  CheckoutCalculationResult, 
  CreateOrderCheckoutRequest, 
  CreateOrderCheckoutResponse 
} from './checkoutTypes';
import { OrderCalculator } from './orderCalculator';
import { InventoryReservationService } from './inventoryReservationService';
import { OrderRepository } from '../database/repositories/orderRepository';

export * from './checkoutTypes';
export { OrderCalculator } from './orderCalculator';
export { InventoryReservationService } from './inventoryReservationService';

export class CheckoutService {
  /**
   * Recalculates authoritative totals from product catalog data.
   * Client-submitted amounts are NEVER trusted.
   */
  static calculateOrderTotals(
    itemsInput: CheckoutItemInput[],
    destinationDistrict: string,
    couponCode?: string,
    options: { fulfillmentType?: string; disableShipping?: boolean } = {}
  ): CheckoutCalculationResult {
    return OrderCalculator.calculateOrderTotals(itemsInput, destinationDistrict, couponCode, options);
  }

  /**
   * Authoritative price and stock calculation directly from PostgreSQL catalog repository
   */
  static async calculateOrderTotalsAuthoritative(
    itemsInput: CheckoutItemInput[],
    destinationDistrict: string,
    couponCode?: string,
    tenantId: string = 'default-tenant',
    options: { fulfillmentType?: string; disableShipping?: boolean } = {}
  ): Promise<CheckoutCalculationResult> {
    return OrderCalculator.calculateOrderTotalsAuthoritative(itemsInput, destinationDistrict, couponCode, tenantId, options);
  }

  /**
   * Reserves inventory in DB with expiration timestamp (15 minutes TTL) to prevent overselling.
   */
  static async reserveInventory(
    orderId: string,
    tenantId: string,
    items: CalculatedCheckoutItem[]
  ): Promise<{ reserved: boolean; reservationIds: string[] }> {
    return InventoryReservationService.reserveInventory(orderId, tenantId, items);
  }

  /**
   * Commits reserved stock on successful payment (PAID state) and decrements product inventory.
   */
  static async commitInventoryReservation(
    orderId: string,
    options?: { tx?: import('../database/transaction').DbTransactionClient; skipLocalSync?: boolean }
  ): Promise<boolean> {
    return InventoryReservationService.commitInventoryReservation(orderId, options);
  }

  /**
   * Releases reserved stock on payment failure/cancelation/expiry.
   */
  static async releaseInventoryReservation(
    orderId: string,
    reason = 'PAYMENT_FAILED',
    options?: { tx?: import('../database/transaction').DbTransactionClient; skipLocalSync?: boolean }
  ): Promise<boolean> {
    return InventoryReservationService.releaseInventoryReservation(orderId, reason, options);
  }

  /**
   * Orchestrates the complete checkout flow safely.
   */
  static async processCheckout(
    req: CreateOrderCheckoutRequest,
    baseUrl: string
  ): Promise<CreateOrderCheckoutResponse> {
    const provider = globalProviderRegistry.getPaymentProvider(req.providerId);
    if (!provider) {
      return {
        success: false,
        orderId: '',
        calculation: null as any,
        error: `INVALID_PROVIDER: Provider '${req.providerId}' is not registered.`
      };
    }

    // Tenant Entitlement Guard for Online IPGs and Payment Methods
    const tenantId = req.tenantId || 'default-tenant';
    const tenant = await getTenantFromDb(tenantId);
    if (!tenant) {
      return {
        success: false,
        orderId: '',
        calculation: null as any,
        error: `INVALID_TENANT: Tenant '${tenantId}' does not exist or is inactive.`
      };
    }

    // Verify tenant onboarding setup is completed (incomplete or unverified installations cannot accept real customer orders or checkout)
    const onboardingResolution = await resolveTenantOnboardingState(tenantId);
    if (onboardingResolution.unavailable) {
      return {
        success: false,
        orderId: '',
        calculation: null as any,
        error: `ONBOARDING_STATUS_UNAVAILABLE: ${onboardingResolution.message}`
      };
    }
    if (!onboardingResolution.completed) {
      return {
        success: false,
        orderId: '',
        calculation: null as any,
        error: `STORE_SETUP_REQUIRED: Store setup is not yet completed for this installation. Checkout is disabled until setup is finalized.`
      };
    }

    if (tenant.planType === 'free_trial' && new Date() > new Date(tenant.trialEndsAt)) {
      return {
        success: false,
        orderId: '',
        calculation: null as any,
        error: `TRIAL_EXPIRED: Your 30-day free trial has ended. Please upgrade your subscription.`
      };
    }

    const isOnlineIpg = ['payhere', 'webxpay', 'genie', 'koko'].includes(req.providerId.toLowerCase());
    if (isOnlineIpg && !tenant.features.onlineIpga) {
      return {
        success: false,
        orderId: '',
        calculation: null as any,
        error: `FEATURE_LOCKED: Online payment gateway '${req.providerId}' is locked under your current subscription plan. Please upgrade to unlock.`
      };
    }

    const isAllowedPayment = tenant.allowedPaymentMethods.map(m => m.toLowerCase()).includes(req.providerId.toLowerCase());
    if (!isAllowedPayment) {
      return {
        success: false,
        orderId: '',
        calculation: null as any,
        error: `FEATURE_LOCKED: Payment method '${req.providerId}' is not permitted under your current subscription plan (${tenant.planType}). Please upgrade to unlock.`
      };
    }

    // 1. Authoritative Total Calculation (authoritative database state)
    const calculation = await this.calculateOrderTotalsAuthoritative(
      req.items,
      req.destinationDistrict,
      req.couponCode,
      tenantId,
      { fulfillmentType: req.fulfillmentType }
    );
    const orderId = req.orderId || calculation.orderId;
    calculation.orderId = orderId;
    calculation.tenantId = tenantId;

    // 2. Inventory Reservation
    await this.reserveInventory(orderId, calculation.tenantId, calculation.items);

    // 3. Persist Order Authoritatively in PostgreSQL with calculated totals
    await OrderRepository.createOrder({
      id: orderId,
      customerName: req.customerName,
      customerEmail: req.customerEmail,
      customerPhone: req.customerPhone,
      items: calculation.items.map(i => ({
        id: i.productId,
        name: i.title,
        price: i.unitPriceLkr,
        quantity: i.quantity,
        total: i.lineTotalLkr
      })),
      total: calculation.totalAmountLkr,
      status: 'pending',
      shippingAddress: req.shippingAddress,
      district: req.destinationDistrict,
      shippingFee: calculation.shippingFeeLkr,
      couponCode: req.couponCode,
      paymentMethod: req.providerId,
      payment_status: 'pending',
      fulfillment_status: 'pending_acceptance',
      tenantId: calculation.tenantId
    }, calculation.tenantId);

    // 4. Payment State Initialization
    await transitionPaymentState({
      paymentId: `PAY-${orderId}`,
      orderId,
      tenantId: calculation.tenantId,
      currentState: 'UNKNOWN',
      requestedState: 'CREATED',
      providerId: provider.id,
      reason: 'Order created'
    });

    // 5. Payment Provider Adapter Initialization with Transactional Rollback Protection
    const itemsSummary = calculation.items.map(i => `${i.quantity}x ${i.title}`).join(', ');
    let paymentInitResult;
    try {
      paymentInitResult = await provider.initializePayment({
        orderId,
        amount: calculation.totalAmountLkr,
        currency: calculation.currency,
        customerName: req.customerName,
        customerEmail: req.customerEmail,
        customerPhone: req.customerPhone,
        itemsDescription: itemsSummary,
        returnUrl: `${baseUrl}/checkout/success?order_id=${orderId}`,
        cancelUrl: `${baseUrl}/checkout/cancel?order_id=${orderId}`,
        notifyUrl: `${baseUrl}/api/v1/webhooks/${provider.id}`
      });
    } catch (paymentErr: any) {
      await this.releaseInventoryReservation(orderId, 'PAYMENT_INITIALIZATION_EXCEPTION');
      await transitionPaymentState({
        paymentId: `PAY-${orderId}`,
        orderId,
        tenantId: calculation.tenantId,
        currentState: 'CREATED',
        requestedState: 'FAILED',
        providerId: provider.id,
        reason: paymentErr.message || 'Payment initialization exception'
      });
      try {
        await OrderRepository.updateOrderStatus(orderId, 'cancelled', 'cancelled', calculation.tenantId, 'Payment initialization exception', 'failed');
      } catch {}
      throw paymentErr;
    }

    if (!paymentInitResult.success) {
      await this.releaseInventoryReservation(orderId, 'PAYMENT_INITIALIZATION_FAILED');
      await transitionPaymentState({
        paymentId: `PAY-${orderId}`,
        orderId,
        tenantId: calculation.tenantId,
        currentState: 'CREATED',
        requestedState: 'FAILED',
        providerId: provider.id,
        reason: paymentInitResult.error || 'Payment initialization failed'
      });
      try {
        await OrderRepository.updateOrderStatus(orderId, 'cancelled', 'cancelled', calculation.tenantId, 'Payment initialization failed', 'failed');
      } catch {}
      return {
        success: false,
        orderId,
        calculation,
        error: paymentInitResult.error || 'Payment initialization failed',
        paymentInitialization: paymentInitResult
      };
    }

    await transitionPaymentState({
      paymentId: paymentInitResult.paymentId || `PAY-${orderId}`,
      orderId,
      tenantId: calculation.tenantId,
      currentState: 'CREATED',
      requestedState: 'PENDING',
      providerId: provider.id,
      reason: 'Payment redirected to gateway'
    });

    return {
      success: true,
      orderId,
      calculation,
      paymentInitialization: paymentInitResult
    };
  }
}
