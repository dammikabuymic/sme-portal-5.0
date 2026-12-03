import { StoreDatabase } from '../../../../types';

export interface CentralImportProps {
  db: StoreDatabase;
  onSaveDb: (newDb: StoreDatabase) => void;
  triggerStatus: (msg: string, status: 'success' | 'error' | 'sync') => void;
}

export interface ImportOptions {
  products: boolean;
  categories: boolean;
  districts: boolean;
  couriers: boolean;
  pickupLocations: boolean;
  bankAccounts: boolean;
  coupons: boolean;
  promoters: boolean;
  config: boolean;
  glossary: boolean;
  clearExistingOrders: boolean;
  clearExistingAuditLogs: boolean;
  mode: 'merge' | 'replace';
}
