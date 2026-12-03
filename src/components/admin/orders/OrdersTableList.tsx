import React from 'react';
import { 
  CheckCircle, Check, Truck, Download, X, Eye
} from 'lucide-react';
import { StoreDatabase, Order, Customer } from '../../../types';
import { CustomerProfilerSidebar } from '../CustomerProfilerSidebar';
import { OrderEditModal } from '../OrderEditModal';
import { BatchDispatchModal } from '../BatchDispatchModal';
import { AdminDocPreviewModal } from '../AdminDocPreviewModal';
import { OrderRowAccordion } from '../OrderRowAccordion';
import { isBulkCourierEnabled } from '../../../utils/adminViewMode';

interface OrdersTableListProps {
  db: StoreDatabase;
  onSaveDb: (newDb: StoreDatabase) => void;
  activeLanguage: 'en' | 'si' | 'ta';
  triggerStatus: (text: string, type: 'success' | 'error') => void;
  riskBlacklist: { phones: string[]; emails: string[] };
  setRiskBlacklist: React.Dispatch<React.SetStateAction<{ phones: string[]; emails: string[] }>>;
  selectedCustomerRef: Customer | null;
  setSelectedCustomerRef: React.Dispatch<React.SetStateAction<Customer | null>>;
  visibleOrders: Order[];
  startIndex: number;
  orderPageSize: number;
  totalItems: number;
  currentPage: number;
  totalPages: number;
  setOrderPage: (cb: (p: number) => number) => void;
  selectedOrders: Record<string, boolean>;
  setSelectedOrders: React.Dispatch<React.SetStateAction<Record<string, boolean>>>;
  expandedOrders: Record<string, boolean>;
  setExpandedOrders: React.Dispatch<React.SetStateAction<Record<string, boolean>>>;
  editingOrderDetails: Order | null;
  setEditingOrderDetails: (order: Order | null) => void;
  isBatchDispatching: boolean;
  setIsBatchDispatching: (val: boolean) => void;
  handleStatusTransition: (order: Order, nextFulfillmentStatus: Order['fulfillment_status'], nextStatus: Order['status'], logNote: string) => Promise<void>;
  handleBatchStatusUpdate: (newFulfillStatus: 'accepted' | 'ready_for_pickup' | 'cancelled') => void;
  handleExportCSV: (selectedIds: string[]) => void;
  analyzeCustomerRef: (phone: string, name: string, email: string) => void;
  t: (key: string) => string;
}

