import React from 'react';
import { DollarSign, Truck, Users, ShoppingBag, ArrowUpRight } from 'lucide-react';
import { getT } from '../adminHelpers';

interface KpiCardsSectionProps {
  revenueTimeframe: '7d' | '30d';
  setRevenueTimeframe: (timeframe: '7d' | '30d') => void;
  timeframeRevenue: number;
  verifiedTimeframeRevenue: number;
  activePipelineOrders: any[];
  totalActiveItemsQuantity: number;
  packingInDeliveryOrders: any[];
  packingInDeliveryItemsQuantity: number;
  allRegisteredCustomersCount: number;
  activeBuyersCount: number;
  activeProductsCount: number;
  totalProductVariants: number;
  lowStockProducts: any[];
  activeLanguage: 'en' | 'si' | 'ta';
  setActiveTab: (tab: any) => void;
  setUserManagementSubTab?: (subTab: 'staff' | 'customers') => void;
}

export const KpiCardsSection: React.FC<KpiCardsSectionProps> = ({
  revenueTimeframe,
  setRevenueTimeframe,
  timeframeRevenue,
  verifiedTimeframeRevenue,
  activePipelineOrders,
  totalActiveItemsQuantity,
  packingInDeliveryOrders,
  packingInDeliveryItemsQuantity,
  allRegisteredCustomersCount,
  activeBuyersCount,
  activeProductsCount,
  totalProductVariants,
  lowStockProducts,
  activeLanguage,
  setActiveTab,
  setUserManagementSubTab,
}) => {
  const t = getT(activeLanguage);

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
      {/* KPI BOX 1: REVENUE SECTION WITH 7D / 30D SWITCHER & VERIFIED BANK/COD AMOUNT */}
      <div className="bg-white rounded-xl sm:rounded-2xl p-3.5 sm:p-5 border border-slate-200 hover:border-emerald-500/40 shadow-xs flex flex-col justify-between transition hover:shadow-sm group">
        <div className="flex items-center justify-between gap-2">
          <div className="p-2.5 sm:p-3 bg-emerald-50 text-emerald-700 rounded-xl group-hover:scale-105 transition duration-200">
            <DollarSign className="w-5 h-5 sm:w-6 sm:h-6" />
          </div>
          
          {/* 7 Days vs 30 Days Admin Switcher */}
          <div className="flex items-center bg-slate-100 p-0.5 rounded-lg border border-slate-200 shrink-0">
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); setRevenueTimeframe('7d'); }}
              className={`px-2 py-1 text-[10px] font-bold rounded-md transition cursor-pointer ${
                revenueTimeframe === '7d' ? 'bg-emerald-800 text-white shadow-3xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {t('days_7')}
            </button>
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); setRevenueTimeframe('30d'); }}
              className={`px-2 py-1 text-[10px] font-bold rounded-md transition cursor-pointer ${
                revenueTimeframe === '30d' ? 'bg-emerald-800 text-white shadow-3xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {t('days_30')}
            </button>
          </div>
        </div>

        <div className="mt-2.5 sm:mt-3 cursor-pointer text-center sm:text-left" onClick={() => setActiveTab('orders')}>
          <div className="flex items-center justify-center sm:justify-between gap-1.5">
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">
              {revenueTimeframe === '7d' ? t('revenue_7d_title') : t('revenue_30d_title')}
            </p>
            <ArrowUpRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-emerald-600 transition shrink-0" />
          </div>
          <p className="text-lg sm:text-xl font-black text-slate-950 mt-0.5 break-words">Rs. {timeframeRevenue.toLocaleString()}</p>
          <div className="mt-1 pt-1.5 border-t border-slate-100">
            <span className="text-[10px] text-emerald-700 font-semibold block break-words">
              ✓ {t('verified_bank_transfer_cod')}: <strong>Rs. {verifiedTimeframeRevenue.toLocaleString()}</strong>
            </span>
          </div>
        </div>
      </div>

      {/* KPI BOX 2: FULFILLMENT ACTIVITY */}
      <div 
        onClick={() => setActiveTab('orders')}
        className="bg-white rounded-xl sm:rounded-2xl p-3.5 sm:p-5 border border-slate-200 hover:border-indigo-500/40 shadow-xs flex flex-col justify-between transition hover:shadow-sm cursor-pointer group"
        title="Click to view full fulfillment pipeline"
      >
        <div className="flex items-center justify-between">
          <div className="p-2.5 sm:p-3 bg-indigo-50 text-indigo-700 rounded-xl group-hover:scale-105 transition duration-200">
            <Truck className="w-5 h-5 sm:w-6 sm:h-6" />
          </div>
          <ArrowUpRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-indigo-600 transition" />
        </div>

        <div className="mt-2.5 sm:mt-3 text-center sm:text-left">
          <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">{t('fulfillment_activity_title')}</p>
          <p className="text-lg sm:text-xl font-black text-slate-950 mt-0.5 break-words">
            {activePipelineOrders.length} {t('orders_count_label')} ({totalActiveItemsQuantity} {t('units_label')})
          </p>
          <div className="mt-1 pt-1.5 border-t border-slate-100">
            <p className="text-[10px] text-indigo-700 font-semibold break-words">
              📦 {t('currently_packing_delivery')}: <strong>{packingInDeliveryOrders.length} {t('orders_count_label')} ({packingInDeliveryItemsQuantity} {t('items_label')})</strong>
            </p>
          </div>
        </div>
      </div>

      {/* KPI BOX 3: REGISTERED USERS & ACTIVE CUSTOMERS */}
      <div 
        onClick={() => {
          setActiveTab('customers');
        }}
        className="bg-white rounded-xl sm:rounded-2xl p-3.5 sm:p-5 border border-slate-200 hover:border-teal-500/40 shadow-xs flex flex-col justify-between transition hover:shadow-sm cursor-pointer group"
        title="Click to open Customer Directory"
      >
        <div className="flex items-center justify-between">
          <div className="p-2.5 sm:p-3 bg-teal-50 text-teal-700 rounded-xl group-hover:scale-105 transition duration-200">
            <Users className="w-5 h-5 sm:w-6 sm:h-6" />
          </div>
          <ArrowUpRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-teal-600 transition" />
        </div>

        <div className="mt-2.5 sm:mt-3 text-center sm:text-left">
          <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">{t('registered_customers')}</p>
          <p className="text-lg sm:text-xl font-black text-slate-950 mt-0.5 break-words">
            {allRegisteredCustomersCount} {t('all_registered_users')}
          </p>
          <div className="mt-1 pt-1.5 border-t border-slate-100">
            <p className="text-[10px] text-teal-700 font-semibold break-words">
              🛍️ {t('active_buyers_label')}: <strong>{activeBuyersCount} {t('customers_label')}</strong>
            </p>
          </div>
        </div>
      </div>

      {/* KPI BOX 4: ACTIVE PRODUCTS & TOTAL VARIANTS */}
      <div 
        onClick={() => setActiveTab('products')}
        className="bg-white rounded-xl sm:rounded-2xl p-3.5 sm:p-5 border border-slate-200 hover:border-amber-500/40 shadow-xs flex flex-col justify-between transition hover:shadow-sm cursor-pointer group"
        title="Click to manage catalog products and variants"
      >
        <div className="flex items-center justify-between">
          <div className="p-2.5 sm:p-3 bg-amber-50 text-amber-700 rounded-xl group-hover:scale-105 transition duration-200">
            <ShoppingBag className="w-5 h-5 sm:w-6 sm:h-6" />
          </div>
          <ArrowUpRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-amber-600 transition" />
        </div>

        <div className="mt-2.5 sm:mt-3 text-center sm:text-left">
          <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">{t('active_products_variants')}</p>
          <p className="text-lg sm:text-xl font-black text-slate-950 mt-0.5 break-words">
            {activeProductsCount} {t('products_label')}
          </p>
          <div className="mt-1 pt-1.5 border-t border-slate-100 flex flex-wrap items-center justify-center sm:justify-between gap-1.5 text-[10px]">
            <span className="text-amber-800 font-bold break-words">
              🏷️ {t('total_variants_label')}: <strong>{totalProductVariants} {t('options_label')}</strong>
            </span>
            {lowStockProducts.length > 0 && (
              <span className="bg-rose-100 text-rose-800 font-bold px-1.5 py-0.5 rounded shrink-0">
                {lowStockProducts.length} {t('low_stock_short')}
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
