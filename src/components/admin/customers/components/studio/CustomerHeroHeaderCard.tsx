import React from 'react';
import { MapPin, Clock, Award, ShoppingBag, ShieldAlert, Phone, MessageSquare, Lock, Unlock, CheckCircle2, XCircle } from 'lucide-react';
import { Customer } from '../../../../../types';
import { parseAndFormatPhone, parseAndFormatAddress } from '../../customerFormatters';

interface CustomerHeroHeaderCardProps {
  cust: Customer;
  isVIP: boolean;
  totalLTV: number;
  avgOrderValue: number;
  completedOrdersCount: number;
  riskScore: number;
  onMobileChangeDecision?: (cust: Customer, action: 'approve_apply' | 'approve_unlock' | 'reject' | 'lock' | 'clear' | 'reset') => void;
  t?: (key: string) => string;
}

export const CustomerHeroHeaderCard: React.FC<CustomerHeroHeaderCardProps> = ({
  cust,
  isVIP,
  totalLTV,
  avgOrderValue,
  completedOrdersCount,
  riskScore,
  onMobileChangeDecision,
  t = (k: string) => k
}) => {
  const phoneInfo = parseAndFormatPhone(cust.phone);
  const addrInfo = parseAndFormatAddress(cust.address);

  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-6 grid grid-cols-1 lg:grid-cols-4 gap-6 font-sans text-left">
      <div className="lg:col-span-1 space-y-4 border-b lg:border-b-0 lg:border-r border-slate-100 pb-6 lg:pb-0 lg:pr-6">
        <div className="flex items-start gap-3.5">
          <div className={`w-14 h-14 rounded-2xl flex items-center justify-center font-black text-lg shadow-xs shrink-0 ${
            cust.isBlacklisted ? 'bg-rose-100 text-rose-700 border border-rose-200' :
            isVIP ? 'bg-indigo-600 text-white' : 'bg-slate-900 text-white'
          }`}>
            {cust.name ? cust.name.substring(0, 2).toUpperCase() : 'CU'}
          </div>
          <div className="min-w-0 flex-1 space-y-1">
            <h3 className="font-black text-slate-900 text-base leading-tight break-words">{cust.name}</h3>
            <p className="text-xs text-slate-500 font-mono break-words">{cust.email}</p>
          </div>
        </div>

        {/* Contact Numbers formatted cleanly */}
        <div className="space-y-1.5 bg-slate-50 border border-slate-200/80 p-3 rounded-xl text-xs">
          <p className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider mb-1">{t('cust_contact_details')}</p>
          {phoneInfo.mobile && (
            <div className="flex items-center gap-2 text-slate-800 font-bold font-mono min-w-0">
              <Phone className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span className="break-words">{phoneInfo.mobile}</span>
            </div>
          )}
          {phoneInfo.whatsapp && phoneInfo.whatsapp !== phoneInfo.mobile && (
            <div className="flex items-center gap-2 text-emerald-800 font-semibold font-mono text-[11px] min-w-0">
              <MessageSquare className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span className="break-words">WA: {phoneInfo.whatsapp}</span>
            </div>
          )}
          {!phoneInfo.mobile && !phoneInfo.whatsapp && (
            <p className="text-slate-400 italic text-[11px]">{t('cust_no_phone_line')}</p>
          )}

          {/* Mobile Number Lock & Change Request Controls */}
          <div className="pt-2 mt-2 border-t border-slate-200/70 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[10px] font-bold text-slate-500 flex items-center gap-1">
                {cust.mobileLocked === false || cust.mobileChangeStatus === 'approved' ? (
                  <><Unlock className="w-3 h-3 text-amber-600" /> {t('cust_unlocked_edit')}</>
                ) : (
                  <><Lock className="w-3 h-3 text-emerald-700" /> {t('cust_mobile_locked')}</>
                )}
              </span>
              {onMobileChangeDecision && (
                cust.mobileLocked === false || cust.mobileChangeStatus === 'approved' ? (
                  <button
                    type="button"
                    onClick={() => onMobileChangeDecision(cust, 'lock')}
                    className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-slate-200 hover:bg-slate-300 text-slate-800 border-0 cursor-pointer"
                  >
                    {t('cust_relock_btn')}
                  </button>
                ) : cust.mobileChangeStatus !== 'pending' && (
                  <button
                    type="button"
                    onClick={() => onMobileChangeDecision(cust, 'approve_unlock')}
                    className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-amber-100 hover:bg-amber-200 text-amber-900 border-0 cursor-pointer"
                  >
                    {t('cust_allow_change_btn')}
                  </button>
                )
              )}
            </div>

            {cust.mobileChangeStatus === 'pending' && (
              <div className="bg-amber-50 border border-amber-200 rounded-lg p-2.5 space-y-2">
                <div className="text-[11px] font-bold text-amber-900">
                  {t('cust_mobile_change_req')} <span className="font-mono">{cust.requestedPhone}</span>
                </div>
                {cust.mobileChangeReason && (
                  <p className="text-[10px] text-amber-800 leading-snug">{t('cust_reason_prefix')} {cust.mobileChangeReason}</p>
                )}
                {onMobileChangeDecision && (
                  <div className="flex flex-wrap gap-1.5 pt-0.5">
                    <button
                      type="button"
                      onClick={() => onMobileChangeDecision(cust, 'approve_apply')}
                      className="text-[10px] font-bold px-2 py-1 rounded-md bg-emerald-700 hover:bg-emerald-800 text-white border-0 cursor-pointer flex items-center gap-1"
                    >
                      <CheckCircle2 className="w-3 h-3" /> {t('cust_approve_apply_btn')}
                    </button>
                    <button
                      type="button"
                      onClick={() => onMobileChangeDecision(cust, 'approve_unlock')}
                      className="text-[10px] font-bold px-2 py-1 rounded-md bg-indigo-600 hover:bg-indigo-700 text-white border-0 cursor-pointer"
                    >
                      {t('cust_unlock_edit_btn')}
                    </button>
                    <button
                      type="button"
                      onClick={() => onMobileChangeDecision(cust, 'reject')}
                      className="text-[10px] font-bold px-2 py-1 rounded-md bg-rose-100 hover:bg-rose-200 text-rose-800 border-0 cursor-pointer flex items-center gap-1"
                    >
                      <XCircle className="w-3 h-3" /> {t('cust_reject_btn')}
                    </button>
                    <button
                      type="button"
                      onClick={() => onMobileChangeDecision(cust, 'clear')}
                      className="text-[10px] font-bold px-2 py-1 rounded-md bg-slate-200 hover:bg-slate-300 text-slate-700 border-0 cursor-pointer"
                    >
                      {t('cust_clear_reset_btn')}
                    </button>
                  </div>
                )}
              </div>
            )}

            {cust.mobileChangeStatus === 'rejected' && (
              <div className="bg-rose-50 border border-rose-200 rounded-lg p-2.5 space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-1">
                  <div className="text-[11px] font-bold text-rose-900 flex items-center gap-1">
                    <XCircle className="w-3 h-3 text-rose-600" /> {t('cust_mobile_declined')}
                  </div>
                  {onMobileChangeDecision && (
                    <button
                      type="button"
                      onClick={() => onMobileChangeDecision(cust, 'clear')}
                      className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-rose-200 hover:bg-rose-300 text-rose-900 border-0 cursor-pointer"
                    >
                      {t('cust_clear_reset_btn')}
                    </button>
                  )}
                </div>
                {cust.requestedPhone && (
                  <p className="text-[10px] text-rose-700">{t('cust_requested_phone')} <span className="font-mono">{cust.requestedPhone}</span></p>
                )}
                {cust.mobileChangeReason && (
                  <p className="text-[10px] text-rose-600 italic">{t('cust_reason_prefix')} {cust.mobileChangeReason}</p>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Formatted Address Cards */}
        <div className="space-y-1.5 bg-slate-50 border border-slate-200/80 p-3 rounded-xl text-xs text-slate-700">
          <p className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider mb-1 flex items-center gap-1">
            <MapPin className="w-3 h-3 text-indigo-600" />
            {t('cust_reg_delivery_addr')}
          </p>
          {addrInfo.formattedLines.map((line, idx) => (
            <p key={idx} className="font-medium text-slate-800 leading-snug break-words">
              {line}
            </p>
          ))}
          <div className="flex items-center gap-1.5 text-slate-400 text-[10px] pt-2 border-t border-slate-200/60 mt-2">
            <Clock className="w-3 h-3 shrink-0" />
            <span>{t('cust_client_since')} {cust.createdAt ? new Date(cust.createdAt).toLocaleDateString() : t('cust_active_member')}</span>
          </div>
        </div>
      </div>

      <div className="lg:col-span-3 grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-indigo-50/70 border border-indigo-100 p-4 rounded-xl space-y-2">
          <div className="flex justify-between items-center">
            <span className="text-[10px] font-extrabold text-indigo-700 uppercase tracking-wider">{t('cust_ltv_label')}</span>
            <Award className="w-4 h-4 text-indigo-600" />
          </div>
          <h4 className="text-xl font-black text-indigo-950 font-mono">LKR {totalLTV.toLocaleString()}</h4>
          <div className="pt-1">
            <div className="flex justify-between text-[10px] font-extrabold text-indigo-800 mb-1">
              <span>{t('cust_vip_threshold')}</span>
              <span>{Math.min(100, Math.round((totalLTV / 15000) * 100))}% {t('cust_qualified_pct')}</span>
            </div>
            <div className="w-full bg-indigo-200/80 rounded-full h-1.5 overflow-hidden">
              <div 
                className="bg-indigo-600 h-full rounded-full transition-all duration-300" 
                style={{ width: `${Math.min(100, (totalLTV / 15000) * 100)}%` }} 
              />
            </div>
          </div>
        </div>

        <div className="bg-emerald-50/70 border border-emerald-100 p-4 rounded-xl space-y-2">
          <div className="flex justify-between items-center">
            <span className="text-[10px] font-extrabold text-emerald-700 uppercase tracking-wider">{t('cust_aov_label')}</span>
            <ShoppingBag className="w-4 h-4 text-emerald-600" />
          </div>
          <h4 className="text-xl font-black text-emerald-950 font-mono">LKR {avgOrderValue.toLocaleString()}</h4>
          <p className="text-[11px] font-bold text-emerald-700 mt-1">{completedOrdersCount} {t('cust_fulfilled_purchases')}</p>
        </div>

        <div className="bg-slate-50 border border-slate-200 p-4 rounded-xl space-y-2">
          <div className="flex justify-between items-center">
            <span className="text-[10px] font-extrabold text-slate-500 uppercase tracking-wider">{t('cust_cod_risk_index')}</span>
            <ShieldAlert className={`w-4 h-4 ${riskScore > 50 ? 'text-rose-600' : 'text-emerald-600'}`} />
          </div>
          <h4 className={`text-xl font-black font-mono ${riskScore > 50 ? 'text-rose-600' : 'text-slate-900'}`}>{riskScore}% {t('cust_score_suffix')}</h4>
          <div className="w-full bg-slate-200 rounded-full h-1.5 overflow-hidden">
            <div 
              className={`h-full rounded-full transition-all duration-300 ${riskScore > 50 ? 'bg-rose-500' : 'bg-emerald-500'}`}
              style={{ width: `${riskScore}%` }}
            />
          </div>
        </div>
      </div>
    </div>
  );
};
