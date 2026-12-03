import React from 'react';
import { CheckCircle2, XCircle, RefreshCw } from 'lucide-react';

export interface SecretInventoryItem {
  key: string;
  category: string;
  description: string;
  isConfigured: boolean;
  isSensitive: boolean;
  source: 'edge_binding' | 'environment' | 'fallback' | 'missing';
  maskedPreview: string;
  entropyLevel: 'high' | 'moderate' | 'low' | 'none';
}

export interface SecretDiagnosticsData {
  totalSecrets: number;
  configuredSecrets: number;
  missingSecrets: number;
  environment: string;
  runtime: string;
  secrets: SecretInventoryItem[];
  validation: { valid: boolean; errors: string[]; warnings: string[]; missingKeys: string[] };
}

interface EnvVariablesDiagnosticsProps {
  secretsData: SecretDiagnosticsData | null;
  loadingDiagnostics: boolean;
  onReloadAndVerify: () => void;
}

export const EnvVariablesDiagnostics: React.FC<EnvVariablesDiagnosticsProps> = ({
  secretsData,
  loadingDiagnostics,
  onReloadAndVerify,
}) => {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <span className="text-xs font-black uppercase text-slate-700">Active Runtime:</span>
          <span className="px-2.5 py-1 bg-indigo-50 border border-indigo-200 text-indigo-700 text-xs font-bold rounded-lg">
            {secretsData?.runtime || 'Node.js TSX'}
          </span>
          <span className="text-xs font-black uppercase text-slate-700">Environment:</span>
          <span className="px-2.5 py-1 bg-slate-100 border border-slate-200 text-slate-700 text-xs font-bold rounded-lg">
            {secretsData?.environment || 'development'}
          </span>
        </div>
        <button
          type="button"
          onClick={onReloadAndVerify}
          disabled={loadingDiagnostics}
          className="flex items-center gap-1 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl transition cursor-pointer shadow-3xs whitespace-normal sm:whitespace-nowrap text-left"
        >
          <RefreshCw className={`w-3.5 h-3.5 shrink-0 ${loadingDiagnostics ? 'animate-spin' : ''}`} />
          Reload & Verify Secrets
        </button>
      </div>

      {/* Mobile Stacked Card List */}
      <div className="md:hidden space-y-2.5 max-h-[460px] overflow-y-auto pr-0.5">
        {(secretsData?.secrets || []).map((sec) => (
          <div key={sec.key} className="p-3.5 border border-slate-200 rounded-xl bg-white space-y-2 text-xs shadow-2xs">
            <div className="flex flex-wrap items-start justify-between gap-2 pb-2 border-b border-slate-100">
              <div className="flex items-center gap-1.5 min-w-0 flex-1 font-mono font-bold text-slate-800 break-words">
                {sec.isConfigured ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                ) : (
                  <XCircle className="w-3.5 h-3.5 text-slate-300 shrink-0" />
                )}
                <span className="break-words">{sec.key}</span>
              </div>
              {sec.isConfigured ? (
                <span className="text-emerald-600 font-bold shrink-0">Configured</span>
              ) : (
                <span className="text-slate-400 font-medium shrink-0">Unset</span>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-600 border border-slate-200">
                {sec.category}
              </span>
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                  sec.source === 'edge_binding'
                    ? 'bg-purple-50 text-purple-700 border-purple-200'
                    : sec.source === 'environment'
                    ? 'bg-blue-50 text-blue-700 border-blue-200'
                    : sec.source === 'fallback'
                    ? 'bg-amber-50 text-amber-700 border-amber-200'
                    : 'bg-slate-100 text-slate-400 border-slate-200'
                }`}
              >
                {sec.source}
              </span>
              <span
                className={`px-1.5 py-0.5 text-[9px] font-black rounded uppercase ${
                  sec.entropyLevel === 'high'
                    ? 'bg-emerald-100 text-emerald-800'
                    : sec.entropyLevel === 'moderate'
                    ? 'bg-indigo-100 text-indigo-800'
                    : sec.entropyLevel === 'low'
                    ? 'bg-amber-100 text-amber-800'
                    : 'bg-slate-100 text-slate-400'
                }`}
              >
                {sec.entropyLevel}
              </span>
            </div>
            <div className="font-mono text-[11px] text-slate-600 break-words">
              {sec.maskedPreview}
            </div>
          </div>
        ))}
      </div>

      {/* Desktop Diagnostics Table */}
      <div className="hidden md:block border border-slate-200 rounded-xl overflow-hidden shadow-2xs">
        <div className="max-h-[460px] overflow-auto">
          <table className="w-full min-w-[680px] text-left text-xs border-collapse">
            <thead className="bg-slate-50 border-b border-slate-200 sticky top-0 z-10">
              <tr>
                <th className="p-2.5 font-bold text-slate-600">Secret Key</th>
                <th className="p-2.5 font-bold text-slate-600">Category</th>
                <th className="p-2.5 font-bold text-slate-600">Source</th>
                <th className="p-2.5 font-bold text-slate-600">Status</th>
                <th className="p-2.5 font-bold text-slate-600">Masked Preview</th>
                <th className="p-2.5 font-bold text-slate-600">Entropy</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {(secretsData?.secrets || []).map((sec) => (
                <tr key={sec.key} className="hover:bg-slate-50/60 transition">
                  <td className="p-2.5 font-mono font-bold text-slate-800">
                    <div className="flex items-center gap-1.5 break-words">
                      {sec.isConfigured ? (
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                      ) : (
                        <XCircle className="w-3.5 h-3.5 text-slate-300 shrink-0" />
                      )}
                      <span>{sec.key}</span>
                    </div>
                  </td>
                  <td className="p-2.5">
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-600 border border-slate-200">
                      {sec.category}
                    </span>
                  </td>
                  <td className="p-2.5">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                        sec.source === 'edge_binding'
                          ? 'bg-purple-50 text-purple-700 border-purple-200'
                          : sec.source === 'environment'
                          ? 'bg-blue-50 text-blue-700 border-blue-200'
                          : sec.source === 'fallback'
                          ? 'bg-amber-50 text-amber-700 border-amber-200'
                          : 'bg-slate-100 text-slate-400 border-slate-200'
                      }`}
                    >
                      {sec.source}
                    </span>
                  </td>
                  <td className="p-2.5">
                    {sec.isConfigured ? (
                      <span className="text-emerald-600 font-bold flex items-center gap-1">Configured</span>
                    ) : (
                      <span className="text-slate-400 font-medium">Unset</span>
                    )}
                  </td>
                  <td className="p-2.5 font-mono text-[11px] text-slate-600">{sec.maskedPreview}</td>
                  <td className="p-2.5">
                    <span
                      className={`px-1.5 py-0.5 text-[9px] font-black rounded uppercase ${
                        sec.entropyLevel === 'high'
                          ? 'bg-emerald-100 text-emerald-800'
                          : sec.entropyLevel === 'moderate'
                          ? 'bg-indigo-100 text-indigo-800'
                          : sec.entropyLevel === 'low'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-slate-100 text-slate-400'
                      }`}
                    >
                      {sec.entropyLevel}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default EnvVariablesDiagnostics;
