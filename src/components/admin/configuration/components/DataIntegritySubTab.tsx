import React from 'react';
import { Database, RefreshCw, ShieldCheck, ShieldAlert, Cloud, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { IntegrityData } from '../types';

interface DataIntegritySubTabProps {
  integrityData: IntegrityData | null;
  integrityLoading: boolean;
  isSweeping: boolean;
  isSeeding: boolean;
  fetchIntegrityData: () => void;
  handleIntegritySweep: () => void;
  handleIntegritySeed: () => void;
}

export function DataIntegritySubTab({
  integrityData,
  integrityLoading,
  isSweeping,
  isSeeding,
  fetchIntegrityData,
  handleIntegritySweep,
  handleIntegritySeed
}: DataIntegritySubTabProps) {
  return (
    <div className="bg-white rounded-2xl shadow-xs border border-slate-200/85 p-6 space-y-6 font-sans">
      <div className="flex flex-wrap justify-between items-center gap-3 text-left">
        <div>
          <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <Database className="w-4.5 h-4.5 text-emerald-700" />
            Live Database Integrity Monitor & Control
          </h4>
          <p className="text-xs text-slate-500">
            Check real-time Neon PostgreSQL / Local cache table integrity, detect malformed data, and execute instant cleanups.
          </p>
        </div>
        <button
          onClick={fetchIntegrityData}
          disabled={integrityLoading || isSweeping}
          className="text-slate-600 hover:text-emerald-700 p-2 rounded-lg bg-slate-100 hover:bg-emerald-50 transition cursor-pointer border-0"
          title="Refresh Stats"
        >
          <RefreshCw className={`w-4 h-4 ${integrityLoading ? 'animate-spin text-emerald-700' : ''}`} />
        </button>
      </div>

      {integrityLoading && !integrityData ? (
        <div className="flex flex-col items-center justify-center py-12 space-y-3">
          <RefreshCw className="w-8 h-8 text-emerald-700 animate-spin" />
          <p className="text-xs text-slate-500">Analyzing database tables and active records...</p>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Connection and Overall Status Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Status Card */}
            <div className={`p-5 rounded-2xl border flex items-start gap-4 text-left ${
              integrityData?.status === 'HEALTHY' 
                ? 'bg-emerald-50/60 border-emerald-200 text-emerald-900' 
                : 'bg-amber-50/60 border-amber-200 text-amber-900'
            }`}>
              <div className="p-3 rounded-xl bg-white shadow-3xs shrink-0">
                {integrityData?.status === 'HEALTHY' ? (
                  <ShieldCheck className="w-6 h-6 text-emerald-600" />
                ) : (
                  <ShieldAlert className="w-6 h-6 text-amber-600" />
                )}
              </div>
              <div className="space-y-1">
                <p className="text-[11px] uppercase tracking-wider font-bold text-slate-400">System Diagnostic Status</p>
                <h5 className="text-sm font-bold">
                  {integrityData?.status === 'HEALTHY' 
                    ? 'All Tables Healthy & Sanitized' 
                    : 'Optimizations Recommended'}
                </h5>
                <p className="text-xs text-slate-500 leading-normal">
                  {integrityData?.status === 'HEALTHY' 
                    ? 'No duplicate SKUs, customer records, or garbage formats were found. Database matches live operation requirements.' 
                    : `Found ${ (integrityData?.integrityChecks?.duplicateCustomers || 0) + (integrityData?.integrityChecks?.duplicateProducts || 0) + (integrityData?.integrityChecks?.garbageCustomers || 0) + (integrityData?.integrityChecks?.garbageProducts || 0) } inconsistencies that should be cleaned.`}
                </p>
              </div>
            </div>

            {/* Connection Card */}
            <div className="p-5 rounded-2xl border border-slate-200/85 bg-slate-50/50 flex items-start gap-4 text-slate-800 text-left">
              <div className="p-3 rounded-xl bg-white shadow-3xs shrink-0">
                <Cloud className="w-6 h-6 text-emerald-700" />
              </div>
              <div className="space-y-1">
                <p className="text-[11px] uppercase tracking-wider font-bold text-slate-400">Data Storage Engine</p>
                <h5 className="text-sm font-bold flex items-center gap-1.5">
                  {integrityData?.useNeon ? 'Neon Serverless PostgreSQL' : 'Local Persistence Cache'}
                  <span className={`inline-block w-2 h-2 rounded-full ${integrityData?.useNeon ? 'bg-emerald-500' : 'bg-amber-500'}`}></span>
                </h5>
                <p className="text-xs text-slate-500 leading-normal">
                  {integrityData?.useNeon 
                    ? 'Connected to live relational Neon cloud database. Sync, transactions, and audit logs are operating live.' 
                    : 'Operating on file system cache fallback. Ensure NEON_DATABASE_URL environment variable is provided.'}
                </p>
              </div>
            </div>
          </div>

          {/* Record Volumes Grid */}
          <div className="bg-slate-50/50 border border-slate-200/85 p-5 rounded-2xl space-y-4 text-left">
            <h5 className="text-xs font-bold text-slate-900 uppercase tracking-wider">Current Relational Table Volumes</h5>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-4">
              {[
                { label: 'Products', count: integrityData?.stats?.products || 0, color: 'text-sky-600 bg-sky-50' },
                { label: 'Categories', count: integrityData?.stats?.categories || 0, color: 'text-violet-600 bg-violet-50' },
                { label: 'Orders', count: integrityData?.stats?.orders || 0, color: 'text-amber-600 bg-amber-50' },
                { label: 'Customers', count: integrityData?.stats?.customers || 0, color: 'text-emerald-600 bg-emerald-50' },
                { label: 'Staff Users', count: integrityData?.stats?.staff || 0, color: 'text-rose-600 bg-rose-50' }
              ].map((tab, idx) => (
                <div key={idx} className="bg-white p-4 rounded-xl border border-slate-150 text-center space-y-1 shadow-3xs">
                  <span className={`inline-block text-[10px] font-bold px-2.5 py-0.5 rounded-full ${tab.color}`}>
                    {tab.label}
                  </span>
                  <p className="text-lg font-mono font-black text-slate-900">{tab.count}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Integrity Constraints Checklist */}
          <div className="border border-slate-200/85 rounded-2xl divide-y divide-slate-100">
            <div className="p-4 bg-slate-50/40 rounded-t-2xl flex flex-wrap justify-between items-center gap-2 text-left">
              <h5 className="text-xs font-bold text-slate-900 uppercase tracking-wider">Active Integrity Rule Audits</h5>
              <span className="text-[10px] text-slate-400 font-mono">Live checks enforced</span>
            </div>

            {/* Customer Email duplicates */}
            <div className="p-4 flex flex-col sm:flex-row justify-between sm:items-center gap-2">
              <div className="text-left">
                <p className="text-xs font-bold text-slate-900">1. Customer email uniqueness control</p>
                <p className="text-[11px] text-slate-500">Requires emails of all customer accounts to be unique to avoid duplicated profiles.</p>
              </div>
              <div className="flex items-center gap-2.5">
                { (integrityData?.integrityChecks?.duplicateCustomers || 0) > 0 ? (
                  <>
                    <span className="bg-amber-100 text-amber-800 text-[10px] font-mono px-2 py-0.5 rounded-md font-bold">
                      {integrityData?.integrityChecks?.duplicateCustomers} Duplicates Found
                    </span>
                    <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0" />
                  </>
                ) : (
                  <>
                    <span className="bg-emerald-100 text-emerald-800 text-[10px] font-mono px-2 py-0.5 rounded-md font-bold">
                      Uniqueness Enforced
                    </span>
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  </>
                )}
              </div>
            </div>

            {/* Product SKU duplicates */}
            <div className="p-4 flex flex-col sm:flex-row justify-between sm:items-center gap-2">
              <div className="text-left">
                <p className="text-xs font-bold text-slate-900">2. SKU (Stock Keeping Unit) identity control</p>
                <p className="text-[11px] text-slate-500">Prevents multiple products from sharing the exact same tracking code/SKU.</p>
              </div>
              <div className="flex items-center gap-2.5">
                { (integrityData?.integrityChecks?.duplicateProducts || 0) > 0 ? (
                  <>
                    <span className="bg-amber-100 text-amber-800 text-[10px] font-mono px-2 py-0.5 rounded-md font-bold">
                      {integrityData?.integrityChecks?.duplicateProducts} SKU Duplicates Found
                    </span>
                    <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0" />
                  </>
                ) : (
                  <>
                    <span className="bg-emerald-100 text-emerald-800 text-[10px] font-mono px-2 py-0.5 rounded-md font-bold">
                      Uniqueness Enforced
                    </span>
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  </>
                )}
              </div>
            </div>

            {/* Customer Format Validation */}
            <div className="p-4 flex flex-col sm:flex-row justify-between sm:items-center gap-2">
              <div className="text-left">
                <p className="text-xs font-bold text-slate-900">3. Malformed customer entries filtration</p>
                <p className="text-[11px] text-slate-500">Detects and quarantines garbage records missing mandatory identifiers (name, invalid email pattern).</p>
              </div>
              <div className="flex items-center gap-2.5">
                { (integrityData?.integrityChecks?.garbageCustomers || 0) > 0 ? (
                  <>
                    <span className="bg-rose-100 text-rose-800 text-[10px] font-mono px-2 py-0.5 rounded-md font-bold">
                      {integrityData?.integrityChecks?.garbageCustomers} Malformed Records Detected
                    </span>
                    <AlertTriangle className="w-4 h-4 text-rose-500 shrink-0" />
                  </>
                ) : (
                  <>
                    <span className="bg-emerald-100 text-emerald-800 text-[10px] font-mono px-2 py-0.5 rounded-md font-bold">
                      All Records Pristine
                    </span>
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  </>
                )}
              </div>
            </div>

            {/* Product Format Validation */}
            <div className="p-4 flex flex-col sm:flex-row justify-between sm:items-center gap-2">
              <div className="text-left">
                <p className="text-xs font-bold text-slate-900">4. Malformed product entries filtration</p>
                <p className="text-[11px] text-slate-500">Checks for products without price, title, or catalog parameters.</p>
              </div>
              <div className="flex items-center gap-2.5">
                { (integrityData?.integrityChecks?.garbageProducts || 0) > 0 ? (
                  <>
                    <span className="bg-rose-100 text-rose-800 text-[10px] font-mono px-2 py-0.5 rounded-md font-bold">
                      {integrityData?.integrityChecks?.garbageProducts} Malformed Products Detected
                    </span>
                    <AlertTriangle className="w-4 h-4 text-rose-500 shrink-0" />
                  </>
                ) : (
                  <>
                    <span className="bg-emerald-100 text-emerald-800 text-[10px] font-mono px-2 py-0.5 rounded-md font-bold">
                      All Products Pristine
                    </span>
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Dynamic database sweep execute card */}
          <div className="bg-slate-50 border border-slate-200 p-6 rounded-2xl flex flex-col md:flex-row justify-between items-start md:items-center gap-4 text-left">
            <div className="space-y-1">
              <h5 className="text-xs font-bold text-slate-900 uppercase tracking-wider">Execute Database Sanitation</h5>
              <p className="text-xs text-slate-500 leading-normal">
                Instantly trigger a transactional data audit. This executes a server-authoritative database sweep that filters out invalid formats, de-duplicates records keeping the earliest logs, and enforces standard relational constraints.
              </p>
            </div>
            <button
              onClick={handleIntegritySweep}
              disabled={isSweeping || integrityLoading || isSeeding}
              className="w-full md:w-auto shrink-0 bg-emerald-700 hover:bg-emerald-800 disabled:bg-slate-300 text-white font-bold text-xs px-5 py-3 rounded-xl transition cursor-pointer flex items-center justify-center gap-2 border-0"
            >
              {isSweeping ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  Sweeping Database...
                </>
              ) : (
                <>
                  <ShieldCheck className="w-4 h-4" />
                  Execute Sanitation Sweep
                </>
              )}
            </button>
          </div>

          {/* Seed Fresh Sample Data */}
          <div className="bg-slate-50 border border-slate-200 p-6 rounded-2xl flex flex-col md:flex-row justify-between items-start md:items-center gap-4 text-left">
            <div className="space-y-1">
              <h5 className="text-xs font-bold text-slate-900 uppercase tracking-wider">Reset & Generate Seed Data</h5>
              <p className="text-xs text-slate-500 leading-normal">
                Wipe out all current database entries and generate clean, duplicate-free SME e-commerce seed data including default categories, premium Ceylon spice products, sample orders, customers, and staff profiles.
              </p>
            </div>
            <button
              onClick={handleIntegritySeed}
              disabled={isSeeding || isSweeping || integrityLoading}
              className="w-full md:w-auto shrink-0 bg-sky-700 hover:bg-sky-800 disabled:bg-slate-300 text-white font-bold text-xs px-5 py-3 rounded-xl transition cursor-pointer flex items-center justify-center gap-2 border-0"
            >
              {isSeeding ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  Generating Seed Data...
                </>
              ) : (
                <>
                  <Database className="w-4 h-4" />
                  Reset & Seed Database
                </>
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
