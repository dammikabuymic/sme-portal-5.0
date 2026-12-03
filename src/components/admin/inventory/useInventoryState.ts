import { useState, useEffect, useRef } from 'react';
import { InventoryTabProps, StockItem, InventoryAdjustmentLedger } from './types';
import { INDUSTRY_TEMPLATES } from './constants';
import { useInventoryMatrix } from './hooks/useInventoryMatrix';
import { useInventoryAdjustments } from './hooks/useInventoryAdjustments';
import { generateAdjustmentId } from '../../../utils/idGenerator';

export function useInventoryState({ db, onSaveDb, triggerStatus, t, externalSearchQuery, quickAdjustIntent }: InventoryTabProps) {
  const [invTab, setInvTab] = useState<'dashboard' | 'matrix' | 'ledger' | 'approvals'>('dashboard');

  const [searchQuery, setSearchQuery] = useState(externalSearchQuery || '');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedWarehouse, setSelectedWarehouse] = useState<string>('all');
  const [discrepancyAlerts, setDiscrepancyAlerts] = useState<any[]>([]);
  const [stockCurrentPage, setStockCurrentPage] = useState<number>(1);
  const stockItemsPerPage = 10;
  const lastExtSearchRef = useRef(externalSearchQuery || '');
  const handledQuickAdjustRef = useRef<number>(0);

  useEffect(() => {
    if (externalSearchQuery !== undefined && externalSearchQuery !== lastExtSearchRef.current) {
      lastExtSearchRef.current = externalSearchQuery;
      setSearchQuery(externalSearchQuery);
      setStockCurrentPage(1);
    }
  }, [externalSearchQuery]);

  useEffect(() => {
    if (quickAdjustIntent && quickAdjustIntent.key !== handledQuickAdjustRef.current) {
      handledQuickAdjustRef.current = quickAdjustIntent.key;
      setInvTab('dashboard');
      setAdjustType(quickAdjustIntent.adjustType === 'damaged' ? 'DAMAGED_EXPIRED' : quickAdjustIntent.adjustType);
      setAdjustDelta(-1);
    }
  }, [quickAdjustIntent]);

  const [stockItems, setStockItems] = useState<StockItem[]>([]);
  const [ledgerEntries, setLedgerEntries] = useState<InventoryAdjustmentLedger[]>([]);

  const [reconstructionTime, setReconstructionTime] = useState<string>('');
  const [reconstructedStock, setReconstructedStock] = useState<Record<string, number> | null>(null);

  const [selectedParentProduct, setSelectedParentProduct] = useState<string>('');
  const [selectedTemplate, setSelectedTemplate] = useState<string>('spices');
  const [customAttributes, setCustomAttributes] = useState<{ name: string; values: string[] }[]>([]);
  const [newAttrName, setNewAttrName] = useState('');
  const [newAttrValue, setNewAttrValue] = useState('');
  const [activeAttrIndexForValue, setActiveAttrIndexForValue] = useState<number | null>(null);
  const [generatedSkus, setGeneratedSkus] = useState<any[]>([]);
  const [skuPatternPrefix, setSkuPatternPrefix] = useState('STR');

  const [selectedSkuToAdjust, setSelectedSkuToAdjust] = useState<string>('');
  const [skuAdjustSearchQuery, setSkuAdjustSearchQuery] = useState<string>('');
  const [adjustType, setAdjustType] = useState<string>('CYCLE_COUNT');
  const [adjustDelta, setAdjustDelta] = useState<number>(0);
  const [adjustNotes, setAdjustNotes] = useState<string>('');
  const [adjustUnitCost, setAdjustUnitCost] = useState<number>(500);
  const [adjustRefDoc, setAdjustRefDoc] = useState<string>('');
  const [adjustWarehouse, setAdjustWarehouse] = useState<string>('COLOMBO-HQ');

  const computeReservedStockFromOrders = (skuCode: string, productId: string) => {
    if (!db.orders || db.orders.length === 0) return 0;
    const activeOrders = db.orders.filter(o => 
      o.status === 'pending' || o.status === 'processing' || o.status === 'payment_pending'
    );
    let totalReserved = 0;
    activeOrders.forEach(ord => {
      ord.items?.forEach(item => {
        if (item.productId === productId || (item as any).sku === skuCode) {
          totalReserved += (item.quantity || 1);
        }
      });
    });
    return totalReserved;
  };

  useEffect(() => {
    let loadedStockItems: StockItem[] = (db as any).stockItems || [];
    let loadedLedger: InventoryAdjustmentLedger[] = (db as any).inventoryLedger || [];

    if (loadedStockItems.length === 0 && db.products.length > 0) {
      const initialItems: StockItem[] = [];
      const initialLedger: InventoryAdjustmentLedger[] = [];

      db.products.forEach(p => {
        if (p.variants && p.variants.length > 0) {
          p.variants.forEach(v => {
            const sku = v.sku || `${p.sku || 'PROD'}-${v.name.replace(/\s+/g, '-').toUpperCase()}`;
            const reserved = computeReservedStockFromOrders(sku, p.id);
            const qtyOnHand = v.stock || 0;
            initialItems.push({
              sku_code: sku,
              product_id: p.id,
              variant_name: v.name,
              warehouse_id: 'COLOMBO-HQ',
              quantity_on_hand: qtyOnHand,
              quantity_reserved: reserved,
              quantity_available: Math.max(0, qtyOnHand - reserved)
            });
          });
        } else {
          const sku = p.sku || `CEY-PROD-${p.id.toUpperCase()}`;
          const reserved = computeReservedStockFromOrders(sku, p.id);
          const qtyOnHand = p.stock || 0;
          initialItems.push({
            sku_code: sku,
            product_id: p.id,
            variant_name: 'Standard Unit',
            warehouse_id: 'COLOMBO-HQ',
            quantity_on_hand: qtyOnHand,
            quantity_reserved: reserved,
            quantity_available: Math.max(0, qtyOnHand - reserved)
          });
        }
      });

      initialItems.forEach(item => {
        initialLedger.push({
          adjustment_id: generateAdjustmentId(),
          sku_code: item.sku_code,
          warehouse_location_id: item.warehouse_id,
          quantity_before: 0,
          delta_quantity: item.quantity_on_hand,
          quantity_after: item.quantity_on_hand,
          unit_cost: 650,
          reason_code_id: 'SUPPLIER_INTAKE',
          user_id: 'System Autoload',
          source_channel: 'SYSTEM_BOOT',
          reference_document_id: 'PO-INIT-2026',
          admin_notes: 'Initial systemic baseline stock migration.',
          status: 'APPROVED',
          created_at: new Date(Date.now() - 1000 * 60 * 60 * 48).toISOString()
        });
      });

      setStockItems(initialItems);
      setLedgerEntries(initialLedger);
      onSaveDb({ ...db, stockItems: initialItems, inventoryLedger: initialLedger } as any);
    } else {
      const syncedItems = [...loadedStockItems.map(item => {
        const reserved = computeReservedStockFromOrders(item.sku_code, item.product_id);
        return {
          ...item,
          quantity_reserved: reserved,
          quantity_available: Math.max(0, item.quantity_on_hand - reserved)
        };
      })];

      // Auto-discover and add any missing product variants from db.products
      let addedNewVariant = false;
      db.products.forEach(p => {
        if (p.variants && p.variants.length > 0) {
          p.variants.forEach(v => {
            const sku = v.sku || `${p.sku || 'PROD'}-${v.name.replace(/\s+/g, '-').toUpperCase()}`;
            const exists = syncedItems.some(i => i.sku_code === sku || (i.product_id === p.id && i.variant_name === v.name));
            if (!exists) {
              const reserved = computeReservedStockFromOrders(sku, p.id);
              const qtyOnHand = v.stock || 0;
              syncedItems.push({
                sku_code: sku,
                product_id: p.id,
                variant_name: v.name,
                warehouse_id: 'COLOMBO-HQ',
                quantity_on_hand: qtyOnHand,
                quantity_reserved: reserved,
                quantity_available: Math.max(0, qtyOnHand - reserved)
              });
              addedNewVariant = true;
            }
          });
        }
      });

      setStockItems(syncedItems);
      setLedgerEntries(loadedLedger);
      if (addedNewVariant) {
        onSaveDb({ ...db, stockItems: syncedItems } as any);
      }
    }
  }, [db]);

  useEffect(() => {
    const templ = INDUSTRY_TEMPLATES.find(t => t.id === selectedTemplate);
    if (templ) {
      setCustomAttributes(JSON.parse(JSON.stringify(templ.defaultAttributes)));
    }
  }, [selectedTemplate]);

  useEffect(() => {
    if (ledgerEntries.length === 0) return;
    const alerts: any[] = [];
    ledgerEntries.forEach(entry => {
      if (entry.user_id !== 'System Autoload') {
        const d = new Date(entry.created_at);
        const hours = d.getHours();
        if (hours >= 19 || hours < 7) {
          alerts.push({
            type: 'warning',
            title: 'Off-Hours Warehouse Movement Logged',
            message: `Manual adjustment of ${entry.delta_quantity} on SKU "${entry.sku_code}" executed at ${d.toLocaleTimeString()} by ${entry.user_id}.`,
            sku: entry.sku_code,
            time: entry.created_at
          });
        }
      }
    });

    const skuAdjustmentTimes: Record<string, number[]> = {};
    ledgerEntries.forEach(entry => {
      const timeMs = new Date(entry.created_at).getTime();
      if (!skuAdjustmentTimes[entry.sku_code]) skuAdjustmentTimes[entry.sku_code] = [];
      skuAdjustmentTimes[entry.sku_code].push(timeMs);
    });

    Object.keys(skuAdjustmentTimes).forEach(sku => {
      const times = skuAdjustmentTimes[sku].sort();
      for (let i = 0; i < times.length - 2; i++) {
        if (times[i + 2] - times[i] < 24 * 60 * 60 * 1000) {
          alerts.push({
            type: 'danger',
            title: 'High-Frequency Inventory Adjustments Detected',
            message: `SKU "${sku}" was adjusted 3+ times in a 24-hour window.`,
            sku,
            time: new Date(times[i + 2]).toISOString()
          });
          break;
        }
      }
    });

    setDiscrepancyAlerts(alerts);
  }, [ledgerEntries]);

  // Delegated Matrix Generator
  const { handleGenerateMatrix, handleCommitMatrix } = useInventoryMatrix({
    db,
    onSaveDb,
    triggerStatus,
    t,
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
  });

  // Delegated Stock Adjustments & Reconstruction
  const { handleReconstructStock, handleAdjustStock, handleApproveReject } = useInventoryAdjustments({
    db,
    onSaveDb,
    triggerStatus,
    t,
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
  });

  const filteredItems = stockItems.filter(item => {
    const prod = db.products.find(p => p.id === item.product_id);
    const prodName = prod ? (typeof prod.name === 'string' ? prod.name : prod.name.en || '') : '';
    const matchesSearch = item.sku_code.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          item.variant_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          prodName.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesWarehouse = selectedWarehouse === 'all' || item.warehouse_id === selectedWarehouse;
    const matchesCategory = selectedCategory === 'all' || (prod && prod.categoryId === selectedCategory);
    return matchesSearch && matchesWarehouse && matchesCategory;
  });

  const totalPages = Math.ceil(filteredItems.length / stockItemsPerPage) || 1;
  const paginatedItems = filteredItems.slice((stockCurrentPage - 1) * stockItemsPerPage, stockCurrentPage * stockItemsPerPage);

  return {
    invTab, setInvTab, searchQuery, setSearchQuery, selectedCategory, setSelectedCategory,
    selectedWarehouse, setSelectedWarehouse, discrepancyAlerts, stockCurrentPage, setStockCurrentPage,
    stockItemsPerPage, stockItems, setStockItems, ledgerEntries, reconstructionTime, setReconstructionTime,
    reconstructedStock, setReconstructedStock, selectedParentProduct, setSelectedParentProduct,
    selectedTemplate, setSelectedTemplate, customAttributes, setCustomAttributes, newAttrName, setNewAttrName,
    newAttrValue, setNewAttrValue, activeAttrIndexForValue, setActiveAttrIndexForValue, generatedSkus, setGeneratedSkus,
    skuPatternPrefix, setSkuPatternPrefix, selectedSkuToAdjust, setSelectedSkuToAdjust, skuAdjustSearchQuery, setSkuAdjustSearchQuery,
    adjustType, setAdjustType, adjustDelta, setAdjustDelta, adjustNotes, setAdjustNotes, adjustUnitCost, setAdjustUnitCost,
    adjustRefDoc, setAdjustRefDoc, adjustWarehouse, setAdjustWarehouse, handleGenerateMatrix, handleCommitMatrix,
    handleReconstructStock, handleAdjustStock, handleApproveReject, filteredItems, totalPages, paginatedItems
  };
}
