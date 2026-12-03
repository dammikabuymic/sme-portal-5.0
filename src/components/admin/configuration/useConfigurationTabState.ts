import { useState, useEffect } from 'react';
import { BankAccountState } from './types';
import { District, Courier, PickupLocation, VariantCategoryConfig, StoreDatabase } from '../../../types';
import { adminTranslations as importedTranslations } from '../adminTranslations';
import { useConfigurationIntegrity } from './hooks/useConfigurationIntegrity';
import { useConfigEntityCrud } from './hooks/useConfigEntityCrud';

interface UseConfigurationTabStateProps {
  db: StoreDatabase;
  onSaveDb: (newDb: StoreDatabase) => void;
  activeLanguage?: 'en' | 'si' | 'ta';
  triggerStatus: (text: string, type: 'success' | 'error') => void;
  initialSubTab?: string;
  onSubTabChange?: (subTab: any) => void;
}

export function useConfigurationTabState({
  db,
  onSaveDb,
  activeLanguage = 'en',
  triggerStatus,
  initialSubTab = 'general',
  onSubTabChange
}: UseConfigurationTabStateProps) {
  const [configSubTab, setConfigSubTabState] = useState<string>(initialSubTab);

  useEffect(() => {
    if (initialSubTab) {
      setConfigSubTabState(initialSubTab);
    }
  }, [initialSubTab]);

  const setConfigSubTab = (tab: string) => {
    setConfigSubTabState(tab);
    if (onSubTabChange) {
      onSubTabChange(tab);
    }
  };

  const getFeatureLimit = (feature: string) => {
    const defaultLimits: Record<string, number> = {
      products: 100,
      categories: 20,
      couriers: 5,
      pickupLocations: 5,
      deliveryDistricts: 25,
      bankAccounts: 5,
      adminUsers: 3
    };
    const limits = db?.config?.featureLimits as Record<string, number> | undefined || (db?.config as any)?.limits;
    return limits?.[feature] ?? defaultLimits[feature] ?? 100;
  };

  const isFeatureLimitReached = (feature: string) => {
    if (db?.config?.limitsActive === false) return false;
    const limit = getFeatureLimit(feature);
    if (feature === 'products') return (db?.products?.length || 0) >= limit;
    if (feature === 'categories') return (db?.categories?.length || 0) >= limit;
    if (feature === 'couriers') return (db?.couriers?.length || 0) >= limit;
    if (feature === 'pickupLocations') return (db?.pickupLocations?.length || 0) >= limit;
    if (feature === 'deliveryDistricts') return (db?.districts?.length || 0) >= limit;
    if (feature === 'bankAccounts') return (db?.config?.bankAccounts?.length || 0) >= limit;
    if (feature === 'adminUsers') return (db?.staff?.length || (db as any)?.users?.length || 0) >= limit;
    return false;
  };

  const [editingBankAccount, setEditingBankAccount] = useState<BankAccountState | null>(null);
  const [editingCourier, setEditingCourier] = useState<Partial<Courier> | null>(null);
  const [editingPickupLocation, setEditingPickupLocation] = useState<Partial<PickupLocation> | null>(null);
  const [editingDistrict, setEditingDistrict] = useState<Partial<District> | null>(null);

  const [shippingFirstKg, setShippingFirstKg] = useState<number>(db.config.shippingFirstKgCharge ?? 350);
  const [shippingAdditionalKg, setShippingAdditionalKg] = useState<number>(db.config.shippingAdditionalKgCharge ?? 150);
  const [defaultCourier, setDefaultCourier] = useState(db.config.defaultCourier || 'Pronto');
  const [deliveryTimeframe, setDeliveryTimeframe] = useState(db.config.deliveryTimeframe || '2-4 Business Days');

  const [showAddVariantModal, setShowAddVariantModal] = useState(false);
  const [newVariantName, setNewVariantName] = useState('');
  const [newVariantIndustry, setNewVariantIndustry] = useState('all');
  const [newVariantIndustries, setNewVariantIndustries] = useState<string[]>(['all']);
  const [newVariantOptionsText, setNewVariantOptionsText] = useState('');
  const [editingVariantCategory, setEditingVariantCategory] = useState<VariantCategoryConfig | null>(null);
  const [editVariantOptionsText, setEditVariantOptionsText] = useState<string>('');
  const [showOtherVariants, setShowOtherVariants] = useState<boolean>(false);

  const {
    integrityData,
    integrityLoading,
    isSweeping,
    isSeeding,
    fetchIntegrityData,
    handleIntegritySweep,
    handleIntegritySeed
  } = useConfigurationIntegrity({
    onSaveDb,
    triggerStatus
  });

  const crud = useConfigEntityCrud({
    db,
    onSaveDb,
    triggerStatus,
    isFeatureLimitReached,
    getFeatureLimit,
    setEditingDistrict,
    setEditingCourier,
    setEditingPickupLocation,
    setEditingBankAccount
  });

  useEffect(() => {
    if (db.config.shippingFirstKgCharge !== undefined) {
      setShippingFirstKg(db.config.shippingFirstKgCharge);
    }
    if (db.config.shippingAdditionalKgCharge !== undefined) {
      setShippingAdditionalKg(db.config.shippingAdditionalKgCharge);
    }
  }, [db.config.shippingFirstKgCharge, db.config.shippingAdditionalKgCharge]);

  useEffect(() => {
    if (configSubTab === 'data_integrity') {
      fetchIntegrityData();
    }
  }, [configSubTab]);

  const renderLocal = (val: any) => {
    if (!val) return '';
    if (typeof val === 'string') return val;
    return val[activeLanguage] || val['en'] || '';
  };

  const t = (key: string): string => {
    const businessName = renderLocal(db.config.title) || 'Storefront';
    if (importedTranslations[key]) {
      const rawText = importedTranslations[key][activeLanguage] || importedTranslations[key]['en'];
      return rawText
        .replace(/Ceylon Organics/g, businessName)
        .replace(/සිලෝන් ඕගැනික්ස්/g, businessName)
        .replace(/சிலோன் ஆர்கானிக்ஸ்/g, businessName);
    }
    return key;
  };

  return {
    t,
    renderLocal,
    configSubTab,
    setConfigSubTab,
    getFeatureLimit,
    isFeatureLimitReached,
    editingBankAccount,
    setEditingBankAccount,
    editingCourier,
    setEditingCourier,
    editingPickupLocation,
    setEditingPickupLocation,
    editingDistrict,
    setEditingDistrict,
    shippingFirstKg,
    setShippingFirstKg,
    shippingAdditionalKg,
    setShippingAdditionalKg,
    defaultCourier,
    setDefaultCourier,
    deliveryTimeframe,
    setDeliveryTimeframe,
    integrityData,
    integrityLoading,
    isSweeping,
    isSeeding,
    showAddVariantModal,
    setShowAddVariantModal,
    newVariantName,
    setNewVariantName,
    newVariantIndustry,
    setNewVariantIndustry,
    newVariantIndustries,
    setNewVariantIndustries,
    newVariantOptionsText,
    setNewVariantOptionsText,
    editingVariantCategory,
    setEditingVariantCategory,
    editVariantOptionsText,
    setEditVariantOptionsText,
    showOtherVariants,
    setShowOtherVariants,
    ...crud,
    fetchIntegrityData,
    handleIntegritySweep,
    handleIntegritySeed
  };
}
