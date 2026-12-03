import React from 'react';
import { Tag, Layers, Package, RefreshCw, Sparkles } from 'lucide-react';
import { IndustryProfile } from '../../../data/industryProfiles';
import { WORKFLOW_BADGES } from './industrySelectorConstants';

interface SelectedIndustryDetailPanelProps {
  selectedProfile: IndustryProfile;
  shouldAdaptContent: boolean;
  setShouldAdaptContent: (val: boolean) => void;
  shouldSeedSampleData: boolean;
  setShouldSeedSampleData: (val: boolean) => void;
  isApplying: boolean;
  onApply: () => void;
  renderLocal: (val: any) => string;
  t?: (key: string) => string;
}

export const SelectedIndustryDetailPanel: React.FC<SelectedIndustryDetailPanelProps> = ({
  selectedProfile,
  shouldAdaptContent,
  setShouldAdaptContent,
  shouldSeedSampleData,
  setShouldSeedSampleData,
  isApplying,
  onApply,
  renderLocal,
  t = (k: string) => k,
}) => {
  const wfKey = selectedProfile.workflowType || 'ecommerce';
  const workflowInfo = WORKFLOW_BADGES[wfKey] || WORKFLOW_BADGES.ecommerce;
  const WorkflowIcon = workflowInfo.icon;
  const wfLabel = t(`ind_wf_${wfKey}`) || workflowInfo.label;

  return (
    <div className="bg-slate-50/90 border border-slate-200 rounded-2xl p-5 space-y-5">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-slate-200/70 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
              {t('ind_profile_details') || 'Industry Profile Details:'}
            </span>
            <span className="text-[10px] font-bold bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-md font-mono">
              {renderLocal(selectedProfile.groupName) || selectedProfile.group}
            </span>
          </div>
          <h5 className="text-base font-extrabold text-slate-900 flex flex-wrap items-center gap-2 mt-1">
            <span>{renderLocal(selectedProfile.name)}</span>
            <span className="text-xs font-mono font-semibold text-slate-500">
              ({selectedProfile.id})
            </span>
          </h5>
          <p className="text-xs text-slate-600 mt-0.5">
            {renderLocal(selectedProfile.description)}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0 max-w-full">
          <div className={`px-3 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 ${workflowInfo.color}`}>
            <WorkflowIcon className="w-3.5 h-3.5 shrink-0" />
            <span>{wfLabel}</span>
          </div>
          <div className="px-3 py-1.5 bg-white border border-slate-200 rounded-xl text-xs">
            <span className="text-slate-400">{t('ind_default_unit') || 'Default Unit:'} </span>
            <strong className="font-mono text-slate-900">{selectedProfile.defaultUnit}</strong>
          </div>
        </div>
      </div>

      {/* Dynamic Product Specification Attributes */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label className="text-[11px] font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
            <Tag className="w-3.5 h-3.5 text-emerald-700" />
            {t('ind_dynamic_attrs_title') || 'Dynamic Product Attributes Configured for this Industry'} ({selectedProfile.attributes.length})
          </label>
          <span className="text-[10px] text-slate-400 font-mono">
            {t('ind_auto_mounted_hint') || 'Auto-mounted in Product Creation & Variant Generation'}
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2.5">
          {selectedProfile.attributes.map((attr, idx) => (
            <div key={idx} className="bg-white p-3 rounded-xl border border-slate-200/90 shadow-2xs space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-emerald-800">
                  {renderLocal(attr.label)}
                </span>
                <span className="text-[9px] font-mono text-slate-400 uppercase bg-slate-50 px-1 rounded">
                  {attr.type}
                </span>
              </div>
              <p className="text-[10px] text-slate-500 font-mono truncate">
                {attr.options ? attr.options.join(', ') : (attr.placeholder || t('ind_custom_attr') || 'Custom attribute')}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Sample Catalog Structures */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
        {/* Sample Categories */}
        <div className="bg-white p-4 rounded-xl border border-slate-200/90 space-y-2 shadow-2xs">
          <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 block flex items-center gap-1">
            <Layers className="w-3.5 h-3.5 text-slate-500" />
            {t('ind_sample_categories') || 'Sample Categories Structure'} ({selectedProfile.sampleCategories?.length || 0})
          </span>
          <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
            {(selectedProfile.sampleCategories || []).map((cat, i) => (
              <div key={i} className="flex flex-wrap items-center justify-between gap-2 text-xs py-1 border-b border-slate-100 last:border-0">
                <span className="font-semibold text-slate-800">{renderLocal(cat.name)}</span>
                <span className="text-[10px] text-slate-400 truncate max-w-full sm:max-w-[150px]">{renderLocal(cat.description)}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Sample Products Preview */}
        <div className="bg-white p-4 rounded-xl border border-slate-200/90 space-y-2 shadow-2xs">
          <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 block flex items-center gap-1">
            <Package className="w-3.5 h-3.5 text-slate-500" />
            {t('ind_sample_products') || 'Sample Products / Services'} ({selectedProfile.sampleProducts?.length || 0})
          </span>
          <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
            {(selectedProfile.sampleProducts || []).map((prod, i) => (
              <div key={i} className="flex flex-wrap items-center justify-between gap-2 text-xs py-1 border-b border-slate-100 last:border-0">
                <div className="min-w-0 flex-1 mr-2">
                  <span className="font-semibold text-slate-800 block break-words">{renderLocal(prod.name)}</span>
                  <span className="text-[9px] text-emerald-700 font-mono break-words">{prod.attributes}</span>
                </div>
                <span className="font-mono font-bold text-slate-900 shrink-0">LKR {prod.price.toLocaleString()}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Hero Slogan & Subtext Preview */}
      <div className="bg-white p-4 rounded-xl border border-slate-200/90 space-y-1.5 shadow-2xs">
        <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 block">
          {t('ind_hero_preview') || 'Generated Storefront Hero Slogan Preview'}
        </span>
        <p className="text-xs font-bold text-slate-900 italic">
          "{renderLocal(selectedProfile.heroSlogan)}"
        </p>
        <p className="text-[11px] text-slate-500">
          {renderLocal(selectedProfile.heroSubtext)}
        </p>
      </div>

      {/* Toggles for Adapting Content and Seeding Data */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
        <label className="flex items-start gap-3 p-3 bg-white rounded-xl border border-slate-200 cursor-pointer hover:bg-slate-50/50 shadow-2xs">
          <input 
            type="checkbox" 
            checked={shouldAdaptContent}
            onChange={(e) => setShouldAdaptContent(e.target.checked)}
            className="mt-0.5 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
          />
          <div className="text-xs">
            <span className="font-bold text-slate-800 block">{t('ind_adapt_content_title') || 'Adapt Hero Headers, Banners & Slogans'}</span>
            <span className="text-[10px] text-slate-400">{t('ind_adapt_content_desc') || 'Updates storefront banners and metadata:'} {renderLocal(selectedProfile.name)}</span>
          </div>
        </label>
        <label className="flex items-start gap-3 p-3 bg-white rounded-xl border border-slate-200 cursor-pointer hover:bg-slate-50/50 shadow-2xs">
          <input 
            type="checkbox" 
            checked={shouldSeedSampleData}
            onChange={(e) => setShouldSeedSampleData(e.target.checked)}
            className="mt-0.5 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
          />
          <div className="text-xs">
            <span className="font-bold text-slate-800 block">{t('ind_seed_data_title') || 'Load Industry Sample Catalog & Categories'}</span>
            <span className="text-[10px] text-slate-400">{t('ind_seed_data_desc') || 'Populates relevant sample categories and products suited for:'} {renderLocal(selectedProfile.name)}</span>
          </div>
        </label>
      </div>

      {/* Save/Apply Button */}
      <div className="flex justify-end pt-2">
        <button
          type="button"
          onClick={onApply}
          disabled={isApplying}
          className="bg-emerald-700 hover:bg-emerald-800 text-white px-6 py-2.5 text-xs font-bold rounded-xl transition flex items-center gap-2 shadow-xs cursor-pointer disabled:opacity-50 border-0"
        >
          {isApplying ? (
            <>
              <RefreshCw className="w-4 h-4 animate-spin" />
              {t('ind_applying_btn') || 'Applying Industry Settings & Catalog...'}
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4 text-emerald-300" />
              {t('ind_apply_btn') || 'Apply Industry Configuration Template'}
            </>
          )}
        </button>
      </div>
    </div>
  );
};
