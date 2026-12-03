import React, { useState } from 'react';
import { Plus, Sparkles } from 'lucide-react';
import { StoreDatabase, AnnouncementBanner } from '../../../../types';
import { PromotionService } from '../../../../services/promotionService';
import { generatePromotionEventId, normalizeCustomId, isDuplicateCustomId } from '../../../../utils/idGenerator';
import { BannerFormCard } from './BannerFormCard';
import { BannerListCard } from './BannerListCard';

interface BannerSubTabProps {
  db: StoreDatabase;
  onSaveDb: (db: StoreDatabase) => void;
  triggerStatus: (text: string, type: 'success' | 'error') => void;
  activeBannersCount: number;
  maxBannersLimit?: number;
  isBannerQuotaUnlimited?: boolean;
  onOpenUpgradeModal?: () => void;
  checkFreeTierLimit: (type: 'coupon' | 'promoter' | 'banner') => boolean;
  editingBanner: any | null;
  setEditingBanner: (b: any | null) => void;
  bannerFilter: 'active' | 'archived';
  setBannerFilter: (bf: 'active' | 'archived') => void;
  getPromoVal: (val: any) => string;
  t?: (key: string) => string;
  activeLanguage?: 'en' | 'si' | 'ta';
}

export function BannerSubTab({
  db,
  onSaveDb,
  triggerStatus,
  activeBannersCount,
  maxBannersLimit = 1,
  isBannerQuotaUnlimited = false,
  onOpenUpgradeModal,
  checkFreeTierLimit,
  editingBanner,
  setEditingBanner,
  bannerFilter,
  setBannerFilter,
  getPromoVal,
  t = (k: string) => k,
  activeLanguage = 'en'
}: BannerSubTabProps) {
  const [showOtherLangs, setShowOtherLangs] = useState(false);
  const isFreePlan = !isBannerQuotaUnlimited && maxBannersLimit <= 1;

  const handleSaveBanner = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingBanner) return;

    const normalizedCustomId = normalizeCustomId(editingBanner.customId);
    const tenantId = editingBanner.tenantId || 'default-tenant';
    const currentId = editingBanner.isNew ? undefined : editingBanner.id;

    if (normalizedCustomId && isDuplicateCustomId(db.announcements || [], normalizedCustomId, currentId, tenantId)) {
      triggerStatus(`${t('promo_dup_custom_id_banner')} (${normalizedCustomId})`, 'error');
      return;
    }

    const isActivating = editingBanner.isActive !== false;
    const existing = db.announcements?.find(b => b.id === currentId);
    const isNewActive = isActivating && (editingBanner.isNew || !existing?.isActive);

    if (isNewActive && !isBannerQuotaUnlimited && activeBannersCount >= maxBannersLimit) {
      if (onOpenUpgradeModal) onOpenUpgradeModal();
      triggerStatus(`Active promotional banner limit reached (${activeBannersCount}/${maxBannersLimit}). Upgrade your subscription or archive an active banner.`, 'error');
      return;
    }

    const bannersList = [...(db.announcements || [])];
    const systemId = editingBanner.isNew ? generatePromotionEventId() : editingBanner.id;
    const isEdit = !editingBanner.isNew;

    const bannerPayload: AnnouncementBanner = {
      ...(isEdit ? (bannersList.find(b => b.id === systemId) || {}) : {}),
      id: systemId,
      customId: normalizedCustomId,
      title: editingBanner.title || 'Special Store Notice',
      subtitle: editingBanner.subtitle || '',
      badge: editingBanner.badge || undefined,
      bannerImage: editingBanner.bannerImage || undefined,
      ctaText: editingBanner.ctaText || editingBanner.message || undefined,
      message: editingBanner.ctaText || editingBanner.message || undefined,
      linkUrl: editingBanner.linkUrl || undefined,
      couponCode: editingBanner.couponCode || undefined,
      promoterId: editingBanner.promoterId || undefined,
      startDate: editingBanner.startDate || undefined,
      endDate: editingBanner.endDate || undefined,
      isActive: isActivating,
      targetPage: editingBanner.targetPage || 'home',
      bgGradient: editingBanner.bgGradient || 'from-emerald-950 via-teal-950 to-slate-900',
      textColor: editingBanner.textColor || '#ffffff',
      tenantId,
      createdAt: editingBanner.createdAt || new Date().toISOString()
    };

    let savedBanner = bannerPayload;
    try {
      const apiSaved = await PromotionService.savePromotionEvent(bannerPayload, isEdit);
      if (apiSaved && apiSaved.id) {
        savedBanner = { ...bannerPayload, ...apiSaved };
      }
    } catch (apiErr: any) {
      const msg = String(apiErr?.message || '');
      if (msg.includes('DUPLICATE_CUSTOM_ID') || msg.includes('409') || msg.includes('already assigned')) {
        triggerStatus(msg, 'error');
        return;
      }
      if (msg.includes('BANNER_QUOTA_EXCEEDED') || msg.includes('limit reached')) {
        if (onOpenUpgradeModal) onOpenUpgradeModal();
        triggerStatus(msg, 'error');
        return;
      }
      console.warn('[PromotionService] Fallback to local banner save:', msg);
    }

    if (isEdit) {
      const idx = bannersList.findIndex(b => b.id === savedBanner.id);
      if (idx !== -1) bannersList[idx] = savedBanner;
      else bannersList.unshift(savedBanner);
      onSaveDb({ ...db, announcements: bannersList });
      triggerStatus(t('promo_banner_updated'), 'success');
    } else {
      bannersList.push(savedBanner);
      const updatedConfig = { ...db.config, promoBannerText: getPromoVal(savedBanner.title), promoBannerEnabled: true };
      onSaveDb({ ...db, announcements: bannersList, config: updatedConfig });
      triggerStatus(t('promo_banner_published'), 'success');
    }
    setEditingBanner(null);
  };

  const handleDeleteBanner = async (bannerId: string) => {
    if (!confirm('Are you sure you want to permanently delete this promotional banner?')) return;
    try {
      await PromotionService.deletePromotionEvent(bannerId);
    } catch (err: any) {
      console.warn('[PromotionService] Delete banner notice:', err.message);
    }
    const updatedList = (db.announcements || []).filter(item => item.id !== bannerId);
    onSaveDb({ ...db, announcements: updatedList });
    triggerStatus('Promotional banner deleted successfully.', 'success');
    if (editingBanner?.id === bannerId) setEditingBanner(null);
  };

  const banners = (db.announcements || []).filter(b =>
    bannerFilter === 'active' ? b.isActive !== false : b.isActive === false
  );

  return (
    <div className="space-y-6 text-left">
      {/* Quota Telemetry & Plan Status Bar */}
      <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/90 shadow-2xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 flex-wrap">
            <h4 className="text-sm font-black text-slate-900 flex items-center gap-1.5">
              <span>Promotional Banner Engine</span>
            </h4>
            <span className={`text-[10px] font-mono font-bold px-2.5 py-0.5 rounded-full tabular-nums border ${
              activeBannersCount >= maxBannersLimit && !isBannerQuotaUnlimited
                ? 'bg-amber-50 text-amber-800 border-amber-300'
                : 'bg-emerald-50 text-emerald-800 border-emerald-300'
            }`}>
              Active: {activeBannersCount} / {isBannerQuotaUnlimited ? '∞ Unlimited' : `${maxBannersLimit} Max`}
            </span>
            {isFreePlan && (
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 border border-slate-200">
                Free Version (1 Banner Cap)
              </span>
            )}
          </div>
          <p className="text-xs text-slate-500">
            {isFreePlan
              ? 'Free tier includes 1 active promotional banner. Platform Super Admins can manage and upgrade the banner quota per store.'
              : `Active subscription quota allows up to ${isBannerQuotaUnlimited ? 'unlimited' : maxBannersLimit} simultaneous promotional banners.`}
          </p>
        </div>

        {isFreePlan && onOpenUpgradeModal && (
          <button
            type="button"
            onClick={onOpenUpgradeModal}
            className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-slate-950 font-black text-xs transition flex items-center gap-1.5 cursor-pointer shadow-xs shrink-0"
          >
            <Sparkles className="w-3.5 h-3.5 text-slate-950" />
            <span>Upgrade Banner Quota</span>
          </button>
        )}
      </div>

      {/* Active / Archive Filter Toolbar */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 bg-white p-4 rounded-2xl border border-slate-200/80 shadow-2xs">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setBannerFilter('active')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${bannerFilter === 'active' ? 'bg-emerald-950 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}
          >
            📢 {t('active_banners') || 'Active Banners'} ({(db.announcements || []).filter(b => b.isActive !== false).length})
          </button>
          <button
            type="button"
            onClick={() => setBannerFilter('archived')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${bannerFilter === 'archived' ? 'bg-emerald-950 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}
          >
            📦 {t('archived_banners') || 'Archived Banners'} ({(db.announcements || []).filter(b => b.isActive === false).length})
          </button>
        </div>

        <button
          type="button"
          onClick={() => {
            if (checkFreeTierLimit('banner')) {
              setEditingBanner({
                isNew: true,
                customId: '',
                isActive: true,
                badge: { en: 'SEASONAL OFFER', si: 'සෘතුමය දීමනාව', ta: 'பருவகால சலுகை' },
                title: { en: '', si: '', ta: '' },
                subtitle: { en: '', si: '', ta: '' },
                ctaText: { en: 'Shop Now', si: 'දැන්ම මිලදී ගන්න', ta: 'இப்போது வாங்கவும்' },
                linkUrl: '/shop',
                targetPage: 'home',
                bgGradient: 'from-emerald-950 via-teal-950 to-slate-900',
                textColor: '#ffffff'
              });
            }
          }}
          className="bg-emerald-700 hover:bg-emerald-800 text-white px-4 py-2 text-xs font-bold rounded-xl transition flex items-center gap-1.5 cursor-pointer shadow-3xs border-0"
        >
          <Plus className="w-4 h-4" /> {t('create_scheduled_banner') || 'Create Promotional Banner'}
        </button>
      </div>

      {editingBanner && (
        <BannerFormCard
          db={db}
          editingBanner={editingBanner}
          setEditingBanner={setEditingBanner}
          showOtherLangs={showOtherLangs}
          setShowOtherLangs={setShowOtherLangs}
          onSubmit={handleSaveBanner}
          onDelete={handleDeleteBanner}
          t={t}
        />
      )}

      <BannerListCard
        db={db}
        banners={banners}
        bannerFilter={bannerFilter}
        onSaveDb={onSaveDb}
        triggerStatus={triggerStatus}
        activeBannersCount={activeBannersCount}
        maxBannersLimit={maxBannersLimit}
        isBannerQuotaUnlimited={isBannerQuotaUnlimited}
        onOpenUpgradeModal={onOpenUpgradeModal}
        setEditingBanner={setEditingBanner}
        onDeleteBanner={handleDeleteBanner}
        getPromoVal={getPromoVal}
        t={t}
      />
    </div>
  );
}
