import React from 'react';
import { Clock, Calendar, Edit2, Trash2 } from 'lucide-react';
import { AnnouncementBanner, StoreDatabase } from '../../../../types';
import { PromotionService } from '../../../../services/promotionService';

interface BannerListCardProps {
  db: StoreDatabase;
  banners: AnnouncementBanner[];
  bannerFilter: 'active' | 'archived';
  onSaveDb: (db: StoreDatabase) => void;
  triggerStatus: (text: string, type: 'success' | 'error') => void;
  activeBannersCount: number;
  maxBannersLimit: number;
  isBannerQuotaUnlimited: boolean;
  onOpenUpgradeModal?: () => void;
  setEditingBanner: (b: any | null) => void;
  onDeleteBanner: (bannerId: string) => void;
  getPromoVal: (val: any) => string;
  t: (key: string) => string;
}

export const BannerListCard: React.FC<BannerListCardProps> = ({
  db,
  banners,
  bannerFilter,
  onSaveDb,
  triggerStatus,
  activeBannersCount,
  maxBannersLimit,
  isBannerQuotaUnlimited,
  onOpenUpgradeModal,
  setEditingBanner,
  onDeleteBanner,
  getPromoVal,
  t
}) => (
  <div className="bg-white rounded-2xl border border-slate-200/85 overflow-hidden shadow-2xs">
    {banners.length === 0 ? (
      <div className="p-12 text-center text-slate-400 space-y-2">
        <Clock className="w-8 h-8 mx-auto text-slate-300" />
        <p className="text-xs font-medium">{t('no_banners_found') || `No ${bannerFilter} announcement banners in record.`}</p>
      </div>
    ) : (
      <div className="divide-y divide-slate-100">
        {banners.map(b => (
          <div key={b.id} className="p-4 sm:p-5 hover:bg-slate-50/60 transition flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div className="space-y-1.5 min-w-0 max-w-2xl">
              <div className="flex items-center gap-2 flex-wrap">
                {b.badge && (
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
                    {getPromoVal(b.badge)}
                  </span>
                )}
                <h4 className="text-xs sm:text-sm font-extrabold text-slate-900">{getPromoVal(b.title)}</h4>
                {b.customId && (
                  <span className="bg-emerald-700 text-white font-mono text-[9px] px-2 py-0.5 rounded-md font-bold" title="Custom Business ID">
                    {b.customId}
                  </span>
                )}
                <span className="bg-slate-100 text-slate-500 font-mono text-[9px] px-1.5 py-0.5 rounded-md" title={`System ID: ${b.id}`}>
                  {b.id.length > 16 ? `${b.id.slice(0, 12)}…` : b.id}
                </span>
                {b.couponCode && (
                  <span className="font-mono text-[10px] font-bold px-2 py-0.5 bg-emerald-50 text-emerald-800 rounded border border-emerald-200">
                    🎟️ {t('promo_code_prefix')} {b.couponCode}
                  </span>
                )}
                {b.targetPage && (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200">
                    📍 {b.targetPage.toUpperCase()}
                  </span>
                )}
              </div>
              {b.subtitle && <p className="text-xs text-slate-600 line-clamp-2">{getPromoVal(b.subtitle)}</p>}
              <p className="text-[10px] text-slate-400 flex items-center gap-2">
                <Calendar className="w-3 h-3 text-emerald-700" />
                <span>{t('promo_window_label')} {b.startDate || t('promo_immediate')} → {b.endDate || t('promo_no_expiry')}</span>
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0 self-end md:self-center">
              <button
                type="button"
                onClick={async () => {
                  const nextActive = !b.isActive;
                  if (nextActive && !isBannerQuotaUnlimited && activeBannersCount >= maxBannersLimit) {
                    if (onOpenUpgradeModal) onOpenUpgradeModal();
                    triggerStatus(`Cannot activate banner: Plan quota allows up to ${maxBannersLimit} active banner(s). Upgrade subscription or archive another banner.`, 'error');
                    return;
                  }

                  const toggled = { ...b, isActive: nextActive };
                  try {
                    await PromotionService.savePromotionEvent(toggled, true);
                  } catch (err: any) {
                    const msg = String(err?.message || '');
                    if (msg.includes('BANNER_QUOTA_EXCEEDED')) {
                      if (onOpenUpgradeModal) onOpenUpgradeModal();
                      triggerStatus(msg, 'error');
                      return;
                    }
                  }
                  const updatedList = (db.announcements || []).map(item =>
                    item.id === b.id ? toggled : item
                  );
                  onSaveDb({ ...db, announcements: updatedList });
                  triggerStatus(b.isActive ? t('promo_banner_archived') : t('promo_banner_activated'), 'success');
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                  b.isActive ? 'border-slate-200 text-slate-700 hover:bg-slate-100' : 'bg-emerald-700 text-white'
                }`}
              >
                {b.isActive ? t('promo_archive_banner') : t('promo_reactivate_banner')}
              </button>

              <button
                type="button"
                onClick={() => setEditingBanner(b)}
                className="p-1.5 text-slate-500 hover:text-emerald-700 hover:bg-slate-100 rounded-xl transition cursor-pointer border-0"
                title="Edit Banner"
              >
                <Edit2 className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                onClick={() => onDeleteBanner(b.id)}
                className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition cursor-pointer border-0"
                title="Delete Banner"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>
    )}
  </div>
);
