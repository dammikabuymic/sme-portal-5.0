import React from 'react';
import { MenuCategoryDef, MenuItemDef } from './superAdminCategories';

interface SuperAdminNavPillsProps {
  categories: MenuCategoryDef[];
  activeSubTab: string;
  handleSubTabChange: (tabId: string) => void;
  activeItemLabel: string;
}

export const SuperAdminNavPills: React.FC<SuperAdminNavPillsProps> = ({
  categories,
  activeSubTab,
  handleSubTabChange,
  activeItemLabel
}) => {
  return (
    <div className="bg-white rounded-xl sm:rounded-2xl p-2.5 sm:p-3 border border-slate-200/90 shadow-xs text-center sm:text-left font-sans">
      <div className="flex flex-wrap items-center justify-center sm:justify-between gap-1.5 sm:gap-2 mb-2 px-1">
        <span className="text-[9px] sm:text-[10px] font-black text-slate-400 uppercase tracking-widest">
          SUPER ADMIN LOGICAL MODULES
        </span>
        <span className="text-[9px] sm:text-[10px] font-bold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-full break-words">
          Active: {activeItemLabel}
        </span>
      </div>
      
      <div className="flex flex-wrap items-center justify-center sm:justify-start gap-1.5 sm:gap-2 pb-1">
        {categories.flatMap(cat => cat.items).map((item: MenuItemDef) => {
          const ItemIcon = item.icon;
          const isActive = activeSubTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSubTabChange(item.id)}
              className={`flex items-center justify-center gap-1.5 sm:gap-2 px-2.5 sm:px-3.5 py-1.5 sm:py-2 rounded-lg sm:rounded-xl text-[11px] sm:text-xs font-bold transition whitespace-normal sm:whitespace-nowrap text-center sm:text-left cursor-pointer border ${
                isActive
                  ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
              }`}
            >
              <ItemIcon className={`w-3.5 h-3.5 shrink-0 ${isActive ? 'text-white' : 'text-slate-500'}`} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
