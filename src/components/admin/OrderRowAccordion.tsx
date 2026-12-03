import React from 'react';
import { 
  ChevronUp, 
  ChevronDown, 
  Clock, 
  ShieldAlert, 
  User 
} from 'lucide-react';
import { StoreDatabase, Order } from '../../types';
import { OrderItemsTable } from './orders/accordion/OrderItemsTable';
import { OrderLogisticsSection } from './orders/accordion/OrderLogisticsSection';
import { OrderFulfillmentActions } from './orders/accordion/OrderFulfillmentActions';
import { AdminBankSlipVerificationCard } from './orders/accordion/AdminBankSlipVerificationCard';
import { isRiskProfilingEnabled } from '../../utils/adminViewMode';

interface OrderRowAccordionProps {
  db: StoreDatabase;
  o: Order;
  isExpanded: boolean;
  onToggleExpand: () => void;
  isSelected: boolean;
  onToggleSelect: (checked: boolean) => void;
  riskBlacklist: { phones: string[]; emails: string[]; };
  setRiskBlacklist: React.Dispatch<React.SetStateAction<{ phones: string[]; emails: string[]; }>>;
  onSaveDb: (newDb: StoreDatabase) => void;
  triggerStatus: (text: string, type: 'success' | 'error') => void;
  setEditingOrderDetails: (o: Order | null) => void;
  setPreviewDoc: (doc: { order: Order; type: 'invoice' | 'packing_list' | 'delivery_note' } | null) => void;
  analyzeCustomerRef: (phone: string, name: string, email: string) => void;
  activeLanguage: 'en' | 'si' | 'ta';
  t: (key: string) => string;
  handleStatusTransition: (
    order: Order,
    nextFulfillmentStatus: Order['fulfillment_status'],
    nextStatus: Order['status'],
    logNote: string
  ) => Promise<void>;
}

