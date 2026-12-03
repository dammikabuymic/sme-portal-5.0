import { Product, StoreDatabase } from '../../../../types';
import { BulkMode } from '../types';
import { generateProductId, generateAuditLogId, generateRawUuid, normalizeCustomId, isDuplicateCustomId } from '../../../../utils/idGenerator';

interface ProductBulkImportParams {
  db: StoreDatabase;
  onSaveDb: (newDb: StoreDatabase) => void;
  triggerStatus: (text: string, type: 'success' | 'error') => void;
  bulkInputText: string;
  bulkMode: BulkMode;
  setShowBulkModal: (show: boolean) => void;
  setBulkInputText: (text: string) => void;
}

export function useProductBulkImport({
  db,
  onSaveDb,
  triggerStatus,
  bulkInputText,
  bulkMode,
  setShowBulkModal,
  setBulkInputText
}: ProductBulkImportParams) {
  const handleExportCSV = () => {
    const headers = ['System_ID', 'Custom_ID', 'SKU', 'Name_EN', 'Name_SI', 'Name_TA', 'Category_ID', 'Category_Name', 'Price_LKR', 'Discount_Price_LKR', 'Stock', 'Weight_Kg', 'Description_EN', 'Badges', 'Image_URL'];
    const rows = db.products.map(p => {
      const nameEn = typeof p.name === 'string' ? p.name : p.name?.en || '';
      const nameSi = typeof p.name === 'object' ? p.name?.si || '' : '';
      const nameTa = typeof p.name === 'object' ? p.name?.ta || '' : '';
      const catObj = db.categories.find(c => c.id === p.categoryId);
      const catName = catObj ? (typeof catObj.name === 'string' ? catObj.name : catObj.name?.en || '') : '';
      const descEn = typeof p.description === 'string' ? p.description : p.description?.en || '';
      
      return [
        `"${p.id || ''}"`,
        `"${p.customId || ''}"`,
        `"${p.sku || ''}"`,
        `"${nameEn.replace(/"/g, '""')}"`,
        `"${nameSi.replace(/"/g, '""')}"`,
        `"${nameTa.replace(/"/g, '""')}"`,
        `"${p.categoryId || ''}"`,
        `"${catName.replace(/"/g, '""')}"`,
        p.price || 0,
        p.discountPrice || '',
        p.stock || 0,
        p.weight || 0,
        `"${descEn.replace(/"/g, '""')}"`,
        `"${p.badges || ''}"`,
        `"${p.images?.[0] || ''}"`
      ].join(',');
    });

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `products_catalog_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    triggerStatus('Exported product catalog to CSV successfully!', 'success');
  };

  const handleDownloadTemplate = () => {
    const templateContent = `SKU,Name_EN,Name_SI,Name_TA,Category,Price_LKR,Discount_Price_LKR,Stock,Weight_Kg,Description_EN,Badges,Image_URL
CO-ORG-099,Organic Ceylon Black Pepper,ලංකා ගම්මිරිස්,இலங்கை மிளகு,Spices,1800,1650,100,0.25,Pure organic black pepper harvested from Kandy highlands.,Organic,https://images.unsplash.com/photo-1596040033229-a9821ebd058d
CO-TEA-050,Pure Ceylon BOP Tea,තේ කොළ,தேயிலை,Teas,1200,,80,0.5,BOP single origin black tea.,Export Grade,https://images.unsplash.com/photo-1576092768241-dec231879fc3`;

    const blob = new Blob([templateContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'sample_product_bulk_upload.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    triggerStatus('Sample CSV template downloaded!', 'success');
  };

  const handleProcessBulkUpload = () => {
    if (!bulkInputText.trim()) {
      triggerStatus('Please paste CSV or JSON product data first!', 'error');
      return;
    }

    try {
      let parsedProducts: Partial<Product>[] = [];

      if (bulkMode === 'json') {
        const jsonData = JSON.parse(bulkInputText);
        if (!Array.isArray(jsonData)) {
          triggerStatus('JSON input must be an array of product objects!', 'error');
          return;
        }
        parsedProducts = jsonData;
      } else {
        const lines = bulkInputText.trim().split(/\r?\n/);
        if (lines.length < 2) {
          triggerStatus('CSV must contain a header row and at least one data row!', 'error');
          return;
        }

        const headers = lines[0].split(',').map(h => h.trim().replace(/^"|"$/g, '').toLowerCase());
        const customIdIdx = headers.findIndex(h => h === 'custom_id' || h === 'customid');
        const skuIdx = headers.findIndex(h => h.includes('sku'));
        const nameIdx = headers.findIndex(h => h.includes('name_en') || h.includes('name'));
        const nameSiIdx = headers.findIndex(h => h.includes('name_si'));
        const nameTaIdx = headers.findIndex(h => h.includes('name_ta'));
        const catIdx = headers.findIndex(h => h.includes('category'));
        const priceIdx = headers.findIndex(h => h.includes('price'));
        const discIdx = headers.findIndex(h => h.includes('discount'));
        const stockIdx = headers.findIndex(h => h.includes('stock'));
        const weightIdx = headers.findIndex(h => h.includes('weight'));
        const descIdx = headers.findIndex(h => h.includes('description') || h.includes('desc'));
        const badgeIdx = headers.findIndex(h => h.includes('badge'));
        const imgIdx = headers.findIndex(h => h.includes('image') || h.includes('img'));

        const defaultCategory = db.categories[0]?.id || '';

        for (let i = 1; i < lines.length; i++) {
          const line = lines[i].trim();
          if (!line) continue;

          const rawCols = line.match(/(".*?"|[^",\s]+)(?=\s*,|\s*$)/g) || line.split(',');
          const cols = rawCols.map(c => c.trim().replace(/^"|"$/g, '').replace(/""/g, '"'));

          const customId = customIdIdx !== -1 && cols[customIdIdx] ? normalizeCustomId(cols[customIdIdx]) : undefined;
          const sku = skuIdx !== -1 && cols[skuIdx] ? cols[skuIdx] : `CO-BULK-${generateRawUuid().split('-')[0].toUpperCase()}`;
          const nameEn = nameIdx !== -1 && cols[nameIdx] ? cols[nameIdx] : `Bulk Product #${i}`;
          const nameSi = nameSiIdx !== -1 && cols[nameSiIdx] ? cols[nameSiIdx] : '';
          const nameTa = nameTaIdx !== -1 && cols[nameTaIdx] ? cols[nameTaIdx] : '';
          
          let categoryId = defaultCategory;
          if (catIdx !== -1 && cols[catIdx]) {
            const rawCat = cols[catIdx].trim();
            const matchedCat = db.categories.find(c => 
              c.id === rawCat || 
              (typeof c.name === 'string' ? c.name : c.name?.en || '').toLowerCase() === rawCat.toLowerCase()
            );
            if (matchedCat) categoryId = matchedCat.id;
          }

          const price = priceIdx !== -1 && !isNaN(Number(cols[priceIdx])) ? Number(cols[priceIdx]) : 1000;
          const discountPrice = discIdx !== -1 && !isNaN(Number(cols[discIdx])) && Number(cols[discIdx]) > 0 ? Number(cols[discIdx]) : undefined;
          const stock = stockIdx !== -1 && !isNaN(Number(cols[stockIdx])) ? Number(cols[stockIdx]) : 50;
          const weight = weightIdx !== -1 && !isNaN(Number(cols[weightIdx])) ? Number(cols[weightIdx]) : 0.25;
          const descriptionEn = descIdx !== -1 && cols[descIdx] ? cols[descIdx] : '';
          const badges = badgeIdx !== -1 && cols[badgeIdx] ? cols[badgeIdx] : undefined;
          const image = imgIdx !== -1 && cols[imgIdx] ? cols[imgIdx] : 'https://images.unsplash.com/photo-1596040033229-a9821ebd058d';

          parsedProducts.push({
            customId,
            sku,
            name: { en: nameEn, si: nameSi, ta: nameTa },
            description: { en: descriptionEn, si: '', ta: '' },
            categoryId,
            price,
            discountPrice,
            stock,
            weight,
            badges,
            images: [image],
            isFeatured: false,
            variants: []
          });
        }
      }

      if (parsedProducts.length === 0) {
        triggerStatus('No valid product records found in input!', 'error');
        return;
      }

      const existingProducts = [...db.products];
      let addedCount = 0;
      let updatedCount = 0;

      for (const p of parsedProducts) {
        const existingIdx = existingProducts.findIndex(ep => ep.sku && p.sku && ep.sku.trim().toLowerCase() === p.sku.trim().toLowerCase());
        const targetId = existingIdx !== -1 ? existingProducts[existingIdx].id : generateProductId();
        const normalizedCustomId = normalizeCustomId(p.customId);
        if (normalizedCustomId && isDuplicateCustomId(existingProducts, normalizedCustomId, targetId, 'default-tenant')) {
          triggerStatus(`Duplicate Custom Business ID "${normalizedCustomId}" detected in bulk import.`, 'error');
          return;
        }
        const fullProd: Product = {
          id: targetId,
          customId: normalizedCustomId ?? (existingIdx !== -1 ? existingProducts[existingIdx].customId : undefined),
          sku: p.sku || `SKU-${targetId.slice(-6).toUpperCase()}`,
          name: typeof p.name === 'object' ? p.name : { en: String(p.name || ''), si: '', ta: '' },
          description: typeof p.description === 'object' ? p.description : { en: String(p.description || ''), si: '', ta: '' },
          categoryId: p.categoryId || db.categories[0]?.id || '',
          price: p.price || 1000,
          discountPrice: p.discountPrice,
          rating: existingIdx !== -1 ? (existingProducts[existingIdx].rating || 5) : 5,
          stock: p.stock !== undefined ? p.stock : 50,
          weight: p.weight || 0.25,
          images: p.images && p.images.length > 0 ? p.images : ['https://images.unsplash.com/photo-1596040033229-a9821ebd058d'],
          badges: p.badges,
          isFeatured: !!p.isFeatured,
          variants: p.variants || []
        };

        if (existingIdx !== -1) {
          existingProducts[existingIdx] = fullProd;
          updatedCount++;
        } else {
          existingProducts.push(fullProd);
          addedCount++;
        }
      }

      const updatedDb: StoreDatabase = {
        ...db,
        products: existingProducts
      };

      if (!updatedDb.auditLogs) updatedDb.auditLogs = [];
      updatedDb.auditLogs.unshift({
        id: generateAuditLogId(),
        user: 'Admin Ceylon',
        action: 'Bulk Product Upload',
        details: `Imported ${parsedProducts.length} items (${addedCount} added, ${updatedCount} updated).`,
        timestamp: new Date().toISOString()
      });

      onSaveDb(updatedDb);
      setShowBulkModal(false);
      setBulkInputText('');
      triggerStatus(`Bulk upload complete! ${addedCount} added, ${updatedCount} updated.`, 'success');

    } catch (err: any) {
      console.error(err);
      triggerStatus(`Failed to parse bulk data: ${err.message}`, 'error');
    }
  };

  return {
    handleExportCSV,
    handleDownloadTemplate,
    handleProcessBulkUpload
  };
}
