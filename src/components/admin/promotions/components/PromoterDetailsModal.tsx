import React from 'react';
import { X } from 'lucide-react';
import { StoreDatabase, ReferralPromoter } from '../../../../types';

interface PromoterDetailsModalProps {
  promoter: ReferralPromoter;
  db: StoreDatabase;
  onClose: () => void;
  t?: (key: string) => string;
}

export function PromoterDetailsModal({ promoter, db, onClose, t = (k: string) => k }: PromoterDetailsModalProps) {
  const trackingLogs = (db.referralTracking || []).filter(tLog => tLog.promoterId === promoter.id);
  const totalRevenue = trackingLogs.filter(tLog => tLog.status !== 'CANCELLED').reduce((acc, tLog) => acc + tLog.orderTotal, 0);
  const totalCommission = trackingLogs.filter(tLog => tLog.status !== 'CANCELLED').reduce((acc, tLog) => acc + tLog.commissionAmount, 0);
  const pendingCommission = trackingLogs.filter(tLog => tLog.status === 'PENDING').reduce((acc, tLog) => acc + tLog.commissionAmount, 0);

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in text-left">
      <div className="bg-white rounded-3xl border border-slate-100 shadow-2xl w-full max-w-2xl overflow-hidden max-h-[90vh] flex flex-col">
        <div className="p-4 sm:p-6 border-b border-slate-100 flex flex-wrap justify-between items-center gap-3 bg-slate-50/80">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-bold text-slate-800 text-sm">{promoter.name}</h3>
              <span className="font-mono font-bold text-[10px] px-2 py-0.5 bg-blue-50 text-blue-800 rounded">
                {t('promo_code_prefix')} {promoter.referralCode}
              </span>
            </div>
            <p className="text-[11px] text-slate-500">
              {promoter.affiliatedInstitute ? `${t('promo_org_prefix')} ${promoter.affiliatedInstitute} • ` : ''}
              {t('promo_commission_short')} {promoter.commissionRate}%
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-400 hover:text-slate-700 transition cursor-pointer border-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-6">
          {/* Summary Stat Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="bg-emerald-50/60 p-3 rounded-2xl border border-emerald-100 text-left">
              <span className="text-[10px] font-bold text-emerald-800 uppercase block">{t('promo_total_sales_driven')}</span>
              <span className="text-sm font-black text-emerald-950 font-mono">LKR {totalRevenue.toLocaleString()}</span>
            </div>
            <div className="bg-blue-50/60 p-3 rounded-2xl border border-blue-100 text-left">
              <span className="text-[10px] font-bold text-blue-800 uppercase block">{t('promo_total_earned')}</span>
              <span className="text-sm font-black text-blue-950 font-mono">LKR {totalCommission.toLocaleString()}</span>
            </div>
            <div className="bg-amber-50/60 p-3 rounded-2xl border border-amber-100 text-left">
              <span className="text-[10px] font-bold text-amber-800 uppercase block">{t('promo_pending_payout')}</span>
              <span className="text-sm font-black text-amber-950 font-mono">LKR {pendingCommission.toLocaleString()}</span>
            </div>
          </div>

          {/* Detailed Tracking Logs */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">{t('promo_ref_history_title')} ({trackingLogs.length})</h4>
            {trackingLogs.length === 0 ? (
              <p className="text-xs text-slate-400 italic">{t('promo_no_ref_logs')}</p>
            ) : (
              <div className="border border-slate-200/80 rounded-2xl overflow-hidden divide-y divide-slate-100 text-xs">
                {trackingLogs.map(log => (
                  <div key={log.id} className="p-3 hover:bg-slate-50/80 flex flex-wrap items-center justify-between gap-2 sm:gap-3">
                    <div>
                      <p className="font-bold text-slate-900">{log.customerName || t('promo_customer_prefix')}</p>
                      <p className="text-[10px] text-slate-500">{t('promo_order_prefix')}{log.orderNo} • {log.createdAt ? new Date(log.createdAt).toLocaleDateString() : 'N/A'}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-black text-emerald-800 font-mono">LKR {log.commissionAmount.toLocaleString()}</p>
                      <span className={`text-[9px] font-extrabold uppercase px-2 py-0.5 rounded ${
                        log.status === 'PAID' ? 'bg-emerald-100 text-emerald-800' :
                        log.status === 'PENDING' ? 'bg-amber-100 text-amber-800' :
                        'bg-slate-100 text-slate-600'
                      }`}>
                        {log.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
