import React, { useState, useMemo, useEffect } from 'react';
import { 
  Building2, ShieldCheck, Search
} from 'lucide-react';
import { StoreDatabase } from '../../types';
import { 
  MASTER_INDUSTRY_GROUPS, 
  CANONICAL_INDUSTRY_TYPES, 
  IndustryType, 
  IndustryProfile,
  MasterIndustryGroupId,
  getIndustryProfile,
  registerRuntimeIndustryTemplates,
  listRuntimeIndustryTemplates
} from '../../data/industryProfiles';
import { registerRuntimeSiteTemplates } from '../../utils/templateHelper';
import { syncIndustryData } from '../../utils/industrySync';
import { ICON_MAP } from './industry/industrySelectorConstants';
import { IndustryProfileCard } from './industry/IndustryProfileCard';
import { SelectedIndustryDetailPanel } from './industry/SelectedIndustryDetailPanel';
import { SampleDataLifecycleControls } from './industry/SampleDataLifecycleControls';
import { getT } from './adminHelpers';

interface MerchantIndustrySelectorProps {
  db: StoreDatabase;
  onSaveDb: (newDb: StoreDatabase) => void;
  triggerStatus: (text: string, type: 'success' | 'error') => void;
  activeLanguage: 'en' | 'si' | 'ta';
  t?: (key: string) => string;
}

