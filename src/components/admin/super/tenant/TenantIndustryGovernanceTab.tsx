import React from 'react';
import { 
  Building2, 
  Sparkles, 
  Search, 
  Filter, 
  Layers, 
  Check, 
  Tag, 
  AlertCircle, 
  RefreshCw, 
  Save 
} from 'lucide-react';
import { 
  IndustryType, 
  getIndustryProfile, 
  MASTER_INDUSTRY_GROUPS, 
  IndustryProfile 
} from '../../../../data/industryProfiles';
import { sanitizeImageUrl, LOCAL_PRODUCT_PLACEHOLDER_PATH } from '../../../../utils/image/imagePlaceholder';
import { handleImageFallbackError } from '../../../../utils/lowBandwidthHelper';

interface TenantIndustryGovernanceTabProps {
  selectedProfile: IndustryProfile;
  selectedMasterGroup: any;
  selectedIndustryKey: IndustryType;
  setSelectedIndustryKey: (key: IndustryType) => void;
  activeGroupFilter: string;
  setActiveGroupFilter: (group: string) => void;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  filteredIndustries: IndustryType[];
  shouldSeedSampleData: boolean;
  setShouldSeedSampleData: (val: boolean) => void;
  shouldAdaptContent: boolean;
  setShouldAdaptContent: (val: boolean) => void;
  isApplyingIndustry: boolean;
  selectedTenantId: string;
  onApplyIndustry: () => void;
}

