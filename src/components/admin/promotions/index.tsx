import React from 'react';
import { PromotionsTabProps } from './types';
import { usePromotionsState } from './usePromotionsState';
import { PromotionsHeader } from './components/PromotionsHeader';
import { CouponsSubTab } from './components/CouponsSubTab';
import { PromotersSubTab } from './components/PromotersSubTab';
import { TrackingSubTab } from './components/TrackingSubTab';
import { BannerSubTab } from './components/BannerSubTab';
import { PromoterDetailsModal } from './components/PromoterDetailsModal';
import { UpgradeModal, SettlementReceiptModal } from './components/PromotionsModals';

export function PromotionsTab(props: PromotionsTabProps) {
  const { db, onSaveDb, triggerStatus } = props;
  const state = usePromotionsState(props);

  return (
    <div className="space-y-6 text-left">
      <PromotionsHeader
        promoSubTab={state.promoSubTab}
        setPromoSubTab={state.setPromoSubTab}
        promoSearchQuery={state.promoSearchQuery}
        setPromoSearchQuery={state.setPromoSearchQuery}
        couponsCount={(db.coupons || []).length}
        promotersCount={(db.referralPromoters || []).length}
        trackingCount={(db.referralTracking || []).length}
        bannersCount={(db.announcements || []).length}
        t={props.t}
      />

      {state.promoSubTab === 'coupons' && (
        <CouponsSubTab
          db={db}
          onSaveDb={onSaveDb}
          triggerStatus={triggerStatus}
          activeCouponsCount={state.activeCouponsCount}
          checkFreeTierLimit={state.checkFreeTierLimit}
          editingCoupon={state.editingCoupon}
          setEditingCoupon={state.setEditingCoupon}
          expandedCouponId={state.expandedCouponId}
          setExpandedCouponId={state.setExpandedCouponId}
          promoSearchQuery={state.promoSearchQuery}
          setPromoSearchQuery={state.setPromoSearchQuery}
          couponStatusFilter={state.couponStatusFilter}
          setCouponStatusFilter={state.setCouponStatusFilter}
          setSelectedPromoterForDetails={state.setSelectedPromoterForDetails}
          getPromoVal={state.getPromoVal}
          getEditingCouponDesc={state.getEditingCouponDesc}
          setEditingCouponDesc={state.setEditingCouponDesc}
          isTranslating={state.isTranslating}
          handleAutoTranslateCouponField={state.handleAutoTranslateCouponField}
          t={props.t}
          activeLanguage={props.activeLanguage}
        />
      )}

      {state.promoSubTab === 'promoters' && (
        <PromotersSubTab
          db={db}
          onSaveDb={onSaveDb}
          triggerStatus={triggerStatus}
          activePromotersCount={state.activePromotersCount}
          checkFreeTierLimit={state.checkFreeTierLimit}
          editingPromoter={state.editingPromoter}
          setEditingPromoter={state.setEditingPromoter}
          setSelectedPromoterForDetails={state.setSelectedPromoterForDetails}
          promoSearchQuery={state.promoSearchQuery}
          t={props.t}
        />
      )}

      {state.promoSubTab === 'tracking' && (
        <TrackingSubTab
          db={db}
          onSaveDb={onSaveDb}
          triggerStatus={triggerStatus}
          promoSearchQuery={state.promoSearchQuery}
          setSettlementReceipt={state.setSettlementReceipt}
          t={props.t}
        />
      )}

      {state.promoSubTab === 'banner' && (
        <BannerSubTab
          db={db}
          onSaveDb={onSaveDb}
          triggerStatus={triggerStatus}
          activeBannersCount={state.activeBannersCount}
          maxBannersLimit={state.maxBannersLimit}
          isBannerQuotaUnlimited={state.isBannerQuotaUnlimited}
          onOpenUpgradeModal={() => state.setShowUpgradeModal(true)}
          checkFreeTierLimit={state.checkFreeTierLimit}
          editingBanner={state.editingBanner}
          setEditingBanner={state.setEditingBanner}
          bannerFilter={state.bannerFilter}
          setBannerFilter={state.setBannerFilter}
          getPromoVal={state.getPromoVal}
          t={props.t}
          activeLanguage={props.activeLanguage}
        />
      )}

      {state.selectedPromoterForDetails && (
        <PromoterDetailsModal
          promoter={state.selectedPromoterForDetails}
          db={db}
          onClose={() => state.setSelectedPromoterForDetails(null)}
          t={props.t}
        />
      )}

      <UpgradeModal
        show={state.showUpgradeModal}
        onClose={() => state.setShowUpgradeModal(false)}
        onTriggerUpgrade={state.handleTriggerUpgradeRequest}
        t={props.t}
      />

      <SettlementReceiptModal
        receipt={state.settlementReceipt}
        onClose={() => state.setSettlementReceipt(null)}
        t={props.t}
      />
    </div>
  );
}

export default PromotionsTab;
