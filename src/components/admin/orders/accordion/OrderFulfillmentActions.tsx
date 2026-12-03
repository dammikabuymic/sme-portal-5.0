import React from 'react';
import { StoreDatabase, Order } from '../../../../types';
import { adjustInventoryStock } from '../../../../utils/inventory';
import { getBusinessName } from '../../../../utils/orderUtils';
import { generateAuditLogId, generateNotificationId } from '../../../../utils/idGenerator';
import { isRiskProfilingEnabled } from '../../../../utils/adminViewMode';

interface OrderFulfillmentActionsProps {
  db: StoreDatabase;
  o: Order;
  activeLanguage: 'en' | 'si' | 'ta';
  t: (key: string) => string;
  riskBlacklist: { phones: string[]; emails: string[]; };
  setRiskBlacklist: React.Dispatch<React.SetStateAction<{ phones: string[]; emails: string[]; }>>;
  onSaveDb: (newDb: StoreDatabase) => void;
  triggerStatus: (text: string, type: 'success' | 'error') => void;
  setEditingOrderDetails: (o: Order | null) => void;
  setPreviewDoc: (doc: { order: Order; type: 'invoice' | 'packing_list' | 'delivery_note' } | null) => void;
  handleStatusTransition: (
    order: Order,
    nextFulfillmentStatus: Order['fulfillment_status'],
    nextStatus: Order['status'],
    logNote: string
  ) => Promise<void>;
}

