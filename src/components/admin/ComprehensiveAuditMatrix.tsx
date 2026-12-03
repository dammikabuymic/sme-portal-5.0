import React from 'react';
import { 
  ShieldAlert, CheckCircle2, ArrowRight, Zap, Lock, Sparkles, Layers,
  Users, Package, ShoppingBag, Truck, Building2, CreditCard, ShieldCheck, Cpu
} from 'lucide-react';
import { StoreDatabase } from '../../types';

interface ComprehensiveAuditMatrixProps {
  db: StoreDatabase;
  triggerStatus?: (msg: string, status: 'success' | 'error') => void;
  onUpgradeClick?: () => void;
}

export default function ComprehensiveAuditMatrix({ db, triggerStatus, onUpgradeClick }: ComprehensiveAuditMatrixProps) {
  const isPreTier = db.config.limitsActive !== false;

  const auditData = [
    {
      category: 'Back-End Staff Users',
      icon: Users,
      preVersion: '1 Admin User (Root)',
      upgradedVersion: '10 Operational Staff Users',
      enhancement: '+9 Staff Seats & RBAC Roles',
      restrictionDesc: 'Limited to 1 single admin in pre-version. Additional staff roles cannot be assigned or active simultaneously.',
      status: isPreTier ? 'RESTRICTED (1/1)' : 'UNLOCKED (Unlimited)'
    },
    {
      category: 'Product Variants per Item',
      icon: Layers,
      preVersion: '2 Variants / Product',
      upgradedVersion: 'Unlimited Variants (20+ Attributes)',
      enhancement: 'Unlimited Variant Combinations',
      restrictionDesc: 'Pre-version caps variants to 2 per product. Cannot create complex size/color/weight/packaging matrix options.',
      status: isPreTier ? 'RESTRICTED (2 Max)' : 'UNLOCKED (Unlimited)'
    },
    {
      category: 'Product Catalog Volume',
      icon: Package,
      preVersion: '50 Products Limit',
      upgradedVersion: '10,000+ Products (Unlimited)',
      enhancement: 'Unlimited Product Creation',
      restrictionDesc: 'New product creation is blocked once 50 products are reached.',
      status: isPreTier ? 'RESTRICTED (50 Max)' : 'UNLOCKED (Unlimited)'
    },
    {
      category: 'Taxonomy Categories',
      icon: ShoppingBag,
      preVersion: '10 Categories Limit',
      upgradedVersion: 'Unlimited Categories & Sub-Categories',
      enhancement: 'Full Industry Multi-Level Hierarchy',
      restrictionDesc: 'Pre-version limits store to 10 top-level categories.',
      status: isPreTier ? 'RESTRICTED (10 Max)' : 'UNLOCKED (Unlimited)'
    },
    {
      category: 'Shipping Courier Partners',
      icon: Truck,
      preVersion: '2 Active Couriers',
      upgradedVersion: 'All 6 Major SL Courier Services',
      enhancement: '+4 National Courier Integrations',
      restrictionDesc: 'Only 2 courier partners can be enabled simultaneously for bulk dispatch.',
      status: isPreTier ? 'RESTRICTED (2 Max)' : 'UNLOCKED (Unlimited)'
    },
    {
      category: 'Corporate Bank Accounts',
      icon: CreditCard,
      preVersion: '2 Bank Accounts',
      upgradedVersion: 'Unlimited Bank Accounts',
      enhancement: 'Multi-Bank Direct Transfers',
      restrictionDesc: 'Restricted to 2 bank accounts for customer manual transfer receipts.',
      status: isPreTier ? 'RESTRICTED (2 Max)' : 'UNLOCKED (Unlimited)'
    },
    {
      category: 'Pickup Outlets / Warehouses',
      icon: Building2,
      preVersion: '1 Outlet Location',
      upgradedVersion: 'Unlimited Store Outlets & Outlets',
      enhancement: 'Multi-Branch Inventory Routing',
      restrictionDesc: 'Single store location supported for click-and-collect orders.',
      status: isPreTier ? 'RESTRICTED (1 Max)' : 'UNLOCKED (Unlimited)'
    },
    {
      category: 'Role-Based Authority (RBAC)',
      icon: ShieldCheck,
      preVersion: 'Monolithic Admin Access',
      upgradedVersion: 'Granular Multi-Role Authority Matrix',
      enhancement: 'Full Permission Control',
      restrictionDesc: 'In pre-version, permissions are all-or-nothing under 1 admin account.',
      status: isPreTier ? 'RESTRICTED' : 'UNLOCKED'
    }
  ];

  return (
    <div className="space-y-6 text-left font-sans">
      
      {/* 1. Header Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-emerald-950 to-slate-900 text-white rounded-2xl p-6 shadow-sm border border-slate-800 space-y-3 relative overflow-hidden">
        <div className="absolute right-0 top-0 opacity-10 pointer-events-none translate-x-10 -translate-y-6">
          <Cpu className="w-64 h-64 text-emerald-400" />
        </div>
        
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-1">
              <span className="bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-black text-[9px] px-2.5 py-0.5 rounded-full uppercase tracking-wider">
                System Audit Matrix
              </span>
              <span className="bg-amber-500/20 text-amber-300 border border-amber-500/30 font-black text-[9px] px-2.5 py-0.5 rounded-full uppercase tracking-wider">
                {isPreTier ? 'Pre-Version Community License' : 'Enterprise License Active'}
              </span>
            </div>
            <h3 className="text-lg font-bold text-white tracking-tight flex items-center gap-2">
              <ShieldAlert className="w-5 h-5 text-amber-400" />
              Pre-Version System Audit, Feature Limitations & Upgrade Path Analysis
            </h3>
            <p className="text-xs text-slate-300 mt-1 max-w-2xl leading-relaxed font-medium">
              Comprehensive technical audit detailing active pre-tier restrictions, system capacity ceilings, and the upgrade enhancement path for enterprise scale.
            </p>
          </div>

          {isPreTier && (
            <button
              type="button"
              onClick={onUpgradeClick}
              className="w-full md:w-auto bg-emerald-500 hover:bg-emerald-600 text-slate-950 px-5 py-2.5 rounded-xl font-extrabold text-xs transition flex items-center justify-center gap-2 shadow-lg shrink-0 cursor-pointer border-0"
            >
              <Zap className="w-4 h-4 fill-slate-950 shrink-0" />
              <span>Upgrade to Enterprise Tier</span>
            </button>
          )}
        </div>
      </div>

      {/* 2. Audit Matrix Table */}
      <div className="bg-white rounded-2xl border border-slate-200/85 shadow-xs overflow-hidden">
        <div className="p-5 border-b border-slate-100 bg-slate-50/50 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
          <div>
            <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-emerald-700" />
              Resource Comparison & Capacity Enhancements Matrix
            </h4>
            <p className="text-xs text-slate-500 mt-0.5">
              Exact numerical ceilings and feature capabilities between Pre-Version vs. Upgraded Enterprise Tier.
            </p>
          </div>
        </div>

        {/* Mobile Stacked Audit Cards */}
        <div className="md:hidden divide-y divide-slate-100">
          {auditData.map((item, idx) => {
            const IconComp = item.icon;
            return (
              <div key={idx} className="p-4 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex items-start gap-2.5 min-w-0">
                    <div className="p-1.5 rounded-lg bg-emerald-50 border border-emerald-100 text-emerald-800 shrink-0 mt-0.5">
                      <IconComp className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <span className="block text-xs font-bold text-slate-900">{item.category}</span>
                      <span className="text-[11px] text-slate-500 block mt-0.5 leading-snug">{item.restrictionDesc}</span>
                    </div>
                  </div>
                  <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase border shrink-0 ${
                    item.status.includes('RESTRICTED')
                      ? 'bg-amber-100 text-amber-900 border-amber-300'
                      : 'bg-emerald-100 text-emerald-900 border-emerald-300'
                  }`}>
                    {item.status.includes('RESTRICTED') ? <Lock className="w-3 h-3 text-amber-700" /> : <CheckCircle2 className="w-3 h-3 text-emerald-700" />}
                    {item.status}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs bg-slate-50 rounded-xl p-3 border border-slate-100">
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Current Pre-Version</span>
                    <span className="font-mono font-bold text-amber-800 bg-amber-50 px-2 py-1 rounded border border-amber-200 text-[11px] inline-block">
                      {item.preVersion}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Enterprise Tier</span>
                    <span className="font-mono font-bold text-emerald-800 bg-emerald-50 px-2 py-1 rounded border border-emerald-200 text-[11px] inline-block">
                      {item.upgradedVersion}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-700">
                  <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                  <span>{item.enhancement}</span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Desktop Table */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full min-w-[760px] text-left border-collapse">
            <thead>
              <tr className="bg-slate-100/70 border-b border-slate-200 text-[10px] uppercase font-black text-slate-500 tracking-wider">
                <th className="p-3.5 pl-5">Feature / Resource Module</th>
                <th className="p-3.5">Current Pre-Version Ceiling</th>
                <th className="p-3.5">Upgraded Enterprise Tier</th>
                <th className="p-3.5">Enhancement Gain</th>
                <th className="p-3.5 pr-5">Current Active Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {auditData.map((item, idx) => {
                const IconComp = item.icon;
                return (
                  <tr key={idx} className="hover:bg-slate-50/60 transition">
                    <td className="p-3.5 pl-5 font-bold text-slate-900">
                      <div className="flex items-center gap-2">
                        <div className="p-1.5 rounded-lg bg-emerald-50 border border-emerald-100 text-emerald-800">
                          <IconComp className="w-4 h-4" />
                        </div>
                        <div>
                          <span className="block text-xs font-bold text-slate-900">{item.category}</span>
                          <span className="text-[10px] font-normal text-slate-400 block mt-0.5 leading-tight max-w-xs">{item.restrictionDesc}</span>
                        </div>
                      </div>
                    </td>
                    <td className="p-3.5">
                      <span className="font-mono font-bold text-amber-800 bg-amber-50 px-2 py-1 rounded border border-amber-200 text-[11px]">
                        {item.preVersion}
                      </span>
                    </td>
                    <td className="p-3.5">
                      <span className="font-mono font-bold text-emerald-800 bg-emerald-50 px-2 py-1 rounded border border-emerald-200 text-[11px]">
                        {item.upgradedVersion}
                      </span>
                    </td>
                    <td className="p-3.5 font-bold text-emerald-700">
                      <div className="flex items-center gap-1">
                        <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                        <span>{item.enhancement}</span>
                      </div>
                    </td>
                    <td className="p-3.5 pr-5">
                      <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase border ${
                        item.status.includes('RESTRICTED') 
                          ? 'bg-amber-100 text-amber-900 border-amber-300' 
                          : 'bg-emerald-100 text-emerald-900 border-emerald-300'
                      }`}>
                        {item.status.includes('RESTRICTED') ? <Lock className="w-3 h-3 text-amber-700" /> : <CheckCircle2 className="w-3 h-3 text-emerald-700" />}
                        {item.status}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* 3. Detailed Upgrade Path Steps */}
      <div className="bg-slate-900 text-white p-6 rounded-2xl border border-slate-800 space-y-4">
        <h4 className="text-sm font-bold text-white flex items-center gap-2">
          <Zap className="w-4 h-4 text-emerald-400" />
          Recommended Upgrade Steps & Central Activation
        </h4>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div className="bg-slate-800/80 p-4 rounded-xl border border-slate-700/80 space-y-2">
            <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-wider block">Step 1</span>
            <h5 className="font-bold text-white">License Key Procurement</h5>
            <p className="text-slate-300 text-[11px]">Obtain an official Enterprise license key from your Central CMS platform administrator.</p>
          </div>
          <div className="bg-slate-800/80 p-4 rounded-xl border border-slate-700/80 space-y-2">
            <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-wider block">Step 2</span>
            <h5 className="font-bold text-white">License Key Injection</h5>
            <p className="text-slate-300 text-[11px]">Navigate to Settings &rarr; Licensing and enter key or toggle <code>limitsActive = false</code>.</p>
          </div>
          <div className="bg-slate-800/80 p-4 rounded-xl border border-slate-700/80 space-y-2">
            <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-wider block">Step 3</span>
            <h5 className="font-bold text-white">Feature & RBAC Unlocking</h5>
            <p className="text-slate-300 text-[11px]">Multi-staff user seats, unlimited product variants, and island-wide logistics auto-unlock instantly.</p>
          </div>
        </div>
      </div>

    </div>
  );
}
