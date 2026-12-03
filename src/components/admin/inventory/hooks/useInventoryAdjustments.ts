import { StoreDatabase } from '../../../../types';
import { StockItem, InventoryAdjustmentLedger } from '../types';
import { generateAdjustmentId } from '../../../../utils/idGenerator';

interface UseInventoryAdjustmentsProps {
  db: StoreDatabase;
  onSaveDb: (newDb: StoreDatabase) => void;
  triggerStatus: (text: string, type: 'success' | 'error') => void;
  t?: (key: string) => string;
  stockItems: StockItem[];
  ledgerEntries: InventoryAdjustmentLedger[];
  selectedSkuToAdjust: string;
  adjustDelta: number;
  adjustUnitCost: number;
  adjustType: string;
  adjustWarehouse: string;
  adjustRefDoc: string;
  adjustNotes: string;
  reconstructionTime: string;
  setStockItems: (items: StockItem[]) => void;
  setLedgerEntries: (entries: InventoryAdjustmentLedger[]) => void;
  setAdjustDelta: (delta: number) => void;
  setAdjustNotes: (notes: string) => void;
  setReconstructedStock: (stock: Record<string, number> | null) => void;
}

export function useInventoryAdjustments({
  db,
  onSaveDb,
  triggerStatus,
  t = (k: string) => k,
  stockItems,
  ledgerEntries,
  selectedSkuToAdjust,
  adjustDelta,
  adjustUnitCost,
  adjustType,
  adjustWarehouse,
  adjustRefDoc,
  adjustNotes,
  reconstructionTime,
  setStockItems,
  setLedgerEntries,
  setAdjustDelta,
  setAdjustNotes,
  setReconstructedStock
}: UseInventoryAdjustmentsProps) {
  const handleReconstructStock = () => {
    if (!reconstructionTime) {
      triggerStatus(t('inv_toast_select_date') || 'Please select a valid date/time first.', 'error');
      return;
    }
    const targetMs = new Date(reconstructionTime).getTime();
    if (isNaN(targetMs)) return;

    const reconstruction: Record<string, number> = {};
    const entriesBySku: Record<string, InventoryAdjustmentLedger[]> = {};
    ledgerEntries.forEach(entry => {
      if (entry.status === 'APPROVED') {
        if (!entriesBySku[entry.sku_code]) entriesBySku[entry.sku_code] = [];
        entriesBySku[entry.sku_code].push(entry);
      }
    });

    Object.keys(entriesBySku).forEach(sku => {
      const sum = entriesBySku[sku]
        .filter(entry => new Date(entry.created_at).getTime() <= targetMs)
        .reduce((total, entry) => total + entry.delta_quantity, 0);
      reconstruction[sku] = sum;
    });

    setReconstructedStock(reconstruction);
    triggerStatus(`${t('inv_toast_recon_done') || 'Inventory reconstructed successfully!'} (${new Date(reconstructionTime).toLocaleString()})`, 'success');
  };

  const handleAdjustStock = () => {
    if (!selectedSkuToAdjust || adjustDelta === 0) return;
    const item = stockItems.find(s => s.sku_code === selectedSkuToAdjust);
    if (!item) return;

    const calculatedValue = Math.abs(adjustDelta) * adjustUnitCost;
    const requiresApproval = Math.abs(adjustDelta) >= 20 || calculatedValue >= 50000 || adjustType === 'THEFT_SHRINKAGE';

    const newEntry: InventoryAdjustmentLedger = {
      adjustment_id: generateAdjustmentId(),
      sku_code: selectedSkuToAdjust,
      warehouse_location_id: adjustWarehouse,
      quantity_before: item.quantity_on_hand,
      delta_quantity: adjustDelta,
      quantity_after: item.quantity_on_hand + adjustDelta,
      unit_cost: adjustUnitCost,
      reason_code_id: adjustType,
      user_id: 'Admin Manager',
      source_channel: 'ADMIN_DASHBOARD',
      reference_document_id: adjustRefDoc || undefined,
      admin_notes: adjustNotes || 'Manual ledger correction.',
      status: requiresApproval ? 'PENDING_APPROVAL' : 'APPROVED',
      created_at: new Date().toISOString()
    };

    let updatedStockItems = [...stockItems];
    if (!requiresApproval) {
      updatedStockItems = updatedStockItems.map(s => {
        if (s.sku_code === selectedSkuToAdjust) {
          const newQty = Math.max(0, s.quantity_on_hand + adjustDelta);
          return { ...s, quantity_on_hand: newQty, quantity_available: Math.max(0, newQty - s.quantity_reserved) };
        }
        return s;
      });
      setStockItems(updatedStockItems);
    }

    const updatedLedger = [newEntry, ...ledgerEntries];
    setLedgerEntries(updatedLedger);
    onSaveDb({ ...db, stockItems: updatedStockItems, inventoryLedger: updatedLedger } as any);
    setAdjustDelta(0);
    setAdjustNotes('');
    triggerStatus(
      requiresApproval
        ? (t('inv_toast_adj_pending') || 'Adjustment logged & routed for Supervisor Approval!')
        : (t('inv_toast_adj_applied') || 'Stock adjustment applied!'),
      'success'
    );
  };

  const handleApproveReject = (adjId: string, action: 'APPROVE' | 'REJECT') => {
    const entry = ledgerEntries.find(e => e.adjustment_id === adjId);
    if (!entry) return;

    let updatedStockItems = [...stockItems];
    if (action === 'APPROVE') {
      updatedStockItems = updatedStockItems.map(s => {
        if (s.sku_code === entry.sku_code) {
          const newQty = Math.max(0, s.quantity_on_hand + entry.delta_quantity);
          return { ...s, quantity_on_hand: newQty, quantity_available: Math.max(0, newQty - s.quantity_reserved) };
        }
        return s;
      });
      setStockItems(updatedStockItems);
    }

    const updatedLedger = ledgerEntries.map(e => e.adjustment_id === adjId ? { ...e, status: action === 'APPROVE' ? ('APPROVED' as const) : ('REJECTED' as const) } : e);
    setLedgerEntries(updatedLedger);
    onSaveDb({ ...db, stockItems: updatedStockItems, inventoryLedger: updatedLedger } as any);
    triggerStatus(
      action === 'APPROVE'
        ? (t('inv_toast_approved') || 'Adjustment Approved & Stock Updated!')
        : (t('inv_toast_rejected') || 'Adjustment Rejected!'),
      'success'
    );
  };

  return {
    handleReconstructStock,
    handleAdjustStock,
    handleApproveReject
  };
}
