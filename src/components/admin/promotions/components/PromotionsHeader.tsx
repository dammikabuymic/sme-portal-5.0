import React from 'react';
import { Search, Tag, Users, TrendingUp, Bell } from 'lucide-react';
import { PromoSubTab } from '../types';

interface PromotionsHeaderProps {
  promoSubTab: PromoSubTab;
  setPromoSubTab: (tab: PromoSubTab) => void;
  promoSearchQuery: string;
  setPromoSearchQuery: (query: string) => void;
  couponsCount: number;
  promotersCount: number;
  trackingCount: number;
  bannersCount: number;
  t?: (key: string) => string;
}

export function PromotionsHeader({
  promoSubTab,
  setPromoSubTab,
  promoSearchQuery,
  setPromoSearchQuery,
  couponsCount,
  promotersCount,
  trackingCount,
  bannersCount,
  t = (k: string) => k
}: PromotionsHeaderProps) {
  return (
    <div className="space-y-3.5 sm:space-y-4 text-center sm:text-left">
      <div className="flex flex-col sm:flex-row justify-between items-center gap-3">
        <div>
          <h3 className="text-sm sm:text-base font-extrabold text-slate-900 flex items-center justify-center sm:justify-start gap-2">
            🏷️ {t('marketing_promotions_heading') || 'Promotional Engine & Affiliate Management'}
          </h3>
          <p className="text-[11px] sm:text-xs text-slate-500 mt-0.5">
            {t('marketing_promotions_sub') || 'Manage coupons, referral partners, commission tracking, and scheduled banners.'}
          </p>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={promoSearchQuery}
            onChange={(e) => setPromoSearchQuery(e.target.value)}
            placeholder={t('search_promo_placeholder') || 'Search code, promoter, customer...'}
            className="w-full bg-white border border-slate-200 rounded-xl pl-9 pr-3 py-2 sm:py-1.5 text-[11px] sm:text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-emerald-600"
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-center sm:justify-start gap-1.5 sm:gap-2 border-b border-slate-200 pb-2.5 sm:pb-2">
        <button
          type="button"
          onClick={() => setPromoSubTab('coupons')}
          className={`px-2.5 sm:px-3 py-1.5 rounded-xl text-[11px] sm:text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
            promoSubTab === 'coupons'
              ? 'bg-emerald-950 text-white'
              : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
          }`}
        >
          <Tag className="w-3.5 h-3.5 shrink-0" /> {t('subtab_discount_coupons') || 'Promo Coupons'} ({couponsCount})
        </button>

        <button
          type="button"
          onClick={() => setPromoSubTab('promoters')}
          className={`px-2.5 sm:px-3 py-1.5 rounded-xl text-[11px] sm:text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
            promoSubTab === 'promoters'
              ? 'bg-emerald-950 text-white'
              : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
          }`}
        >
          <Users className="w-3.5 h-3.5 shrink-0" /> {t('subtab_referral_affiliates') || 'Referral Partners'} ({promotersCount})
        </button>

        <button
          type="button"
          onClick={() => setPromoSubTab('tracking')}
          className={`px-2.5 sm:px-3 py-1.5 rounded-xl text-[11px] sm:text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
            promoSubTab === 'tracking'
              ? 'bg-emerald-950 text-white'
              : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
          }`}
        >
          <TrendingUp className="w-3.5 h-3.5 shrink-0" /> {t('subtab_tracking_payouts') || 'Tracking & Payouts'} ({trackingCount})
        </button>

        <button
          type="button"
          onClick={() => setPromoSubTab('banner')}
          className={`px-2.5 sm:px-3 py-1.5 rounded-xl text-[11px] sm:text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
            promoSubTab === 'banner'
              ? 'bg-emerald-950 text-white'
              : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
          }`}
        >
          <Bell className="w-3.5 h-3.5 shrink-0" /> {t('subtab_announcements') || 'Scheduled Banners'} ({bannersCount})
        </button>
      </div>
    </div>
  );
}
