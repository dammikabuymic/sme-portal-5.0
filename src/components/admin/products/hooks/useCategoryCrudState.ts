import { useState } from 'react';
import { Category, LocalizedString, StoreDatabase } from '../../../../types';
import { CatalogService } from '../../../../services/catalogService';
import { generateCategoryId, generateAuditLogId, normalizeCustomId, isDuplicateCustomId } from '../../../../utils/idGenerator';

interface UseCategoryCrudStateProps {
  db: StoreDatabase;
  onSaveDb: (db: StoreDatabase) => void;
  triggerStatus: (msg: string, type: 'success' | 'error') => void;
  renderLocal: (str: any) => string;
}

export function useCategoryCrudState({
  db,
  onSaveDb,
  triggerStatus,
  renderLocal
}: UseCategoryCrudStateProps) {
  const [editingCategory, setEditingCategory] = useState<Partial<Category> | null>(null);
  const [categoryImage, setCategoryImage] = useState<string>('https://images.unsplash.com/photo-1596040033229-a9821ebd058d?auto=format&fit=crop&q=80&w=600');

  const startNewCategory = () => {
    const limit = db.config.featureLimits?.categories ?? 4;
    if (db.config.limitsActive !== false && db.categories.length >= limit) {
      triggerStatus(`Category limit of ${limit} reached (Managed dynamically by Central CMS). Contact Admin to expand or upgrade license in settings!`, 'error');
      return;
    }
    setEditingCategory({
      id: '',
      customId: '',
      name: { en: '', si: '', ta: '' },
      description: { en: '', si: '', ta: '' },
      icon: '',
      visualType: 'icon'
    });
    setCategoryImage('https://images.unsplash.com/photo-1596040033229-a9821ebd058d?auto=format&fit=crop&q=80&w=600');
  };

  const startEditCategory = (cat: Category) => {
    setEditingCategory({
      ...cat,
      icon: cat.icon || '',
      visualType: cat.visualType === 'image' ? 'image' : 'icon'
    });
    setCategoryImage(cat.image);
  };

  const deleteCategory = async (catId: string) => {
    const cat = db.categories.find(c => c.id === catId);
    if (!cat) return;

    const count = db.products.filter(p => p.categoryId === catId).length;
    if (count > 0) {
      triggerStatus(`Cannot delete. There are still ${count} products mapped to "${renderLocal(cat.name)}". Reassign products first.`, 'error');
      return;
    }

    if (window.confirm(`Are you sure you want to delete category "${renderLocal(cat.name)}"?`)) {
      try {
        await CatalogService.deleteCategory(catId);
      } catch (e: any) {
        console.warn('[CatalogService] Fallback to local deletion:', e.message);
      }

      const updatedCategories = db.categories.filter(c => c.id !== catId);
      const updatedDb = { ...db, categories: updatedCategories };
      if (!updatedDb.auditLogs) updatedDb.auditLogs = [];
      updatedDb.auditLogs.unshift({
        id: generateAuditLogId(),
        user: 'Admin Ceylon',
        action: 'Category Deleted',
        details: `Deleted category "${typeof cat.name === 'string' ? cat.name : cat.name.en}" permanently.`,
        timestamp: new Date().toISOString()
      });
      onSaveDb(updatedDb);
      triggerStatus('Category deleted successfully.', 'success');
    }
  };

  const saveCategoryForm = async () => {
    const sourceName = typeof editingCategory?.name === 'string' ? editingCategory.name : (editingCategory?.name as any)?.en || '';
    if (!sourceName) {
      triggerStatus('Category name is required!', 'error');
      return;
    }

    const normalizedCustomId = normalizeCustomId(editingCategory?.customId);
    const tenantId = editingCategory?.tenantId || 'default-tenant';
    if (normalizedCustomId && isDuplicateCustomId(db.categories, normalizedCustomId, editingCategory?.id, tenantId)) {
      triggerStatus(`Duplicate Custom Business ID! "${normalizedCustomId}" is already assigned to another category.`, 'error');
      return;
    }

    const cId = editingCategory?.id || generateCategoryId();
    const nameObj = typeof editingCategory?.name === 'object' ? { ...editingCategory.name } : { en: editingCategory?.name || '', si: '', ta: '' };
    const descObj = typeof editingCategory?.description === 'object' ? { ...editingCategory.description } : { en: editingCategory?.description || '', si: '', ta: '' };

    if (!nameObj.si || !nameObj.ta) {
      triggerStatus('Auto-translating category names to local languages...', 'success');
      try {
        const resSi = await fetch('/api/translate', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text: sourceName, targetLang: 'si' }) });
        const dSi = await resSi.json();
        const resTa = await fetch('/api/translate', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text: sourceName, targetLang: 'ta' }) });
        const dTa = await resTa.json();
        if (dSi.translation) nameObj.si = dSi.translation;
        if (dTa.translation) nameObj.ta = dTa.translation;
      } catch {}
    }

    const visualType: 'icon' | 'image' = editingCategory?.visualType === 'image' ? 'image' : 'icon';
    const finalCategory: Category = {
      id: cId,
      customId: normalizedCustomId,
      name: nameObj as LocalizedString,
      description: descObj as LocalizedString,
      image: categoryImage,
      icon: editingCategory?.icon || undefined,
      visualType,
      isCustomized: true,
      isSampleSeed: false,
      tenantId
    };

    let savedCategory = finalCategory;
    try {
      const apiSaved = await CatalogService.saveCategory(finalCategory, Boolean(editingCategory?.id));
      if (apiSaved && apiSaved.id) {
        savedCategory = { ...finalCategory, ...apiSaved };
      }
    } catch (e: any) {
      const msg = String(e?.message || '');
      if (msg.includes('DUPLICATE_CUSTOM_ID') || msg.includes('409') || msg.includes('already assigned')) {
        triggerStatus(msg, 'error');
        return;
      }
      console.warn('[CatalogService] Fallback to local save:', msg);
    }

    let updatedCategories = [...db.categories];
    if (editingCategory?.id) {
      updatedCategories = updatedCategories.map(c => c.id === editingCategory.id ? savedCategory : c);
    } else {
      updatedCategories.push(savedCategory);
    }

    const updatedDb = { ...db, categories: updatedCategories };
    if (!updatedDb.auditLogs) updatedDb.auditLogs = [];
    updatedDb.auditLogs.unshift({
      id: generateAuditLogId(),
      user: 'Admin Ceylon',
      action: editingCategory?.id ? 'Category Edited' : 'Category Created',
      details: `${editingCategory?.id ? 'Modified details for' : 'Created new category'} "${nameObj.en}" successfully.`,
      timestamp: new Date().toISOString()
    });

    onSaveDb(updatedDb);
    setEditingCategory(null);
    triggerStatus('Category details saved successfully.', 'success');
  };

  return {
    editingCategory,
    setEditingCategory,
    categoryImage,
    setCategoryImage,
    startNewCategory,
    startEditCategory,
    deleteCategory,
    saveCategoryForm
  };
}
