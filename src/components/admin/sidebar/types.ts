import { StoreDatabase } from '../../../types';
import { AdminViewMode } from '../../../types/configSubtypes';

export interface SidebarProps {
  superAdminOnly: boolean;
  activeTab: string;
  setActiveTab: (tab: any) => void;
  isCreateMenuOpen: boolean;
  setIsCreateMenuOpen: (isOpen: boolean) => void;
  setEditingProduct: (product: any) => void;
  setCmsTab: (tab: any) => void;
  setEditingCustomer: (customer: any) => void;
  setInventoryAdjustType: (type: any) => void;
  db: StoreDatabase;
  t: (key: string) => string;
  triggerCentralUpgrade: () => void;
  purgeUnusedImages: () => void;
  setConfigSubTab?: (subTab: any) => void;
  superAdminSubTab?: string;
  setSuperAdminSubTab?: (subTab: string) => void;
  onLogout?: () => void;
  effectiveViewMode?: AdminViewMode;
}
