import React from 'react';
import { Plus, ChevronDown, ShoppingBag, TrendingUp, Layers, Users, AlertTriangle, Palette } from 'lucide-react';
import { SidebarProps } from './types';
import { canAccessTab } from '../../../utils/rbac';
import { isTabVisibleInAdminViewMode, isTabEnabledBySubscription } from '../../../utils/adminViewMode';

export const SidebarQuickActionDropdown: React.FC<SidebarProps> = ({
  isCreateMenuOpen,
  setIsCreateMenuOpen,
  setEditingProduct,
  setActiveTab,
  setCmsTab,
  setEditingCustomer,
  setInventoryAdjustType,
  db,
  t,
  effectiveViewMode = 'basic'
}) => {
  const userRole = (() => {
    try {
      const raw = typeof window !== 'undefined' ? sessionStorage.getItem('currentUser') : null;
      return raw ? JSON.parse(raw)?.role || 'MerchantAdmin' : 'MerchantAdmin';
    } catch {
      return 'MerchantAdmin';
    }
  })();

  const canProducts = canAccessTab(userRole, 'products') && isTabVisibleInAdminViewMode('products', effectiveViewMode, userRole) && isTabEnabledBySubscription('products', db.config, undefined, userRole);
  const canPromotions = canAccessTab(userRole, 'promotions') && isTabVisibleInAdminViewMode('promotions', effectiveViewMode, userRole) && isTabEnabledBySubscription('promotions', db.config, undefined, userRole);
  const canCms = canAccessTab(userRole, 'cms') && isTabVisibleInAdminViewMode('cms', effectiveViewMode, userRole) && isTabEnabledBySubscription('cms', db.config, undefined, userRole);
  const canCustomers = canAccessTab(userRole, 'customers') && isTabVisibleInAdminViewMode('customers', effectiveViewMode, userRole) && isTabEnabledBySubscription('customers', db.config, undefined, userRole);
  const canInventory = canAccessTab(userRole, 'inventory') && isTabVisibleInAdminViewMode('inventory', effectiveViewMode, userRole) && isTabEnabledBySubscription('inventory', db.config, undefined, userRole);
  const canTemplate = canAccessTab(userRole, 'select_template') && isTabVisibleInAdminViewMode('select_template', effectiveViewMode, userRole) && isTabEnabledBySubscription('select_template', db.config, undefined, userRole);

  if (!canProducts && !canPromotions && !canCms && !canCustomers && !canInventory && !canTemplate) {
    return null;
  }

  return (
    <div className="px-4 py-4 border-b border-slate-800/50">
      <div className="relative">
        <button
          type="button"
          onClick={() => setIsCreateMenuOpen(!isCreateMenuOpen)}
          className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-xs px-4 py-3 rounded-xl transition-all duration-200 flex items-center justify-between shadow-md shadow-emerald-950/20 active:scale-[0.98] cursor-pointer border-0"
        >
          <span className="flex items-center gap-2">
            <Plus className="w-4 h-4 stroke-[3px]" />
            {t('quick_action') || 'Quick Action'}
          </span>
          <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 ${isCreateMenuOpen ? 'rotate-180' : ''}`} />
        </button>

        {isCreateMenuOpen && (
          <>
            <div className="fixed inset-0 z-10" onClick={() => setIsCreateMenuOpen(false)} />
            <div className="absolute left-0 right-0 mt-2 bg-slate-800 border border-slate-700 rounded-xl shadow-2xl py-2 z-20 animate-fade-in text-left">
              {canProducts && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingProduct({ name: {en:'', si:'', ta:''}, description: {en:'', si:'', ta:''}, price: 0, stock: 10, categoryId: db.categories[0]?.id || '', isFeatured: false });
                    setActiveTab('products');
                    setIsCreateMenuOpen(false);
                  }}
                  className="w-full text-left px-4 py-2 text-xs font-bold text-slate-200 hover:bg-slate-700 hover:text-white transition flex items-center gap-2 cursor-pointer border-0"
                >
                  <ShoppingBag className="w-3.5 h-3.5 text-emerald-400" />
                  {t('add_new_product') || 'Add New Product'}
                </button>
              )}
              {canPromotions && (
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('promotions');
                    setIsCreateMenuOpen(false);
                  }}
                  className="w-full text-left px-4 py-2 text-xs font-bold text-slate-200 hover:bg-slate-700 hover:text-white transition flex items-center gap-2 cursor-pointer border-0"
                >
                  <TrendingUp className="w-3.5 h-3.5 text-amber-400" />
                  {t('add_discount_code') || 'Create Promo Coupon'}
                </button>
              )}
              {canCms && (
                <button
                  type="button"
                  onClick={() => {
                    setCmsTab('home');
                    setActiveTab('cms');
                    setIsCreateMenuOpen(false);
                  }}
                  className="w-full text-left px-4 py-2 text-xs font-bold text-slate-200 hover:bg-slate-700 hover:text-white transition flex items-center gap-2 cursor-pointer border-0"
                >
                  <Layers className="w-3.5 h-3.5 text-purple-400" />
                  {t('add_home_banner') || 'Add Home Banner'}
                </button>
              )}
              {canCustomers && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingCustomer({ name: '', email: '', phone: '', address: '', wishlist: [] });
                    setActiveTab('customers');
                    setIsCreateMenuOpen(false);
                  }}
                  className="w-full text-left px-4 py-2 text-xs font-bold text-slate-200 hover:bg-slate-700 hover:text-white transition flex items-center gap-2 cursor-pointer border-0"
                >
                  <Users className="w-3.5 h-3.5 text-sky-400" />
                  {t('register_customer_menu') || 'Register Customer'}
                </button>
              )}
              {canInventory && (
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('inventory');
                    setInventoryAdjustType('damaged');
                    setIsCreateMenuOpen(false);
                  }}
                  className="w-full text-left px-4 py-2 text-xs font-bold text-slate-200 hover:bg-slate-700 hover:text-white transition flex items-center gap-2 cursor-pointer border-0"
                >
                  <AlertTriangle className="w-3.5 h-3.5 text-rose-400" />
                  {t('log_damaged_stock') || 'Log Damaged Stock'}
                </button>
              )}
              {canTemplate && (
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('select_template');
                    setIsCreateMenuOpen(false);
                  }}
                  className="w-full text-left px-4 py-2 text-xs font-bold text-slate-200 hover:bg-slate-700 hover:text-white transition flex items-center gap-2 cursor-pointer border-0 border-t border-slate-700/60 mt-1 pt-2"
                >
                  <Palette className="w-3.5 h-3.5 text-purple-400" />
                  {t('select_modify_template') || 'Change Storefront Layout'}
                </button>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
};
