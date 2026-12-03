import { StoreDatabase, UploadedImage } from '../../../types';

export interface CloudinaryTabProps {
  db: StoreDatabase;
  onSaveDb: (newDb: StoreDatabase) => void;
  activeLanguage: 'en' | 'si' | 'ta';
  triggerStatus: (text: string, type: 'success' | 'error') => void;
  t: (key: string) => string;
  renderLocal: (val: any) => string;
}

export interface MediaStorageStats {
  count: number;
  totalBytes: number;
  totalMB: string;
  inUseCount: number;
  unusedCount: number;
  usagePercentage: number;
}
