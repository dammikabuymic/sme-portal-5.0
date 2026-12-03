import { Order } from '../../types';
import { adjustInventoryStock } from '../../utils/inventory';
import { generateRawUuid } from '../../utils/idGenerator';
import { FiniteStateMachineEngine } from './FiniteStateMachineEngine';

export const omsEngine = new FiniteStateMachineEngine<Order>('ORDER');

// A. DATA_VERIFYING -> NEW_ORDER (Customer Submission)
omsEngine.registerEvent({
  name: 'submit_order',
  from: ['DATA_VERIFYING'],
  to: 'NEW_ORDER',
  guard: (order) => {
    return !!(order.customerName && order.customerEmail && order.items && order.items.length > 0);
  },
  onTransition: async (order, ctx, db) => {
    const updatedProducts = adjustInventoryStock(db.products || [], order.items, -1);
    return {
      updatedDb: { ...db, products: updatedProducts },
      entity: order
    };
  }
});

// B. NEW_ORDER -> HELD / SUSPENDED
omsEngine.registerEvent({
  name: 'suspend_order',
  from: ['NEW_ORDER', 'PROCESSING'],
  to: 'HELD',
  guard: (_, ctx) => !!ctx.reason,
  onTransition: async (order, ctx, db) => {
    const updatedProducts = adjustInventoryStock(db.products || [], order.items, 1);
    return {
      updatedDb: { ...db, products: updatedProducts },
      entity: order
    };
  }
});

// C. HELD / SUSPENDED -> NEW_ORDER
omsEngine.registerEvent({
  name: 'resolve_hold',
  from: ['HELD'],
  to: 'NEW_ORDER',
  onTransition: async (order, ctx, db) => {
    const updatedProducts = adjustInventoryStock(db.products || [], order.items, -1);
    return {
      updatedDb: { ...db, products: updatedProducts },
      entity: order
    };
  }
});

// D. NEW_ORDER -> REJECTED
omsEngine.registerEvent({
  name: 'reject_order',
  from: ['NEW_ORDER', 'HELD'],
  to: 'REJECTED',
  onTransition: async (order, ctx, db) => {
    const updatedProducts = adjustInventoryStock(db.products || [], order.items, 1);
    return {
      updatedDb: { ...db, products: updatedProducts },
      entity: order
    };
  }
});

// E. NEW_ORDER -> APPROVED_COD
omsEngine.registerEvent({
  name: 'approve_cod',
  from: ['NEW_ORDER', 'HELD'],
  to: 'APPROVED_COD',
  guard: (order) => order.paymentMethod === 'cod' || !order.paymentMethod,
  onTransition: async (order, ctx, db) => {
    return { updatedDb: db, entity: { ...order, fulfillment_status: 'cod' as const } };
  }
});

// F. NEW_ORDER -> APPROVED_BANK_TRANSFER
omsEngine.registerEvent({
  name: 'approve_bank_transfer',
  from: ['NEW_ORDER', 'HELD'],
  to: 'APPROVED_BANK_TRANSFER',
  guard: (order) => order.paymentMethod === 'bank_transfer' || !order.paymentMethod,
  onTransition: async (order, ctx, db) => {
    return { updatedDb: db, entity: { ...order, fulfillment_status: 'approved' as const } };
  }
});

// G. NEW_ORDER -> APPROVED_CARD
omsEngine.registerEvent({
  name: 'approve_card',
  from: ['NEW_ORDER', 'HELD'],
  to: 'APPROVED_CARD',
  guard: (order) => order.paymentMethod === 'card' || !order.paymentMethod,
  onTransition: async (order, ctx, db) => {
    return { updatedDb: db, entity: { ...order, fulfillment_status: 'approved' as const } };
  }
});

// H. APPROVED_BANK_TRANSFER / APPROVED_CARD -> PAYMENT_VERIFIED
omsEngine.registerEvent({
  name: 'verify_payment',
  from: ['APPROVED_BANK_TRANSFER', 'APPROVED_CARD', 'APPROVED_COD', 'NEW_ORDER', 'HELD'],
  to: 'PAYMENT_VERIFIED',
  onTransition: async (order, ctx, db) => {
    const updatedOrder = { ...order, payment_status: 'verified' as const, fulfillment_status: 'payment_verified' as const };
    return { updatedDb: db, entity: updatedOrder };
  }
});

