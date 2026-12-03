import React from 'react';
import { Sparkles, ArrowUpRight } from 'lucide-react';
import { StoreDatabase } from '../../../types';
import { getT } from '../adminHelpers';
import { getIndustryProfile } from '../../../data/industry-profiles/index';

interface MarketingPlanCardProps {
  db: StoreDatabase;
  handleSendSuperAdminUpgradeRequest: () => void;
  activeLanguage: 'en' | 'si' | 'ta';
}

export const MarketingPlanCard: React.FC<MarketingPlanCardProps> = ({
  db,
  handleSendSuperAdminUpgradeRequest,
  activeLanguage,
}) => {
  const t = getT(activeLanguage);
  const activeProfile = getIndustryProfile(db?.config?.industry || db?.config?.industrySector);
  const industryLabel = activeProfile?.name?.[activeLanguage] || activeProfile?.name?.en || 'E-Commerce';

  return (
    <div className="bg-gradient-to-r from-amber-500/10 via-amber-50 to-emerald-50/80 rounded-xl sm:rounded-2xl p-3.5 sm:p-5 border border-amber-200/90 shadow-xs space-y-3 text-center sm:text-left relative overflow-hidden">
      <div className="flex flex-col sm:flex-row items-center sm:items-center justify-between gap-3">
        <div className="flex flex-col sm:flex-row items-center gap-2.5 sm:gap-3">
          <div className="p-2 sm:p-2.5 bg-amber-500/20 text-amber-800 rounded-xl border border-amber-300 shrink-0">
            <Sparkles className="w-4 h-4 sm:w-5 sm:h-5 text-amber-700 animate-pulse-slow" />
          </div>
          <div>
            <h4 className="text-xs sm:text-sm font-black text-slate-900 flex items-center justify-center sm:justify-start gap-2 flex-wrap">
              <span>{t('free_tier_plan_title')}</span>
              <span className="bg-emerald-700 text-white text-[9px] font-black uppercase px-2.5 py-0.5 rounded-full">
                {t('all_ecommerce_unlocked_active')}
              </span>
            </h4>
            <p className="text-[11px] sm:text-xs text-slate-600 mt-1 sm:mt-0.5 font-sans">
              {t('marketing_plan_summary_prefix') || 'Your free-tier'} {industryLabel} {t('marketing_plan_summary_suffix') || 'storefront platform is fully enabled with cash-on-delivery, bank transfer verification, multi-language support (EN/SI/TA), and courier dispatch management.'}
            </p>
          </div>
        </div>
        <button 
          type="button"
          onClick={handleSendSuperAdminUpgradeRequest}
          className="bg-slate-900 hover:bg-slate-800 text-white text-[11px] sm:text-xs font-bold px-3.5 sm:px-4 py-2 sm:py-2.5 rounded-xl transition shadow-xs flex items-center gap-1.5 shrink-0 cursor-pointer font-sans"
        >
          <ArrowUpRight className="w-4 h-4 text-amber-400" /> {t('send_upgrade_request')}
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3 pt-2 border-t border-amber-200/60 text-xs text-center sm:text-left">
        <div className="bg-white/80 p-2.5 sm:p-3 rounded-xl border border-slate-200/80 space-y-1">
          <span className="text-[10px] font-black text-emerald-700 uppercase tracking-wider block">✅ {t('active_std_features_badge') || 'Active Standard Features'}</span>
          <p className="text-slate-900 font-bold text-[11px] sm:text-xs">{t('active_std_features_title') || '10 E-Commerce Storefront Themes'}</p>
          <p className="text-[10px] text-slate-500 leading-normal">{t('active_std_features_desc') || 'Cash on Delivery, Bank Slip Verification, Islandwide Courier Dispatch, Multilingual Glossary active.'}</p>
        </div>
        <div className="bg-white/80 p-2.5 sm:p-3 rounded-xl border border-slate-200/80 space-y-1">
          <span className="text-[10px] font-black text-amber-700 uppercase tracking-wider block">⚠️ {t('free_tier_cap_badge') || 'Free-Tier Capacity'}</span>
          <p className="text-slate-900 font-bold text-[11px] sm:text-xs">{t('free_tier_cap_title') || '50 Products & 10 Categories Capped'}</p>
          <p className="text-[10px] text-slate-500 leading-normal">{t('free_tier_cap_desc_1') || 'Currently using'} {db.products.length}/50 {t('free_tier_cap_desc_2') || 'product slots. Submit an upgrade request for unlimited capacity.'}</p>
        </div>
        <div className="bg-white/80 p-2.5 sm:p-3 rounded-xl border border-slate-200/80 space-y-1">
          <span className="text-[10px] font-black text-indigo-700 uppercase tracking-wider block">💳 {t('future_ipg_badge') || 'Future Enterprise Gateways'}</span>
          <p className="text-slate-900 font-bold text-[11px] sm:text-xs">{t('future_ipg_title') || 'Card Payments & PayHere IPG'}</p>
          <p className="text-[10px] text-slate-500 leading-normal">{t('future_ipg_desc') || 'System pre-architected for automated Visa/Mastercard IPG gateway activation upon approval.'}</p>
        </div>
        <div className="bg-white/80 p-2.5 sm:p-3 rounded-xl border border-slate-200/80 space-y-1">
          <span className="text-[10px] font-black text-slate-800 uppercase tracking-wider block">🚀 {t('console_routing_badge') || 'Platform Console Routing'}</span>
          <p className="text-slate-900 font-bold text-[11px] sm:text-xs">{t('console_routing_title') || 'Direct Console Notification'}</p>
          <p className="text-[10px] text-slate-500 leading-normal">{t('console_routing_desc') || 'Upgrade requests are routed directly to the Platform Console for instant quota expansion.'}</p>
        </div>
      </div>
    </div>
  );
};
