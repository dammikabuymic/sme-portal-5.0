import React, { useState } from 'react';
import { StoreDatabase, Order, Customer } from '../../../types';
import { omsEngine } from '../../../lib/stateEngine';
import { OrderService } from '../../../services/orderService';
import { generateAuditLogId, generateCustomerId } from '../../../utils/idGenerator';

export function useOrdersTabActions(
  db: StoreDatabase,
  onSaveDb: (newDb: StoreDatabase) => void,
  triggerStatus: (text: string, type: 'success' | 'error') => void,
  riskBlacklist: { phones: string[]; emails: string[] },
  setSelectedCustomerRef: React.Dispatch<React.SetStateAction<Customer | null>>
) {
  const [selectedOrders, setSelectedOrders] = useState<Record<string, boolean>>({});
  const [isBatchDispatching, setIsBatchDispatching] = useState(false);
  const [expandedOrders, setExpandedOrders] = useState<Record<string, boolean>>({});
  const [editingOrderDetails, setEditingOrderDetails] = useState<Order | null>(null);

  const handleStatusTransition = async (
    order: Order,
    nextFulfillmentStatus: Order['fulfillment_status'],
    nextStatus: Order['status'],
    logNote: string
  ) => {
    try {
      const mapState = (fulfillStatus: string): string => {
        if (fulfillStatus === 'cancelled') return 'CANCELLED';
        if (fulfillStatus === 'delivered') return 'DELIVERED';
        if (fulfillStatus === 'on_delivery') return 'ON_DELIVERY';
        if (fulfillStatus === 'processing' || fulfillStatus === 'accepted') return 'PROCESSING';
        if (fulfillStatus === 'hold') return 'HELD';
        if (fulfillStatus === 'payment_verified') return 'PAYMENT_VERIFIED';
        if (fulfillStatus === 'cod' || fulfillStatus === 'approved_cod') return 'APPROVED_COD';
        if (fulfillStatus === 'approved_bank_transfer') return 'APPROVED_BANK_TRANSFER';
        if (fulfillStatus === 'approved_card') return 'APPROVED_CARD';
        if (fulfillStatus === 'pending_acceptance') return 'NEW_ORDER';
        return 'NEW_ORDER';
      };

      const currentState = mapState(order.fulfillment_status || 'pending_acceptance');

      let eventName = 'start_processing';
      if (nextFulfillmentStatus === 'cancelled') {
        eventName = 'cancel_order';
      } else if (nextFulfillmentStatus === 'hold') {
        eventName = 'suspend_order';
      } else if (nextFulfillmentStatus === 'pending_acceptance') {
        eventName = 'resolve_hold';
      } else if (nextFulfillmentStatus === 'payment_verified') {
        eventName = 'verify_payment';
      } else if (nextFulfillmentStatus === 'processing' || nextFulfillmentStatus === 'accepted') {
        eventName = 'start_processing';
      } else if (nextFulfillmentStatus === 'on_delivery') {
        eventName = 'dispatch_order';
      } else if (nextFulfillmentStatus === 'delivered') {
        eventName = 'complete_delivery';
      } else if (nextFulfillmentStatus === 'cod' || nextFulfillmentStatus === 'approved') {
        if (order.paymentMethod === 'cod') {
          eventName = 'approve_cod';
        } else if (order.paymentMethod === 'bank_transfer') {
          eventName = 'approve_bank_transfer';
        } else {
          eventName = 'approve_card';
        }
      }

      const result = await omsEngine.transition(
        order.id,
        eventName,
        currentState,
        db,
        {
          userId: 'admin-console',
          userRole: 'admin',
          ipAddress: '127.0.0.1',
          reason: logNote
        }
      );

      const historyEntry = {
        status: nextStatus,
        fulfillment_status: nextFulfillmentStatus,
        timestamp: new Date().toISOString(),
        note: logNote
      };
      
      // Authoritative API persistence to PostgreSQL
      OrderService.updateOrderStatus(order.id, nextStatus, nextFulfillmentStatus, logNote).catch(e => {
        console.warn('[OrderService] Fallback order status update:', e.message);
      });

      const updatedOrders = result.updatedDb.orders.map(o => {
        if (o.id === order.id) {
          return {
            ...o,
            statusHistory: [...(o.statusHistory || []), historyEntry]
          } as Order;
        }
        return o;
      });

      onSaveDb({
        ...result.updatedDb,
        orders: updatedOrders
      });

      triggerStatus(`Order ${order.id} status updated via FSM Engine: ${logNote}`, 'success');
    } catch (err: any) {
      console.error('[FSM Interceptor error]:', err);
      let errMsg = err.message || 'State transition denied.';
      try {
        const parsed = JSON.parse(err.message);
        if (parsed.failureReason) {
          errMsg = parsed.failureReason;
        }
      } catch (e) {}
      triggerStatus(errMsg, 'error');
    }
  };

  const handleBatchStatusUpdate = (newFulfillStatus: 'accepted' | 'ready_for_pickup' | 'cancelled') => {
    const selectedIds = Object.keys(selectedOrders).filter(id => selectedOrders[id]);
    if (selectedIds.length === 0) return;

    if (newFulfillStatus === 'cancelled' && !confirm(`Are you sure you want to cancel the ${selectedIds.length} selected orders?`)) {
      return;
    }

    selectedIds.forEach(id => {
      const nextSt = newFulfillStatus === 'cancelled' ? 'cancelled' : newFulfillStatus === 'accepted' ? 'processing' : 'processing';
      OrderService.updateOrderStatus(id, nextSt, newFulfillStatus, `Batch updated to ${newFulfillStatus}`).catch(e => {
        console.warn('[OrderService] Batch update error:', e.message);
      });
    });

    const updatedOrders = db.orders.map(o => {
      if (selectedIds.includes(o.id)) {
        const payload: Partial<Order> = {
          fulfillment_status: newFulfillStatus
        };
        if (newFulfillStatus === 'cancelled') {
          payload.status = 'cancelled';
        } else if (newFulfillStatus === 'accepted') {
          payload.status = 'processing';
        }
        return { ...o, ...payload } as Order;
      }
      return o;
    });

    const updatedDb = { ...db, orders: updatedOrders };
    if (!updatedDb.auditLogs) updatedDb.auditLogs = [];
    updatedDb.auditLogs.unshift({
      id: generateAuditLogId(),
      user: 'Admin Ceylon',
      action: 'Batch Order Status Update',
      details: `Batch updated ${selectedIds.length} orders to fulfillment status "${newFulfillStatus}". Orders: ${selectedIds.join(', ')}`,
      timestamp: new Date().toISOString()
    });

    onSaveDb(updatedDb);
    setSelectedOrders({});
    triggerStatus(`Batch updated ${selectedIds.length} orders successfully!`, 'success');
  };

  const handleExportCSV = (selectedIds: string[]) => {
    const selectedList = db.orders.filter(o => selectedIds.includes(o.id));
    if (selectedList.length === 0) return;
    
    const headers = ['Order ID', 'Customer Name', 'Phone', 'Email', 'District', 'Shipping Address', 'Payment Method', 'Payment Status', 'Fulfillment Status', 'Total (Rs.)', 'Courier', 'Tracking Number', 'Created At'];
    const rows = selectedList.map(o => [
      o.id,
      o.customerName,
      o.customerPhone,
      o.customerEmail,
      o.district,
      `"${o.shippingAddress.replace(/"/g, '""')}"`,
      o.paymentMethod,
      o.payment_status || 'pending',
      o.fulfillment_status || 'pending_acceptance',
      o.total,
      o.courier || 'None',
      o.trackingNumber || 'None',
      o.createdAt
    ]);
    
    const csvContent = [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `ceylon_organics_orders_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    triggerStatus(`Exported ${selectedList.length} orders to CSV successfully!`, 'success');
  };

  const analyzeCustomerRef = (phone: string, name: string, email: string) => {
    const matchedCust = db.customers.find(c => c.phone === phone || c.email === email) || {
      id: generateCustomerId(),
      name,
      email,
      phone,
      createdAt: new Date().toISOString()
    };

    const oHistory = (db.orders || []).filter(o => o.customerPhone === phone || o.customerEmail === email);
    const successes = oHistory.filter(o => o.status === 'delivered');
    const cancels = oHistory.filter(o => o.status === 'cancelled');
    
    const ltv = successes.reduce((sum, o) => sum + o.total, 0);
    const cancelRate = oHistory.length > 0 ? (cancels.length / oHistory.length) * 100 : 0;
    
    const blacklisted = riskBlacklist.phones.includes(phone) || riskBlacklist.emails.includes(email);
    let riskScore = 0;
    if (blacklisted) riskScore += 90;
    if (cancelRate > 40) riskScore += 30;
    if (oHistory.length === 0) riskScore += 10;

    setSelectedCustomerRef({
      ...matchedCust,
      ltv,
      totalOrders: oHistory.length,
      cancellationRate: cancelRate,
      riskScore: Math.min(riskScore, 100),
      isBlacklisted: blacklisted
    } as any);
  };

  return {
    selectedOrders,
    setSelectedOrders,
    isBatchDispatching,
    setIsBatchDispatching,
    expandedOrders,
    setExpandedOrders,
    editingOrderDetails,
    setEditingOrderDetails,
    handleStatusTransition,
    handleBatchStatusUpdate,
    handleExportCSV,
    analyzeCustomerRef
  };
}
