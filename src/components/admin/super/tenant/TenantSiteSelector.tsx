import React from 'react';
import { Globe, Check } from 'lucide-react';
import { IndustryType, INDUSTRY_PROFILES } from '../../../../data/industryProfiles';

export interface MerchantSiteSummary {
  id: string;
  name: string;
  domain: string;
  industry: IndustryType;
  planType: string;
  productsCount: number;
  categoriesCount: number;
  status: string;
}

interface TenantSiteSelectorProps {
  merchantSites: MerchantSiteSummary[];
  selectedTenantId: string;
  onSelectTenant: (id: string) => void;
}

export const TenantSiteSelector: React.FC<TenantSiteSelectorProps> = ({
  merchantSites,
  selectedTenantId,
  onSelectTenant
}) => {
  return (
    <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs space-y-3">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div className="flex items-center gap-2">
          <Globe className="w-4 h-4 text-indigo-600" />
          <span className="text-xs font-black text-slate-800 uppercase tracking-wider">Merchant Websites Directory:</span>
        </div>
        <span className="text-[11px] font-mono text-slate-400">
          Selected: <strong className="text-indigo-700">{selectedTenantId}</strong>
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
        {merchantSites.map((site) => {
          const isSelected = selectedTenantId === site.id;
          const siteProfile = INDUSTRY_PROFILES[site.industry];
          return (
            <button
              key={site.id}
              type="button"
              onClick={() => onSelectTenant(site.id)}
              className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                isSelected
                  ? 'bg-indigo-50 border-indigo-600 ring-2 ring-indigo-600/20 shadow-xs'
                  : 'bg-slate-50/70 border-slate-200 hover:bg-slate-100 hover:border-slate-300'
              }`}
            >
              <div className="flex items-start justify-between gap-1 mb-1">
                <span className="text-xs font-bold text-slate-900 break-words">{site.name}</span>
                {isSelected && <Check className="w-3.5 h-3.5 text-indigo-600 shrink-0" />}
              </div>
              <div className="flex items-start gap-1 text-[10px] text-slate-500 font-mono mb-1.5">
                <Globe className="w-3 h-3 text-slate-400 shrink-0 mt-0.5" />
                <span className="break-all">{site.domain}</span>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-1 text-[9px]">
                <span className="bg-indigo-100/70 text-indigo-800 font-extrabold px-1.5 py-0.5 rounded break-words">
                  {siteProfile?.name?.en || site.industry}
                </span>
                <span className="font-bold text-slate-400">{site.productsCount} SKUs</span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
