import React from 'react';
import { StoreDatabase } from '../../../types';
import { getT } from '../adminHelpers';

interface ExecutiveHeaderProps {
  bizName: string;
  activeLanguage: 'en' | 'si' | 'ta';
  db: StoreDatabase;
  activeProductsCount: number;
}

export const ExecutiveHeader: React.FC<ExecutiveHeaderProps> = ({
  bizName,
  activeLanguage,
  db,
  activeProductsCount,
}) => {
  const t = getT(activeLanguage);

  return (
    <div className="bg-gradient-to-r from-emerald-800 to-teal-950 p-4 sm:p-6 md:p-8 rounded-2xl sm:rounded-3xl text-white shadow-md relative overflow-hidden">
      <div className="absolute right-0 bottom-0 top-0 w-1/3 bg-radial-gradient from-emerald-700/20 to-transparent pointer-events-none" />
      <div className="absolute -right-12 -bottom-12 w-48 h-48 rounded-full bg-emerald-500/15 blur-2xl pointer-events-none" />
      
      <div className="relative z-10 flex flex-col md:flex-row md:items-center md:justify-between gap-3.5 sm:gap-4 text-center md:text-left">
        <div className="min-w-0 flex flex-col items-center md:items-start">
          <span className="inline-block bg-emerald-500/20 text-emerald-300 text-[9px] sm:text-[10px] font-black uppercase tracking-wider px-2.5 sm:px-3 py-0.5 sm:py-1 rounded-full border border-emerald-500/30">
            {t('live_operations_control_center')}
          </span>
          <h2 className="text-lg sm:text-2xl md:text-3xl font-black mt-2 sm:mt-2.5 tracking-tight break-words">
            {t('welcome_back')} {bizName} {t('admin_label')}
          </h2>
          <p className="text-[11px] sm:text-xs text-emerald-100/80 mt-1 sm:mt-1.5 max-w-xl leading-relaxed break-words">
            {t('welcome_back_subtitle')}
          </p>
        </div>
        
        {/* Quick Stats Summary Badges (Fully Localized) */}
        <div className="grid grid-cols-3 sm:flex sm:flex-wrap items-center gap-2 sm:gap-6 bg-emerald-900/40 p-3 sm:p-4 rounded-xl sm:rounded-2xl border border-emerald-700/40 backdrop-blur-xs self-stretch sm:self-center md:self-auto">
          <div className="text-center md:text-left min-w-0">
            <span className="text-[9px] sm:text-[10px] text-emerald-300 font-bold uppercase block truncate">{t('total_orders_stat')}</span>
            <span className="text-base sm:text-xl font-extrabold">{db.orders.length}</span>
          </div>
          <div className="w-px bg-emerald-700/50 self-stretch hidden sm:block" />
          <div className="text-center md:text-left min-w-0">
            <span className="text-[9px] sm:text-[10px] text-emerald-300 font-bold uppercase block truncate">{t('products_active_stat')}</span>
            <span className="text-base sm:text-xl font-extrabold">{activeProductsCount}</span>
          </div>
          <div className="w-px bg-emerald-700/50 self-stretch hidden sm:block" />
          <div className="text-center md:text-left min-w-0">
            <span className="text-[9px] sm:text-[10px] text-emerald-300 font-bold uppercase block truncate">{t('categories_stat')}</span>
            <span className="text-base sm:text-xl font-extrabold">{db.categories.length}</span>
          </div>
        </div>
      </div>
    </div>
  );
};