export const OrderFulfillmentActions: React.FC<OrderFulfillmentActionsProps> = ({
  db,
  o,
  activeLanguage,
  t,
  riskBlacklist,
  setRiskBlacklist,
  onSaveDb,
  triggerStatus,
  setEditingOrderDetails,
  setPreviewDoc,
  handleStatusTransition
}) => {
  const fulfillStatus = o.fulfillment_status || 'pending_acceptance';
  const payStatus = o.payment_status || (o.paymentMethod === 'bank_transfer' ? 'pending' : 'verified');
  const riskProfilingAllowed = isRiskProfilingEnabled(db.config);

  return (
    <div className="pt-2 border-t border-slate-100/70 space-y-3 font-sans text-xs">
      <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200/50">
        <div className="space-y-1">
          <p className="font-bold text-slate-800">{t('fulfillment_workflow_actions') || 'Fulfillment Workflow Actions'}</p>
          <p className="text-[10px] text-slate-500">Guide this order to the next milestone in the order management lifecycle.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {/* 1. New Orders Queue Actions */}
          {(fulfillStatus === 'pending_acceptance' || fulfillStatus === 'pending') && (
            <>
              <button
                type="button"
                onClick={() => {
                  handleStatusTransition(o, 'approved', 'approved', 'Order reviewed and approved by Admin. Moved to Approved Orders queue.');
                }}
                className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-3.5 py-1.5 rounded-lg transition cursor-pointer text-xs flex items-center gap-1 shadow-xs"
              >
                ✅ {t('approve_order_btn') || 'Approve Order'}
              </button>
              <button
                type="button"
                onClick={() => {
                  handleStatusTransition(o, 'hold', 'pending', 'Order marked as HOLD by admin.');
                }}
                className="bg-amber-600 hover:bg-amber-700 text-white font-bold px-3.5 py-1.5 rounded-lg transition cursor-pointer text-xs flex items-center gap-1"
              >
                ⏸️ {t('hold_order_btn') || 'Hold Order'}
              </button>
            </>
          )}

          {/* 2. Approved Orders Queue Actions */}
          {(fulfillStatus === 'approved' || fulfillStatus === 'approved_order') && (
            <>
              {o.paymentMethod === 'bank_transfer' && (
                <button
                  type="button"
                  onClick={() => {
                    handleStatusTransition(o, 'payment_verified', 'processing', 'Bank transfer payment verified and approved.');
                  }}
                  className="bg-sky-600 hover:bg-sky-700 text-white font-bold px-3.5 py-1.5 rounded-lg transition cursor-pointer text-xs flex items-center gap-1"
                >
                  💳 {t('transfer_to_bank_verified') || 'Transfer to Bank Verified'}
                </button>
              )}
              {o.paymentMethod === 'cod' && (
                <button
                  type="button"
                  onClick={() => {
                    handleStatusTransition(o, 'cod_verified', 'processing', 'COD order verified with customer.');
                  }}
                  className="bg-purple-600 hover:bg-purple-700 text-white font-bold px-3.5 py-1.5 rounded-lg transition cursor-pointer text-xs flex items-center gap-1"
                >
                  📲 {t('transfer_to_cod_check') || 'Transfer to COD Check'}
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  handleStatusTransition(o, 'processing', 'processing', 'Order passed into Processing queue.');
                }}
                className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold px-3.5 py-1.5 rounded-lg transition cursor-pointer text-xs flex items-center gap-1"
              >
                ⚙️ {t('transfer_to_processing') || 'Transfer to Processing'}
              </button>
            </>
          )}

          {/* Bank Transfer Verification Actions */}
          {o.paymentMethod === 'bank_transfer' && (fulfillStatus === 'accepted') && (
            <button
              type="button"
              onClick={() => {
                handleStatusTransition(o, 'payment_verified', 'processing', 'Bank transfer payment verified and approved.');
              }}
              className="bg-sky-600 hover:bg-sky-700 text-white font-bold px-3.5 py-1.5 rounded-lg transition cursor-pointer text-xs flex items-center gap-1"
            >
              💳 {t('approve_bank_transfer_payment') || 'Approve Bank Transfer Payment'}
            </button>
          )}

          {/* COD Risk & Contact Verification Actions */}
          {o.paymentMethod === 'cod' && fulfillStatus === 'cod' && (
            <button
              type="button"
              onClick={() => {
                handleStatusTransition(o, 'cod_verified', 'processing', 'COD order verified with customer.');
              }}
              className="bg-purple-600 hover:bg-purple-700 text-white font-bold px-3.5 py-1.5 rounded-lg transition cursor-pointer text-xs flex items-center gap-1"
            >
              📲 {t('approve_cod_verification') || 'Approve COD Verification'}
            </button>
          )}

          {/* COD Payment Verified / Collection Pending */}
          {o.paymentMethod === 'cod' && payStatus !== 'verified' && fulfillStatus !== 'cancelled' && !(fulfillStatus === 'pending_acceptance' || fulfillStatus === 'pending') && (
            <button
              type="button"
              onClick={() => {
                const updated = db.orders.map(ord => ord.id === o.id ? { ...ord, payment_status: 'verified' as const } as Order : ord);
                onSaveDb({ ...db, orders: updated });
                triggerStatus(`COD Payment marked as COLLECTED & VERIFIED for Order ${o.id}!`, 'success');
              }}
              className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-3 py-1.5 rounded-lg transition cursor-pointer text-xs flex items-center gap-1"
            >
              💵 {t('mark_cash_collected_verified') || 'Mark Cash Collected & Verified'}
            </button>
          )}

          {/* Processing Queue Actions */}
          {(fulfillStatus === 'payment_verified' || fulfillStatus === 'cod_verified' || fulfillStatus === 'processing') && (
            <button
              type="button"
              onClick={() => {
                handleStatusTransition(o, 'on_delivery', 'shipped', 'Order items processed & passed to Dispatch & Delivery queue.');
              }}
              className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold px-3.5 py-1.5 rounded-lg transition cursor-pointer text-xs flex items-center gap-1"
            >
              ⚙️ {t('move_to_dispatch_delivery') || 'Move to Dispatch & Delivery'}
            </button>
          )}

          {/* Dispatch & Delivery Queue Actions */}
          {(fulfillStatus === 'on_delivery' || fulfillStatus === 'in_transit' || fulfillStatus === 'ready_for_pickup') && (
            <button
              type="button"
              onClick={() => {
                handleStatusTransition(o, 'delivered', 'delivered', 'Order successfully delivered to customer.');
              }}
              className="bg-teal-600 hover:bg-teal-700 text-white font-bold px-3.5 py-1.5 rounded-lg transition cursor-pointer text-xs flex items-center gap-1"
            >
              🏠 {t('mark_delivered_btn') || 'Mark as Delivered & Completed'}
            </button>
          )}

          {/* Restock Returned Items */}
          {(fulfillStatus === 'cancelled' || o.status === 'cancelled' || fulfillStatus === 'returned') && (
            <button
              type="button"
              onClick={() => {
                if (confirm(`Restock all returned items from Order #${o.id} back into live inventory?`)) {
                  const updatedProducts = adjustInventoryStock(db.products, o.items, 1);
                  const historyEntry = {
                    status: o.status,
                    fulfillment_status: o.fulfillment_status,
                    timestamp: new Date().toISOString(),
                    note: 'Admin restocked returned order items back into inventory.'
                  };
                  const updatedOrders = db.orders.map(ord => ord.id === o.id ? {
                    ...ord,
                    statusHistory: [...(ord.statusHistory || []), historyEntry]
                  } as Order : ord);

                  const updatedDb = { ...db, products: updatedProducts, orders: updatedOrders };
                  if (!updatedDb.auditLogs) updatedDb.auditLogs = [];
                  updatedDb.auditLogs.unshift({
                    id: generateAuditLogId(),
                    user: 'Admin Ceylon',
                    action: 'Restocked Returned Items',
                    details: `Restocked items from returned Order ${o.id} back into inventory`,
                    timestamp: new Date().toISOString()
                  });

                  onSaveDb(updatedDb);
                  triggerStatus(`Items from Order ${o.id} restocked into live inventory successfully!`, 'success');
                }
              }}
              className="bg-emerald-700 hover:bg-emerald-800 text-white font-bold px-3.5 py-1.5 rounded-lg transition cursor-pointer text-xs flex items-center gap-1.5 shadow-xs"
            >
              📦 {t('restock_returned_btn') || 'Restock Returned Items (+Stock)'}
            </button>
          )}

          {/* COD Return & Fraud Flag */}
          {riskProfilingAllowed && o.paymentMethod === 'cod' && fulfillStatus !== 'cancelled' && fulfillStatus !== 'delivered' && !(fulfillStatus === 'pending_acceptance' || fulfillStatus === 'pending') && (
            <button
              type="button"
              onClick={() => {
                if (confirm('Mark this COD order as RETURNED? This will return the items to stock and blacklist the customer.')) {
                  const updatedProducts = adjustInventoryStock(db.products, o.items, 1);
                  const customerEmail = o.customerEmail.toLowerCase();
                  const customerPhone = o.customerPhone;
                  
                  if (customerPhone && !riskBlacklist.phones.includes(customerPhone)) {
                    setRiskBlacklist(p => ({ ...p, phones: [...p.phones, customerPhone] }));
                  }
                  if (customerEmail && !riskBlacklist.emails.includes(customerEmail)) {
                    setRiskBlacklist(p => ({ ...p, emails: [...p.emails, customerEmail] }));
                  }

                  const updatedCustomers = (db.customers || []).map(cust => {
                    const isMatch = (customerEmail && cust.email && cust.email.toLowerCase() === customerEmail) ||
                                    (customerPhone && cust.phone === customerPhone);
                    if (isMatch) {
                      return { ...cust, isBlacklisted: true, riskScore: 100 };
                    }
                    return cust;
                  });

                  const historyEntry = {
                    status: 'cancelled',
                    fulfillment_status: 'cancelled',
                    timestamp: new Date().toISOString(),
                    note: 'COD Order returned by courier. Items returned to inventory. Customer flagged as blacklisted.'
                  };
                  const updatedHistory = [...(o.statusHistory || []), historyEntry];

                  const updatedOrders = db.orders.map(ord => {
                    if (ord.id === o.id) {
                      return {
                        ...ord,
                        status: 'cancelled',
                        fulfillment_status: 'cancelled',
                        statusHistory: updatedHistory,
                        isBlacklisted: true
                      } as Order;
                    }
                    return ord;
                  });

                  onSaveDb({
                    ...db,
                    products: updatedProducts,
                    orders: updatedOrders,
                    customers: updatedCustomers
                  });

                  triggerStatus(`Order ${o.id} marked as returned. Customer has been blacklisted.`, 'error');
                }
              }}
              className="bg-rose-100 hover:bg-rose-200 text-rose-800 font-bold px-3 py-1.5 rounded-lg transition cursor-pointer text-xs border border-rose-300"
            >
              ⚠️ {t('cod_returned_blacklist_btn') || 'COD Returned & Blacklist Customer'}
            </button>
          )}

          {/* Cancel Order */}
          {fulfillStatus !== 'cancelled' && fulfillStatus !== 'delivered' && (
            <button
              type="button"
              onClick={() => {
                if (confirm('Cancel this order and restore stock?')) {
                  handleStatusTransition(o, 'cancelled', 'cancelled', 'Order cancelled by administrator. Stock restored.');
                }
              }}
              className="border border-rose-200 hover:bg-rose-50 text-rose-700 font-bold px-3 py-1.5 rounded-lg transition cursor-pointer text-xs"
            >
              ❌ {t('cancel_order_btn') || 'Cancel Order'}
            </button>
          )}

          {/* Admin Master Edit Override */}
          <button
            type="button"
            onClick={() => {
              if (confirm(`ADMINISTRATIVE OVERRIDE VERIFICATION:\n\nAre you sure you want to bypass standard order lifecycle safeguards and perform full administrative editing on Order ${o.id}?`)) {
                setEditingOrderDetails(o);
              }
            }}
            className="border border-slate-300 hover:bg-slate-100 text-slate-700 px-3 py-1.5 rounded-lg font-bold transition flex items-center gap-1 cursor-pointer text-xs"
          >
            🔐 Admin Master Edit Override
          </button>
        </div>
      </div>

      {/* Direct Multi-Channel Customer Communication */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <div className="flex flex-wrap items-center gap-2">
          {o.customerPhone && (
            <a
              href={`https://wa.me/${o.customerPhone.replace(/\D/g, '')}?text=${encodeURIComponent(`🌱 *${getBusinessName(db?.config?.title, activeLanguage)}*\nOrder #${o.id} Update\n\nDear ${o.customerName},\nYour order total is LKR ${o.total.toLocaleString()} (${o.paymentMethod.toUpperCase()}).\nFulfillment Status: ${o.fulfillment_status || o.status}\n\nThank you for shopping with us!`)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-3 py-1.5 rounded-lg transition flex items-center gap-1.5 cursor-pointer text-xs"
            >
              💬 WhatsApp Direct
            </a>
          )}

          {o.customerEmail && (
            <a
              href={`mailto:${o.customerEmail}?subject=${encodeURIComponent(`Order #${o.id} Statement & Order Status - Ceylon Organics`)}&body=${encodeURIComponent(`Dear ${o.customerName},\n\nOrder #${o.id} statement details:\nTotal Checkout: LKR ${o.total.toLocaleString()}\nStatus: ${o.fulfillment_status || o.status}\nDelivery Address: ${o.shippingAddress}\n\nBest regards,\nCeylon Organics Team`)}`}
              className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold px-3 py-1.5 rounded-lg transition flex items-center gap-1.5 cursor-pointer text-xs"
            >
              ✉️ {t('email_direct') || 'Email Direct'}
            </a>
          )}

          <button
            type="button"
            onClick={() => {
              const newNotif = {
                id: generateNotificationId(),
                customerEmail: o.customerEmail,
                title: `Order #${o.id} Status Update`,
                message: `Your order #${o.id} is currently [${(o.fulfillment_status || o.status).toUpperCase()}]. Total: LKR ${o.total.toLocaleString()}`,
                createdAt: new Date().toISOString(),
                read: false
              };
              const updatedDb = { ...db, notifications: [newNotif, ...((db as any).notifications || [])] };
              onSaveDb(updatedDb);
              triggerStatus(`Order notification pushed directly to ${o.customerName}'s Dashboard!`, 'success');
            }}
            className="bg-slate-800 hover:bg-slate-900 text-white font-bold px-3 py-1.5 rounded-lg transition flex items-center gap-1.5 cursor-pointer text-xs"
          >
            🔔 {t('push_user_dashboard') || 'Push to User Dashboard'}
          </button>

          {/* Dynamic PDF/Print view previews */}
          <div className="flex flex-wrap items-center gap-1.5">
            {db.config?.enableInvoiceGen !== false && 
             ['accepted', 'cod', 'payment_verified', 'processing', 'on_delivery', 'delivered'].includes(fulfillStatus) && (
              <button
                type="button"
                onClick={() => setPreviewDoc({ order: o, type: 'invoice' })}
                className="bg-sky-50 hover:bg-sky-100 text-sky-800 border border-sky-200 font-bold px-2.5 py-1.5 rounded-lg transition cursor-pointer text-xs flex items-center gap-1"
              >
                📄 {t('invoice') || 'Invoice'}
              </button>
            )}
            {['on_delivery', 'delivered'].includes(fulfillStatus) && (
              <>
                {db.config?.enablePackingList !== false && (
                  <button
                    type="button"
                    onClick={() => setPreviewDoc({ order: o, type: 'packing_list' })}
                    className="bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-200 font-bold px-2.5 py-1.5 rounded-lg transition cursor-pointer text-xs flex items-center gap-1"
                  >
                    📦 {t('packing_list') || 'Packing List'}
                  </button>
                )}
                {db.config?.enableDeliveryNote !== false && (
                  <button
                    type="button"
                    onClick={() => setPreviewDoc({ order: o, type: 'delivery_note' })}
                    className="bg-orange-50 hover:bg-orange-100 text-orange-800 border border-orange-200 font-bold px-2.5 py-1.5 rounded-lg transition cursor-pointer text-xs flex items-center gap-1"
                  >
                    🚚 {t('delivery_note') || 'Delivery Note'}
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
