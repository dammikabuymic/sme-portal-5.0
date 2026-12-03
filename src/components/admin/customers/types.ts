import React from 'react';
import { StoreDatabase, Customer, Order } from '../../../types';

export interface CustomersTabProps {
  db: StoreDatabase;
  onSaveDb: (newDb: StoreDatabase) => void;
  activeLanguage: 'en' | 'si' | 'ta';
  triggerStatus: (text: string, type: 'success' | 'error') => void;
  riskBlacklist: { phones: string[]; emails: string[] };
  setRiskBlacklist: React.Dispatch<React.SetStateAction<{ phones: string[]; emails: string[] }>> | ((val: { phones: string[]; emails: string[] }) => void);
  editingCustomer: Partial<Customer> | null;
  setEditingCustomer: (customer: Partial<Customer> | null) => void;
  t: (key: string) => string;
  initialCustomerId?: string;
  externalSearchQuery?: string;
}

export type CustomerSubTab = 'customers' | 'blacklist';
export type CustomerViewMode = 'table' | 'cards';
export type CustomerDetailTab = 'orders' | 'payment_pattern' | 'top_products' | 'crm_promos';
export type RegTimeframe = '24h' | '7d' | '30d' | '90d' | 'all';
export type CustomerSortBy = 'ltv_desc' | 'orders_desc' | 'name_asc' | 'newest' | 'risk_desc';
