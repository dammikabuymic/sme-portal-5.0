import { StoreDatabase } from '../../types';

export interface AboutPageProps {
  db: StoreDatabase;
  renderLocal: (str: any) => string;
  layout: string;
  primaryColor: string;
  lang: 'en' | 'si' | 'ta';
}
