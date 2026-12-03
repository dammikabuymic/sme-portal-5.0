import React, { useState, useEffect, useCallback } from 'react';
import { Building2, Plus, RefreshCw, CheckCircle2, AlertCircle } from 'lucide-react';
import { CentralProvisionVendorForm } from './CentralProvisionVendorForm';
import { CentralVendorsTable } from './CentralVendorsTable';

import { AdminViewMode } from '../../../../../types/configSubtypes';

export interface CentralVendorSummary {
  id: string;
  systemUid: string;
  name: string;
  domain?: string | null;
  planType: string;
  status: string;
  lifecycleStatus: string;
  onboardingStatus: string;
  onboardingCompletedAt?: string | null;
  setupTemplateVersion?: string | null;
  configVersion: number;
  provisionedBy?: string | null;
  invitationActive?: boolean;
  invitationExpiresAt?: string | null;
  adminEmail?: string | null;
  createdAt?: string | null;
  trialEndsAt?: string | null;
  trialDaysRemaining?: number | null;
  isTrialExpired?: boolean;
  commitmentExtended?: boolean;
  adminViewMode?: AdminViewMode;
  maxAdminViewMode?: AdminViewMode;
  adminViewLocked?: boolean;
}

interface CentralVendorsSectionProps {
  onOpenOnboardingMaintenance?: (tenantId: string) => void;
  triggerStatus: (msg: string, status: 'success' | 'error' | 'sync') => void;
}

function getCentralAuthHeaders(): Record<string, string> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  try {
    const token = sessionStorage.getItem('csrlmpToken') || sessionStorage.getItem('adminToken');
    if (token) headers['Authorization'] = `Bearer ${token}`;
  } catch {}
  return headers;
}

