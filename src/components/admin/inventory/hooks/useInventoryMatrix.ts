import { StoreDatabase, ProductVariant } from '../../../../types';
import { StockItem, InventoryAdjustmentLedger } from '../types';
import { generateAdjustmentId } from '../../../../utils/idGenerator';

interface UseInventoryMatrixProps {
  db: StoreDatabase;
  onSaveDb: (newDb: StoreDatabase) => void;
  triggerStatus: (text: string, type: 'success' | 'error') => void;
  t?: (key: string) => string;
  selectedParentProduct: string;
  customAttributes: { name: string; values: string[] }[];
  skuPatternPrefix: string;
  stockItems: StockItem[];
  ledgerEntries: InventoryAdjustmentLedger[];
  generatedSkus: any[];
  setGeneratedSkus: (skus: any[]) => void;
  setStockItems: (items: StockItem[]) => void;
  setLedgerEntries: (entries: InventoryAdjustmentLedger[]) => void;
  setSelectedParentProduct: (id: string) => void;
}

export function useInventoryMatrix({
  db,
  onSaveDb,
  triggerStatus,
  t = (k: string) => k,
  selectedParentProduct,
  customAttributes,
  skuPatternPrefix,
  stockItems,
  ledgerEntries,
  generatedSkus,
  setGeneratedSkus,
  setStockItems,
  setLedgerEntries,
  setSelectedParentProduct
}: UseInventoryMatrixProps) {
  const handleGenerateMatrix = () => {
    if (!selectedParentProduct) {
      triggerStatus(t('inv_toast_select_parent') || 'Please select a parent Product Master first!', 'error');
      return;
    }
    const parentProd = db.products.find(p => p.id === selectedParentProduct);
    if (!parentProd) return;

    const attrs = customAttributes.filter(a => a.values.length > 0);
    if (attrs.length === 0) {
      triggerStatus(t('inv_toast_define_attr') || 'Define at least one attribute and values first!', 'error');
      return;
    }

    const cartesian = (arrays: string[][]) =>
      arrays.reduce((acc, curr) => acc.flatMap(d => curr.map(e => [...d, e])), [[]] as string[][]);

    const combinations = cartesian(attrs.map(a => a.values));
    const newMatrix = combinations.map(combo => {
      const variantName = combo.join(' - ');
      const catCode = parentProd.categoryId.replace('cat-', '').toUpperCase().substring(0, 3);
      const parentShort = (typeof parentProd.name === 'string' ? parentProd.name : parentProd.name.en || '').replace(/[^a-zA-Z]/g, '').substring(0, 3).toUpperCase();
      const attrCodes = combo.map(v => v.replace(/[^a-zA-Z0-9]/g, '').substring(0, 3).toUpperCase()).join('-');
      const suggestedSku = `${skuPatternPrefix}-${catCode}-${parentShort}-${attrCodes}`.toUpperCase();

      return { sku_code: suggestedSku, variant_name: variantName, price: parentProd.price, stock: 30, immutable: false };
    });

    setGeneratedSkus(newMatrix);
    triggerStatus(`Successfully mapped ${newMatrix.length} prospective SKU combinations!`, 'success');
  };

  const handleCommitMatrix = () => {
    if (generatedSkus.length === 0) return;
    const existingSkus = stockItems.map(s => s.sku_code.toUpperCase());
    for (let skuObj of generatedSkus) {
      if (existingSkus.includes(skuObj.sku_code.toUpperCase())) {
        triggerStatus(`SKU Conflict Detected: "${skuObj.sku_code}" already exists!`, 'error');
        return;
      }
    }
    const parentProd = db.products.find(p => p.id === selectedParentProduct);
    if (!parentProd) return;

    const parentVariants: ProductVariant[] = [
      ...(parentProd.variants || []),
      ...generatedSkus.map(s => ({ sku: s.sku_code, name: s.variant_name, price: s.price, stock: s.stock }))
    ];

    const newStockItems: StockItem[] = [
      ...stockItems,
      ...generatedSkus.map(s => ({
        sku_code: s.sku_code,
        product_id: parentProd.id,
        variant_name: s.variant_name,
        warehouse_id: 'COLOMBO-HQ',
        quantity_on_hand: s.stock,
        quantity_reserved: 0,
        quantity_available: s.stock
      }))
    ];

    const newLedgerEntries = [...ledgerEntries];
    generatedSkus.forEach(s => {
      newLedgerEntries.push({
        adjustment_id: generateAdjustmentId(),
        sku_code: s.sku_code,
        warehouse_location_id: 'COLOMBO-HQ',
        quantity_before: 0,
        delta_quantity: s.stock,
        quantity_after: s.stock,
        unit_cost: parentProd.price * 0.6,
        reason_code_id: 'SUPPLIER_INTAKE',
        user_id: 'Admin Staff',
        source_channel: 'ADMIN_DASHBOARD',
        reference_document_id: 'PO-NEW-VARIANTS',
        admin_notes: `Matrix generation setup.`,
        status: 'APPROVED',
        created_at: new Date().toISOString()
      });
    });

    const updatedProducts = db.products.map(p => {
      if (p.id === parentProd.id) {
        return { ...p, variants: parentVariants, stock: parentVariants.reduce((sum, v) => sum + v.stock, 0) };
      }
      return p;
    });

    onSaveDb({ ...db, products: updatedProducts, stockItems: newStockItems, inventoryLedger: newLedgerEntries } as any);
    setStockItems(newStockItems);
    setLedgerEntries(newLedgerEntries);
    setGeneratedSkus([]);
    setSelectedParentProduct('');
    triggerStatus(t('inv_toast_matrix_committed') || 'Successfully committed variant matrix!', 'success');
  };

  return {
    handleGenerateMatrix,
    handleCommitMatrix
  };
}
