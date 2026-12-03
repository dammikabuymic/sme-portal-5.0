import React from 'react';
import { Layers, ShoppingBag, FileText, Truck, Globe, ChevronRight } from 'lucide-react';
import { StoreDatabase } from '../../../types';
import { AdminViewMode } from '../../../types/configSubtypes';
import {
  isConfigSubTabVisibleInAdminViewMode,
  isConfigSubTabEnabledBySubscription,
  isTabVisibleInAdminViewMode,
  isTabEnabledBySubscription
} from '../../../utils/adminViewMode';
import { getT } from '../adminHelpers';

interface OperationShortcutsProps {
  db: StoreDatabase;
  setActiveTab: (tab: any) => void;
  setConfigSubTab?: (subTab: 'banks' | 'couriers' | 'pickups' | 'districts' | 'general' | 'variants' | 'limits' | 'data_integrity' | 'audit_matrix') => void;
  activeLanguage?: 'en' | 'si' | 'ta';
  effectiveViewMode?: AdminViewMode;
}

export const OperationShortcuts: React.FC<OperationShortcutsProps> = ({
  db,
  setActiveTab,
  setConfigSubTab,
  activeLanguage = 'en',
  effectiveViewMode = 'complete',
}) => {
  const t = getT(activeLanguage);
  const showCouriers =
    isConfigSubTabVisibleInAdminViewMode('couriers', effectiveViewMode) &&
    isConfigSubTabEnabledBySubscription('couriers', db?.config);
  const showGlossary =
    isTabVisibleInAdminViewMode('glossary', effectiveViewMode) &&
    isTabEnabledBySubscription('glossary', db?.config);

  return (
    <div className="bg-white p-3.5 sm:p-6 rounded-xl sm:rounded-2xl border border-slate-200 shadow-xs">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3.5 sm:mb-4 text-center sm:text-left">
        <div>
          <h4 className="text-xs sm:text-sm font-bold text-slate-900 flex items-center justify-center sm:justify-start gap-1.5">
            <Layers className="w-4 h-4 text-emerald-700 shrink-0" /> {t('administrative_operation_centers')}
          </h4>
          <p className="text-[11px] sm:text-xs text-slate-400 mt-0.5">{t('admin_operations_desc')}</p>
        </div>
      </div>

      <div className={`grid grid-cols-1 min-[420px]:grid-cols-2 ${showCouriers && showGlossary ? 'lg:grid-cols-4' : showCouriers ? 'lg:grid-cols-3' : 'lg:grid-cols-2'} gap-2.5 sm:gap-3`}>
        <div 
          onClick={() => setActiveTab('products')}
          className="p-3 sm:p-4 rounded-xl border border-slate-100 bg-slate-50/40 hover:bg-emerald-50/20 hover:border-emerald-200 transition cursor-pointer group text-center sm:text-left"
        >
          <div className="flex items-center justify-between">
            <div className="p-2 bg-emerald-50 text-emerald-700 rounded-lg group-hover:scale-105 transition">
              <ShoppingBag className="w-4 h-4" />
            </div>
            <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-emerald-500 transition" />
          </div>
          <h5 className="text-[11px] sm:text-xs font-bold text-slate-800 mt-2.5 sm:mt-3">{t('catalog_inventory_title')}</h5>
          <p className="text-[10px] text-slate-400 mt-0.5">{t('catalog_inventory_desc')}</p>
        </div>

        <div 
          onClick={() => {
            setActiveTab('configuration');
            if (setConfigSubTab) setConfigSubTab('banks');
          }}
          className="p-3 sm:p-4 rounded-xl border border-slate-100 bg-slate-50/40 hover:bg-blue-50/20 hover:border-blue-200 transition cursor-pointer group text-center sm:text-left"
        >
          <div className="flex items-center justify-between">
            <div className="p-2 bg-blue-50 text-blue-700 rounded-lg group-hover:scale-105 transition">
              <FileText className="w-4 h-4" />
            </div>
            <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-blue-500 transition" />
          </div>
          <h5 className="text-[11px] sm:text-xs font-bold text-slate-800 mt-2.5 sm:mt-3">{t('corporate_banking_title')}</h5>
          <p className="text-[10px] text-slate-400 mt-0.5">{t('corporate_banking_desc')}</p>
        </div>

        {showCouriers && (
          <div 
            onClick={() => {
              setActiveTab('configuration');
              if (setConfigSubTab) setConfigSubTab('couriers');
            }}
            className="p-3 sm:p-4 rounded-xl border border-slate-100 bg-slate-50/40 hover:bg-indigo-50/20 hover:border-indigo-200 transition cursor-pointer group text-center sm:text-left"
          >
            <div className="flex items-center justify-between">
              <div className="p-2 bg-indigo-50 text-indigo-700 rounded-lg group-hover:scale-105 transition">
                <Truck className="w-4 h-4" />
              </div>
              <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-indigo-500 transition" />
            </div>
            <h5 className="text-[11px] sm:text-xs font-bold text-slate-800 mt-2.5 sm:mt-3">{t('logistics_partners_title')}</h5>
            <p className="text-[10px] text-slate-400 mt-0.5">{t('logistics_partners_desc')}</p>
          </div>
        )}

        {showGlossary && (
          <div 
            onClick={() => setActiveTab('glossary')}
            className="p-3 sm:p-4 rounded-xl border border-slate-100 bg-slate-50/40 hover:bg-teal-50/20 hover:border-teal-200 transition cursor-pointer group text-center sm:text-left"
          >
            <div className="flex items-center justify-between">
              <div className="p-2 bg-teal-50 text-teal-700 rounded-lg group-hover:scale-105 transition">
                <Globe className="w-4 h-4" />
              </div>
              <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-teal-500 transition" />
            </div>
            <h5 className="text-[11px] sm:text-xs font-bold text-slate-800 mt-2.5 sm:mt-3">{t('translation_glossary_title')}</h5>
            <p className="text-[10px] text-slate-400 mt-0.5">{t('translation_glossary_desc')}</p>
          </div>
        )}
      </div>
    </div>
  );
};