export const TenantIndustryGovernanceTab: React.FC<TenantIndustryGovernanceTabProps> = ({
  selectedProfile,
  selectedMasterGroup,
  selectedIndustryKey,
  setSelectedIndustryKey,
  activeGroupFilter,
  setActiveGroupFilter,
  searchQuery,
  setSearchQuery,
  filteredIndustries,
  shouldSeedSampleData,
  setShouldSeedSampleData,
  shouldAdaptContent,
  setShouldAdaptContent,
  isApplyingIndustry,
  selectedTenantId,
  onApplyIndustry
}) => {
  return (
    <div className="space-y-6">
      {/* Active Industry Status Banner */}
      <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="space-y-1">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
            Currently Operating Industry Profile
          </span>
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="text-lg font-black text-slate-900">
              {selectedProfile?.name?.en}
            </h3>
            <span className="bg-indigo-600 text-white font-extrabold text-[10px] px-2.5 py-0.5 rounded-full uppercase tracking-wider">
              {selectedProfile?.group}
            </span>
            <span className="bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold text-[10px] px-2 py-0.5 rounded-full">
              Workflow: {selectedProfile?.workflowType || 'ecommerce'}
            </span>
            <span className="bg-slate-100 text-slate-700 font-bold text-[10px] px-2 py-0.5 rounded-full">
              Unit: {selectedProfile?.defaultUnit || 'Kg'}
            </span>
          </div>
          <p className="text-xs text-slate-500 max-w-xl">
            {selectedProfile?.description?.en}
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onApplyIndustry}
            disabled={isApplyingIndustry}
            className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-xs shadow-md transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50"
          >
            {isApplyingIndustry ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            <span>{isApplyingIndustry ? 'Deploying...' : `Apply to ${selectedTenantId}`}</span>
          </button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          {/* Search box */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search across 31 SME industry profiles, sectors, keywords..."
              className="w-full pl-9 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white transition"
            />
          </div>

          {/* Seed Configuration Toggles */}
          <div className="flex flex-wrap items-center gap-2">
            <label className="flex items-center gap-2 bg-slate-50 border border-slate-200 px-3 py-2 rounded-xl text-xs font-semibold text-slate-700 cursor-pointer hover:bg-slate-100 transition">
              <input
                type="checkbox"
                checked={shouldSeedSampleData}
                onChange={(e) => setShouldSeedSampleData(e.target.checked)}
                className="rounded text-indigo-600 focus:ring-indigo-500 w-3.5 h-3.5"
              />
              <span>Seed Realistic SKUs</span>
            </label>

            <label className="flex items-center gap-2 bg-slate-50 border border-slate-200 px-3 py-2 rounded-xl text-xs font-semibold text-slate-700 cursor-pointer hover:bg-slate-100 transition">
              <input
                type="checkbox"
                checked={shouldAdaptContent}
                onChange={(e) => setShouldAdaptContent(e.target.checked)}
                className="rounded text-indigo-600 focus:ring-indigo-500 w-3.5 h-3.5"
              />
              <span>Adapt Banners & Copy</span>
            </label>
          </div>
        </div>

        {/* Master Group Pills */}
        <div className="flex flex-wrap items-center gap-1.5 pb-1 text-xs">
          <div className="flex items-center gap-1 text-slate-400 font-bold uppercase text-[10px] mr-1">
            <Filter className="w-3 h-3" />
            <span>Groups:</span>
          </div>
          <button
            type="button"
            onClick={() => setActiveGroupFilter('ALL')}
            className={`px-3 py-1.5 rounded-lg font-bold text-xs whitespace-normal sm:whitespace-nowrap text-left transition cursor-pointer ${
              activeGroupFilter === 'ALL'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            All 31 Profiles
          </button>
          {MASTER_INDUSTRY_GROUPS.map((g) => (
            <button
              key={g.id}
              type="button"
              onClick={() => setActiveGroupFilter(g.id)}
              className={`px-3 py-1.5 rounded-lg font-bold text-xs whitespace-normal sm:whitespace-nowrap text-left transition flex items-center gap-1.5 cursor-pointer ${
                activeGroupFilter === g.id
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              <span>{g.name?.en || (g as any).title?.en || g.id}</span>
              <span className="text-[10px] opacity-75 font-mono">({(g.industryIds || []).length})</span>
            </button>
          ))}
        </div>
      </div>

      {/* Industry Profiles Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-3.5">
        {filteredIndustries.map((key) => {
          const profile = getIndustryProfile(key);
          const isSelected = selectedIndustryKey === key;

          return (
            <div
              key={key}
              onClick={() => setSelectedIndustryKey(key)}
              className={`p-4 rounded-2xl border transition-all text-left flex flex-col justify-between cursor-pointer relative group ${
                isSelected
                  ? 'border-indigo-600 bg-indigo-50/70 ring-2 ring-indigo-600/30 shadow-md'
                  : 'border-slate-200 bg-white hover:border-slate-300 hover:shadow-xs'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-1 mb-2">
                  <span className="text-[9px] font-extrabold uppercase tracking-wider text-indigo-700 bg-indigo-100 px-2 py-0.5 rounded-full break-words">
                    {profile.group}
                  </span>
                  {isSelected && (
                    <span className="w-5 h-5 rounded-full bg-indigo-600 text-white flex items-center justify-center shrink-0">
                      <Check className="w-3 h-3" />
                    </span>
                  )}
                </div>

                <h4 className="text-xs font-black text-slate-900 leading-snug mb-1">
                  {profile.name?.en}
                </h4>

                <p className="text-[11px] text-slate-500 line-clamp-2 leading-relaxed mb-3">
                  {profile.description?.en}
                </p>
              </div>

              <div className="space-y-1.5 pt-2 border-t border-slate-100 text-[10px]">
                <div className="flex items-center justify-between text-slate-500">
                  <span>Unit:</span>
                  <span className="font-bold text-slate-700">{profile.defaultUnit}</span>
                </div>
                <div className="flex items-center justify-between text-slate-500">
                  <span>Categories:</span>
                  <span className="font-bold text-slate-700">{profile.sampleCategories?.length || 0}</span>
                </div>
                <div className="flex items-center justify-between text-slate-500">
                  <span>Seed SKUs:</span>
                  <span className="font-bold text-emerald-700">{profile.sampleProducts?.length || 0}</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Selected Profile Detailed Production Preview Card */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Sparkles className="w-4 h-4 text-indigo-600" />
              <h3 className="text-base font-black text-slate-900">
                Deployable Blueprint: {selectedProfile.name.en}
              </h3>
            </div>
            <p className="text-xs text-slate-500">
              Master Group: <strong className="text-slate-800">{selectedMasterGroup?.name?.en || selectedMasterGroup?.title?.en || selectedProfile.group}</strong> ({selectedProfile.group}) • Key: <code className="bg-slate-100 px-1 py-0.5 rounded text-[11px]">{selectedIndustryKey}</code>
            </p>
          </div>

          <button
            type="button"
            onClick={onApplyIndustry}
            disabled={isApplyingIndustry}
            className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-xs shadow-md transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50"
          >
            {isApplyingIndustry ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            <span>Deploy to Merchant Website</span>
          </button>
        </div>

        {/* 3 Columns Preview: Specifications, Categories, Sample SKUs */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Column 1: Specifications */}
          <div className="space-y-3 bg-slate-50 p-4 rounded-xl border border-slate-200">
            <span className="text-xs font-black text-slate-800 uppercase tracking-wider block">
              Operational Configuration
            </span>
            <div className="space-y-2 text-xs">
              <div className="flex flex-wrap justify-between gap-2 py-1 border-b border-slate-200/60">
                <span className="text-slate-500">Workflow Model:</span>
                <span className="font-bold text-slate-800">{selectedProfile.workflowType || 'ecommerce'}</span>
              </div>
              <div className="flex flex-wrap justify-between gap-2 py-1 border-b border-slate-200/60">
                <span className="text-slate-500">Pricing Model:</span>
                <span className="font-bold text-slate-800">{selectedProfile.pricingModel}</span>
              </div>
              <div className="flex flex-wrap justify-between gap-2 py-1 border-b border-slate-200/60">
                <span className="text-slate-500">Inventory Tracking:</span>
                <span className="font-bold text-slate-800">{selectedProfile.inventoryModel}</span>
              </div>
              <div className="flex flex-wrap justify-between gap-2 py-1 border-b border-slate-200/60">
                <span className="text-slate-500">Standard Measuring Unit:</span>
                <span className="font-bold text-indigo-700">{selectedProfile.defaultUnit}</span>
              </div>
              <div className="flex flex-wrap justify-between gap-2 py-1">
                <span className="text-slate-500">Dispatch / Booking:</span>
                <span className="font-bold text-slate-800">{selectedProfile.shippingOrBookingWorkflow}</span>
              </div>
            </div>
          </div>

          {/* Column 2: Seed Categories */}
          <div className="space-y-3 bg-slate-50 p-4 rounded-xl border border-slate-200">
            <span className="text-xs font-black text-slate-800 uppercase tracking-wider block">
              Seed Categories ({selectedProfile.sampleCategories?.length || 0})
            </span>
            <p className="text-[11px] text-slate-500 leading-relaxed">
              Default category taxonomy seeded into merchant store:
            </p>
            <div className="space-y-2">
              {(selectedProfile.sampleCategories || []).map((cat, idx) => (
                <div key={idx} className="bg-white p-2.5 rounded-lg border border-slate-200 flex items-center gap-3">
                  <img
                    src={sanitizeImageUrl(cat.image) || LOCAL_PRODUCT_PLACEHOLDER_PATH}
                    alt={cat.name.en}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    onError={handleImageFallbackError}
                    className="w-10 h-10 rounded-lg object-cover shrink-0"
                  />
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-900 break-words">{cat.name.en}</p>
                    <p className="text-[10px] text-slate-500 break-words">{cat.description.en}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Column 3: Seed Products Preview */}
          <div className="space-y-3 bg-slate-50 p-4 rounded-xl border border-slate-200">
            <span className="text-xs font-black text-slate-800 uppercase tracking-wider block">
              Seed Products ({selectedProfile.sampleProducts?.length || 0})
            </span>
            <p className="text-[11px] text-slate-500 leading-relaxed">
              Realistic sample items with rich industry attributes:
            </p>
            <div className="space-y-2">
              {(selectedProfile.sampleProducts || []).map((prod, idx) => (
                <div key={idx} className="bg-white p-2.5 rounded-lg border border-slate-200 flex items-center gap-3">
                  <img
                    src={sanitizeImageUrl(prod.image) || LOCAL_PRODUCT_PLACEHOLDER_PATH}
                    alt={prod.name.en}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    onError={handleImageFallbackError}
                    className="w-10 h-10 rounded-lg object-cover shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-slate-900 break-words">{prod.name.en}</p>
                    <p className="text-[10px] text-emerald-700 font-mono font-bold">Rs. {prod.price.toLocaleString()}</p>
                    {prod.attributes && (
                      <p className="text-[9px] text-slate-500 break-words font-mono mt-0.5">{prod.attributes}</p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Bottom Action Footer */}
        <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <AlertCircle className="w-4 h-4 text-amber-500 shrink-0" />
            <span>Applying will configure merchant website {selectedTenantId} with {selectedProfile.name.en} taxonomy.</span>
          </div>

          <button
            type="button"
            onClick={onApplyIndustry}
            disabled={isApplyingIndustry}
            className="w-full sm:w-auto px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-black rounded-xl text-xs shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
          >
            {isApplyingIndustry ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            <span>{isApplyingIndustry ? 'Synchronizing...' : `Deploy ${selectedProfile.name.en} to ${selectedTenantId}`}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
