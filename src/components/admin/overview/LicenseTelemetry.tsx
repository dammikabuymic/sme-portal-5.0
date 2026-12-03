import React from 'react';
import { Sliders, ChevronDown, ChevronUp } from 'lucide-react';
import { StoreDatabase } from '../../../types';
import { AdminViewMode } from '../../../types/configSubtypes';
import {
  isTabVisibleInAdminViewMode,
  isTabEnabledBySubscription,
  isConfigSubTabVisibleInAdminViewMode,
  isConfigSubTabEnabledBySubscription
} from '../../../utils/adminViewMode';
import { getT } from '../adminHelpers';

interface LicenseTelemetryProps {
  db: StoreDatabase;
  isCapacityExpanded: boolean;
  setIsCapacityExpanded: (expanded: boolean) => void;
  handleSendSuperAdminUpgradeRequest: () => void;
  revertToDemoLimits: () => void;
  activeLanguage: 'en' | 'si' | 'ta';
  setActiveTab: (tab: any) => void;
  setConfigSubTab?: (subTab: 'banks' | 'couriers' | 'pickups' | 'districts' | 'general' | 'variants' | 'limits' | 'data_integrity' | 'audit_matrix') => void;
  effectiveViewMode?: AdminViewMode;
}

export const LicenseTelemetry: React.FC<LicenseTelemetryProps> = ({
  db,
  isCapacityExpanded,
  setIsCapacityExpanded,
  handleSendSuperAdminUpgradeRequest,
  revertToDemoLimits,
  activeLanguage,
  setActiveTab,
  setConfigSubTab,
  effectiveViewMode = 'complete',
}) => {
  const t = getT(activeLanguage);

  return (
    <div className={`p-3.5 sm:p-5 rounded-xl sm:rounded-2xl border transition shadow-xs text-center sm:text-left ${db.config.limitsActive === false ? 'bg-emerald-950/20 border-emerald-800/40 text-emerald-900' : 'bg-slate-50 border-slate-200 text-slate-700'}`}>
      <div className="flex flex-col sm:flex-row justify-between items-center sm:items-center gap-3 sm:gap-4">
        <div className="flex flex-col sm:flex-row items-center sm:items-start gap-2.5 sm:gap-3.5 min-w-0">
          <div className={`p-2.5 sm:p-3 rounded-xl shrink-0 ${db.config.limitsActive === false ? 'bg-emerald-900/40 text-emerald-400' : 'bg-slate-200 text-slate-500'}`}>
            <Sliders className="w-4 h-4 sm:w-5 sm:h-5 text-indigo-600" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-1.5 sm:gap-2">
              <h4 className="text-xs sm:text-sm font-bold text-slate-900">{t('license_allocation')}</h4>
              <span className="bg-indigo-50 text-indigo-700 border border-indigo-200 text-[9px] font-extrabold px-2 py-0.5 rounded-full uppercase tracking-wider">
                {t('plan_label')}: {db.config.tier || t('free_tier_community')}
              </span>
              {db.config.limitsActive === false ? (
                <span className="bg-emerald-500/10 text-emerald-600 border border-emerald-500/20 text-[9px] font-extrabold px-2 py-0.5 rounded-full">
                  ✓ {t('super_admin_approved_exemption')}
                </span>
              ) : (
                <span className="bg-amber-500/10 text-amber-600 border border-amber-500/20 text-[9px] font-extrabold px-2 py-0.5 rounded-full">
                  {t('strict_license_caps_active')}
                </span>
              )}
            </div>
            <p className="text-[11px] sm:text-xs text-slate-500 mt-1 sm:mt-0.5">
              {t('license_allocation_desc')}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 self-stretch sm:self-auto justify-center sm:justify-end">
          <button
            type="button"
            onClick={() => setIsCapacityExpanded(!isCapacityExpanded)}
            className="bg-white hover:bg-slate-100 text-slate-700 font-bold text-[11px] sm:text-xs px-3 py-1.5 sm:py-2 rounded-xl border border-slate-200 transition flex items-center gap-1.5 cursor-pointer"
          >
            {isCapacityExpanded ? (
              <>{t('collapse_telemetry')} <ChevronUp className="w-3.5 h-3.5 text-slate-500" /></>
            ) : (
              <>{t('expand_limits_telemetry')} <ChevronDown className="w-3.5 h-3.5 text-slate-500" /></>
            )}
          </button>
          {db.config.limitsActive !== false ? (
            <button 
              type="button"
              onClick={handleSendSuperAdminUpgradeRequest}
              className="bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-[11px] sm:text-xs px-3.5 sm:px-4 py-1.5 sm:py-2 rounded-xl transition cursor-pointer shrink-0 text-center font-sans border-0 shadow-3xs"
            >
              {t('send_upgrade_request')}
            </button>
          ) : (
            <button 
              type="button"
              onClick={revertToDemoLimits}
              className="border border-rose-300 hover:bg-rose-50 text-rose-700 font-bold text-[11px] sm:text-xs px-3.5 sm:px-4 py-1.5 sm:py-2 rounded-xl transition cursor-pointer shrink-0 text-center font-sans"
            >
              {t('revert_demo')}
            </button>
          )}
        </div>
      </div>

      {/* EXPANDABLE CO-ENGINE ALLOCATION TELEMETRY GRID WITH STRICT CAP ENFORCEMENT */}
      {isCapacityExpanded && (
        <div className="mt-3.5 sm:mt-4 pt-3.5 sm:pt-4 border-t border-slate-200/85 animate-fade-in space-y-3">
          <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-2 sm:gap-3 text-left">
            {[
              { id: 'products', label: t('quota_products') || 'Products', current: db.products.length, limit: db.config.limitsActive === false ? Infinity : (db.config.featureLimits?.products || 50), tab: 'products' },
              { id: 'categories', label: t('quota_categories') || 'Categories', current: db.categories.length, limit: db.config.limitsActive === false ? Infinity : (db.config.featureLimits?.categories || 10), tab: 'products' },
              { id: 'promotions', label: 'Promo Banners', current: (db.announcements || []).filter(b => b.isActive !== false).length, limit: db.config.limitsActive === false ? Infinity : (db.config.featureLimits?.banners || 1), tab: 'promotions' },
              { id: 'variants', label: t('quota_variant_sets') || 'Variant Sets', current: (db.config.variantCategories || []).length, limit: db.config.limitsActive === false ? Infinity : (db.config.featureLimits?.variantsPerProduct || 4), tab: 'configuration', subtab: 'variants' },
              { id: 'staff', label: t('quota_admin_seats') || 'Admin Seats', current: (db.staff || []).length, limit: db.config.limitsActive === false ? Infinity : (db.config.featureLimits?.adminUsers || 2), tab: 'staff' },
              { id: 'couriers', label: t('quota_active_couriers') || 'Active Couriers', current: (db.couriers || []).length, limit: db.config.limitsActive === false ? Infinity : (db.config.featureLimits?.couriers || 1), tab: 'configuration', subtab: 'couriers' },
              { id: 'banks', label: t('quota_corporate_banks') || 'Corporate Banks', current: (db.config.bankAccounts || []).length, limit: db.config.limitsActive === false ? Infinity : (db.config.featureLimits?.bankAccounts || 2), tab: 'configuration', subtab: 'banks' },
              { id: 'pickups', label: t('quota_pickup_outlets') || 'Pickup Outlets', current: (db.pickupLocations || []).length, limit: db.config.limitsActive === false ? Infinity : (db.config.featureLimits?.pickupLocations || 2), tab: 'configuration', subtab: 'pickups' },
            ].map((item) => {
              const isUnlimited = item.limit === Infinity;
              const percent = isUnlimited ? 0 : Math.min(100, Math.round((item.current / item.limit) * 100));
              const isExceeded = !isUnlimited && item.current > item.limit;
              const isReached = !isUnlimited && item.current >= item.limit;

              const isTargetReachable =
                isTabVisibleInAdminViewMode(item.tab, effectiveViewMode) &&
                isTabEnabledBySubscription(item.tab, db.config) &&
                (!item.subtab || (
                  isConfigSubTabVisibleInAdminViewMode(item.subtab, effectiveViewMode) &&
                  isConfigSubTabEnabledBySubscription(item.subtab, db.config)
                ));

              return (
                <div 
                  key={item.id} 
                  onClick={() => {
                    if (isTargetReachable) {
                      setActiveTab(item.tab);
                      if (item.subtab && setConfigSubTab) {
                        setConfigSubTab(item.subtab as any);
                      }
                    } else {
                      setActiveTab('configuration');
                      if (setConfigSubTab) {
                        setConfigSubTab('limits');
                      }
                    }
                  }}
                  className="bg-white hover:bg-slate-50 border border-slate-200 p-3 rounded-xl flex flex-col justify-between cursor-pointer transition shadow-3xs group"
                  title={isTargetReachable
                    ? `${t('click_to_manage_prefix') || 'Click to manage'} ${item.label}`
                    : `${item.label} (View quota in Limits & Licensing)`
                  }
                >
                  <div>
                    <div className="flex justify-between items-center">
                      <span className="text-[9px] text-slate-500 font-bold uppercase tracking-wider group-hover:text-indigo-600 transition">{item.label}</span>
                      {isExceeded ? (
                        <span className="text-[8px] font-black text-rose-700 bg-rose-100 px-1 py-0.5 rounded">{t('exceeded_cap')}</span>
                      ) : isReached ? (
                        <span className="text-[8px] font-black text-amber-700 bg-amber-100 px-1 py-0.5 rounded">{t('capped_label')}</span>
                      ) : null}
                    </div>
                    <div className="flex items-baseline justify-between mt-1.5">
                      <span className="text-base font-black text-slate-900">{item.current}</span>
                      <span className={`text-[10px] font-bold ${isReached ? 'text-amber-700 font-extrabold' : 'text-slate-400'}`}>
                        / {isUnlimited ? '∞' : item.limit}
                      </span>
                    </div>
                  </div>

                  {!isUnlimited && (
                    <div className="mt-2.5">
                      <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                        <div 
                          className={`h-full transition-all duration-500 ${isExceeded ? 'bg-rose-600' : isReached ? 'bg-amber-500' : 'bg-emerald-500'}`}
                          style={{ width: `${percent}%` }}
                        />
                      </div>
                      <div className="flex justify-between items-center text-[8px] text-slate-400 font-medium mt-1">
                        <span>{percent}% {t('percent_used')}</span>
                        <span>{item.limit - item.current < 0 ? t('cap_reached') : isUnlimited ? t('unlimited') : `${item.limit - item.current} ${t('left_label')}`}</span>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
