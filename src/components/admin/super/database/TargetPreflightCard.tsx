import React from 'react';
import { ShieldCheck, Eye, EyeOff, RefreshCw, Play, CheckCircle2, AlertTriangle, Check, XCircle } from 'lucide-react';

interface TargetPreflightCardProps {
  targetUrl: string;
  setTargetUrl: (url: string) => void;
  showPassword: boolean;
  setShowPassword: (show: boolean) => void;
  checkingPreflight: boolean;
  preflightResult: any;
  startingMigration: boolean;
  activeJob: any;
  onRunPreflight: () => void;
  onStartMigration: () => void;
}

export const TargetPreflightCard: React.FC<TargetPreflightCardProps> = ({
  targetUrl,
  setTargetUrl,
  showPassword,
  setShowPassword,
  checkingPreflight,
  preflightResult,
  startingMigration,
  activeJob,
  onRunPreflight,
  onStartMigration
}) => {
  return (
    <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
      <div className="flex items-center justify-between">
        <div className="space-y-0.5">
          <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-indigo-600" />
            Target PostgreSQL Database Connection
          </h4>
          <p className="text-xs text-slate-500">
            Enter target PostgreSQL connection string (Neon, Cloud SQL, Supabase, RDS, or Self-Hosted). Credentials stay securely server-side.
          </p>
        </div>
      </div>

      <div className="space-y-3 pt-2">
        <div className="relative">
          <input
            type={showPassword ? 'text' : 'password'}
            value={targetUrl}
            onChange={(e) => setTargetUrl(e.target.value)}
            placeholder="postgresql://user:password@target-host:5432/target_db?sslmode=require"
            className="w-full text-xs font-mono px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-800 pr-10"
          />
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 cursor-pointer border-0 bg-transparent"
          >
            {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onRunPreflight}
            disabled={checkingPreflight || !targetUrl.trim()}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white rounded-xl text-xs font-bold transition flex items-center gap-2 disabled:opacity-50 cursor-pointer border-0"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${checkingPreflight ? 'animate-spin' : ''}`} />
            {checkingPreflight ? 'Checking Connectivity...' : '1. Run Pre-Flight Checks'}
          </button>

          <button
            type="button"
            onClick={onStartMigration}
            disabled={startingMigration || !preflightResult?.canProceed || (activeJob && activeJob.status === 'COPYING')}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition flex items-center gap-2 disabled:opacity-50 cursor-pointer border-0"
          >
            <Play className="w-3.5 h-3.5" />
            {startingMigration ? 'Initiating Pipeline...' : '2. Start Non-Destructive Migration'}
          </button>
        </div>
      </div>

      {/* Pre-Flight Checklist Display */}
      {preflightResult && (
        <div className={`p-4 rounded-xl border mt-3 space-y-3 ${preflightResult.canProceed ? 'bg-emerald-50/60 border-emerald-200' : 'bg-rose-50/60 border-rose-200'}`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className={`text-xs font-bold flex items-center gap-1.5 ${preflightResult.canProceed ? 'text-emerald-800' : 'text-rose-800'}`}>
              {preflightResult.canProceed ? <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" /> : <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />}
              {preflightResult.canProceed ? 'Pre-Flight Readiness: PASSED' : 'Pre-Flight Readiness: FAILED'}
            </span>
            <span className="text-[11px] font-mono text-slate-500">
              Source: {preflightResult.sourceSchemaVersion} → Target: {preflightResult.targetSchemaVersion}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2 text-xs">
            <div className="flex items-center gap-1.5">
              {preflightResult.checks.sourceReachable ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <XCircle className="w-3.5 h-3.5 text-rose-600" />}
              <span className="text-slate-700">Source Reachable ({preflightResult.sourceHealth?.latencyMs}ms)</span>
            </div>
            <div className="flex items-center gap-1.5">
              {preflightResult.checks.targetReachable ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <XCircle className="w-3.5 h-3.5 text-rose-600" />}
              <span className="text-slate-700">Target Reachable ({preflightResult.targetHealth?.latencyMs}ms)</span>
            </div>
            <div className="flex items-center gap-1.5">
              {preflightResult.checks.targetWritable ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <XCircle className="w-3.5 h-3.5 text-rose-600" />}
              <span className="text-slate-700">Target Writable</span>
            </div>
            <div className="flex items-center gap-1.5">
              {preflightResult.checks.schemaCompatible ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <XCircle className="w-3.5 h-3.5 text-rose-600" />}
              <span className="text-slate-700">Schema Compatibility</span>
            </div>
          </div>

          {preflightResult.errors?.length > 0 && (
            <div className="text-xs text-rose-700 space-y-1 pt-1 border-t border-rose-200">
              {preflightResult.errors.map((err: string, i: number) => (
                <div key={i} className="flex items-start gap-1">
                  <span className="font-bold">•</span>
                  <span>{err}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
