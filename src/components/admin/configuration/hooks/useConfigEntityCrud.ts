import { Dispatch, SetStateAction } from 'react';
import { BankAccountState } from '../types';
import { District, Courier, PickupLocation, StoreDatabase } from '../../../../types';
import { ConfigService } from '../../../../services/configService';
import {
  generateDistrictId,
  generateCourierId,
  generatePickupId,
  generateBankId,
  generateAuditLogId
} from '../../../../utils/idGenerator';

interface UseConfigEntityCrudParams {
  db: StoreDatabase;
  onSaveDb: (newDb: StoreDatabase) => void;
  triggerStatus: (text: string, type: 'success' | 'error') => void;
  isFeatureLimitReached: (feature: string) => boolean;
  getFeatureLimit: (feature: string) => number;
  setEditingDistrict: Dispatch<SetStateAction<Partial<District> | null>>;
  setEditingCourier: Dispatch<SetStateAction<Partial<Courier> | null>>;
  setEditingPickupLocation: Dispatch<SetStateAction<Partial<PickupLocation> | null>>;
  setEditingBankAccount: Dispatch<SetStateAction<BankAccountState | null>>;
}

export function useConfigEntityCrud({
  db,
  onSaveDb,
  triggerStatus,
  isFeatureLimitReached,
  getFeatureLimit,
  setEditingDistrict,
  setEditingCourier,
  setEditingPickupLocation,
  setEditingBankAccount
}: UseConfigEntityCrudParams) {
  const handleSaveDistrict = (district: Partial<District>) => {
    let updatedDistricts = [...(db.districts || [])];
    const isNew = !district.id;

    if (isFeatureLimitReached('deliveryDistricts') && isNew) {
      const limit = getFeatureLimit('deliveryDistricts');
      triggerStatus(`Shipping District limit of ${limit} reached (Managed dynamically by Central CMS). Contact Admin to expand or upgrade license in settings!`, 'error');
      return;
    }

    const newId = district.id || generateDistrictId();
    const districtToSave = { ...district, id: newId } as District;

    if (isNew) {
      updatedDistricts.push(districtToSave);
    } else {
      updatedDistricts = updatedDistricts.map(d => d.id === district.id ? districtToSave : d);
    }

    const updatedDb = { ...db, districts: updatedDistricts };
    if (!updatedDb.auditLogs) updatedDb.auditLogs = [];
    updatedDb.auditLogs.unshift({
      id: generateAuditLogId(),
      user: 'Merchant Admin',
      action: isNew ? 'District Added' : 'District Updated',
      details: `${isNew ? 'Added new' : 'Updated'} district: ${district.name} with delivery fee Rs. ${district.deliveryFee}`,
      timestamp: new Date().toISOString()
    });

    onSaveDb(updatedDb);
    setEditingDistrict(null);
    triggerStatus(`District "${district.name}" saved successfully!`, 'success');
  };

  const handleDeleteDistrict = (id: string, name: string) => {
    if (!window.confirm(`Are you sure you want to remove the shipping district: "${name}"?`)) return;
    const updatedDistricts = (db.districts || []).filter(d => d.id !== id);
    const updatedDb = { ...db, districts: updatedDistricts };
    if (!updatedDb.auditLogs) updatedDb.auditLogs = [];
    updatedDb.auditLogs.unshift({
      id: generateAuditLogId(),
      user: 'Merchant Admin',
      action: 'District Deleted',
      details: `Deleted shipping district: ${name}`,
      timestamp: new Date().toISOString()
    });
    onSaveDb(updatedDb);
    triggerStatus(`District "${name}" deleted!`, 'success');
  };

  const handleSaveCourier = (courier: Partial<Courier>) => {
    let updatedCouriers = [...(db.couriers || [])];
    const isNew = !courier.id;

    if (isFeatureLimitReached('couriers') && isNew) {
      const limit = getFeatureLimit('couriers');
      triggerStatus(`Courier Partner limit of ${limit} reached (Managed dynamically by Central CMS). Contact Admin to expand or upgrade license in settings!`, 'error');
      return;
    }

    const newId = courier.id || generateCourierId();
    const courierToSave = { ...courier, id: newId } as Courier;

    if (isNew) {
      updatedCouriers.push(courierToSave);
    } else {
      updatedCouriers = updatedCouriers.map(c => c.id === courier.id ? courierToSave : c);
    }

    const updatedDb = { ...db, couriers: updatedCouriers };
    if (!updatedDb.auditLogs) updatedDb.auditLogs = [];
    updatedDb.auditLogs.unshift({
      id: generateAuditLogId(),
      user: 'Merchant Admin',
      action: isNew ? 'Courier Added' : 'Courier Updated',
      details: `${isNew ? 'Registered' : 'Updated'} courier partner: ${courier.name}`,
      timestamp: new Date().toISOString()
    });

    onSaveDb(updatedDb);
    setEditingCourier(null);
    triggerStatus(`Courier partner "${courier.name}" saved successfully!`, 'success');
  };

  const handleDeleteCourier = (id: string, name: string) => {
    if (!window.confirm(`Are you sure you want to remove the courier partner: "${name}"?`)) return;
    const updatedCouriers = (db.couriers || []).filter(c => c.id !== id);
    const updatedDb = { ...db, couriers: updatedCouriers };
    if (!updatedDb.auditLogs) updatedDb.auditLogs = [];
    updatedDb.auditLogs.unshift({
      id: generateAuditLogId(),
      user: 'Merchant Admin',
      action: 'Courier Deleted',
      details: `Removed courier partner: ${name}`,
      timestamp: new Date().toISOString()
    });
    onSaveDb(updatedDb);
    triggerStatus(`Courier partner "${name}" removed!`, 'success');
  };

  const handleSavePickupLocation = (pickup: Partial<PickupLocation>) => {
    let updatedPickups = [...(db.pickupLocations || [])];
    const isNew = !pickup.id;

    if (isFeatureLimitReached('pickupLocations') && isNew) {
      const limit = getFeatureLimit('pickupLocations');
      triggerStatus(`Pickup Location limit of ${limit} reached (Managed dynamically by Central CMS). Contact Admin to expand or upgrade license in settings!`, 'error');
      return;
    }

    const newId = pickup.id || generatePickupId();
    const pickupToSave = { ...pickup, id: newId } as PickupLocation;

    if (isNew) {
      updatedPickups.push(pickupToSave);
    } else {
      updatedPickups = updatedPickups.map(p => p.id === pickup.id ? pickupToSave : p);
    }

    const updatedDb = { ...db, pickupLocations: updatedPickups };
    if (!updatedDb.auditLogs) updatedDb.auditLogs = [];
    updatedDb.auditLogs.unshift({
      id: generateAuditLogId(),
      user: 'Merchant Admin',
      action: isNew ? 'Pickup Location Added' : 'Pickup Location Updated',
      details: `${isNew ? 'Added' : 'Updated'} pick-up outlet: ${pickup.name}`,
      timestamp: new Date().toISOString()
    });

    onSaveDb(updatedDb);
    setEditingPickupLocation(null);
    triggerStatus(`Pickup Location "${pickup.name}" saved!`, 'success');
  };

  const handleDeletePickupLocation = (id: string, name: string) => {
    if (!window.confirm(`Are you sure you want to remove the pick-up location: "${name}"?`)) return;
    const updatedPickups = (db.pickupLocations || []).filter(p => p.id !== id);
    const updatedDb = { ...db, pickupLocations: updatedPickups };
    if (!updatedDb.auditLogs) updatedDb.auditLogs = [];
    updatedDb.auditLogs.unshift({
      id: generateAuditLogId(),
      user: 'Merchant Admin',
      action: 'Pickup Location Deleted',
      details: `Removed pick-up location: ${name}`,
      timestamp: new Date().toISOString()
    });
    onSaveDb(updatedDb);
    triggerStatus(`Pickup outlet "${name}" removed!`, 'success');
  };

  const handleSaveBankAccount = (bank: any) => {
    let updatedBanks = [...(db.config.bankAccounts || [])];
    const isNew = !bank.id;

    if (isFeatureLimitReached('bankAccounts') && isNew) {
      const limit = getFeatureLimit('bankAccounts');
      triggerStatus(`Bank Account limit of ${limit} reached (Managed dynamically by Central CMS). Contact Admin to expand or upgrade license in settings!`, 'error');
      return;
    }

    const newId = bank.id || generateBankId();
    const bankToSave = { ...bank, id: newId, active: bank.active !== undefined ? bank.active : true };

    if (isNew) {
      updatedBanks.push(bankToSave);
    } else {
      updatedBanks = updatedBanks.map(b => b.id === bank.id ? bankToSave : b);
    }

    const updatedDb = {
      ...db,
      config: {
        ...db.config,
        bankAccounts: updatedBanks
      },
      auditLogs: [
        {
          id: generateAuditLogId(),
          user: 'Merchant Admin',
          action: isNew ? 'Bank Account Added' : 'Bank Account Updated',
          details: `${isNew ? 'Added' : 'Updated'} bank account: ${bank.bankName} - Acc: ${bank.accountNo}`,
          timestamp: new Date().toISOString()
        },
        ...(db.auditLogs || [])
      ]
    };

    ConfigService.saveStoreConfig(updatedDb.config).catch(e => {
      console.warn('[ConfigService] Fallback bank account save:', e.message);
    });

    onSaveDb(updatedDb);
    setEditingBankAccount(null);
    triggerStatus(`Bank account "${bank.bankName}" saved successfully!`, 'success');
  };

  const handleDeleteBankAccount = (id: string, bankName: string) => {
    if (!window.confirm(`Are you sure you want to delete the bank account: "${bankName}"?`)) return;
    const updatedBanks = (db.config.bankAccounts || []).filter(b => b.id !== id);
    const updatedDb = {
      ...db,
      config: {
        ...db.config,
        bankAccounts: updatedBanks
      },
      auditLogs: [
        {
          id: generateAuditLogId(),
          user: 'Merchant Admin',
          action: 'Bank Account Deleted',
          details: `Deleted bank account: ${bankName}`,
          timestamp: new Date().toISOString()
        },
        ...(db.auditLogs || [])
      ]
    };
    ConfigService.saveStoreConfig(updatedDb.config).catch(e => {
      console.warn('[ConfigService] Fallback bank account delete:', e.message);
    });
    onSaveDb(updatedDb);
    triggerStatus(`Bank account "${bankName}" deleted!`, 'success');
  };

  return {
    handleSaveDistrict,
    handleDeleteDistrict,
    handleSaveCourier,
    handleDeleteCourier,
    handleSavePickupLocation,
    handleDeletePickupLocation,
    handleSaveBankAccount,
    handleDeleteBankAccount
  };
}
