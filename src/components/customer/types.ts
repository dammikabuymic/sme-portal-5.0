import { StoreDatabase, Customer, Order } from '../../types';

export interface CustomerDashboardProps {
  db: StoreDatabase;
  onSaveDb: (newDb: StoreDatabase) => void;
  loggedCustomer: Customer | null;
  onLoginCustomer: (customer: Customer) => void;
  onLogoutCustomer: () => void;
  renderLocal: (str: any) => string;
  onSearchInvoice: (order: Order) => void;
  primaryColor: string;
  layout: string;
  onRepurchase: (items: any[]) => void;
  onClose?: () => void;
  wishlistCount?: number;
  onOpenWishlist?: () => void;
  onRefreshDb?: () => void;
  activeLanguage?: 'en' | 'si' | 'ta';
  t?: (key: string) => string;
}
