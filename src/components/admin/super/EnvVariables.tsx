import React, { useState, useEffect, useRef } from 'react';
import {
  Copy,
  Save,
  ShieldAlert,
  KeyRound,
  Upload,
  FileCode2,
  Database,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  Terminal,
  Mail,
  Globe
} from 'lucide-react';
import EnvVariablesDiagnostics, { SecretDiagnosticsData } from './EnvVariablesDiagnostics';
import { CloudflareEnvTarget, EnvConfigurationValues, formatEnvFile } from './envFormatter';
import {
  createDefaultEnvValues,
  parseEnvImportPayload,
  formatWranglerBulkJson
} from './envImportParser';
import { getPortalAuthHeaders } from '../../../utils/superAdminAuthHeaders';

interface EnvVariablesProps {
  triggerStatus: (msg: string, status: 'success' | 'error' | 'sync') => void;
}

interface TargetDbInspectionResult {
  success: boolean;
  reachable?: boolean;
  hostMasked?: string;
  latencyMs?: number;
  databaseName?: string;
  currentSchemaVersion?: string;
  requiredSchemaVersion?: string;
  schemaCompatible?: boolean;
  pendingVersionsCount?: number;
  seeded?: boolean;
  tableCounts?: {
    products: number;
    categories: number;
    siteTemplates: number;
    industries: number;
  };
  needsBootstrap?: boolean;
  error?: string;
}