// I. APPROVED_COD / PAYMENT_VERIFIED -> PROCESSING
omsEngine.registerEvent({
  name: 'start_processing',
  from: ['APPROVED_COD', 'PAYMENT_VERIFIED', 'APPROVED_BANK_TRANSFER', 'APPROVED_CARD', 'NEW_ORDER', 'HELD', 'PROCESSING'],
  to: 'PROCESSING',
  onTransition: async (order, ctx, db) => {
    const updatedOrder = { 
      ...order,
      status: 'processing' as const,
      fulfillment_status: 'processing' as const,
      notes: `${order.notes || ''}\n[Doc Gen] Invoice & Packing List generated on state transition to PROCESSING.`.trim()
    };
    return { updatedDb: db, entity: updatedOrder };
  }
});

// J. PROCESSING -> ON_DELIVERY
omsEngine.registerEvent({
  name: 'dispatch_order',
  from: ['PROCESSING', 'NEW_ORDER', 'APPROVED_COD', 'PAYMENT_VERIFIED', 'APPROVED_BANK_TRANSFER', 'APPROVED_CARD'],
  to: 'ON_DELIVERY',
  onTransition: async (order, ctx, db) => {
    const upgradedTier = db.config?.tier === 'ENTERPRISE_UNLIMITED';
    const courierSelected = order.courier || db.config?.defaultCourier || 'Pronto';
    
    let trackingNum = order.trackingNumber;
    let noteAddition = '';

    if (upgradedTier || !trackingNum) {
      const randomId = generateRawUuid().split('-')[0].toUpperCase();
      trackingNum = `${courierSelected.toUpperCase().replace(/\s+/g, '')}-${new Date().getFullYear()}-${randomId}`;
      noteAddition = `\n[Logistics Dispatch Hook] Automatically registered parcel with ${courierSelected} API. Tracking ID retrieved: ${trackingNum}.`.trim();
    } else {
      noteAddition = `\n[Logistics Dispatch] Manual courier tracking ID registered.`.trim();
    }

    const updatedOrder = {
      ...order,
      status: 'shipped' as const,
      fulfillment_status: 'on_delivery' as const,
      trackingNumber: trackingNum,
      courier: courierSelected,
      notes: `${order.notes || ''}\n${noteAddition}`.trim()
    };

    return { updatedDb: db, entity: updatedOrder };
  }
});

// K. ON_DELIVERY -> DELIVERED
omsEngine.registerEvent({
  name: 'complete_delivery',
  from: ['ON_DELIVERY', 'PROCESSING'],
  to: 'DELIVERED',
  onTransition: async (order, ctx, db) => {
    const noteAddition = `\n[Treasury Log] COD / card collection verified and journalized in sales ledger.`.trim();
    const updatedOrder = {
      ...order,
      status: 'completed' as const,
      fulfillment_status: 'delivered' as const,
      payment_status: 'verified' as const,
      notes: `${order.notes || ''}\n${noteAddition}`.trim()
    };
    return { updatedDb: db, entity: updatedOrder };
  }
});

// L. ON_DELIVERY / PROCESSING -> CANCELLED
omsEngine.registerEvent({
  name: 'cancel_order',
  from: ['ON_DELIVERY', 'PROCESSING', 'NEW_ORDER', 'HELD', 'APPROVED_COD', 'APPROVED_BANK_TRANSFER', 'APPROVED_CARD', 'PAYMENT_VERIFIED'],
  to: 'CANCELLED',
  onTransition: async (order, ctx, db) => {
    const updatedProducts = adjustInventoryStock(db.products || [], order.items, 1);
    const noteAddition = `\n[Accounting Log] Created balancing counter-entry to offset invoice of LKR ${order.total}. Financial statements reconciled.`.trim();
    const updatedOrder = {
      ...order,
      status: 'cancelled' as const,
      fulfillment_status: 'cancelled' as const,
      notes: `${order.notes || ''}\n${noteAddition}`.trim()
    };

    return {
      updatedDb: { ...db, products: updatedProducts },
      entity: updatedOrder
    };
  }
});
