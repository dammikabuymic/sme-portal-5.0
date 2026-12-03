import React, { useState } from 'react';
import MerchantIndustrySelector from '../../MerchantIndustrySelector';
import { StoreDatabase } from '../../../../types';
import { AdminAppearanceCards } from './general/AdminAppearanceCards';
import { LogisticsAndReturnPolicyCards } from './general/LogisticsAndReturnPolicyCards';

interface GeneralSubTabProps {
  db: StoreDatabase;
  onSaveDb: (newDb: StoreDatabase) => void;
  triggerStatus: (text: string, type: 'success' | 'error') => void;
  activeLanguage: 'en' | 'si' | 'ta';
  onChangeLanguage?: (lang: 'en' | 'si' | 'ta') => void;
  defaultCourier: string;
  setDefaultCourier: (val: string) => void;
  deliveryTimeframe: string;
  setDeliveryTimeframe: (val: string) => void;
  onLogout?: () => void;
}

export function GeneralSubTab({
  db,
  onSaveDb,
  triggerStatus,
  activeLanguage,
  onChangeLanguage,
  defaultCourier,
  setDefaultCourier,
  deliveryTimeframe,
  setDeliveryTimeframe,
  onLogout
}: GeneralSubTabProps) {
  const [isSavingLogistics, setIsSavingLogistics] = useState(false);
  const [isSavingPolicy, setIsSavingPolicy] = useState(false);

  const initialPolicy = db.config?.returnPolicy || {
    enabled: true,
    windowDays: 14,
    restockingFeePercentage: 0,
    allowDefective: true,
    allowChangeOfMind: true,
    requireProofImages: false,
    policyNotes: 'All items must be in original condition with intact tamper seals.'
  };

  const [returnPolicyEnabled, setReturnPolicyEnabled] = useState(initialPolicy.enabled);
  const [returnWindowDays, setReturnWindowDays] = useState(initialPolicy.windowDays || 14);
  const [restockingFeePercentage, setRestockingFeePercentage] = useState(initialPolicy.restockingFeePercentage || 0);
  const [allowDefective, setAllowDefective] = useState(initialPolicy.allowDefective ?? true);
  const [allowChangeOfMind, setAllowChangeOfMind] = useState(initialPolicy.allowChangeOfMind ?? true);
  const [requireProofImages, setRequireProofImages] = useState(initialPolicy.requireProofImages ?? false);
  const [policyNotes, setPolicyNotes] = useState(initialPolicy.policyNotes || '');

  return (
    <div className="space-y-6">
      <MerchantIndustrySelector
        db={db}
        onSaveDb={onSaveDb}
        triggerStatus={triggerStatus}
        activeLanguage={activeLanguage}
      />

      <AdminAppearanceCards
        db={db}
        onSaveDb={onSaveDb}
        triggerStatus={triggerStatus}
        activeLanguage={activeLanguage}
        onChangeLanguage={onChangeLanguage}
      />

      <LogisticsAndReturnPolicyCards
        db={db}
        onSaveDb={onSaveDb}
        triggerStatus={triggerStatus}
        defaultCourier={defaultCourier}
        setDefaultCourier={setDefaultCourier}
        deliveryTimeframe={deliveryTimeframe}
        setDeliveryTimeframe={setDeliveryTimeframe}
        isSavingLogistics={isSavingLogistics}
        setIsSavingLogistics={setIsSavingLogistics}
        isSavingPolicy={isSavingPolicy}
        setIsSavingPolicy={setIsSavingPolicy}
        returnPolicyEnabled={returnPolicyEnabled}
        setReturnPolicyEnabled={setReturnPolicyEnabled}
        returnWindowDays={returnWindowDays}
        setReturnWindowDays={setReturnWindowDays}
        restockingFeePercentage={restockingFeePercentage}
        setRestockingFeePercentage={setRestockingFeePercentage}
        allowDefective={allowDefective}
        setAllowDefective={setAllowDefective}
        allowChangeOfMind={allowChangeOfMind}
        setAllowChangeOfMind={setAllowChangeOfMind}
        requireProofImages={requireProofImages}
        setRequireProofImages={setRequireProofImages}
        policyNotes={policyNotes}
        setPolicyNotes={setPolicyNotes}
        onLogout={onLogout}
      />
    </div>
  );
}
