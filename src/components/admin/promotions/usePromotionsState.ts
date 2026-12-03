import { useState } from 'react';
import { StoreDatabase, Coupon, ReferralPromoter, ReferralTracking, AnnouncementBanner } from '../../../types';
import { PromotionsTabProps, PromoSubTab, CouponStatusFilter } from './types';
import { getRenderLocal } from '../adminHelpers';
import { generateAuditLogId } from '../../../utils/idGenerator';

import { resolveBannerQuota } from '../../../utils/bannerQuota';
import { getPortalAuthHeaders } from '../../../utils/superAdminAuthHeaders';

export function usePromotionsState({ db, onSaveDb, triggerStatus, activeLanguage, t = (k: string) => k }: PromotionsTabProps) {
  const [promoSubTab, setPromoSubTab] = useState<PromoSubTab>('coupons');
  const [editingCoupon, setEditingCoupon] = useState<any | null>(null);
  const [expandedCouponId, setExpandedCouponId] = useState<string | null>(null);
  
  const [editingPromoter, setEditingPromoter] = useState<any | null>(null);
  const [selectedPromoterForDetails, setSelectedPromoterForDetails] = useState<ReferralPromoter | null>(null);
  
  const [editingBanner, setEditingBanner] = useState<any | null>(null);
  const [bannerFilter, setBannerFilter] = useState<'active' | 'archived'>('active');

  const [promoSearchQuery, setPromoSearchQuery] = useState('');
  const [couponStatusFilter, setCouponStatusFilter] = useState<CouponStatusFilter>('ALL');
  const [settlementReceipt, setSettlementReceipt] = useState<any | null>(null);
  const [isTranslating, setIsTranslating] = useState(false);
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);

  const getPromoVal = (val: any): string => {
    return getRenderLocal(activeLanguage)(val);
  };

  const getEditingCouponDesc = (lang: 'en' | 'si' | 'ta') => {
    if (!editingCoupon?.description) return '';
    if (typeof editingCoupon.description === 'string') return lang === 'en' ? editingCoupon.description : '';
    return editingCoupon.description[lang] || '';
  };

  const setEditingCouponDesc = (lang: 'en' | 'si' | 'ta', val: string) => {
    if (!editingCoupon) return;
    const current = typeof editingCoupon.description === 'string' ? { en: editingCoupon.description, si: '', ta: '' } : { en: '', si: '', ta: '', ...editingCoupon.description };
    current[lang] = val;
    setEditingCoupon({ ...editingCoupon, description: current });
  };

  const activeCouponsCount = (db.coupons || []).filter(c => c.isActive !== false).length;
  const activePromotersCount = (db.referralPromoters || []).filter(p => p.isActive !== false).length;
  const activeBannersCount = (db.announcements || []).filter(b => b.isActive !== false).length;

  const bannerQuota = resolveBannerQuota({ config: db.config });
  const maxBannersLimit = bannerQuota.maxBanners;
  const isBannerQuotaUnlimited = bannerQuota.isUnlimited;

  const checkFreeTierLimit = (type: 'coupon' | 'promoter' | 'banner'): boolean => {
    if (type === 'coupon' && activeCouponsCount >= 2) {
      setShowUpgradeModal(true);
      return false;
    }
    if (type === 'promoter' && activePromotersCount >= 2) {
      setShowUpgradeModal(true);
      return false;
    }
    if (type === 'banner' && !isBannerQuotaUnlimited && activeBannersCount >= maxBannersLimit) {
      setShowUpgradeModal(true);
      return false;
    }
    return true;
  };

  const handleTriggerUpgradeRequest = async () => {
    try {
      const res = await fetch('/api/v1/upgrades/request', {
        method: 'POST',
        headers: getPortalAuthHeaders(),
        credentials: 'include',
        body: JSON.stringify({
          requestType: 'banner_quota',
          targetPlan: 'pro',
          requestedLimits: { banners: 10 },
          note: 'Admin requested limit upgrade for Coupons, Promoters, and Announcement Banners.'
        })
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json?.success) {
        triggerStatus(json?.error || `Failed to submit promotion quota upgrade request (HTTP ${res.status}).`, 'error');
        return;
      }

      const updatedConfig = { ...db.config, upgradeRequested: true };
      const audit = {
        id: generateAuditLogId(),
        action: 'Enterprise Upgrade Requested',
        details: `Admin requested limit upgrade (${json.request?.id || 'pending'}) for Coupons, Promoters, and Announcement Banners`,
        user: 'System Admin',
        timestamp: new Date().toISOString()
      };
      onSaveDb({ ...db, config: updatedConfig, auditLogs: [audit, ...(db.auditLogs || [])] });
      setShowUpgradeModal(false);
      triggerStatus(t('promo_upgrade_toast') || 'Quota upgrade request submitted for Super Admin review.', 'success');
    } catch (err: any) {
      triggerStatus(err?.message || 'Network error submitting quota upgrade request.', 'error');
    }
  };

  const handleAutoTranslateCouponField = async (sourceText: string, fieldKey: 'name' | 'description') => {
    if (!sourceText) {
      triggerStatus(t('promo_translate_en_first'), 'error');
      return;
    }
    if (!editingCoupon) return;
    try {
      setIsTranslating(true);
      const resSi = await fetch('/api/translate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: sourceText, targetLang: 'si' })
      });
      const dataSi = await resSi.json();

      const resTa = await fetch('/api/translate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: sourceText, targetLang: 'ta' })
      });
      const dataTa = await resTa.json();

      if (fieldKey === 'name') {
        setEditingCoupon({
          ...editingCoupon,
          name: { en: sourceText, si: dataSi.translation || '', ta: dataTa.translation || '' }
        });
      } else {
        setEditingCoupon({
          ...editingCoupon,
          description: { en: sourceText, si: dataSi.translation || '', ta: dataTa.translation || '' }
        });
      }
      triggerStatus(t('promo_translate_success'), 'success');
    } catch (err) {
      triggerStatus(t('promo_translate_failed'), 'error');
    } finally {
      setIsTranslating(false);
    }
  };

  return {
    promoSubTab,
    setPromoSubTab,
    editingCoupon,
    setEditingCoupon,
    expandedCouponId,
    setExpandedCouponId,
    editingPromoter,
    setEditingPromoter,
    selectedPromoterForDetails,
    setSelectedPromoterForDetails,
    editingBanner,
    setEditingBanner,
    bannerFilter,
    setBannerFilter,
    promoSearchQuery,
    setPromoSearchQuery,
    couponStatusFilter,
    setCouponStatusFilter,
    settlementReceipt,
    setSettlementReceipt,
    isTranslating,
    showUpgradeModal,
    setShowUpgradeModal,
    getPromoVal,
    getEditingCouponDesc,
    setEditingCouponDesc,
    activeCouponsCount,
    activePromotersCount,
    activeBannersCount,
    maxBannersLimit,
    isBannerQuotaUnlimited,
    bannerQuota,
    checkFreeTierLimit,
    handleTriggerUpgradeRequest,
    handleAutoTranslateCouponField
  };
}
