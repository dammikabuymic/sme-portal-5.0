import { StoreDatabase, Staff } from '../../../types';

export interface StaffTabProps {
  db: StoreDatabase;
  onSaveDb: (newDb: StoreDatabase) => void;
  triggerStatus: (text: string, type: 'success' | 'error') => void;
  isFeatureLimitReached: (feature: 'adminUsers') => boolean;
  getFeatureLimit: (feature: 'adminUsers') => number;
  t?: (key: string) => string;
  activeLanguage?: 'en' | 'si' | 'ta';
  renderLocal?: (val: any) => string;
}
