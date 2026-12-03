import { StoreDatabase, District, Courier, PickupLocation, VariantCategoryConfig } from '../../../types';
import { AdminViewMode } from '../../../types/configSubtypes';
import { ResolvedAdminWorkspaceState } from '../../../utils/adminViewMode';

export type ConfigSubTab = 'banks' | 'couriers' | 'pickups' | 'districts' | 'general' | 'limits' | 'data_integrity' | 'variants' | 'audit_matrix';

export interface ConfigurationTabProps {
  db: StoreDatabase;
  onSaveDb: (newDb: StoreDatabase) => void;
  activeLanguage?: 'en' | 'si' | 'ta';
  onChangeLanguage?: (lang: 'en' | 'si' | 'ta') => void;
  onLogout?: () => void;
  triggerStatus: (text: string, type: 'success' | 'error') => void;
  getFeatureLimit?: (feature: any) => number;
  isFeatureLimitReached?: (feature: any) => boolean;
  configSubTab?: ConfigSubTab;
  setConfigSubTab?: (tab: ConfigSubTab) => void;
  initialSubTab?: ConfigSubTab;
  t?: (key: string) => string;
  renderLocal?: (val: any) => string;
  effectiveViewMode?: AdminViewMode;
  workspaceState?: ResolvedAdminWorkspaceState;
  onChangeViewMode?: (mode: AdminViewMode) => void;
  isUpdatingViewMode?: boolean;
}

export interface BankAccountState {
  id?: string;
  bankName: string;
  branchName?: string;
  accountNo: string;
  holderName: string;
  swiftCode?: string;
  active: boolean;
}

export interface PickupLocationState {
  id?: string;
  name: string;
  address: string;
  phone?: string;
  hours?: string;
}

export interface IntegrityData {
  status: 'HEALTHY' | 'WARNING';
  useNeon?: boolean;
  stats?: {
    products?: number;
    categories?: number;
    orders?: number;
    customers?: number;
    staff?: number;
  };
  integrityChecks?: {
    duplicateCustomers?: number;
    duplicateProducts?: number;
    garbageCustomers?: number;
    garbageProducts?: number;
  };
}
