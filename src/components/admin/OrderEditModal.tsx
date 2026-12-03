import React, { useRef } from 'react';
import { X, Edit2 } from 'lucide-react';
import { StoreDatabase, Order } from '../../types';
import { LockedCustomerProfileCard } from './orders/components/editModal/LockedCustomerProfileCard';
import { OrderItemQuantityEditor } from './orders/components/editModal/OrderItemQuantityEditor';
import { FinancialAdjustmentReport } from './orders/components/editModal/FinancialAdjustmentReport';
import { OrderService } from '../../services/orderService';
import { generateAuditLogId, generateNotificationId } from '../../utils/idGenerator';

interface OrderEditModalProps {
  db: StoreDatabase;
  editingOrderDetails: Order;
  setEditingOrderDetails: (order: Order | null) => void;
  onSaveDb: (newDb: StoreDatabase) => void;
  triggerStatus: (text: string, type: 'success' | 'error') => void;
  activeLanguage?: 'en' | 'si' | 'ta';
  t?: (key: string) => string;
}

export function OrderEditModal({
  db,
  editingOrderDetails,
  setEditingOrderDetails,
  onSaveDb,
  triggerStatus,
  activeLanguage = 'en',
  t
}: OrderEditModalProps) {
  const tr = (key: string, fallback: string) => (t ? t(key) || fallback : fallback);

  // Store initial order state for delta calculation
  const initialTotalRef = useRef<number>(editingOrderDetails.total);
  const initialTotal = initialTotalRef.current;

  const getItemName = (item: any) => {
    const matchedProduct = db.products.find(p => p.id === item.productId || p.sku === item.sku);
    if (matchedProduct && typeof matchedProduct.name === 'object') {
      return matchedProduct.name[activeLanguage] || matchedProduct.name.en || matchedProduct.name.si || matchedProduct.name.ta;
    }
    if (typeof item.name === 'object') {
      return item.name[activeLanguage] || item.name.en || item.name.si || item.name.ta;
    }
    return item.name;
  };

  // Recalculate current sum
  const currentItemSum = editingOrderDetails.items.reduce((sum, i) => sum + (i.price * i.quantity), 0);
  const currentCalculatedTotal = currentItemSum + (editingOrderDetails.shippingFee || 0);
  const adjustmentDelta = currentCalculatedTotal - initialTotal;
  const isAdditionalRequired = adjustmentDelta > 0;
  const isExcessRefund = adjustmentDelta < 0;

  // Generate WhatsApp Message
  const getWhatsAppLink = () => {
    const phone = editingOrderDetails.customerPhone || '';
    let clean = phone.replace(/[^0-9]/g, '');
    if (clean.startsWith('0')) {
      clean = '94' + clean.substring(1);
    } else if (!clean.startsWith('94')) {
      clean = '94' + clean;
    }

    const itemsSummary = editingOrderDetails.items
      .map(i => `• ${getItemName(i)}: Qty ${i.quantity} (LKR ${(i.price * i.quantity).toLocaleString()})`)
      .join('\n');

    let deltaMsg = 'No financial change';
    if (isAdditionalRequired) {
      deltaMsg = `ADDITIONAL PAYMENT REQUIRED: LKR ${adjustmentDelta.toLocaleString()}`;
    } else if (isExcessRefund) {
      deltaMsg = `EXCESS PAYMENT REFUND OWED: LKR ${Math.abs(adjustmentDelta).toLocaleString()}`;
    }

    const storeTitle = typeof db.config?.title === 'string'
      ? db.config.title
      : (db.config?.title?.[activeLanguage] || db.config?.title?.en || 'Storefront');

    const text = `*Order Item Quantity Amendment - ${storeTitle}*\n\n` +
      `*Order ID:* #${editingOrderDetails.id}\n` +
      `*Customer Name:* ${editingOrderDetails.customerName}\n\n` +
      `*Original Invoice Total:* LKR ${initialTotal.toLocaleString()}\n` +
      `*Revised Invoice Total:* LKR ${currentCalculatedTotal.toLocaleString()}\n` +
      `*Payment Adjustment Status:* ${deltaMsg}\n\n` +
      `*Updated Items List:*\n${itemsSummary}\n\n` +
      `If additional payment is due, please process settlement or upload bank slip. For refunds, our finance team will process immediately. Thank you!`;

    return `https://wa.me/${clean}?text=${encodeURIComponent(text)}`;
  };

  // Generate Email Notice
  const getEmailMailto = () => {
    const email = editingOrderDetails.customerEmail || '';
    const subject = `Order #${editingOrderDetails.id} Item Quantity Amendment & Payment Adjustment Report`;
    let deltaMsg = 'Invoice total unchanged';
    if (isAdditionalRequired) {
      deltaMsg = `Additional payment required: LKR ${adjustmentDelta.toLocaleString()}`;
    } else if (isExcessRefund) {
      deltaMsg = `Excess payment refund owed: LKR ${Math.abs(adjustmentDelta).toLocaleString()}`;
    }

    const storeTitle = typeof db.config?.title === 'string'
      ? db.config.title
      : (db.config?.title?.[activeLanguage] || db.config?.title?.en || 'Storefront');

    const body = `Dear ${editingOrderDetails.customerName},\n\n` +
      `Your order #${editingOrderDetails.id} item quantities have been amended by store administration.\n\n` +
      `Original Invoice Total: LKR ${initialTotal.toLocaleString()}\n` +
      `Revised Invoice Total: LKR ${currentCalculatedTotal.toLocaleString()}\n` +
      `Financial Status: ${deltaMsg}\n\n` +
      `Please contact our customer support if you have any questions.\n\nBest regards,\n${storeTitle} Operations Team`;

    return `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  };

  // Dispatch Notification directly to User Dashboard
  const pushNotificationToDashboard = () => {
    let deltaText = 'No price change.';
    if (isAdditionalRequired) {
      deltaText = `An additional payment of LKR ${adjustmentDelta.toLocaleString()} is required.`;
    } else if (isExcessRefund) {
      deltaText = `An excess payment refund of LKR ${Math.abs(adjustmentDelta).toLocaleString()} is owed back to you.`;
    }

    const newNotification = {
      id: generateNotificationId(),
      customerEmail: editingOrderDetails.customerEmail,
      title: `Order #${editingOrderDetails.id} Quantity Amendment`,
      message: `Item quantities for Order #${editingOrderDetails.id} were updated by store administration. Revised total is LKR ${currentCalculatedTotal.toLocaleString()}. ${deltaText}`,
      createdAt: new Date().toISOString(),
      read: false
    };

    const updatedNotifications = [newNotification, ...((db as any).notifications || [])];
    const updatedDb = { ...db, notifications: updatedNotifications };

    onSaveDb(updatedDb);
    triggerStatus(`Adjustment notice dispatched directly to ${editingOrderDetails.customerName}'s User Dashboard!`, 'success');
  };

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-3 sm:p-4 font-sans text-left">
      <div className="modal-container bg-white w-full max-w-2xl rounded-2xl shadow-2xl p-4 sm:p-5 flex flex-col max-h-[calc(100dvh-1.5rem)] sm:max-h-[min(90dvh,calc(100dvh-3rem))] overflow-hidden animate-zoom-in" id="order_edit_modal_root">
        
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
          <h4 className="text-base font-bold text-slate-950 flex items-center gap-2">
            <Edit2 className="w-5 h-5 text-emerald-700" /> 
            <span>{tr('edit_qty_override_title', 'Admin Order Quantity Amendment & Adjustment Report')}</span>
          </h4>
          <button
            type="button"
            id="order_edit_close_btn"
            onClick={() => setEditingOrderDetails(null)}
            className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-400 hover:text-slate-800 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-4 flex-grow overflow-y-auto pr-1">
          <LockedCustomerProfileCard
            editingOrderDetails={editingOrderDetails}
            tr={tr}
          />

          <OrderItemQuantityEditor
            editingOrderDetails={editingOrderDetails}
            setEditingOrderDetails={setEditingOrderDetails}
            getItemName={getItemName}
          />

          <FinancialAdjustmentReport
            isAdditionalRequired={isAdditionalRequired}
            isExcessRefund={isExcessRefund}
            initialTotal={initialTotal}
            currentCalculatedTotal={currentCalculatedTotal}
            adjustmentDelta={adjustmentDelta}
            getWhatsAppLink={getWhatsAppLink}
            getEmailMailto={getEmailMailto}
            pushNotificationToDashboard={pushNotificationToDashboard}
          />
        </div>

        {/* Modal Footer */}
        <div className="border-t border-slate-200 pt-3.5 flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3 mt-4">
          <div className="text-left">
            <p className="text-[10px] font-bold text-slate-400 uppercase leading-none">New Recalculated Invoice Total</p>
            <p className="text-lg font-mono font-bold text-emerald-800 mt-1">
              Rs. {currentCalculatedTotal.toLocaleString()}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              id="edit_order_cancel_btn"
              onClick={() => setEditingOrderDetails(null)}
              className="px-4 py-2 border border-slate-200 rounded-xl hover:bg-slate-50 text-slate-600 text-xs font-bold transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              id="edit_order_commit_btn"
              onClick={() => {
                const grandTotal = currentCalculatedTotal;
                
                const finalOrder: Order = {
                  ...editingOrderDetails,
                  total: grandTotal,
                  originalTotal: editingOrderDetails.originalTotal || initialTotal,
                  isQuantityAmended: true,
                  amendmentDelta: adjustmentDelta,
                  fulfillment_status: editingOrderDetails.fulfillment_status === 'pending' || editingOrderDetails.fulfillment_status === 'pending_acceptance' ? 'amended' : editingOrderDetails.fulfillment_status,
                  notes: `${editingOrderDetails.notes || ''} [QTY AMENDMENT: Original LKR ${initialTotal} -> New LKR ${grandTotal}. Delta: LKR ${adjustmentDelta}]`.trim()
                };

                const updatedOrders = db.orders.map(o => o.id === finalOrder.id ? finalOrder : o);
                
                // Authoritative API persistence to PostgreSQL
                OrderService.updateOrder(finalOrder.id, finalOrder).catch(e => {
                  console.warn('[OrderService] Fallback order amendment:', e.message);
                });

                // Also create dashboard notification automatically
                const newNotification = {
                  id: generateNotificationId(),
                  customerEmail: editingOrderDetails.customerEmail,
                  title: `Order #${editingOrderDetails.id} Item Quantity Amended`,
                  message: `Order #${editingOrderDetails.id} item quantities were amended by store admin. Revised total: LKR ${grandTotal.toLocaleString()}. ${isAdditionalRequired ? `Additional due: LKR ${adjustmentDelta.toLocaleString()}` : isExcessRefund ? `Excess refund owed: LKR ${Math.abs(adjustmentDelta).toLocaleString()}` : ''}`,
                  createdAt: new Date().toISOString(),
                  read: false
                };

                const updatedNotifications = [newNotification, ...((db as any).notifications || [])];
                const updatedDb = { ...db, orders: updatedOrders, notifications: updatedNotifications };

                if (!updatedDb.auditLogs) updatedDb.auditLogs = [];
                updatedDb.auditLogs.unshift({
                  id: generateAuditLogId(),
                  user: 'Merchant Admin',
                  action: 'Order Quantities Amended',
                  details: `Directly altered item quantities for Order ${finalOrder.id}. Original: Rs. ${initialTotal} -> New: Rs. ${grandTotal}. Delta: Rs. ${adjustmentDelta}`,
                  timestamp: new Date().toISOString()
                });

                onSaveDb(updatedDb);
                setEditingOrderDetails(null);
                triggerStatus(`Order quantities & payment report saved! Invoice total updated to Rs. ${grandTotal.toLocaleString()}`, 'success');
              }}
              className="bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs px-4 py-2 rounded-xl transition cursor-pointer shadow-xs"
            >
              {tr('save_qty_amendment_btn', 'Save Quantity Amendment & Recalculate')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
