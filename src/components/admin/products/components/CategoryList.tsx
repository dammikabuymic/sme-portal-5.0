import React from 'react';
import { Category, StoreDatabase } from '../../../../types';
import { CategoryGridView } from './CategoryGridView';
import { CategoryEditorForm } from './CategoryEditorForm';

interface CategoryListProps {
  db: StoreDatabase;
  t: (key: string) => string;
  renderLocal: (val: any) => string;
  editingCategory: Partial<Category> | null;
  setEditingCategory: React.Dispatch<React.SetStateAction<Partial<Category> | null>>;
  categoryImage: string;
  setCategoryImage?: (url: string) => void;
  categoryFileInputRef: React.RefObject<HTMLInputElement | null>;
  startNewCategory: () => void;
  startEditCategory: (cat: Category) => void;
  deleteCategory: (id: string) => void;
  saveCategoryForm: () => void;
  handleImageFileChange: (e: React.ChangeEvent<HTMLInputElement>, idx: number, folder: 'web-1-sample-product' | 'web-1-sample-content') => void;
  openCropForExistingSlot?: (src: string, idx: number, folder: 'web-1-sample-product' | 'web-1-sample-content') => void;
  isTranslating: boolean;
  setIsTranslating: (val: boolean) => void;
  triggerStatus: (text: string, type: 'success' | 'error') => void;
}

export function CategoryList(props: CategoryListProps) {
  return (
    <div className="space-y-6">
      {!props.editingCategory ? (
        <CategoryGridView
          db={props.db}
          t={props.t}
          renderLocal={props.renderLocal}
          startNewCategory={props.startNewCategory}
          startEditCategory={props.startEditCategory}
          deleteCategory={props.deleteCategory}
        />
      ) : (
        <CategoryEditorForm
          db={props.db}
          t={props.t}
          editingCategory={props.editingCategory}
          setEditingCategory={props.setEditingCategory}
          categoryImage={props.categoryImage}
          setCategoryImage={props.setCategoryImage}
          categoryFileInputRef={props.categoryFileInputRef}
          saveCategoryForm={props.saveCategoryForm}
          handleImageFileChange={props.handleImageFileChange}
          openCropForExistingSlot={props.openCropForExistingSlot}
          isTranslating={props.isTranslating}
          setIsTranslating={props.setIsTranslating}
          triggerStatus={props.triggerStatus}
        />
      )}
    </div>
  );
}