export default function MerchantIndustrySelector({
  db,
  onSaveDb,
  triggerStatus,
  activeLanguage,
  t: tProp
}: MerchantIndustrySelectorProps) {
  const t = tProp || getT(activeLanguage);
  const currentIndustryKey = (db.config.industry || 'spices_condiments') as IndustryType;
  const [selectedKey, setSelectedKey] = useState<IndustryType>(currentIndustryKey);
  const [activeGroupFilter, setActiveGroupFilter] = useState<MasterIndustryGroupId | 'ALL'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [shouldAdaptContent, setShouldAdaptContent] = useState<boolean>(true);
  const [shouldSeedSampleData, setShouldSeedSampleData] = useState<boolean>(true);
  const [isApplying, setIsApplying] = useState<boolean>(false);
  const [runtimeSyncTick, setRuntimeSyncTick] = useState<number>(0);

  useEffect(() => {
    if (Array.isArray(db?.industryTemplates) && db.industryTemplates.length > 0) {
      registerRuntimeIndustryTemplates(db.industryTemplates);
      setRuntimeSyncTick(t => t + 1);
    }
  }, [db?.industryTemplates]);

  useEffect(() => {
    let active = true;
    fetch('/api/industries', { credentials: 'include' })
      .then(res => (res.ok ? res.json() : null))
      .then(data => {
        if (!active || !data) return;
        const list = Array.isArray(data.industries) ? data.industries : [];
        if (list.length > 0) {
          registerRuntimeIndustryTemplates(list);
          setRuntimeSyncTick(t => t + 1);
        }
      })
      .catch(() => {});
    return () => { active = false; };
  }, []);

  const selectedProfile: IndustryProfile = getIndustryProfile(selectedKey);
  const currentProfile: IndustryProfile = getIndustryProfile(currentIndustryKey);

  const renderLocal = (val: any) => {
    if (!val) return '';
    if (typeof val === 'string') return val;
    return val[activeLanguage] || val['en'] || Object.values(val)[0] || '';
  };

  const allIndustryKeys = useMemo(() => {
    const set = new Set<string>(CANONICAL_INDUSTRY_TYPES);
    for (const tmpl of listRuntimeIndustryTemplates()) {
      const k = String(tmpl.id || tmpl.industry_id || tmpl.industry_key || '').trim();
      if (k) set.add(k);
    }
    return Array.from(set) as IndustryType[];
  }, [runtimeSyncTick]);

  // Filter canonical + DB-registered industries by master group and search query
  const filteredIndustries = useMemo(() => {
    return allIndustryKeys.filter((key) => {
      const profile = getIndustryProfile(key);
      if (!profile) return false;

      // Group match
      if (activeGroupFilter !== 'ALL' && profile.group !== activeGroupFilter) {
        return false;
      }

      // Search match
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const nameEn = (profile.name?.en || '').toLowerCase();
        const nameSi = (profile.name?.si || '').toLowerCase();
        const nameTa = (profile.name?.ta || '').toLowerCase();
        const descEn = (profile.description?.en || '').toLowerCase();
        const groupEn = (profile.group || '').toLowerCase();
        const keyMatch = key.toLowerCase();
        return (
          nameEn.includes(q) ||
          nameSi.includes(q) ||
          nameTa.includes(q) ||
          descEn.includes(q) ||
          groupEn.includes(q) ||
          keyMatch.includes(q)
        );
      }

      return true;
    });
  }, [allIndustryKeys, activeGroupFilter, searchQuery, runtimeSyncTick]);

  const handleApplyIndustry = async (forceRegenerateSeed = false) => {
    setIsApplying(true);

    try {
      const willSeed = forceRegenerateSeed ? true : shouldSeedSampleData;
      const token = sessionStorage.getItem('csrlmpToken') || '';
      const headers: Record<string, string> = {
        'Content-Type': 'application/json'
      };
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }
      
      let seededFromBackend = false;
      let countsMsg = '';

      try {
        // 1. Authoritative server execution via database-backed API
        const res = await fetch('/api/industries/active', {
          method: 'POST',
          headers,
          credentials: 'include',
          body: JSON.stringify({
            industryId: selectedKey,
            shouldAdaptContent,
            shouldSeedSampleData: willSeed
          })
        });

        if (res.ok) {
          const result = await res.json();
          seededFromBackend = true;
          countsMsg = result.counts
            ? ` (${result.counts.productsInserted} products seeded in database, ${result.counts.merchantProductsPreserved} merchant products preserved)`
            : '';

          // 2. Refresh authoritative database state
          const dbRes = await fetch(`/api/db?_t=${Date.now()}`, {
            cache: 'no-store',
            credentials: 'include'
          });

          if (dbRes.ok) {
            const freshDb = await dbRes.json();
            if (Array.isArray(freshDb?.industryTemplates)) {
              registerRuntimeIndustryTemplates(freshDb.industryTemplates);
            }
            if (Array.isArray(freshDb?.siteTemplates)) {
              registerRuntimeSiteTemplates(freshDb.siteTemplates);
            }
            onSaveDb(freshDb);
          }
        } else {
          console.warn('[MerchantIndustrySelector] Server switch responded with status:', res.status);
        }
      } catch (netErr: any) {
        console.warn('[MerchantIndustrySelector] Server API call encountered error:', netErr?.message);
      }

      // If backend was not reached or failed, guarantee industry synchronization locally
      if (!seededFromBackend) {
        const syncedDb = syncIndustryData(db, selectedKey, {
          forceRegenerate: willSeed,
          adaptContent: shouldAdaptContent
        });
        onSaveDb(syncedDb);
        countsMsg = ` (${syncedDb.products.length} products loaded for active industry)`;
      }

      triggerStatus(
        `${t('ind_applied_toast') || 'Merchant Industry configured successfully!'} (${renderLocal(selectedProfile.name)})${countsMsg}`,
        'success'
      );
    } catch (err: any) {
      triggerStatus(`${t('ind_apply_error_toast') || 'Failed to apply industry configuration.'} ${err.message}`, 'error');
    } finally {
      setIsApplying(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl shadow-xs border border-slate-200/85 p-6 space-y-6 text-left font-sans">
      {/* Header bar */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-slate-100 pb-5">
        <div>
          <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <Building2 className="w-4.5 h-4.5 text-emerald-700" />
            {t('ind_header_title') || 'Merchant SME Industry & Portal Configuration'}
          </h4>
          <p className="text-xs text-slate-500 mt-0.5">
            {t('ind_header_desc') || "Select your enterprise's operational industry profile across 8 master groups."}
          </p>
        </div>
        <div className="flex items-center gap-2 bg-emerald-50 text-emerald-900 px-3.5 py-1.5 rounded-xl border border-emerald-200 shrink-0 shadow-2xs">
          <ShieldCheck className="w-4 h-4 text-emerald-600" />
          <div className="text-[11px]">
            <span className="text-slate-400 font-medium">{t('ind_active_label') || 'Active Industry:'} </span>
            <strong className="font-bold text-emerald-950">{renderLocal(currentProfile.name)}</strong>
            <span className="ml-1.5 text-[9px] bg-emerald-200/70 text-emerald-900 font-mono px-1.5 py-0.5 rounded">
              {currentProfile.defaultUnit}
            </span>
          </div>
        </div>
      </div>

      {/* Search and Master Group Navigation */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t('ind_search_placeholder') || 'Search industries...'}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-4 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-600/30 font-sans"
            />
          </div>
          <span className="text-xs text-slate-500 font-medium self-center">
            {t('ind_showing_label') || 'Showing'} <strong className="text-slate-800">{filteredIndustries.length}</strong> / {allIndustryKeys.length} {t('ind_of_profiles') || 'SME Profiles'}
          </span>
        </div>

        {/* 8 Master Group Filter Tabs */}
        <div className="flex flex-wrap gap-1.5 border-b border-slate-100 pb-3">
          <button
            type="button"
            onClick={() => setActiveGroupFilter('ALL')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer border ${
              activeGroupFilter === 'ALL'
                ? 'bg-slate-900 text-white border-slate-900 shadow-2xs'
                : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
            }`}
          >
            <span>{t('ind_all_groups') || 'All Groups'} ({allIndustryKeys.length})</span>
          </button>
          {MASTER_INDUSTRY_GROUPS.map((group) => {
            const isGroupActive = activeGroupFilter === group.id;
            const GroupIcon = ICON_MAP[group.iconName] || Building2;
            const count = group.industryIds.length;
            return (
              <button
                key={group.id}
                type="button"
                onClick={() => setActiveGroupFilter(group.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition flex items-center gap-1.5 cursor-pointer border ${
                  isGroupActive
                    ? 'bg-emerald-700 text-white border-emerald-700 shadow-2xs font-bold'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                <GroupIcon className="w-3.5 h-3.5 shrink-0" />
                <span>{renderLocal(group.name)}</span>
                <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${
                  isGroupActive ? 'bg-emerald-800 text-emerald-100' : 'bg-slate-100 text-slate-600'
                }`}>
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Grid of Industry Profiles */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5 max-h-[460px] overflow-y-auto pr-1">
        {filteredIndustries.map((key) => {
          const profile = getIndustryProfile(key);
          const isSelected = selectedKey === key;
          const isCurrentInDb = currentIndustryKey === key;
          const industryIndex = allIndustryKeys.indexOf(key) + 1;

          return (
            <IndustryProfileCard
              key={key}
              industryKey={key}
              profile={profile}
              isSelected={isSelected}
              isCurrentInDb={isCurrentInDb}
              industryIndex={industryIndex}
              renderLocal={renderLocal}
              onSelect={setSelectedKey}
              t={t}
            />
          );
        })}
      </div>

      {/* Selected Industry Full Customization Details & Adaptation Panel */}
      <SelectedIndustryDetailPanel
        selectedProfile={selectedProfile}
        shouldAdaptContent={shouldAdaptContent}
        setShouldAdaptContent={setShouldAdaptContent}
        shouldSeedSampleData={shouldSeedSampleData}
        setShouldSeedSampleData={setShouldSeedSampleData}
        isApplying={isApplying}
        onApply={() => handleApplyIndustry()}
        renderLocal={renderLocal}
        t={t}
      />

      {/* Admin Controls for Sample Data Lifecycle & Duplicate Prevention */}
      <SampleDataLifecycleControls
        db={db}
        selectedProfile={selectedProfile}
        currentIndustryKey={currentIndustryKey}
        onSaveDb={onSaveDb}
        triggerStatus={triggerStatus}
        renderLocal={renderLocal}
        t={t}
      />
    </div>
  );
}
