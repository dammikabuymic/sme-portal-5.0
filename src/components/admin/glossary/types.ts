import { StoreDatabase, Glossary } from '../../../types';

export interface GlossaryTabProps {
  db: StoreDatabase;
  onSaveDb: (newDb: StoreDatabase) => void;
  activeLanguage: 'en' | 'si' | 'ta';
  triggerStatus: (text: string, type: 'success' | 'error') => void;
  t: (key: string) => string;
  renderLocal: (val: any) => string;
}