export function OrderRowAccordion({
  db,
  o,
  isExpanded,
  onToggleExpand,
  isSelected,
  onToggleSelect,
  riskBlacklist,
  setRiskBlacklist,
  onSaveDb,
  triggerStatus,
  setEditingOrderDetails,
  setPreviewDoc,
  analyzeCustomerRef,
  activeLanguage,
  t,
  handleStatusTransition
}: OrderRowAccordionProps) {
  const payStatus = o.payment_status || (o.paymentMethod === 'bank_transfer' ? 'pending' : 'verified');
  const fulfillStatus = o.fulfillment_status || 'pending_acceptance';
  const riskProfilingAllowed = isRiskProfilingEnabled(db.config);
  const isBlacklistRisk = riskProfilingAllowed && (riskBlacklist.phones.includes(o.customerPhone) || riskBlacklist.emails.includes(o.customerEmail));

  return (
    <div className={`transition-colors ${isExpanded ? 'bg-slate-50/40' : 'hover:bg-slate-50/20'}`}>
      {/* Closed Summary Bar */}
      <div className="p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-start gap-3 min-w-0 flex-1">
          <div className="mt-1.5 flex items-center h-5">
            <input
              type="checkbox"
              checked={isSelected}
              onChange={(e) => onToggleSelect(e.target.checked)}
              className="w-4.5 h-4.5 text-emerald-600 border-slate-300 rounded focus:ring-emerald-500 cursor-pointer"
            />
          </div>

          <button
            type="button"
            onClick={onToggleExpand}
            className="mt-1 p-1 hover:bg-slate-100 rounded-md text-slate-400 hover:text-slate-700 transition cursor-pointer border-0 bg-transparent"
          >
            {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
          
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-sm font-bold text-emerald-950">{o.id}</span>
              <span className="text-slate-300">|</span>
              <span className="text-xs text-slate-400 flex items-center gap-1">
                <Clock className="w-3 h-3" /> {new Date(o.createdAt).toLocaleString()}
              </span>
              
              {isBlacklistRisk && (
                <span className="bg-rose-50 text-rose-700 border border-rose-200 text-[10px] font-bold px-2 py-0.5 rounded flex items-center gap-1 animate-pulse font-sans">
                  <ShieldAlert className="w-3 h-3" /> {t('high_risk_blacklist_match') || 'High Risk Blacklist Match'}
                </span>
              )}
            </div>
            
            <div className="mt-1.5 flex flex-wrap items-center gap-1 text-xs">
              <button
                type="button"
                onClick={() => analyzeCustomerRef(o.customerPhone, o.customerName, o.customerEmail)}
                className="font-bold text-slate-900 hover:text-emerald-700 hover:underline flex items-center gap-1 text-left cursor-pointer border-0 bg-transparent font-sans"
              >
                <User className="w-3.5 h-3.5 text-slate-400" /> {o.customerName}
              </button>
              <span className="text-slate-400">({o.customerPhone})</span>
              <span className="text-slate-300">|</span>
              <span className="text-slate-500 font-mono text-[11px]">{o.district} {t('district_label') || 'District'}</span>
            </div>
          </div>
        </div>

        {/* Status controls on summary view */}
        <div className="flex flex-wrap items-center gap-2 lg:justify-end font-sans">
          {o.paymentMethod === 'cod' && payStatus !== 'verified' && fulfillStatus !== 'cancelled' && (
            <span className="bg-rose-100 text-rose-800 border border-rose-300 font-bold text-[10px] px-2.5 py-0.5 rounded-full flex items-center gap-1">
              ⚠️ {t('cod_collection_pending') || 'COD Collection Pending'}
            </span>
          )}

          <span className="text-xs font-mono font-bold text-slate-400 uppercase bg-slate-100 px-2 py-1 rounded">
            {o.paymentMethod.toUpperCase().replace('_', ' ')}
          </span>

          <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${
            payStatus === 'verified' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' :
            payStatus === 'delayed_reminder_sent' ? 'bg-rose-50 text-rose-700 border-rose-200' :
            'bg-amber-50 text-amber-700 border-amber-200'
          }`}>
            PAY: {payStatus.toUpperCase()}
          </span>

          <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${
            fulfillStatus === 'delivered' || fulfillStatus === 'customer_received' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' :
            fulfillStatus === 'cancelled' ? 'bg-rose-50 text-rose-700 border-rose-200' :
            fulfillStatus === 'in_transit' ? 'bg-orange-50 text-orange-700 border-orange-200' :
            fulfillStatus === 'ready_for_pickup' ? 'bg-teal-50 text-teal-700 border-teal-200' :
            'bg-amber-50 text-amber-700 border-amber-200'
          }`}>
            FULFILL: {fulfillStatus.toUpperCase().replace('_', ' ')}
          </span>

          <button
            type="button"
            onClick={onToggleExpand}
            className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 hover:underline px-2 py-1 cursor-pointer font-sans border-0 bg-transparent"
          >
            {isExpanded ? (t('collapse_btn') || 'Collapse') : (t('expand_details_btn') || 'Expand Details')}
          </button>
        </div>
      </div>

      {/* Expanded Details Area */}
      {isExpanded && (
        <div className="px-5 pb-6 pt-1 border-t border-slate-100 space-y-4 text-xs">
          {/* Blacklist Warning Bar */}
          {isBlacklistRisk && (
            <div className="bg-rose-50 border border-rose-200 rounded-xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-rose-900 text-xs font-sans">
              <div className="flex items-start gap-2.5">
                <ShieldAlert className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold text-rose-950 uppercase tracking-wide">⚠️ {t('high_risk_blacklist_match') || 'Warning: High Risk Blacklisted Customer Match'}</p>
                  <p className="text-rose-700 mt-0.5">{t('high_risk_desc') || 'This customer matches contact records in our scam/fraud blacklist database. Please review details before processing.'}</p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    const updated = db.orders.map(ord => ord.id === o.id ? { ...ord, fulfillment_status: 'accepted' as const } as Order : ord);
                    onSaveDb({ ...db, orders: updated });
                    triggerStatus(`High risk order ${o.id} has been accepted manually.`, 'success');
                  }}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white font-black px-3.5 py-1.5 rounded-lg transition text-[11px] cursor-pointer border-0"
                >
                  {t('accept_order_btn') || 'Accept Order'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const updated = db.orders.map(ord => ord.id === o.id ? { ...ord, fulfillment_status: 'cancelled' as const, status: 'cancelled' as const } as Order : ord);
                    onSaveDb({ ...db, orders: updated });
                    triggerStatus(`High risk order ${o.id} was rejected and cancelled.`, 'error');
                  }}
                  className="bg-rose-700 hover:bg-rose-800 text-white font-black px-3.5 py-1.5 rounded-lg transition text-[11px] cursor-pointer border-0"
                >
                  {t('reject_cancel_btn') || 'Reject & Cancel'}
                </button>
              </div>
            </div>
          )}

          <OrderItemsTable
            db={db}
            o={o}
            activeLanguage={activeLanguage}
            t={t}
          />

          <OrderLogisticsSection
            db={db}
            o={o}
            activeLanguage={activeLanguage}
            t={t}
            onSaveDb={onSaveDb}
            triggerStatus={triggerStatus}
          />

          {o.paymentMethod === 'bank_transfer' && (
            <AdminBankSlipVerificationCard
              db={db}
              o={o}
              onSaveDb={onSaveDb}
              triggerStatus={triggerStatus}
              handleStatusTransition={handleStatusTransition}
            />
          )}

          <OrderFulfillmentActions
            db={db}
            o={o}
            activeLanguage={activeLanguage}
            t={t}
            riskBlacklist={riskBlacklist}
            setRiskBlacklist={setRiskBlacklist}
            onSaveDb={onSaveDb}
            triggerStatus={triggerStatus}
            setEditingOrderDetails={setEditingOrderDetails}
            setPreviewDoc={setPreviewDoc}
            handleStatusTransition={handleStatusTransition}
          />
        </div>
      )}
    </div>
  );
}