export default function EnvVariables({ triggerStatus }: EnvVariablesProps) {
  const [activeSubTab, setActiveSubTab] = useState<'editor' | 'diagnostics'>('editor');
  const [target, setTarget] = useState<CloudflareEnvTarget>('production');
  const [loadingDiagnostics, setLoadingDiagnostics] = useState(false);
  const [secretsData, setSecretsData] = useState<SecretDiagnosticsData | null>(null);

  const [profiles, setProfiles] = useState<Record<CloudflareEnvTarget, EnvConfigurationValues>>(() => ({
    production: createDefaultEnvValues('production'),
    preview: createDefaultEnvValues('preview')
  }));

  const [showImportPanel, setShowImportPanel] = useState(false);
  const [importText, setImportText] = useState('');
  const [autoSwitchDetectedTarget, setAutoSwitchDetectedTarget] = useState(true);
  const [importSummary, setImportSummary] = useState<{
    format: string;
    importedCount: number;
    unknownKeys: string[];
    appliedTarget: CloudflareEnvTarget;
  } | null>(null);

  const [inspectingDb, setInspectingDb] = useState(false);
  const [dbInspection, setDbInspection] = useState<TargetDbInspectionResult | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const currentEnv = profiles[target];

  const updateField = (key: keyof EnvConfigurationValues, value: string) => {
    setProfiles((prev) => ({
      ...prev,
      [target]: {
        ...prev[target],
        [key]: value
      }
    }));
  };

  const fetchDiagnostics = async () => {
    setLoadingDiagnostics(true);
    try {
      const res = await fetch('/api/v1/config/secrets/status', {
        headers: getPortalAuthHeaders(),
        credentials: 'include'
      });
      if (res.ok) {
        const data = await res.json();
        setSecretsData(data);
      }
    } catch (err: any) {
      console.warn('Failed to load secret diagnostics:', err.message);
    } finally {
      setLoadingDiagnostics(false);
    }
  };

  const handleVerifyLive = async () => {
    setLoadingDiagnostics(true);
    try {
      const payload: EnvConfigurationValues = {
        ...currentEnv,
        APP_ENV: currentEnv.APP_ENV || (target === 'production' ? 'production' : 'staging')
      };
      const res = await fetch('/api/v1/config/secrets/verify', {
        method: 'POST',
        headers: getPortalAuthHeaders(),
        credentials: 'include',
        body: JSON.stringify(payload)
      });
      if (res.ok) {
        const data = await res.json();
        setSecretsData(data);
        triggerStatus(`Verified ${target} configuration safely in isolated scope!`, 'success');
      } else {
        triggerStatus('Failed to verify secrets with server', 'error');
      }
    } catch (err: any) {
      triggerStatus(`Verification error: ${err.message}`, 'error');
    } finally {
      setLoadingDiagnostics(false);
    }
  };

  useEffect(() => {
    fetchDiagnostics();
  }, []);

  const triggerDownload = (content: string, filename: string, mime = 'text/plain') => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleDownloadEnv = (filenameOverride?: string) => {
    const envContent = formatEnvFile(currentEnv, target);
    const filename = filenameOverride || (target === 'production' ? '.env.production' : '.env.preview');
    triggerDownload(envContent, filename, 'text/plain');
    triggerStatus(`Downloaded ${filename} successfully!`, 'success');
  };

  const handleDownloadWranglerBulk = () => {
    const jsonContent = formatWranglerBulkJson(currentEnv, target);
    const filename = `wrangler-secrets.${target}.json`;
    triggerDownload(jsonContent, filename, 'application/json');
    triggerStatus(`Downloaded ${filename} for Cloudflare Pages bulk import!`, 'success');
  };

  const handleCopyEnv = () => {
    const envContent = formatEnvFile(currentEnv, target);
    navigator.clipboard.writeText(envContent);
    triggerStatus(`Copied ${target} .env configuration to clipboard!`, 'success');
  };

  const handleCopyText = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    triggerStatus(`Copied ${label} to clipboard!`, 'success');
  };

  const applyImportedText = (rawText: string, filenameHint?: string) => {
    const parsed = parseEnvImportPayload(rawText);
    if (parsed.importedKeys.length === 0) {
      triggerStatus('No recognized environment variables found in the imported payload.', 'error');
      return;
    }

    let resolvedTarget: CloudflareEnvTarget = target;
    if (autoSwitchDetectedTarget) {
      if (parsed.detectedTarget) {
        resolvedTarget = parsed.detectedTarget;
      } else if (filenameHint) {
        const lowerName = filenameHint.toLowerCase();
        if (lowerName.includes('preview') || lowerName.includes('staging') || lowerName.includes('dev.vars')) {
          resolvedTarget = 'preview';
        } else if (lowerName.includes('prod')) {
          resolvedTarget = 'production';
        }
      }
    }

    setProfiles((prev) => ({
      ...prev,
      [resolvedTarget]: {
        ...prev[resolvedTarget],
        ...parsed.values,
        APP_ENV:
          parsed.values.APP_ENV ||
          prev[resolvedTarget].APP_ENV ||
          (resolvedTarget === 'production' ? 'production' : 'staging')
      }
    }));

    setTarget(resolvedTarget);
    setDbInspection(null);
    setImportSummary({
      format: parsed.format,
      importedCount: parsed.importedKeys.length,
      unknownKeys: parsed.unknownKeys,
      appliedTarget: resolvedTarget
    });
    setImportText('');
    setShowImportPanel(false);
    triggerStatus(
      `Imported ${parsed.importedKeys.length} keys into ${resolvedTarget === 'production' ? 'Production' : 'Preview'} setup.`,
      'success'
    );
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const content = await file.text();
      applyImportedText(content, file.name);
    } catch (err: any) {
      triggerStatus(`Failed to read file: ${err?.message || 'Unknown error'}`, 'error');
    } finally {
      e.target.value = '';
    }
  };

  const handleInspectTargetDb = async () => {
    const dbUrl = (currentEnv.NEON_DATABASE_URL || '').trim();
    if (!dbUrl) {
      triggerStatus('Enter or import a NEON_DATABASE_URL first.', 'error');
      return;
    }

    setInspectingDb(true);
    try {
      const res = await fetch('/api/v1/db/inspect-target', {
        method: 'POST',
        headers: getPortalAuthHeaders(),
        credentials: 'include',
        body: JSON.stringify({ databaseUrl: dbUrl })
      });
      const data: TargetDbInspectionResult = await res.json();
      setDbInspection(data);
      if (!res.ok || !data.success) {
        triggerStatus(data.error || 'Database inspection failed.', 'error');
      } else if (!data.reachable) {
        triggerStatus('Target database is unreachable from the server.', 'error');
      } else if (data.needsBootstrap) {
        triggerStatus('New or unmigrated DB detected — will auto-migrate & seed on build.', 'sync');
      } else {
        triggerStatus(`Database schema v${data.currentSchemaVersion} & baseline seed verified!`, 'success');
      }
    } catch (err: any) {
      triggerStatus(`Inspection error: ${err?.message || 'Request failed'}`, 'error');
    } finally {
      setInspectingDb(false);
    }
  };

  const wranglerSecretCmd =
    target === 'production'
      ? 'npx wrangler pages secret bulk wrangler-secrets.production.json --project-name=ceylon-organics'
      : 'npx wrangler pages secret bulk wrangler-secrets.preview.json --project-name=ceylon-organics --branch=preview';

  const dbBootstrapCmd = currentEnv.NEON_DATABASE_URL
    ? `NEON_DATABASE_URL="${currentEnv.NEON_DATABASE_URL}" npm run db:bootstrap`
    : 'NEON_DATABASE_URL="postgresql://..." npm run db:bootstrap';

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl shadow-xs border border-slate-200/85 p-6 space-y-5 text-left animate-fade-in">
        {/* Top Header & Action Controls */}
        <div className="border-b border-slate-100 pb-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h4 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
              <KeyRound className="w-4 h-4 text-indigo-600" /> Cloudflare Pages Environment & Database Bootstrap
            </h4>
            <p className="text-xs text-slate-500 mt-0.5">
              Import <code className="font-mono">.env</code> / <code className="font-mono">.dev.vars</code> / JSON configs for Production & Preview, validate secrets, and inspect new Neon database URLs before <code className="font-mono">npm run build</code> or <code className="font-mono">npm run build:page</code>.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex flex-wrap bg-slate-100 p-0.5 rounded-xl border border-slate-200">
              <button
                type="button"
                onClick={() => setActiveSubTab('editor')}
                className={`px-3 py-1 text-xs font-bold rounded-lg transition cursor-pointer ${
                  activeSubTab === 'editor' ? 'bg-white text-indigo-600 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Configurator
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveSubTab('diagnostics');
                  fetchDiagnostics();
                }}
                className={`px-3 py-1 text-xs font-bold rounded-lg transition cursor-pointer flex items-center gap-1 ${
                  activeSubTab === 'diagnostics' ? 'bg-white text-indigo-600 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Live Diagnostics
                {secretsData && (
                  <span
                    className={`px-1.5 py-0.2 text-[10px] rounded-full font-black ${
                      secretsData.missingSecrets === 0 ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {secretsData.configuredSecrets}/{secretsData.totalSecrets}
                  </span>
                )}
              </button>
            </div>

            <button
              type="button"
              onClick={() => setShowImportPanel((v) => !v)}
              className="bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" /> Import .env / JSON
            </button>
            <button
              type="button"
              onClick={handleVerifyLive}
              disabled={loadingDiagnostics}
              className="bg-slate-900 hover:bg-slate-800 text-white px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingDiagnostics ? 'animate-spin' : ''}`} /> Verify Target
            </button>
            <button
              type="button"
              onClick={handleCopyEnv}
              className="bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200 px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1 cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5" /> Copy
            </button>
            <button
              type="button"
              onClick={() => handleDownloadEnv()}
              className="bg-indigo-600 hover:bg-indigo-700 text-white px-3.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1 cursor-pointer shadow-3xs"
            >
              <Save className="w-3.5 h-3.5" /> Export {target === 'production' ? '.env.production' : '.env.preview'}
            </button>
          </div>
        </div>

        {/* Target Environment Switcher + Quick Cloudflare Export Strip */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-slate-50 border border-slate-200/80 rounded-2xl p-3.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-black uppercase tracking-wider text-slate-500 mr-1">
              Cloudflare Target:
            </span>
            <button
              type="button"
              onClick={() => {
                setTarget('production');
                setDbInspection(null);
              }}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                target === 'production'
                  ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
              }`}
            >
              Production Setup (main)
            </button>
            <button
              type="button"
              onClick={() => {
                setTarget('preview');
                setDbInspection(null);
              }}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                target === 'preview'
                  ? 'bg-amber-600 text-white border-amber-600 shadow-xs'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
              }`}
            >
              Preview Setup (Branch / .dev.vars)
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => handleDownloadEnv('.dev.vars')}
              className="bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 px-3 py-1.5 rounded-xl text-[11px] font-bold transition flex items-center gap-1.5 cursor-pointer"
            >
              <FileCode2 className="w-3.5 h-3.5 text-indigo-600" /> Download .dev.vars
            </button>
            <button
              type="button"
              onClick={handleDownloadWranglerBulk}
              className="bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 px-3 py-1.5 rounded-xl text-[11px] font-bold transition flex items-center gap-1.5 cursor-pointer"
            >
              <Terminal className="w-3.5 h-3.5 text-amber-600" /> Wrangler Bulk JSON
            </button>
            <button
              type="button"
              onClick={() => handleCopyText(wranglerSecretCmd, 'Wrangler CLI command')}
              className="bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 px-3 py-1.5 rounded-xl text-[11px] font-bold transition flex items-center gap-1.5 cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5 text-slate-500" /> Copy CLI Upload Cmd
            </button>
          </div>
        </div>

        {/* Import Modal/Drawer Section */}
        {showImportPanel && (
          <div className="bg-emerald-50/60 border border-emerald-200 rounded-2xl p-4 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h5 className="text-xs font-black text-emerald-950 uppercase tracking-wider flex items-center gap-1.5">
                  <Upload className="w-3.5 h-3.5 text-emerald-700" /> Import .env, .dev.vars, or Cloudflare JSON
                </h5>
                <p className="text-[11px] text-emerald-800 mt-0.5">
                  Supports <code className="font-mono">.env</code>, <code className="font-mono">.env.production</code>, <code className="font-mono">.env.preview</code>, <code className="font-mono">.dev.vars</code>, <code className="font-mono">export KEY=...</code>, and Wrangler/Cloudflare JSON formats.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".env,.env.*,*.env,.dev.vars,.json,.txt"
                  onChange={handleFileUpload}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="bg-white hover:bg-emerald-100 text-emerald-900 border border-emerald-300 px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer"
                >
                  Choose File...
                </button>
                <button
                  type="button"
                  onClick={() => setShowImportPanel(false)}
                  className="text-xs font-bold text-slate-500 hover:text-slate-800 px-2 py-1 cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>

            <textarea
              rows={6}
              value={importText}
              onChange={(e) => setImportText(e.target.value)}
              placeholder={`APP_ENV=${target === 'production' ? 'production' : 'staging'}\nNEON_DATABASE_URL=postgresql://user:pass@ep-pooler.neon.tech/neondb?sslmode=require\nJWT_SECRET=...\nMERCHANT_ADMIN_EMAIL=admin@ceylonorganics.com`}
              className="w-full bg-white border border-emerald-200 rounded-xl p-3 text-xs font-mono focus:ring-1 focus:ring-emerald-600 focus:outline-none"
            />

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <label className="inline-flex items-center gap-2 text-xs text-emerald-950 font-medium cursor-pointer">
                <input
                  type="checkbox"
                  checked={autoSwitchDetectedTarget}
                  onChange={(e) => setAutoSwitchDetectedTarget(e.target.checked)}
                  className="rounded border-emerald-300 text-emerald-600 focus:ring-emerald-600"
                />
                Auto-detect Production vs Preview from <code className="font-mono">APP_ENV</code> / filename
              </label>
              <button
                type="button"
                onClick={() => applyImportedText(importText)}
                disabled={!importText.trim()}
                className="bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white px-4 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer"
              >
                Apply Imported Variables
              </button>
            </div>
          </div>
        )}

        {importSummary && (
          <div className="bg-indigo-50 border border-indigo-200 rounded-xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-indigo-900">
            <span>
              Imported <strong>{importSummary.importedCount}</strong> keys ({importSummary.format.toUpperCase()}) into{' '}
              <strong>{importSummary.appliedTarget === 'production' ? 'Production' : 'Preview'}</strong> setup.
              {importSummary.unknownKeys.length > 0 && (
                <span className="text-indigo-700 ml-1">
                  ({importSummary.unknownKeys.length} unrecognized keys skipped: {importSummary.unknownKeys.slice(0, 4).join(', ')})
                </span>
              )}
            </span>
            <button
              type="button"
              onClick={() => setImportSummary(null)}
              className="text-[11px] font-bold text-indigo-700 hover:underline cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Live Diagnostics SubTab */}
        {activeSubTab === 'diagnostics' && (
          <EnvVariablesDiagnostics
            secretsData={secretsData}
            loadingDiagnostics={loadingDiagnostics}
            onReloadAndVerify={handleVerifyLive}
          />
        )}

        {/* Editor SubTab */}
        {activeSubTab === 'editor' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Core Authentication, Runtime Mode & Origin Security */}
            <div className="space-y-4 bg-slate-50 p-4 rounded-2xl border border-slate-200/60">
              <h5 className="text-xs font-black text-slate-800 uppercase tracking-wider border-b pb-2 flex items-center gap-1.5">
                <Globe className="w-3.5 h-3.5 text-indigo-600" /> Runtime, Origins & JWT Security
              </h5>
              <div className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 mb-1">APP_ENV</label>
                    <select
                      value={currentEnv.APP_ENV}
                      onChange={(e) => updateField('APP_ENV', e.target.value)}
                      className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs focus:ring-1 focus:ring-indigo-600 focus:outline-none"
                    >
                      <option value="production">production (Fail-closed live)</option>
                      <option value="staging">staging (Cloudflare Preview)</option>
                      <option value="development">development (Local dev)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 mb-1">NODE_ENV</label>
                    <select
                      value={currentEnv.NODE_ENV}
                      onChange={(e) => updateField('NODE_ENV', e.target.value)}
                      className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs focus:ring-1 focus:ring-indigo-600 focus:outline-none"
                    >
                      <option value="production">production</option>
                      <option value="development">development</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-500 mb-1">JWT Session Secret (HS256, 32+ chars)</label>
                  <input
                    type="password"
                    value={currentEnv.JWT_SECRET}
                    onChange={(e) => updateField('JWT_SECRET', e.target.value)}
                    placeholder="Minimum 32 high-entropy characters"
                    className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs focus:ring-1 focus:ring-indigo-600 focus:outline-none font-mono"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-500 mb-1">ALLOWED_ORIGINS (Optional CSV)</label>
                  <input
                    type="text"
                    value={currentEnv.ALLOWED_ORIGINS}
                    onChange={(e) => updateField('ALLOWED_ORIGINS', e.target.value)}
                    placeholder="https://ceylonorganics.pages.dev,https://shop.example.com"
                    className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs focus:ring-1 focus:ring-indigo-600 focus:outline-none font-mono"
                  />
                </div>
              </div>
            </div>

            {/* Neon Postgres + Auto-Migrate & Seed Inspector */}
            <div className="space-y-4 bg-slate-50 p-4 rounded-2xl border border-slate-200/60">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-2">
                <h5 className="text-xs font-black text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                  <Database className="w-3.5 h-3.5 text-indigo-600" /> Neon Postgres & Auto-Migration
                </h5>
                <button
                  type="button"
                  onClick={handleInspectTargetDb}
                  disabled={inspectingDb || !currentEnv.NEON_DATABASE_URL.trim()}
                  className="bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white px-2.5 py-1 rounded-lg text-[11px] font-bold transition flex items-center gap-1 cursor-pointer"
                >
                  <RefreshCw className={`w-3 h-3 ${inspectingDb ? 'animate-spin' : ''}`} /> Inspect Database URL
                </button>
              </div>
              <div className="space-y-3">
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 mb-1">
                    NEON_DATABASE_URL (Pooled Cloudflare Edge URI)
                  </label>
                  <textarea
                    rows={3}
                    value={currentEnv.NEON_DATABASE_URL}
                    onChange={(e) => {
                      updateField('NEON_DATABASE_URL', e.target.value);
                      setDbInspection(null);
                    }}
                    placeholder="postgresql://neondb_owner:...@ep-xxx-pooler.us-east-2.aws.neon.tech/neondb?sslmode=require"
                    className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs focus:ring-1 focus:ring-indigo-600 focus:outline-none font-mono"
                  />
                  <p className="text-[10px] text-slate-500 mt-1">
                    When set during <code className="font-mono font-bold">npm run build</code> or{' '}
                    <code className="font-mono font-bold">npm run build:page</code>, the build automatically migrates schema &amp; seeds empty baseline catalog tables.
                  </p>
                </div>

                {dbInspection && (
                  <div
                    className={`rounded-xl border p-3 text-[11px] space-y-1.5 ${
                      !dbInspection.reachable
                        ? 'bg-rose-50 border-rose-200 text-rose-900'
                        : dbInspection.needsBootstrap
                          ? 'bg-amber-50 border-amber-200 text-amber-900'
                          : 'bg-emerald-50 border-emerald-200 text-emerald-900'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 font-bold">
                      <span className="flex items-center gap-1.5">
                        {dbInspection.reachable && !dbInspection.needsBootstrap ? (
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                        ) : (
                          <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                        )}
                        {dbInspection.reachable
                          ? dbInspection.needsBootstrap
                            ? 'New / Unmigrated Target Database Detected'
                            : `Ready (Schema v${dbInspection.currentSchemaVersion} & Seeded)`
                          : 'Database Unreachable'}
                      </span>
                      {dbInspection.latencyMs !== undefined && <span>{dbInspection.latencyMs}ms</span>}
                    </div>
                    {dbInspection.hostMasked && (
                      <div className="font-mono text-[10px] opacity-80">{dbInspection.hostMasked}</div>
                    )}
                    {dbInspection.reachable && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-3 gap-y-0.5 text-[10px] pt-1">
                        <span>
                          Schema: <strong>v{dbInspection.currentSchemaVersion}</strong> / v{dbInspection.requiredSchemaVersion}
                        </span>
                        <span>
                          Pending Migrations: <strong>{dbInspection.pendingVersionsCount ?? 0}</strong>
                        </span>
                        <span>
                          Products: <strong>{dbInspection.tableCounts?.products ?? 0}</strong> | Categories:{' '}
                          <strong>{dbInspection.tableCounts?.categories ?? 0}</strong>
                        </span>
                        <span>
                          Templates: <strong>{dbInspection.tableCounts?.siteTemplates ?? 0}</strong> | Industries:{' '}
                          <strong>{dbInspection.tableCounts?.industries ?? 0}</strong>
                        </span>
                      </div>
                    )}
                    {dbInspection.error && <div className="text-rose-700 font-medium">{dbInspection.error}</div>}
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 bg-white border border-slate-200 rounded-xl px-3 py-2 text-[11px]">
                  <span className="font-mono text-slate-600 break-all">npm run db:bootstrap</span>
                  <button
                    type="button"
                    onClick={() => handleCopyText(dbBootstrapCmd, 'database bootstrap command')}
                    className="text-indigo-600 hover:text-indigo-800 font-bold shrink-0 cursor-pointer"
                  >
                    Copy Bootstrap CLI
                  </button>
                </div>
              </div>
            </div>

            {/* Admin, Staff & First Customer Account Overrides */}
            <div className="space-y-4 bg-slate-50 p-4 rounded-2xl border border-slate-200/60 md:col-span-2">
              <h5 className="text-xs font-black text-slate-800 uppercase tracking-wider border-b pb-2 flex items-center gap-1.5">
                🔐 Platform, Merchant Admin & Portal Account Bootstrap Credentials
              </h5>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div className="space-y-2 p-3 bg-white rounded-xl border border-slate-200">
                  <span className="text-[11px] font-bold text-slate-800 block">SuperAdmin</span>
                  <input
                    type="email"
                    placeholder="SUPERADMIN_EMAIL"
                    value={currentEnv.SUPERADMIN_EMAIL}
                    onChange={(e) => updateField('SUPERADMIN_EMAIL', e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs"
                  />
                  <input
                    type="password"
                    placeholder="SUPERADMIN_PASSWORD"
                    value={currentEnv.SUPERADMIN_PASSWORD}
                    onChange={(e) => updateField('SUPERADMIN_PASSWORD', e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs"
                  />
                </div>

                <div className="space-y-2 p-3 bg-white rounded-xl border border-slate-200">
                  <span className="text-[11px] font-bold text-slate-800 block">Merchant Admin</span>
                  <input
                    type="email"
                    placeholder="MERCHANT_ADMIN_EMAIL"
                    value={currentEnv.MERCHANT_ADMIN_EMAIL}
                    onChange={(e) => updateField('MERCHANT_ADMIN_EMAIL', e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs"
                  />
                  <input
                    type="password"
                    placeholder="MERCHANT_ADMIN_PASSWORD"
                    value={currentEnv.MERCHANT_ADMIN_PASSWORD}
                    onChange={(e) => updateField('MERCHANT_ADMIN_PASSWORD', e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs"
                  />
                  <input
                    type="text"
                    placeholder="MERCHANT_TENANT_ID (optional)"
                    value={currentEnv.MERCHANT_TENANT_ID}
                    onChange={(e) => updateField('MERCHANT_TENANT_ID', e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-mono"
                  />
                </div>

                <div className="space-y-2 p-3 bg-white rounded-xl border border-slate-200">
                  <span className="text-[11px] font-bold text-slate-800 block">Staff & Initial Customer</span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                    <input
                      type="email"
                      placeholder="STAFF_EMAIL"
                      value={currentEnv.STAFF_EMAIL}
                      onChange={(e) => updateField('STAFF_EMAIL', e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2 py-1.5 text-xs"
                    />
                    <input
                      type="password"
                      placeholder="STAFF_PASSWORD"
                      value={currentEnv.STAFF_PASSWORD}
                      onChange={(e) => updateField('STAFF_PASSWORD', e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2 py-1.5 text-xs"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                    <input
                      type="email"
                      placeholder="CUSTOMER_EMAIL"
                      value={currentEnv.CUSTOMER_EMAIL}
                      onChange={(e) => updateField('CUSTOMER_EMAIL', e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2 py-1.5 text-xs"
                    />
                    <input
                      type="password"
                      placeholder="CUSTOMER_PASSWORD"
                      value={currentEnv.CUSTOMER_PASSWORD}
                      onChange={(e) => updateField('CUSTOMER_PASSWORD', e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2 py-1.5 text-xs"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Payment Gateways */}
            <div className="space-y-4 bg-slate-50 p-4 rounded-2xl border border-slate-200/60 md:col-span-2">
              <h5 className="text-xs font-black text-slate-800 uppercase tracking-wider border-b pb-2 flex items-center gap-1.5">
                💳 Payment Gateway Provider Credentials
              </h5>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="space-y-2 p-3 bg-white rounded-xl border border-slate-200">
                  <span className="text-[11px] font-bold text-slate-800 block">PayHere</span>
                  <input
                    type="text"
                    placeholder="Merchant ID"
                    value={currentEnv.PAYHERE_MERCHANT_ID}
                    onChange={(e) => updateField('PAYHERE_MERCHANT_ID', e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-mono"
                  />
                  <input
                    type="password"
                    placeholder="Merchant Secret"
                    value={currentEnv.PAYHERE_MERCHANT_SECRET}
                    onChange={(e) => updateField('PAYHERE_MERCHANT_SECRET', e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-mono"
                  />
                  <input
                    type="password"
                    placeholder="Webhook Secret"
                    value={currentEnv.PAYHERE_WEBHOOK_SECRET}
                    onChange={(e) => updateField('PAYHERE_WEBHOOK_SECRET', e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-mono"
                  />
                </div>

                <div className="space-y-2 p-3 bg-white rounded-xl border border-slate-200">
                  <span className="text-[11px] font-bold text-slate-800 block">WEBXPAY</span>
                  <input
                    type="text"
                    placeholder="Public Key"
                    value={currentEnv.WEBXPAY_PUBLIC_KEY}
                    onChange={(e) => updateField('WEBXPAY_PUBLIC_KEY', e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-mono"
                  />
                  <input
                    type="password"
                    placeholder="Secret Key"
                    value={currentEnv.WEBXPAY_SECRET_KEY}
                    onChange={(e) => updateField('WEBXPAY_SECRET_KEY', e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-mono"
                  />
                </div>

                <div className="space-y-2 p-3 bg-white rounded-xl border border-slate-200">
                  <span className="text-[11px] font-bold text-slate-800 block">Dialog Genie EzPay</span>
                  <input
                    type="password"
                    placeholder="Genie API Key"
                    value={currentEnv.GENIE_API_KEY}
                    onChange={(e) => updateField('GENIE_API_KEY', e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-mono sm:mt-7"
                  />
                </div>

                <div className="space-y-2 p-3 bg-white rounded-xl border border-slate-200">
                  <span className="text-[11px] font-bold text-slate-800 block">Koko BNPL</span>
                  <input
                    type="text"
                    placeholder="Merchant ID"
                    value={currentEnv.KOKO_MERCHANT_ID}
                    onChange={(e) => updateField('KOKO_MERCHANT_ID', e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-mono"
                  />
                  <input
                    type="password"
                    placeholder="Secret Key"
                    value={currentEnv.KOKO_SECRET_KEY}
                    onChange={(e) => updateField('KOKO_SECRET_KEY', e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-mono"
                  />
                </div>
              </div>
            </div>

            {/* Cloudinary CDN */}
            <div className="space-y-4 bg-slate-50 p-4 rounded-2xl border border-slate-200/60">
              <h5 className="text-xs font-black text-slate-800 uppercase tracking-wider border-b pb-2 flex items-center gap-1.5">
                🎨 Cloudinary CDN Credentials
              </h5>
              <div className="space-y-3">
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 mb-1">Cloud Name</label>
                  <input
                    type="text"
                    value={currentEnv.CLOUDINARY_CLOUD_NAME}
                    onChange={(e) => updateField('CLOUDINARY_CLOUD_NAME', e.target.value)}
                    className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs focus:ring-1 focus:ring-indigo-600 focus:outline-none"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 mb-1">API Key</label>
                    <input
                      type="text"
                      value={currentEnv.CLOUDINARY_API_KEY}
                      onChange={(e) => updateField('CLOUDINARY_API_KEY', e.target.value)}
                      className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs focus:ring-1 focus:ring-indigo-600 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 mb-1">Mock Fallback (Preview Only)</label>
                    <select
                      value={currentEnv.ALLOW_MOCK_CLOUDINARY}
                      onChange={(e) => updateField('ALLOW_MOCK_CLOUDINARY', e.target.value)}
                      className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs focus:ring-1 focus:ring-indigo-600 focus:outline-none"
                    >
                      <option value="false">false (Required live uploads)</option>
                      <option value="true">true (Preview sandbox only)</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 mb-1">API Secret Code</label>
                  <input
                    type="password"
                    value={currentEnv.CLOUDINARY_API_SECRET}
                    onChange={(e) => updateField('CLOUDINARY_API_SECRET', e.target.value)}
                    className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs focus:ring-1 focus:ring-indigo-600 focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {/* Resend Email, Gemini & CTS */}
            <div className="space-y-4 bg-slate-50 p-4 rounded-2xl border border-slate-200/60">
              <h5 className="text-xs font-black text-slate-800 uppercase tracking-wider border-b pb-2 flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5 text-indigo-600" /> Transactional Email, Gemini AI & CTS
              </h5>
              <div className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 mb-1">RESEND_API_KEY</label>
                    <input
                      type="password"
                      value={currentEnv.RESEND_API_KEY}
                      onChange={(e) => updateField('RESEND_API_KEY', e.target.value)}
                      placeholder="re_..."
                      className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs focus:ring-1 focus:ring-indigo-600 focus:outline-none font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 mb-1">RESEND_FROM_EMAIL</label>
                    <input
                      type="email"
                      value={currentEnv.RESEND_FROM_EMAIL}
                      onChange={(e) => updateField('RESEND_FROM_EMAIL', e.target.value)}
                      placeholder="orders@ceylonorganics.com"
                      className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs focus:ring-1 focus:ring-indigo-600 focus:outline-none"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 mb-1">RESEND_REPLY_TO</label>
                    <input
                      type="email"
                      value={currentEnv.RESEND_REPLY_TO}
                      onChange={(e) => updateField('RESEND_REPLY_TO', e.target.value)}
                      placeholder="support@ceylonorganics.com"
                      className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs focus:ring-1 focus:ring-indigo-600 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 mb-1">GEMINI_API_KEY</label>
                    <input
                      type="password"
                      value={currentEnv.GEMINI_API_KEY}
                      onChange={(e) => updateField('GEMINI_API_KEY', e.target.value)}
                      className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs focus:ring-1 focus:ring-indigo-600 focus:outline-none font-mono"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 mb-1">CTS Enabled</label>
                    <select
                      value={currentEnv.CTS_ENABLED}
                      onChange={(e) => updateField('CTS_ENABLED', e.target.value)}
                      className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs focus:ring-1 focus:ring-indigo-600 focus:outline-none"
                    >
                      <option value="true">Active (True)</option>
                      <option value="false">Disabled (False)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 mb-1">CTS API Version</label>
                    <input
                      type="text"
                      value={currentEnv.CTS_API_VERSION}
                      onChange={(e) => updateField('CTS_API_VERSION', e.target.value)}
                      className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs focus:ring-1 focus:ring-indigo-600 focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex gap-3 text-xs text-amber-900 leading-normal">
          <ShieldAlert className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <p className="font-bold text-slate-800">Cloudflare Pages Deployment Best Practice</p>
            <p className="text-[11px] text-amber-700 mt-0.5">
              Keep credentials out of Git. Configure your <strong>Production</strong> and <strong>Preview</strong> environment variables separately in Cloudflare Pages (<code className="font-mono">Settings &rarr; Environment variables</code>) or upload with <code className="font-mono">wrangler pages secret bulk</code>. Set your Cloudflare Pages build command to <code className="font-mono">npm run build:page</code> (or <code className="font-mono">npm run build</code>) and output directory to <code className="font-mono">dist</code>.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
