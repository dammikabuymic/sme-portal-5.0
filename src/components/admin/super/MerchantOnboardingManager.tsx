import React, { useState, useEffect, useCallback } from 'react';
import {
  Link2,
  Copy,
  Check,
  RefreshCw,
  ShieldCheck,
  AlertCircle,
  Share2
} from 'lucide-react';
import { CentralVendorSummary } from './central/components/CentralVendorsSection';
import { ProvisionMerchantForm } from './onboarding/ProvisionMerchantForm';
import { MerchantInviteDirectoryTable } from './onboarding/MerchantInviteDirectoryTable';

interface MerchantOnboardingManagerProps {
  triggerStatus: (msg: string, status: 'success' | 'error' | 'sync') => void;
  onOpenOnboardingMaintenance?: (tenantId?: string) => void;
}

function getCentralAuthHeaders(): Record<string, string> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  try {
    const token = sessionStorage.getItem('csrlmpToken') || sessionStorage.getItem('adminToken');
    if (token) headers['Authorization'] = `Bearer ${token}`;
  } catch {}
  return headers;
}

export default function MerchantOnboardingManager({
  triggerStatus,
  onOpenOnboardingMaintenance
}: MerchantOnboardingManagerProps) {
  const [vendors, setVendors] = useState<CentralVendorSummary[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [provisioning, setProvisioning] = useState<boolean>(false);
  const [busyTenantId, setBusyTenantId] = useState<string | null>(null);
  const [ttlDays, setTtlDays] = useState<number>(7);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const [storeName, setStoreName] = useState('');
  const [domain, setDomain] = useState('');
  const [planType, setPlanType] = useState('pro');
  const [adminEmail, setAdminEmail] = useState('');
  const [adminName, setAdminName] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [latestInvite, setLatestInvite] = useState<{
    tenantId: string;
    storeName: string;
    adminEmail: string;
    path: string;
    fullUrl: string;
    expiresAt: string;
  } | null>(null);

  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://your-platform-domain';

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
        setError(json?.error || 'Failed to load merchant directory.');
        return;
      }
      setVendors(Array.isArray(json.vendors) ? json.vendors : []);
    } catch (err: any) {
      setError(err?.message || 'Network error loading merchant directory.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadVendors();
  }, [loadVendors]);

  const copyText = async (text: string, key: string, successLabel: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      triggerStatus(successLabel, 'success');
      setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 2500);
    } catch {
      triggerStatus('Unable to copy automatically — please copy from the field shown.', 'error');
    }
  };

  const handleProvisionMerchant = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!storeName.trim() || !adminEmail.trim() || adminPassword.length < 8) {
      setError('Store name, predefined admin email/username, and initial password (min 8 chars) are required.');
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
        setError(json?.error || 'Failed to provision merchant onboarding account.');
        return;
      }

      const v = json.vendor;
      if (v?.invitation?.onboardingPath) {
        const fullUrl = `${origin}${v.invitation.onboardingPath}`;
        setLatestInvite({
          tenantId: v.tenantId,
          storeName: storeName.trim(),
          adminEmail: adminEmail.trim(),
          path: v.invitation.onboardingPath,
          fullUrl,
          expiresAt: v.invitation.expiresAt
        });
      }

      setStoreName('');
      setDomain('');
      setAdminEmail('');
      setAdminName('');
      setAdminPassword('');
      triggerStatus(`Merchant provisioned & onboarding URL generated for ${v?.tenantId}.`, 'success');
      await loadVendors();
    } catch (err: any) {
      setError(err?.message || 'Network error during merchant provisioning.');
    } finally {
      setProvisioning(false);
    }
  };

  const handleGenerateUrl = async (vendor: CentralVendorSummary) => {
    try {
      setBusyTenantId(vendor.id);
      setError(null);
      const res = await fetch(`/api/v1/central/vendors/${encodeURIComponent(vendor.id)}/invitation`, {
        method: 'POST',
        headers: getCentralAuthHeaders(),
        credentials: 'include',
        body: JSON.stringify({ ttlDays })
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json?.success) {
        setError(json?.error || 'Failed to generate merchant onboarding URL.');
        return;
      }

      if (json.invitation?.onboardingPath) {
        const fullUrl = `${origin}${json.invitation.onboardingPath}`;
        setLatestInvite({
          tenantId: vendor.id,
          storeName: vendor.name,
          adminEmail: vendor.adminEmail || 'Assigned MerchantAdmin',
          path: json.invitation.onboardingPath,
          fullUrl,
          expiresAt: json.invitation.expiresAt
        });
      }
      triggerStatus(`Generated shareable onboarding URL for ${vendor.name} (${vendor.id}).`, 'success');
      await loadVendors();
    } catch (err: any) {
      setError(err?.message || 'Network error generating onboarding URL.');
    } finally {
      setBusyTenantId(null);
    }
  };

  const buildShareMessage = (inv: NonNullable<typeof latestInvite>) =>
    [
      `Store Onboarding Invitation — ${inv.storeName}`,
      `Onboarding URL: ${inv.fullUrl}`,
      `Predefined Admin Username: ${inv.adminEmail}`,
      `Link Expires: ${new Date(inv.expiresAt).toLocaleString()}`,
      `Open the URL above to set your personal Administrator password and complete your 5-step store setup. Once completed, log in as Administrator to manage your store.`
    ].join('\n');

  return (
    <div className="space-y-6">
      {/* URL Format & Sharing Reference */}
      <div className="bg-white rounded-3xl p-6 border border-slate-200 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-indigo-50 text-indigo-700 rounded-xl border border-indigo-100">
              <Link2 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">Vendor Onboarding URL Format & Sharing Workflow</h3>
              <p className="text-xs text-slate-500">
                Predefine the store administrator username, generate a single-tenant signed URL, and share it securely with the vendor.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={loadVendors}
            disabled={loading}
            className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold flex items-center gap-1.5 whitespace-normal sm:whitespace-nowrap text-left cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 shrink-0 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh Vendors</span>
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-2">
            <div className="text-xs font-bold text-slate-800">Standard Onboarding URL Format</div>
            <div className="p-2.5 bg-white border border-slate-200 rounded-xl font-mono text-xs text-indigo-700 break-all">
              {origin}/onboarding?tenantId=&lt;TENANT_ID&gt;&amp;invite=&lt;INVITE_TOKEN&gt;
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Tokens are stored strictly as SHA-256 hashes in PostgreSQL with an expiration timestamp and are automatically invalidated once the merchant completes onboarding.
            </p>
          </div>

          <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-1.5 text-xs text-slate-700">
            <div className="font-bold text-slate-900">Onboarding Lifecycle Enforcement</div>
            <p>1. Technical service provider / SuperAdmin predefines the MerchantAdmin username and generates the onboarding URL.</p>
            <p>2. Vendor opens the URL, sees their locked username, updates their personal Admin password, and completes the 5-step setup.</p>
            <p>3. On completion, the database updates to <strong className="font-mono text-emerald-700">COMPLETED</strong>, routes to Home with an Admin login prompt, and locks MerchantAdmin out of <strong className="font-mono">/onboarding</strong>.</p>
          </div>
        </div>
      </div>

      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 text-rose-800 rounded-2xl text-xs flex items-center gap-2.5">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Generated Shareable Onboarding URL Result */}
      {latestInvite && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-3xl p-5 space-y-3 text-emerald-950">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-emerald-700 shrink-0" />
              <span className="text-sm font-bold">
                Shareable Onboarding URL Ready — {latestInvite.storeName} ({latestInvite.tenantId})
              </span>
            </div>
            <span className="text-xs font-mono text-emerald-800">
              Expires {new Date(latestInvite.expiresAt).toLocaleString()}
            </span>
          </div>

          <div className="p-3 bg-white border border-emerald-200 rounded-xl flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="min-w-0 space-y-1">
              <div className="text-[11px] font-semibold text-slate-500">
                Predefined Admin Username: <span className="text-slate-900 font-mono">{latestInvite.adminEmail}</span>
              </div>
              <code className="block text-xs font-mono text-emerald-800 break-all">{latestInvite.fullUrl}</code>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => copyText(latestInvite.fullUrl, 'url', 'Full Vendor Onboarding URL copied to clipboard.')}
                className="px-3 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 whitespace-normal sm:whitespace-nowrap text-left cursor-pointer"
              >
                {copiedKey === 'url' ? <Check className="w-3.5 h-3.5 shrink-0" /> : <Copy className="w-3.5 h-3.5 shrink-0" />}
                <span>{copiedKey === 'url' ? 'Copied URL' : 'Copy Full URL'}</span>
              </button>
              <button
                type="button"
                onClick={() => copyText(buildShareMessage(latestInvite), 'msg', 'Share message with URL & username copied.')}
                className="px-3 py-2 bg-white hover:bg-emerald-100 text-emerald-900 border border-emerald-300 rounded-xl text-xs font-semibold flex items-center gap-1.5 whitespace-normal sm:whitespace-nowrap text-left cursor-pointer"
              >
                {copiedKey === 'msg' ? <Check className="w-3.5 h-3.5 shrink-0" /> : <Share2 className="w-3.5 h-3.5 shrink-0" />}
                <span>{copiedKey === 'msg' ? 'Copied Message' : 'Copy Share Instructions'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      <ProvisionMerchantForm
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
        showPassword={showPassword}
        setShowPassword={setShowPassword}
        provisioning={provisioning}
        onSubmit={handleProvisionMerchant}
      />

      <MerchantInviteDirectoryTable
        vendors={vendors}
        loading={loading}
        ttlDays={ttlDays}
        setTtlDays={setTtlDays}
        busyTenantId={busyTenantId}
        onGenerateUrl={handleGenerateUrl}
        onOpenOnboardingMaintenance={onOpenOnboardingMaintenance}
      />
    </div>
  );
}
