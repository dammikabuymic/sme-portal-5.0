import { StoreDatabase } from '../../../types';

export interface InventoryTabProps {
  db: StoreDatabase;
  onSaveDb: (newDb: StoreDatabase) => void;
  activeLanguage: 'en' | 'si' | 'ta';
  triggerStatus: (text: string, type: 'success' | 'error') => void;
  t: (key: string) => string;
  renderLocal: (val: any) => string;
  externalSearchQuery?: string;
  quickAdjustIntent?: { key: number; adjustType: string } | null;
}

export interface StockItem {
  sku_code: string;
  product_id: string;
  variant_name: string;
  warehouse_id: string;
  quantity_on_hand: number;
  quantity_reserved: number;
  quantity_available: number;
  min_stock_level?: number;
  reorder_threshold?: number;
}

export interface InventoryAdjustmentLedger {
  adjustment_id: string;
  sku_code: string;
  warehouse_location_id: string;
  quantity_before: number;
  delta_quantity: number;
  quantity_after: number;
  unit_cost: number;
  reason_code_id: string;
  user_id: string;
  source_channel: string;
  reference_document_id?: string;
  admin_notes?: string;
  status: 'APPROVED' | 'PENDING_APPROVAL' | 'REJECTED';
  created_at: string;
}

export interface IndustryTemplate {
  id: string;
  name: string;
  defaultAttributes: {
    name: string;
    values: string[];
  }[];
}

export interface ReasonCode {
  id: string;
  name: string;
  direction: 'in' | 'out' | 'both';
  financialTag: string;
  requiresApprovalMsg: string;
}
