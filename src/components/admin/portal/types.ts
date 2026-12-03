import { StoreDatabase } from '../../../types';

export interface AdminPortalProps {
  db: StoreDatabase;
  onSaveDb: (newDb: StoreDatabase) => void;
  activeLanguage?: 'en' | 'si' | 'ta';
  lang?: 'en' | 'si' | 'ta';
  setLang?: (lang: 'en' | 'si' | 'ta') => void;
  renderLocal?: (str: any) => string;
  previewLayout?: string | null;
  setPreviewLayout?: (layout: string | null) => void;
  onChangeLanguage?: (lang: 'en' | 'si' | 'ta') => void;
  onLogout?: (reason?: string) => void;
  onViewStorefront?: () => void;
  onRefreshDatabase?: () => void;
  superAdminOnly?: boolean;
  sessionTimeoutMinutes?: number;
}

export type AdminActiveTab =
  | 'overview'
  | 'products'
  | 'categories'
  | 'orders'
  | 'cloudinary'
  | 'settings'
  | 'glossary'
  | 'shipping'
  | 'staff'
  | 'audit'
  | 'configuration'
  | 'cms'
  | 'page_sections'
  | 'promotions'
  | 'superadmin'
  | 'select_template'
  | 'customize_template'
  | 'inventory'
  | 'customers'
  | 'inquiries'
  | 'returns'
  | 'platform_support'
  | 'finance'
  | 'reports';
