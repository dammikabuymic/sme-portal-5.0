import { useState, useMemo } from 'react';
import { StoreDatabase, Order } from '../types';

export type OrderTab = 
  | 'new_orders'
  | 'approved_orders'
  | 'bank_verified'
  | 'cod_verification'
  | 'cod_payment_verified'
  | 'processing'
  | 'on_delivery'
  | 'delivered'
  | 'returned'
  | 'all';

export const useOrderFiltering = (
  db: StoreDatabase,
  orderQuery: string,
  selectedOrderTab: OrderTab,
  orderPageSize: number = 10
) => {
  const [orderPage, setOrderPage] = useState(1);

  // 1. Calculate Queue Counters (Memoized)
  const queueCounts = useMemo(() => {
    const allOrds = db.orders || [];
    const counts = {
      new_orders: 0,
      approved_orders: 0,
      bank_verified: 0,
      cod_verification: 0,
      cod_payment_verified: 0,
      processing: 0,
      on_delivery: 0,
      delivered: 0,
      returned: 0,
      all: 0,
    };

    allOrds.forEach(o => {
      const fulfillStatus = o.fulfillment_status || 'pending_acceptance';
      const isCancelled = fulfillStatus === 'cancelled' || o.status === 'cancelled' || fulfillStatus === 'returned';
      const isDelivered = fulfillStatus === 'delivered' || o.status === 'delivered';

      counts.all++;

      if (isCancelled) {
        counts.returned++;
      } else if (isDelivered) {
        counts.delivered++;
      } else if (fulfillStatus === 'on_delivery' || fulfillStatus === 'in_transit' || fulfillStatus === 'ready_for_pickup') {
        counts.on_delivery++;
      } else if (fulfillStatus === 'processing') {
        counts.processing++;
      } else if (fulfillStatus === 'approved' || fulfillStatus === 'approved_order' || (fulfillStatus === 'accepted' && o.payment_status !== 'verified')) {
        counts.approved_orders++;
      } else if (o.paymentMethod === 'bank_transfer' && (fulfillStatus === 'payment_verified' || o.payment_status === 'verified')) {
        counts.bank_verified++;
      } else if (o.paymentMethod === 'cod' && (fulfillStatus === 'cod_verified' || fulfillStatus === 'customer_received')) {
        counts.cod_payment_verified++;
      } else if (o.paymentMethod === 'cod' && (fulfillStatus === 'cod')) {
        counts.cod_verification++;
      } else if (fulfillStatus === 'pending_acceptance' || o.status === 'pending') {
        counts.new_orders++;
      } else {
        counts.new_orders++;
      }
    });

    return counts;
  }, [db.orders]);

  // 2. Filtered and Sorted Orders (Memoized)
  const matchedOrders = useMemo(() => {
    let matched = [...(db.orders || [])];

    // Deep Multi-Field Search
    if (orderQuery) {
      const q = orderQuery.trim().toLowerCase();
      if (q.startsWith('#')) {
        const num = q.slice(1);
        matched = matched.filter(o => o.id.toLowerCase().includes(num));
      } else if (q.startsWith('+') || /^\d+$/.test(q) || q.includes('@')) {
        matched = matched.filter(o => 
          o.customerPhone.toLowerCase().includes(q) || 
          o.customerEmail.toLowerCase().includes(q)
        );
      } else {
        matched = matched.filter(o => 
          o.customerName.toLowerCase().includes(q) || 
          o.district.toLowerCase().includes(q) || 
          (o.notes && o.notes.toLowerCase().includes(q)) ||
          (o.couponCode && o.couponCode.toLowerCase().includes(q)) ||
          o.items.some(item => {
            const nameStr = typeof item.name === 'object' ? (item.name.en || '') : (item.name || '');
            return nameStr.toLowerCase().includes(q);
          })
        );
      }
    }

    // Tab Queue filtering based on lifecycle stage
    matched = matched.filter(o => {
      const fulfillStatus = o.fulfillment_status || 'pending_acceptance';
      const isCancelled = fulfillStatus === 'cancelled' || o.status === 'cancelled' || fulfillStatus === 'returned';
      const isDelivered = fulfillStatus === 'delivered' || o.status === 'delivered';

      switch (selectedOrderTab) {
        case 'new_orders':
          return !isCancelled && !isDelivered && (fulfillStatus === 'pending_acceptance' || o.status === 'pending') && fulfillStatus !== 'approved' && fulfillStatus !== 'accepted';
        case 'approved_orders':
          return !isCancelled && !isDelivered && (fulfillStatus === 'approved' || fulfillStatus === 'approved_order' || (fulfillStatus === 'accepted' && o.payment_status !== 'verified'));
        case 'bank_verified':
          return !isCancelled && !isDelivered && o.paymentMethod === 'bank_transfer' && (fulfillStatus === 'payment_verified' || o.payment_status === 'verified');
        case 'cod_verification':
          return !isCancelled && !isDelivered && o.paymentMethod === 'cod' && (fulfillStatus === 'cod');
        case 'cod_payment_verified':
          return !isCancelled && !isDelivered && o.paymentMethod === 'cod' && (fulfillStatus === 'cod_verified' || fulfillStatus === 'customer_received' || o.payment_status === 'verified');
        case 'processing':
          return !isCancelled && !isDelivered && fulfillStatus === 'processing';
        case 'on_delivery':
          return !isCancelled && !isDelivered && (fulfillStatus === 'on_delivery' || fulfillStatus === 'in_transit' || fulfillStatus === 'ready_for_pickup');
        case 'delivered':
          return isDelivered;
        case 'returned':
          return isCancelled;
        case 'all':
          return true;
        default:
          return true;
      }
    });

    // Sort by latest one to oldest one
    return matched.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [db.orders, orderQuery, selectedOrderTab]);

  // 3. Pagination Math
  const totalItems = matchedOrders.length;
  const totalPages = Math.ceil(totalItems / orderPageSize) || 1;
  const currentPage = Math.min(orderPage, totalPages);
  const startIndex = (currentPage - 1) * orderPageSize;
  const visibleOrders = useMemo(() => {
    return matchedOrders.slice(startIndex, startIndex + orderPageSize);
  }, [matchedOrders, startIndex, orderPageSize]);

  return {
    orderPage,
    setOrderPage,
    queueCounts,
    totalItems,
    totalPages,
    currentPage,
    startIndex,
    visibleOrders,
    orderPageSize,
  };
};
