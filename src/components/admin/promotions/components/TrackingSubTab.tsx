import React from 'react';
import { History, Receipt } from 'lucide-react';
import { ResponsiveContainer, BarChart, CartesianGrid, XAxis, YAxis, Tooltip, Bar, Cell } from 'recharts';
import { StoreDatabase, ReferralPromoter } from '../../../../types';

interface TrackingSubTabProps {
  db: StoreDatabase;
  onSaveDb: (db: StoreDatabase) => void;
  triggerStatus: (text: string, type: 'success' | 'error') => void;
  promoSearchQuery: string;
  setSettlementReceipt: (receipt: any) => void;
  t?: (key: string) => string;
}

export function TrackingSubTab({
  db,
  onSaveDb,
  triggerStatus,
  promoSearchQuery,
  setSettlementReceipt,
  t = (k: string) => k
}: TrackingSubTabProps) {
  const promoters = db.referralPromoters || [];
  const tracking = db.referralTracking || [];

  const promoterPerformanceData = promoters.map(p => {
    const sales = tracking
      .filter(t => t.promoterId === p.id && t.status !== 'CANCELLED')
      .reduce((sum, t) => sum + t.orderTotal, 0);
    const commission = tracking
      .filter(t => t.promoterId === p.id && t.status !== 'CANCELLED')
      .reduce((sum, t) => sum + t.commissionAmount, 0);
    return { name: p.name, code: p.referralCode, sales, commission };
  }).sort((a, b) => b.sales - a.sales).slice(0, 5);

  const filteredTracking = tracking.filter(t => {
    const promoter = promoters.find(p => p.id === t.promoterId);
    const query = promoSearchQuery.toLowerCase();
    return (
      (t.customerName || '').toLowerCase().includes(query) ||
      (t.couponCode || '').toLowerCase().includes(query) ||
      (promoter?.name || '').toLowerCase().includes(query)
    );
  });

  return (
    <div className="space-y-6 text-left">
      {/* Key Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-2xs text-left">
          <p className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider">{t('unpaid_commissions') || 'Unpaid Pending Commissions'}</p>
          <p className="text-2xl font-black text-amber-600 mt-1 font-mono">
            LKR {tracking.filter(t => t.status === 'PENDING').reduce((acc, t) => acc + t.commissionAmount, 0).toLocaleString()}
          </p>
          <p className="text-[10px] text-slate-400 mt-1">{tracking.filter(t => t.status === 'PENDING').length} {t('payouts_pending_audit') || 'payouts pending audit'}</p>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-2xs text-left">
          <p className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider">{t('disbursed_commissions') || 'Disbursed Commissions'}</p>
          <p className="text-2xl font-black text-emerald-800 mt-1 font-mono">
            LKR {tracking.filter(t => t.status === 'PAID').reduce((acc, t) => acc + t.commissionAmount, 0).toLocaleString()}
          </p>
          <p className="text-[10px] text-slate-400 mt-1">{tracking.filter(t => t.status === 'PAID').length} {t('payouts_settled') || 'payouts settled'}</p>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-2xs text-left">
          <p className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider">{t('total_referral_revenue') || 'Total Referral Revenue Driven'}</p>
          <p className="text-2xl font-black text-slate-900 mt-1 font-mono">
            LKR {tracking.filter(t => t.status !== 'CANCELLED').reduce((acc, t) => acc + t.orderTotal, 0).toLocaleString()}
          </p>
          <p className="text-[10px] text-slate-400 mt-1">{t('gross_sales_via_partners') || 'Gross sales generated via partners'}</p>
        </div>
      </div>

      {/* Visual Analytics Chart */}
      {!promoterPerformanceData.every(p => p.sales === 0) && (
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-2xs text-left">
          <div className="mb-4">
            <h4 className="text-xs font-extrabold text-slate-800 uppercase tracking-wider">{t('top_affiliate_partners') || 'Top Affiliate Partners Performance'}</h4>
            <p className="text-[10px] text-slate-400">{t('total_revenue_per_promoter') || 'Total revenue generated per promoter code'}</p>
          </div>
          <div className="h-56 w-full font-sans text-[10px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={promoterPerformanceData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="name" stroke="#94a3b8" fontSize={9} tickLine={false} />
                <YAxis stroke="#94a3b8" fontSize={9} tickLine={false} axisLine={false} />
                <Tooltip formatter={(value: any) => [`LKR ${value}`, 'Sales Driven']} />
                <Bar dataKey="sales" fill="#047857" radius={[6, 6, 0, 0]}>
                  {promoterPerformanceData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={index === 0 ? '#065f46' : index === 1 ? '#047857' : '#10b981'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* List of Referral Commission Logs */}
      <div className="bg-white rounded-2xl border border-slate-200/85 overflow-hidden shadow-2xs">
        {filteredTracking.length === 0 ? (
          <div className="p-12 text-center text-slate-400 space-y-2">
            <History className="w-8 h-8 mx-auto text-slate-300" />
            <p className="text-xs font-medium">{t('no_tracking_records') || 'No referral commission tracking records found.'}</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filteredTracking.map(trackLog => {
              const promoter = promoters.find(p => p.id === trackLog.promoterId);
              return (
                <div key={trackLog.id} className="p-4 hover:bg-slate-50/60 transition flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono text-slate-400 font-bold">#{trackLog.id.slice(-6).toUpperCase()}</span>
                      <span className="font-bold text-slate-900">{promoter?.name || t('promo_unknown_partner')}</span>
                      <span className="font-mono font-bold text-[10px] px-2 py-0.5 bg-blue-50 text-blue-800 rounded">{t('promo_code_prefix')} {trackLog.couponCode}</span>
                    </div>
                    <p className="text-[11px] text-slate-500">
                      {t('promo_customer_prefix')} <strong>{trackLog.customerName}</strong> • {t('promo_order_prefix')}{trackLog.orderNo} • {t('promo_total_prefix')} <strong className="text-slate-800">LKR {trackLog.orderTotal.toLocaleString()}</strong>
                    </p>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <div className="text-right">
                      <span className="text-[10px] text-slate-400 font-semibold block">{t('promo_commission_short')} ({promoter?.commissionRate || 10}%)</span>
                      <span className="text-sm font-black text-emerald-800 font-mono">LKR {trackLog.commissionAmount.toLocaleString()}</span>
                    </div>

                    <span className={`px-2.5 py-1 rounded-full text-[9px] font-bold uppercase tracking-wider ${
                      trackLog.status === 'PAID' ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' :
                      trackLog.status === 'PENDING' ? 'bg-amber-50 text-amber-800 border border-amber-200' :
                      'bg-slate-100 text-slate-500 border border-slate-200'
                    }`}>
                      {trackLog.status}
                    </span>

                    {trackLog.status === 'PENDING' && (
                      <button
                        type="button"
                        onClick={() => {
                          if (confirm(`${t('promo_disburse_confirm')} (LKR ${trackLog.commissionAmount} - ${promoter?.name || ''})`)) {
                            const updatedLogs = (db.referralTracking || []).map(item =>
                              item.id === trackLog.id ? { ...item, status: 'PAID' as const } : item
                            );
                            onSaveDb({ ...db, referralTracking: updatedLogs });
                            triggerStatus(t('promo_disbursed_toast'), 'success');
                          }
                        }}
                        className="bg-emerald-700 hover:bg-emerald-800 text-white px-3 py-1.5 rounded-xl text-[10px] font-bold transition shadow-3xs cursor-pointer border-0"
                      >
                        {t('disburse_payout') || 'Disburse Payout'}
                      </button>
                    )}

                    {trackLog.status === 'PAID' && (
                      <button
                        type="button"
                        onClick={() => setSettlementReceipt({ ...trackLog, promoter })}
                        className="bg-slate-100 hover:bg-slate-200 text-slate-800 px-3 py-1.5 rounded-xl text-[10px] font-bold transition flex items-center gap-1 cursor-pointer border-0"
                      >
                        <Receipt className="w-3.5 h-3.5 text-emerald-700" /> {t('receipt') || 'Receipt'}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
