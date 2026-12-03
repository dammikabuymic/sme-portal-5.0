import { StoreDatabase } from '../../types';

export interface CmsTabProps {
  db: StoreDatabase;
  onSaveDb: (newDb: StoreDatabase) => void;
  getLocalVal: (field: any, lang: string) => string;
  cmsExpandOtherLangs: boolean;
  setCmsExpandOtherLangs: (expand: boolean) => void;
  onChangeLanguage?: (lang: 'en' | 'si' | 'ta') => void;
  triggerStatus: (msg: string, type: 'success' | 'error') => void;
  onViewStorefront?: () => void;
  t?: (key: string) => string;
  activeLanguage?: 'en' | 'si' | 'ta';
  initialTab?: 'header' | 'sections' | 'home' | 'shop' | 'about' | 'contact' | 'footer' | 'images' | 'preloader';
  quickCmsIntent?: { key: number; tab: 'header' | 'sections' | 'home' | 'shop' | 'about' | 'contact' | 'footer' | 'images' | 'preloader' } | null;
}
