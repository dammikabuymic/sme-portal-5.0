import { useState, useRef } from 'react';
import { Customer } from '../../../types';

export type CmsQuickTab =
  | 'header'
  | 'sections'
  | 'home'
  | 'shop'
  | 'about'
  | 'contact'
  | 'footer'
  | 'images'
  | 'preloader';

export function usePortalQuickActions() {
  const counterRef = useRef(0);
  const [productIntent, setProductIntent] = useState<{ key: number; product: any } | null>(null);
  const [cmsIntent, setCmsIntent] = useState<{ key: number; tab: CmsQuickTab } | null>(null);
  const [editingCustomer, setEditingCustomer] = useState<Partial<Customer> | null>(null);
  const [inventoryIntent, setInventoryIntent] = useState<{ key: number; adjustType: string } | null>(null);

  const handleSetEditingProduct = (product: any) => {
    counterRef.current += 1;
    setProductIntent(product ? { key: counterRef.current, product } : null);
  };

  const handleSetCmsTab = (tab: any) => {
    if (!tab) return;
    counterRef.current += 1;
    setCmsIntent({ key: counterRef.current, tab });
  };

  const handleSetInventoryAdjustType = (adjustType: any) => {
    if (!adjustType) return;
    counterRef.current += 1;
    setInventoryIntent({ key: counterRef.current, adjustType: String(adjustType) });
  };

  return {
    productIntent,
    cmsIntent,
    editingCustomer,
    setEditingCustomer,
    inventoryIntent,
    handleSetEditingProduct,
    handleSetCmsTab,
    handleSetInventoryAdjustType
  };
}