export function CentralVendorsSection({
  onOpenOnboardingMaintenance,
  triggerStatus
}: CentralVendorsSectionProps) {
  const [vendors, setVendors] = useState<CentralVendorSummary[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [showProvisionForm, setShowProvisionForm] = useState<boolean>(false);
  const [provisioning, setProvisioning] = useState<boolean>(false);
  const [busyTenantId, setBusyTenantId] = useState<string | null>(null);
  const [latestInvite, setLatestInvite] = useState<{ tenantId: string; path: string; expiresAt: string } | null>(null);

  const [storeName, setStoreName] = useState('');
  const [domain, setDomain] = useState('');
  const [planType, setPlanType] = useState('pro');
  const [adminEmail, setAdminEmail] = useState('');
  const [adminName, setAdminName] = useState('');
  const [adminPassword, setAdminPassword] = useState('');

  const loadVendors = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await fetch('/api/v1/central/vendors', {
        method: 'GET',
        headers: getCentralAuthHeaders(),
        credentials: 'include'
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json?.success) {
        setError(json?.error || 'Failed to load central vendor registry.');
        return;
      }
      setVendors(Array.isArray(json.vendors) ? json.vendors : []);
    } catch (err: any) {
      setError(err?.message || 'Network error loading central vendor registry.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadVendors();
  }, [loadVendors]);

  const handleProvisionVendor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!storeName.trim() || !adminEmail.trim() || adminPassword.length < 8) {
      setError('Store name, valid administrator email, and initial password (min 8 characters) are required.');
      return;
    }

    try {
      setProvisioning(true);
      setError(null);
      const res = await fetch('/api/v1/central/vendors/provision', {
        method: 'POST',
        headers: getCentralAuthHeaders(),
        credentials: 'include',
        body: JSON.stringify({
          storeName: storeName.trim(),
          domain: domain.trim() || undefined,
          planType,
          issueInvitation: true,
          merchantAdmin: {
            email: adminEmail.trim(),
            name: adminName.trim() || undefined,
            initialPassword: adminPassword,
            mustChangePassword: true
          }
        })
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json?.success) {
        setError(json?.error || 'Failed to provision new vendor tenant.');
        return;
      }

      const v = json.vendor;
      if (v?.invitation) {
        setLatestInvite({
          tenantId: v.tenantId,
          path: v.invitation.onboardingPath,
          expiresAt: v.invitation.expiresAt
        });
      }
      setStoreName('');
      setDomain('');
      setAdminEmail('');
      setAdminName('');
      setAdminPassword('');
      setShowProvisionForm(false);
      triggerStatus(`Provisioned vendor '${v?.tenantId}' cleanly (PENDING_SETUP).`, 'success');
      await loadVendors();
    } catch (err: any) {
      setError(err?.message || 'Network error during vendor provisioning.');
    } finally {
      setProvisioning(false);
    }
  };

  const handleIssueInvitation = async (tenantId: string) => {
    try {
      setBusyTenantId(tenantId);
      setError(null);
      const res = await fetch(`/api/v1/central/vendors/${encodeURIComponent(tenantId)}/invitation`, {
        method: 'POST',
        headers: getCentralAuthHeaders(),
        credentials: 'include',
        body: JSON.stringify({ ttlDays: 7 })
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json?.success) {
        setError(json?.error || 'Failed to issue onboarding invitation.');
        return;
      }
      if (json.invitation) {
        setLatestInvite({
          tenantId,
          path: json.invitation.onboardingPath,
          expiresAt: json.invitation.expiresAt
        });
      }
      triggerStatus(`Issued onboarding invitation for ${tenantId}.`, 'success');
      await loadVendors();
    } catch (err: any) {
      setError(err?.message || 'Failed to issue onboarding invitation.');
    } finally {
      setBusyTenantId(null);
    }
  };

  const handleLifecycleOrPlanChange = async (
    tenantId: string,
    patch: {
      lifecycleStatus?: string;
      planType?: string;
      adminViewMode?: AdminViewMode;
      maxAdminViewMode?: AdminViewMode;
      adminViewLocked?: boolean;
      commitmentExtended?: boolean;
      extendTrialDays?: number;
      downgradeExpiredTrial?: boolean;
    }
  ) => {
    try {
      setBusyTenantId(tenantId);
      setError(null);
      const res = await fetch(`/api/v1/central/vendors/${encodeURIComponent(tenantId)}/lifecycle`, {
        method: 'PATCH',
        headers: getCentralAuthHeaders(),
        credentials: 'include',
        body: JSON.stringify(patch)
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json?.success) {
        setError(json?.error || 'Failed to update vendor lifecycle or commercial plan.');
        return;
      }
      triggerStatus(`Updated ${tenantId} without altering onboarding completion status.`, 'success');
      await loadVendors();
    } catch (err: any) {
      setError(err?.message || 'Failed to update vendor lifecycle.');
    } finally {
      setBusyTenantId(null);
    }
  };

  return (
    <div className="bg-white rounded-3xl p-6 border border-slate-200 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-slate-100 text-slate-800 rounded-xl">
            <Building2 className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900">Vendor Registry &amp; Lifecycle Control</h3>
            <p className="text-xs text-slate-500">
              Provision isolated vendors, assign commercial plans, issue onboarding invitations, or reopen configuration maintenance.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={loadVendors}
            disabled={loading}
            className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold flex items-center gap-1.5 whitespace-normal sm:whitespace-nowrap text-left cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 shrink-0 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
          <button
            type="button"
            onClick={() => setShowProvisionForm(v => !v)}
            className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 whitespace-normal sm:whitespace-nowrap text-left cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5 shrink-0" />
            <span>{showProvisionForm ? 'Cancel' : 'Provision Vendor'}</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {latestInvite && (
        <div className="p-3.5 bg-emerald-50 border border-emerald-200 text-emerald-900 rounded-xl text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2 min-w-0">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <div className="min-w-0 space-y-1">
              <div>
                Invitation ready for <strong className="font-mono">{latestInvite.tenantId}</strong>{' '}
                <span className="text-emerald-700 font-mono tabular-nums">
                  (Expires {new Date(latestInvite.expiresAt).toLocaleDateString()})
                </span>
              </div>
              <code className="block px-2 py-1 bg-white border border-emerald-200 rounded font-mono text-[11px] break-all">
                {`${typeof window !== 'undefined' ? window.location.origin : ''}${latestInvite.path}`}
              </code>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              const fullUrl = `${typeof window !== 'undefined' ? window.location.origin : ''}${latestInvite.path}`;
              navigator.clipboard?.writeText(fullUrl).then(
                () => triggerStatus('Full onboarding URL copied to clipboard.', 'success'),
                () => triggerStatus('Copy the onboarding URL from the box.', 'error')
              );
            }}
            className="px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg text-xs font-semibold whitespace-normal sm:whitespace-nowrap text-center cursor-pointer"
          >
            Copy Full URL
          </button>
        </div>
      )}

      {showProvisionForm && (
        <CentralProvisionVendorForm
          storeName={storeName}
          setStoreName={setStoreName}
          domain={domain}
          setDomain={setDomain}
          planType={planType}
          setPlanType={setPlanType}
          adminEmail={adminEmail}
          setAdminEmail={setAdminEmail}
          adminName={adminName}
          setAdminName={setAdminName}
          adminPassword={adminPassword}
          setAdminPassword={setAdminPassword}
          provisioning={provisioning}
          onCancel={() => setShowProvisionForm(false)}
          onSubmit={handleProvisionVendor}
        />
      )}

      <CentralVendorsTable
        vendors={vendors}
        loading={loading}
        busyTenantId={busyTenantId}
        onLifecycleOrPlanChange={handleLifecycleOrPlanChange}
        onIssueInvitation={handleIssueInvitation}
        onOpenOnboardingMaintenance={onOpenOnboardingMaintenance}
      />
    </div>
  );
}
