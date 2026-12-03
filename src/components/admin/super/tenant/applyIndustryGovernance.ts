import { StoreDatabase } from '../../../../types';
import { IndustryType, getIndustryProfile, registerRuntimeIndustryTemplates } from '../../../../data/industryProfiles';
import { ensureTemplateSettings, registerRuntimeSiteTemplates } from '../../../../utils/templateHelper';
import { syncIndustryData } from '../../../../utils/industrySync';

export interface ApplyIndustryParams {
  db: StoreDatabase;
  selectedIndustryKey: IndustryType;
  selectedTenantId: string;
  shouldSeedSampleData: boolean;
  shouldAdaptContent: boolean;
}

export async function applyIndustryGovernance({
  db,
  selectedIndustryKey,
  selectedTenantId,
  shouldSeedSampleData,
  shouldAdaptContent
}: ApplyIndustryParams): Promise<StoreDatabase> {
  const selectedProfile = getIndustryProfile(selectedIndustryKey);
  if (!selectedProfile) {
    throw new Error(`Profile not found for industry: ${selectedIndustryKey}`);
  }

  const token = (typeof sessionStorage !== 'undefined' ? sessionStorage.getItem('csrlmpToken') : null) || '';
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'x-tenant-id': selectedTenantId
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  try {
    // 1. Authoritative server execution via database-backed API
    const res = await fetch('/api/industries/active', {
      method: 'POST',
      headers,
      credentials: 'include',
      body: JSON.stringify({
        industryId: selectedIndustryKey,
        shouldAdaptContent,
        shouldSeedSampleData,
        tenantId: selectedTenantId
      })
    });

    if (res.ok) {
      // 2. Fetch fresh database-authoritative store state directly from server
      const dbRes = await fetch(`/api/db?_t=${Date.now()}`, {
        cache: 'no-store',
        credentials: 'include'
      });

      if (dbRes.ok) {
        const freshDb: StoreDatabase = await dbRes.json();
        if (Array.isArray(freshDb?.industryTemplates)) {
          registerRuntimeIndustryTemplates(freshDb.industryTemplates);
        }
        if (Array.isArray(freshDb?.siteTemplates)) {
          registerRuntimeSiteTemplates(freshDb.siteTemplates);
        }
        return ensureTemplateSettings(freshDb);
      }
    }
  } catch (err) {
    console.warn('[applyIndustryGovernance] Server call failed, using local sync fallback:', err);
  }

  // Resilient fallback: synchronize industry data on db
  return syncIndustryData(db, selectedIndustryKey, {
    forceRegenerate: shouldSeedSampleData,
    adaptContent: shouldAdaptContent
  });
}
