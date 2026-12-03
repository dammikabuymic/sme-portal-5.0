import { StoreDatabase, LocalizedString } from '../../../types';

export interface FinanceTabProps {
  db: StoreDatabase;
  onSaveDb: (newDb: StoreDatabase) => void;
  triggerStatus: (text: string, type: 'success' | 'error') => void;
  renderLocal: (str: string | LocalizedString) => string;
  t?: (key: string) => string;
  activeLanguage?: 'en' | 'si' | 'ta';
}