export const OrdersTableList: React.FC<OrdersTableListProps> = ({
  db,
  onSaveDb,
  activeLanguage,
  triggerStatus,
  riskBlacklist,
  setRiskBlacklist,
  selectedCustomerRef,
  setSelectedCustomerRef,
  visibleOrders,
  startIndex,
  orderPageSize,
  totalItems,
  currentPage,
  totalPages,
  setOrderPage,
  selectedOrders,
  setSelectedOrders,
  expandedOrders,
  setExpandedOrders,
  editingOrderDetails,
  setEditingOrderDetails,
  isBatchDispatching,
  setIsBatchDispatching,
  handleStatusTransition,
  handleBatchStatusUpdate,
  handleExportCSV,
  analyzeCustomerRef,
  t
}) => {
  const [previewDoc, setPreviewDoc] = React.useState<{ order: Order; type: 'invoice' | 'packing_list' | 'delivery_note' } | null>(null);
  const [viewingOrderReadOnly, setViewingOrderReadOnly] = React.useState<Order | null>(null);
  const bulkCourierAllowed = isBulkCourierEnabled(db.config);

  return (
    <>
      <div className="bg-white rounded-2xl shadow-xs border border-slate-200/85 overflow-hidden">
        <div className="p-4 bg-slate-50/50 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs text-slate-500 font-sans">
            {t('showing_orders_label')} <strong>{startIndex + 1}-{Math.min(startIndex + orderPageSize, totalItems)}</strong> {t('of_label')} <strong>{totalItems}</strong> {t('matching_orders_label')}
          </p>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              disabled={currentPage === 1}
              onClick={() => setOrderPage(p => Math.max(1, p - 1))}
              className="px-2.5 py-1 text-xs border border-slate-200 rounded-lg bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-40 cursor-pointer font-sans"
            >
              {t('prev_btn')}
            </button>
            <span className="text-xs font-mono px-2 text-slate-600">
              {t('page_label')} <strong>{currentPage}</strong> {t('of_label')} {totalPages}
            </span>
            <button
              type="button"
              disabled={currentPage === totalPages}
              onClick={() => setOrderPage(p => Math.min(totalPages, p + 1))}
              className="px-2.5 py-1 text-xs border border-slate-200 rounded-lg bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-40 cursor-pointer font-sans"
            >
              {t('next_btn')}
            </button>
          </div>
        </div>
        
        <div className="p-3 bg-slate-50/70 border-b border-slate-100 flex items-center gap-2.5">
          <input
            type="checkbox"
            checked={visibleOrders.length > 0 && visibleOrders.every(o => !!selectedOrders[o.id])}
            onChange={(e) => {
              const checked = e.target.checked;
              setSelectedOrders(prev => {
                const next = { ...prev };
                visibleOrders.forEach(o => { next[o.id] = checked; });
                return next;
              });
            }}
            className="w-4.5 h-4.5 text-emerald-600 border-slate-300 rounded focus:ring-emerald-500 cursor-pointer ml-3"
          />
          <span className="text-xs font-semibold text-slate-600 select-none cursor-pointer" onClick={() => {
            const allChecked = visibleOrders.length > 0 && visibleOrders.every(o => !!selectedOrders[o.id]);
            setSelectedOrders(prev => {
              const next = { ...prev };
              visibleOrders.forEach(o => { next[o.id] = !allChecked; });
              return next;
            });
          }}>
            Select All {visibleOrders.length} {t('orders_on_this_page') || 'Orders on This Page'}
          </span>
        </div>

        <div className="divide-y divide-slate-100">
          {visibleOrders.map(o => (
            <OrderRowAccordion
              key={o.id}
              db={db}
              o={o}
              isExpanded={!!expandedOrders[o.id]}
              onToggleExpand={() => setExpandedOrders(prev => ({ ...prev, [o.id]: !prev[o.id] }))}
              isSelected={!!selectedOrders[o.id]}
              onToggleSelect={(checked) => {
                setSelectedOrders(prev => ({ ...prev, [o.id]: checked }));
              }}
              riskBlacklist={riskBlacklist}
              setRiskBlacklist={setRiskBlacklist}
              onSaveDb={onSaveDb}
              triggerStatus={triggerStatus}
              setEditingOrderDetails={setEditingOrderDetails}
              setPreviewDoc={setPreviewDoc}
              analyzeCustomerRef={analyzeCustomerRef}
              activeLanguage={activeLanguage}
              t={t}
              handleStatusTransition={handleStatusTransition}
            />
          ))}

          {visibleOrders.length === 0 && (
            <div className="py-12 text-center text-slate-400 italic">
              {t('no_purchases_found')}
            </div>
          )}
        </div>
      </div>

      <CustomerProfilerSidebar
        customer={selectedCustomerRef}
        onClose={() => setSelectedCustomerRef(null)}
        onToggleBlacklist={() => {
          if (!selectedCustomerRef) return;
          const ph = selectedCustomerRef.phone;
          const em = selectedCustomerRef.email;
          const isBlack = (selectedCustomerRef as any).isBlacklisted;
          if (isBlack) {
            setRiskBlacklist(p => ({
              phones: p.phones.filter(v => v !== ph),
              emails: p.emails.filter(v => v !== em)
            }));
            setSelectedCustomerRef((prev: any) => prev ? { ...prev, isBlacklisted: false, riskScore: 10 } as any : null);
            triggerStatus('Customer whitelisted successfully.', 'success');
          } else {
            setRiskBlacklist(p => ({
              phones: ph ? [...p.phones, ph.toLowerCase()] : p.phones,
              emails: [...p.emails, em.toLowerCase()]
            }));
            setSelectedCustomerRef((prev: any) => prev ? { ...prev, isBlacklisted: true, riskScore: 90 } as any : null);
            triggerStatus('Customer added to fraud blacklist.', 'error');
          }
        }}
        t={t}
      />

      {editingOrderDetails && (
        <OrderEditModal
          db={db}
          editingOrderDetails={editingOrderDetails}
          setEditingOrderDetails={setEditingOrderDetails}
          onSaveDb={onSaveDb}
          triggerStatus={triggerStatus}
          activeLanguage={activeLanguage}
          t={t}
        />
      )}

      {Object.values(selectedOrders).filter(Boolean).length > 0 && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 bg-slate-900 text-white rounded-2xl shadow-2xl border border-slate-800 p-4 flex flex-col md:flex-row items-center gap-4 max-w-4xl w-[92%] animate-fade-in">
          <div className="flex items-center gap-2">
            <span className="bg-emerald-500 text-emerald-950 font-black text-xs px-2.5 py-1 rounded-lg">
              {Object.values(selectedOrders).filter(Boolean).length}
            </span>
            <span className="text-xs font-bold text-slate-200">orders selected</span>
          </div>
          
          <div className="h-4 w-px bg-slate-800 hidden md:block" />
          
          <div className="flex flex-wrap items-center gap-1.5 w-full md:w-auto justify-center md:justify-start">
            <button
              type="button"
              onClick={() => handleBatchStatusUpdate('accepted')}
              className="bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-extrabold px-3 py-1.5 rounded-lg transition flex items-center gap-1 cursor-pointer"
            >
              <CheckCircle className="w-3.5 h-3.5" /> {t('accept_action') || 'Accept'}
            </button>
            <button
              type="button"
              onClick={() => handleBatchStatusUpdate('ready_for_pickup')}
              className="bg-teal-600 hover:bg-teal-700 text-white text-[11px] font-extrabold px-3 py-1.5 rounded-lg transition flex items-center gap-1 cursor-pointer"
            >
              <Check className="w-3.5 h-3.5" /> {t('ready_for_pickup') || 'Ready for Pickup'}
            </button>
            <button
              type="button"
              onClick={() => setIsBatchDispatching(true)}
              className="bg-orange-500 hover:bg-orange-600 text-white text-[11px] font-extrabold px-3 py-1.5 rounded-lg transition flex items-center gap-1 cursor-pointer"
            >
              <Truck className="w-3.5 h-3.5" /> {t('courier_dispatch') || 'Courier Dispatch'}
            </button>
            <button
              type="button"
              disabled={!bulkCourierAllowed}
              title={!bulkCourierAllowed ? 'Bulk courier CSV export is disabled by your subscription feature settings' : undefined}
              onClick={() => {
                if (!bulkCourierAllowed) {
                  triggerStatus('Bulk courier CSV export is disabled under your subscription feature settings.', 'error');
                  return;
                }
                handleExportCSV(Object.keys(selectedOrders).filter(id => selectedOrders[id]));
              }}
              className="bg-slate-800 hover:bg-slate-700 disabled:opacity-45 disabled:cursor-not-allowed text-slate-200 text-[11px] font-extrabold px-3 py-1.5 rounded-lg border border-slate-700 transition flex items-center gap-1 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" /> {t('export_csv') || 'Export CSV'}
            </button>
            <button
              type="button"
              onClick={() => handleBatchStatusUpdate('cancelled')}
              className="bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-extrabold px-3 py-1.5 rounded-lg transition flex items-center gap-1 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" /> {t('cancel_btn') || 'Cancel'}
            </button>
          </div>
          
          <button
            type="button"
            onClick={() => setSelectedOrders({})}
            className="text-xs text-slate-400 hover:text-slate-200 underline font-semibold ml-auto cursor-pointer"
          >
            {t('clear_selection') || 'Clear Selection'}
          </button>
        </div>
      )}

      {isBatchDispatching && (
        <BatchDispatchModal
          db={db}
          selectedOrders={selectedOrders}
          setIsBatchDispatching={setIsBatchDispatching}
          setSelectedOrders={setSelectedOrders}
          onSaveDb={onSaveDb}
          triggerStatus={triggerStatus}
        />
      )}

      {previewDoc && (
        <AdminDocPreviewModal
          db={db}
          previewDoc={previewDoc}
          onClose={() => setPreviewDoc(null)}
          activeLanguage={activeLanguage}
        />
      )}

      {viewingOrderReadOnly && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in font-sans">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-slate-200 text-left">
            <div className="p-5 border-b border-slate-100 flex justify-between items-center bg-slate-50 sticky top-0 z-10">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-emerald-100 text-emerald-800 rounded-xl">
                  <Eye className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-base">Order Specifications: {viewingOrderReadOnly.id}</h3>
                  <p className="text-xs text-slate-500 font-mono">Placed on: {new Date(viewingOrderReadOnly.createdAt).toLocaleString()}</p>
                </div>
              </div>
              <button
                onClick={() => setViewingOrderReadOnly(null)}
                className="p-1.5 hover:bg-slate-200 text-slate-500 rounded-lg transition border-0 bg-transparent cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-slate-50 p-4 rounded-xl border border-slate-200/80">
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Customer Profile</span>
                  <span className="font-bold text-slate-900 text-sm mt-0.5 block">{viewingOrderReadOnly.customerName}</span>
                  <span className="text-xs font-mono text-slate-500 block">{viewingOrderReadOnly.customerPhone}</span>
                  <span className="text-xs font-mono text-slate-500 block">{viewingOrderReadOnly.customerEmail}</span>
                </div>
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Shipping Address</span>
                  <span className="text-xs text-slate-700 mt-1 block leading-relaxed">{viewingOrderReadOnly.shippingAddress}</span>
                  <span className="text-xs font-bold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded mt-1 inline-block">
                    {viewingOrderReadOnly.district} District
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-center">
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                  <span className="text-[9px] font-bold text-slate-400 uppercase block">Payment Method</span>
                  <span className="text-xs font-black text-slate-800 uppercase mt-0.5 block break-words">{viewingOrderReadOnly.paymentMethod}</span>
                </div>
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                  <span className="text-[9px] font-bold text-slate-400 uppercase block">Payment Status</span>
                  <span className="text-xs font-black text-emerald-700 uppercase mt-0.5 block break-words">{viewingOrderReadOnly.payment_status || 'VERIFIED'}</span>
                </div>
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                  <span className="text-[9px] font-bold text-slate-400 uppercase block">Fulfillment</span>
                  <span className="text-xs font-black text-indigo-700 uppercase mt-0.5 block break-words">{viewingOrderReadOnly.fulfillment_status?.replace('_', ' ') || 'NEW'}</span>
                </div>
              </div>

              <div>
                <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider block mb-2">Itemized Order Manifest</span>
                <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
                  {viewingOrderReadOnly.items.map((item, idx) => (
                    <div key={idx} className="p-3 bg-white flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="min-w-0">
                        <span className="font-bold text-slate-900 break-words">{typeof item.name === 'object' ? item.name.en : item.name}</span>
                        <span className="text-[10px] text-slate-400 font-mono block">LKR {item.price.toLocaleString()} each</span>
                      </div>
                      <div className="text-right font-mono shrink-0">
                        <span className="bg-slate-100 text-slate-700 font-bold px-2 py-0.5 rounded text-[11px]">x {item.quantity}</span>
                        <span className="font-bold text-slate-900 ml-3">LKR {(item.price * item.quantity).toLocaleString()}</span>
                      </div>
                    </div>
                  ))}
                  <div className="p-3 bg-slate-50 flex flex-wrap justify-between items-center gap-2 text-xs font-bold border-t border-slate-200">
                    <span>Grand Total Payable</span>
                    <span className="text-sm text-slate-900 font-mono">LKR {viewingOrderReadOnly.total.toLocaleString()}</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="p-4 bg-slate-50 border-t border-slate-100 flex flex-wrap justify-between items-center gap-2 rounded-b-2xl">
              <span className="text-[10px] text-slate-400 font-medium">Read-Only View Mode (Staff Access Protocol Active)</span>
              <button
                onClick={() => setViewingOrderReadOnly(null)}
                className="px-5 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-xl transition cursor-pointer border-0"
              >
                Close Order View
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
