import { useState } from 'react';
import { CentralImportProps, ImportOptions } from './types';
import { generateAuditLogId } from '../../../../utils/idGenerator';

export function useCentralImportLogic({ db, onSaveDb, triggerStatus }: CentralImportProps) {
  const [importLog, setImportLog] = useState<string[]>([]);
  const [isImporting, setIsImporting] = useState(false);
  const [importSuccess, setImportSuccess] = useState(false);
  const [importPreviewData, setImportPreviewData] = useState<any | null>(null);
  const [importFileError, setImportFileError] = useState<string | null>(null);
  const [importOptions, setImportOptions] = useState<ImportOptions>({
    products: true,
    categories: true,
    districts: true,
    couriers: true,
    pickupLocations: true,
    bankAccounts: true,
    coupons: true,
    promoters: true,
    config: true,
    glossary: true,
    clearExistingOrders: false,
    clearExistingAuditLogs: false,
    mode: 'merge'
  });

  const readFileContent = (file: File) => {
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const text = event.target?.result as string;
        const parsed = JSON.parse(text);
        
        if (!parsed || typeof parsed !== 'object') {
          throw new Error('Invalid file format. File must be a valid JSON object.');
        }
        
        const hasMinimumKeys = ['products', 'categories', 'config', 'districts', 'couriers', 'pickupLocations'].some(k => k in parsed);
        if (!hasMinimumKeys) {
          throw new Error('Export file is missing standard Central CMS catalogs (products, categories, districts, etc.). Please verify your export file.');
        }
        
        setImportPreviewData(parsed);
        setImportFileError(null);
        setImportSuccess(false);
        setImportLog([]);
        triggerStatus('Master export file verified successfully!', 'success');
      } catch (err: any) {
        setImportFileError(err.message || 'Error parsing export file. Please make sure it is valid JSON.');
        setImportPreviewData(null);
        triggerStatus('File verification failed.', 'error');
      }
    };
    reader.readAsText(file);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    readFileContent(file);
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (!file) return;
    readFileContent(file);
  };

  const handleImportExecute = async () => {
    if (!importPreviewData) return;
    setIsImporting(true);
    setImportLog([]);
    
    const addLog = (msg: string) => {
      setImportLog(prev => [...prev, `[${new Date().toLocaleTimeString()}] ${msg}`]);
    };

    addLog('Initializing Central CMS Master Import Engine...');
    await new Promise(r => setTimeout(r, 600));

    try {
      const updatedDb = JSON.parse(JSON.stringify(db));

      if (importOptions.mode === 'replace') {
        addLog('Operating in FRESH DEPLOYMENT REPLACE mode. Resetting local database tables...');
        await new Promise(r => setTimeout(r, 400));
      } else {
        addLog('Operating in INCREMENTAL MERGE mode. Overlapping updates by Unique Identifiers...');
        await new Promise(r => setTimeout(r, 400));
      }

      if (importOptions.products && importPreviewData.products) {
        addLog(`Parsing products registry... Found ${importPreviewData.products.length} products.`);
        if (importOptions.mode === 'replace') {
          updatedDb.products = importPreviewData.products;
        } else {
          const productMap = new Map(updatedDb.products.map((p: any) => [p.id, p]));
          importPreviewData.products.forEach((p: any) => {
            productMap.set(p.id, p);
          });
          updatedDb.products = Array.from(productMap.values());
        }
        addLog('✔ Products synchronized successfully.');
        await new Promise(r => setTimeout(r, 300));
      }

      if (importOptions.categories && importPreviewData.categories) {
        addLog(`Parsing category taxonomy... Found ${importPreviewData.categories.length} categories.`);
        if (importOptions.mode === 'replace') {
          updatedDb.categories = importPreviewData.categories;
        } else {
          const catMap = new Map(updatedDb.categories.map((c: any) => [c.id, c]));
          importPreviewData.categories.forEach((c: any) => {
            catMap.set(c.id, c);
          });
          updatedDb.categories = Array.from(catMap.values());
        }
        addLog('✔ Categories synchronized successfully.');
        await new Promise(r => setTimeout(r, 300));
      }

      if (importOptions.districts && importPreviewData.districts) {
        addLog(`Parsing regional shipping districts... Found ${importPreviewData.districts.length} districts.`);
        if (importOptions.mode === 'replace') {
          updatedDb.districts = importPreviewData.districts;
        } else {
          const distMap = new Map(updatedDb.districts.map((d: any) => [d.id, d]));
          importPreviewData.districts.forEach((d: any) => {
            distMap.set(d.id, d);
          });
          updatedDb.districts = Array.from(distMap.values());
        }
        addLog('✔ Shipping districts synchronized successfully.');
        await new Promise(r => setTimeout(r, 200));
      }

      if (importOptions.couriers && importPreviewData.couriers) {
        addLog(`Parsing shipping couriers contract rates... Found ${importPreviewData.couriers.length} couriers.`);
        if (importOptions.mode === 'replace') {
          updatedDb.couriers = importPreviewData.couriers;
        } else {
          const courMap = new Map(updatedDb.couriers.map((c: any) => [c.id, c]));
          importPreviewData.couriers.forEach((c: any) => {
            courMap.set(c.id, c);
          });
          updatedDb.couriers = Array.from(courMap.values());
        }
        addLog('✔ Couriers synchronized successfully.');
        await new Promise(r => setTimeout(r, 200));
      }

      if (importOptions.pickupLocations && importPreviewData.pickupLocations) {
        addLog(`Parsing brick-and-mortar self-pickup outlets... Found ${importPreviewData.pickupLocations.length} locations.`);
        if (importOptions.mode === 'replace') {
          updatedDb.pickupLocations = importPreviewData.pickupLocations;
        } else {
          const pickMap = new Map(updatedDb.pickupLocations.map((p: any) => [p.id, p]));
          importPreviewData.pickupLocations.forEach((p: any) => {
            pickMap.set(p.id, p);
          });
          updatedDb.pickupLocations = Array.from(pickMap.values());
        }
        addLog('✔ Pickup locations synchronized successfully.');
        await new Promise(r => setTimeout(r, 200));
      }

      if (importOptions.config && importPreviewData.config) {
        addLog('Parsing global brand configuration, translations settings, and media details...');
        updatedDb.config = {
          ...updatedDb.config,
          ...importPreviewData.config
        };
        addLog('✔ Core brand configurations synchronized successfully.');
        await new Promise(r => setTimeout(r, 300));
      }

      if (importOptions.coupons && importPreviewData.coupons) {
        addLog(`Parsing coupon discount configurations... Found ${importPreviewData.coupons.length} coupons.`);
        if (importOptions.mode === 'replace') {
          updatedDb.coupons = importPreviewData.coupons;
        } else {
          const coupMap = new Map((updatedDb.coupons || []).map((c: any) => [c.id, c]));
          importPreviewData.coupons.forEach((c: any) => {
            coupMap.set(c.id, c);
          });
          updatedDb.coupons = Array.from(coupMap.values());
        }
        addLog('✔ Coupon records synchronized successfully.');
        await new Promise(r => setTimeout(r, 200));
      }

      if (importOptions.promoters && importPreviewData.referralPromoters) {
        addLog(`Parsing promoters and brand affiliates registry... Found ${importPreviewData.referralPromoters.length} promoters.`);
        if (importOptions.mode === 'replace') {
          updatedDb.referralPromoters = importPreviewData.referralPromoters;
        } else {
          const promMap = new Map((updatedDb.referralPromoters || []).map((p: any) => [p.id, p]));
          importPreviewData.referralPromoters.forEach((p: any) => {
            promMap.set(p.id, p);
          });
          updatedDb.referralPromoters = Array.from(promMap.values());
        }
        addLog('✔ Affiliate promoters synchronized successfully.');
        await new Promise(r => setTimeout(r, 200));
      }

      if (importOptions.glossary && importPreviewData.glossary) {
        addLog(`Parsing botanical terminology and translation glossary overrides... Found ${importPreviewData.glossary.length} items.`);
        if (importOptions.mode === 'replace') {
          updatedDb.glossary = importPreviewData.glossary;
        } else {
          const glosMap = new Map(updatedDb.glossary.map((g: any) => [g.id, g]));
          importPreviewData.glossary.forEach((g: any) => {
            glosMap.set(g.id, g);
          });
          updatedDb.glossary = Array.from(glosMap.values());
        }
        addLog('✔ Terminology glossary synchronized successfully.');
        await new Promise(r => setTimeout(r, 200));
      }

      if (importOptions.clearExistingOrders) {
        addLog('⚠️ Warning: Resetting all order history records as requested...');
        updatedDb.orders = [];
        updatedDb.customers = [];
        addLog('✔ Customer order registries cleared.');
        await new Promise(r => setTimeout(r, 250));
      }

      if (importOptions.clearExistingAuditLogs) {
        addLog('⚠️ Warning: Resetting system logs to default template initialized log...');
        updatedDb.auditLogs = [
          {
            id: generateAuditLogId(),
            user: 'Super Administrator',
            action: 'System Database Fresh Rebuild',
            details: 'Wiped local caches and initialized fresh content configuration via Super Admin Deployment Console',
            timestamp: new Date().toISOString()
          }
        ];
      } else {
        const auditEntry = {
          id: generateAuditLogId(),
          user: 'Super Administrator',
          action: 'Database Imported & Setup',
          details: `Imported Central CMS master export successfully. Operations mode: ${importOptions.mode.toUpperCase()}`,
          timestamp: new Date().toISOString()
        };
        updatedDb.auditLogs = [auditEntry, ...(updatedDb.auditLogs || [])];
      }

      addLog('Committing synchronized transaction to disk and active cache databases...');
      await new Promise(r => setTimeout(r, 500));

      onSaveDb(updatedDb);

      addLog('🚀 DATABASE SYNCHRONISATION AND STOREFRONT SETUP COMPLETED SUCCESSFULLY!');
      setIsImporting(false);
      setImportSuccess(true);
      triggerStatus('Master setup completed successfully! Store is fully operational.', 'success');
    } catch (err: any) {
      addLog(`❌ [ERROR] Synchronisation failed: ${err.message}`);
      setIsImporting(false);
      triggerStatus('Synchronization failed. Check raw logs.', 'error');
    }
  };

  return {
    importLog,
    setImportLog,
    isImporting,
    importSuccess,
    importPreviewData,
    setImportPreviewData,
    importFileError,
    importOptions,
    setImportOptions,
    handleFileChange,
    handleDragOver,
    handleDrop,
    handleImportExecute
  };
}
