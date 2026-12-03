import React from 'react';
import { User, X, ShieldAlert, CheckCircle, MapPin } from 'lucide-react';
import { Customer } from '../../types';
import { parseAndFormatPhone, parseAndFormatAddress } from './customers/customerFormatters';

interface CustomerProfilerSidebarProps {
  customer: Customer | null;
  onClose: () => void;
  onToggleBlacklist: () => void;
  t: (key: string) => string;
}

export const CustomerProfilerSidebar: React.FC<CustomerProfilerSidebarProps> = ({
  customer,
  onClose,
  onToggleBlacklist,
  t,
}) => {
  if (!customer) return null;
  
  const isBlack = (customer as any).isBlacklisted;
  const ltv = (customer as any).ltv || 0;
  const totalOrders = (customer as any).totalOrders || 0;
  const cancellationRate = (customer as any).cancellationRate || 0;
  const riskScore = (customer as any).riskScore || 0;

  const phoneInfo = parseAndFormatPhone(customer.phone);
  const addrInfo = parseAndFormatAddress(customer.address);

  return (
    <div className="fixed inset-0 bg-black/40 flex justify-end z-50 text-left">
      <div className="bg-white w-full max-w-md h-full shadow-2xl p-6 flex flex-col overflow-y-auto animate-slide-in">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4 mb-5">
          <h4 className="text-base font-bold text-slate-900 flex items-center gap-1.5 min-w-0">
            <User className="w-5 h-5 text-emerald-700 shrink-0" /> <span className="break-words">{t('customer_trust_profiler_title')}</span>
          </h4>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-400 hover:text-slate-800 transition cursor-pointer border-0 bg-transparent"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-6 flex-grow">
          {/* Summary */}
          <div className="bg-slate-50 border border-slate-200 p-4 rounded-xl space-y-2 text-center">
            <p className="font-bold text-base text-slate-900 break-words">{customer.name}</p>
            <p className="text-xs text-slate-500 font-mono break-words">{customer.email}</p>
            {phoneInfo.mobile && <p className="text-xs text-slate-700 font-mono font-bold break-words">{phoneInfo.mobile}</p>}
            {addrInfo.fullAddress && addrInfo.fullAddress !== 'No registered delivery address' && (
              <p className="text-xs text-slate-600 flex items-center justify-center gap-1 mt-1 pt-1 border-t border-slate-200/80 break-words">
                <MapPin className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                <span>{addrInfo.fullAddress}</span>
              </p>
            )}
          </div>

          {/* Stats Widgets */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="bg-emerald-50 border border-emerald-100 p-3.5 rounded-xl text-center">
              <p className="text-[10px] font-bold text-emerald-600 uppercase">{t('customer_ltv_paid')}</p>
              <p className="text-lg font-mono font-bold text-emerald-950 mt-1">Rs. {ltv.toLocaleString()}</p>
            </div>
            <div className="bg-slate-50 border border-slate-200 p-3.5 rounded-xl text-center">
              <p className="text-[10px] font-bold text-slate-500 uppercase">{t('total_placed')}</p>
              <p className="text-lg font-mono font-bold text-slate-900 mt-1">{totalOrders} {t('orders_label')}</p>
            </div>
          </div>

          {/* Cancellation Rate Gauge */}
          <div className="bg-slate-50 border border-slate-200/80 p-4 rounded-xl space-y-2">
            <div className="flex justify-between items-center">
              <span className="text-xs font-bold text-slate-600 uppercase">{t('cod_cancellation_ratio')}</span>
              <span className={`font-mono text-xs font-bold ${cancellationRate > 30 ? 'text-rose-600' : 'text-emerald-700'}`}>
                {Math.round(cancellationRate)}%
              </span>
            </div>
            <div className="w-full bg-slate-200 rounded-full h-2 overflow-hidden">
              <div
                className={`h-full rounded-full ${cancellationRate > 30 ? 'bg-rose-500' : 'bg-emerald-600'}`}
                style={{ width: `${Math.min(cancellationRate, 100)}%` }}
              />
            </div>
          </div>

          {/* Customer Risk Matrix Indicators */}
          <div className="space-y-3">
            <h5 className="text-xs font-bold text-slate-700 uppercase">{t('risk_evaluation_rating')}</h5>
            
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs font-bold text-slate-800">{t('dynamic_risk_score')}</p>
                <p className="text-[11px] text-slate-500 mt-0.5">{t('calculated_risk_desc')}</p>
              </div>
              <span className={`text-sm font-mono font-bold px-3 py-1 rounded-lg ${
                riskScore > 60 ? 'bg-rose-50 text-rose-700 border border-rose-200' :
                riskScore > 20 ? 'bg-amber-50 text-amber-700 border border-amber-200' :
                'bg-emerald-50 text-emerald-700 border border-emerald-200'
              }`}>
                {riskScore}/100
              </span>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
              <p className="text-xs font-bold text-slate-800">{t('identity_risk_classification')}</p>
              {isBlack ? (
                <div className="bg-rose-50 border border-rose-200 p-3 rounded-lg text-rose-800 text-[11px] space-y-1 flex items-start gap-1.5 leading-normal">
                  <ShieldAlert className="w-4 h-4 text-rose-600 flex-shrink-0 mt-0.5" />
                  <div>
                    <strong className="font-bold">{t('customer_is_blacklisted')}</strong>
                    <p className="text-rose-700 mt-0.5">{t('blacklisted_warning_desc')}</p>
                  </div>
                </div>
              ) : (
                <div className="bg-emerald-50 border border-emerald-100 p-3 rounded-lg text-emerald-800 text-[11px] flex items-start gap-1.5 leading-normal">
                  <CheckCircle className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
                  <div>
                    <strong className="font-bold">{t('whitelisted_customer_account')}</strong>
                    <p className="text-emerald-700 mt-0.5">{t('whitelisted_success_desc')}</p>
                  </div>
                </div>
              )}

              {/* Blacklist Toggler buttons */}
              <button
                type="button"
                onClick={onToggleBlacklist}
                className={`w-full text-center font-bold text-xs py-2.5 rounded-lg border transition cursor-pointer ${
                  isBlack
                    ? 'bg-emerald-50 border-emerald-300 hover:bg-emerald-100 text-emerald-800'
                    : 'bg-rose-50 border-rose-300 hover:bg-rose-100 text-rose-800'
                }`}
              >
                {isBlack ? t('lift_blacklist_btn') : t('flag_high_risk_btn')}
              </button>
            </div>
          </div>
        </div>

        <div className="pt-4 border-t border-slate-100 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="bg-slate-900 hover:bg-slate-950 text-white font-bold text-xs px-5 py-2 rounded-lg transition cursor-pointer border-0"
          >
            {t('close_profile_btn')}
          </button>
        </div>
      </div>
    </div>
  );
};
