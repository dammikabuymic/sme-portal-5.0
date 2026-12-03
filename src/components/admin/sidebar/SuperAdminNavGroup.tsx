import React from 'react';
import { Radio, Upload, Sliders, CreditCard, Users, Activity, Lock, Globe, Server, Cloud, Key, UserPlus, LifeBuoy, Mail, ShieldCheck, ArrowUpRight, Database } from 'lucide-react';
import { StoreDatabase } from '../../../types';

interface SuperAdminNavGroupProps {
  activeTab: string;
  setActiveTab: (tab: any) => void;
  superAdminSubTab?: string;
  setSuperAdminSubTab?: (subTab: string) => void;
  db: StoreDatabase;
}

export const SuperAdminNavGroup: React.FC<SuperAdminNavGroupProps> = ({
  activeTab,
  setActiveTab,
  superAdminSubTab = 'central_mgmt',
  setSuperAdminSubTab,
  db
}) => {
  const isSuperAdminActive = activeTab === 'superadmin';

  const handleSuperAdminNav = (subTab: string) => {
    if (setSuperAdminSubTab) {
      setSuperAdminSubTab(subTab);
    }
    setActiveTab('superadmin');
  };

  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between px-3 py-1 text-[10px] font-black text-indigo-400 uppercase tracking-wider mb-2">
        <span>PLATFORM SERVICE CONSOLE</span>
        <span className="bg-indigo-500/20 text-indigo-300 px-1.5 py-0.5 rounded text-[8px] border border-indigo-500/30">L0 ROOT</span>
      </div>

      <div className="space-y-0.5">
        <button
          type="button"
          onClick={() => handleSuperAdminNav('central_mgmt')}
          className={`w-full text-left flex items-center justify-between px-3.5 py-2 text-xs font-bold rounded-lg transition border-0 cursor-pointer ${
            isSuperAdminActive && superAdminSubTab === 'central_mgmt'
              ? 'bg-indigo-600 text-white font-black shadow-sm'
              : 'text-slate-300 hover:bg-slate-800/70 hover:text-white'
          }`}
        >
          <div className="flex items-center gap-2.5 truncate">
            <Radio className="w-4 h-4 text-indigo-400 shrink-0" />
            <span className="truncate">Central Server Bridge</span>
          </div>
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0"></span>
        </button>

        <button
          type="button"
          onClick={() => handleSuperAdminNav('merchant_onboarding')}
          className={`w-full text-left flex items-center justify-between px-3.5 py-2 text-xs font-bold rounded-lg transition border-0 cursor-pointer ${
            isSuperAdminActive && superAdminSubTab === 'merchant_onboarding'
              ? 'bg-indigo-600 text-white font-black shadow-sm'
              : 'text-slate-300 hover:bg-slate-800/70 hover:text-white'
          }`}
        >
          <div className="flex items-center gap-2.5 truncate">
            <UserPlus className="w-4 h-4 text-emerald-400 shrink-0" />
            <span className="truncate">Merchant Onboarding</span>
          </div>
          <span className="text-[8px] bg-emerald-950 text-emerald-300 px-1.5 py-0.5 rounded border border-emerald-800/50 uppercase font-black">
            URL
          </span>
        </button>

        <button
          type="button"
          onClick={() => handleSuperAdminNav('tenant_entitlements')}
          className={`w-full text-left flex items-center gap-2.5 px-3.5 py-2 text-xs font-bold rounded-lg transition border-0 cursor-pointer ${
            isSuperAdminActive && superAdminSubTab === 'tenant_entitlements'
              ? 'bg-indigo-600 text-white font-black shadow-sm'
              : 'text-slate-300 hover:bg-slate-800/70 hover:text-white'
          }`}
        >
          <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
          <span className="truncate">Tenant Websites & Industries</span>
        </button>

        <button
          type="button"
          onClick={() => handleSuperAdminNav('support_desk')}
          className={`w-full text-left flex items-center justify-between px-3.5 py-2 text-xs font-bold rounded-lg transition border-0 cursor-pointer ${
            isSuperAdminActive && superAdminSubTab === 'support_desk'
              ? 'bg-indigo-600 text-white font-black shadow-sm'
              : 'text-slate-300 hover:bg-slate-800/70 hover:text-white'
          }`}
        >
          <div className="flex items-center gap-2.5 truncate">
            <LifeBuoy className="w-4 h-4 text-sky-400 shrink-0" />
            <span className="truncate">Admin Support Desk</span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => handleSuperAdminNav('direct_communications')}
          className={`w-full text-left flex items-center gap-2.5 px-3.5 py-2 text-xs font-bold rounded-lg transition border-0 cursor-pointer ${
            isSuperAdminActive && superAdminSubTab === 'direct_communications'
              ? 'bg-indigo-600 text-white font-black shadow-sm'
              : 'text-slate-300 hover:bg-slate-800/70 hover:text-white'
          }`}
        >
          <Mail className="w-4 h-4 text-emerald-400 shrink-0" />
          <span className="truncate">Direct Email & Broadcasts</span>
        </button>

        <button
          type="button"
          onClick={() => handleSuperAdminNav('central_import')}
          className={`w-full text-left flex items-center gap-2.5 px-3.5 py-2 text-xs font-bold rounded-lg transition border-0 cursor-pointer ${
            isSuperAdminActive && superAdminSubTab === 'central_import'
              ? 'bg-indigo-600 text-white font-black shadow-sm'
              : 'text-slate-300 hover:bg-slate-800/70 hover:text-white'
          }`}
        >
          <Upload className="w-4 h-4 text-sky-400 shrink-0" />
          <span className="truncate">CMS Catalog Importer</span>
        </button>
      </div>

      <button
        type="button"
        onClick={() => handleSuperAdminNav('feature_engine')}
        className={`w-full text-left flex items-center justify-between px-3.5 py-2 text-xs font-bold rounded-lg transition border-0 cursor-pointer ${
          isSuperAdminActive && superAdminSubTab === 'feature_engine'
            ? 'bg-indigo-600 text-white font-black shadow-sm'
            : 'text-slate-300 hover:bg-slate-800/70 hover:text-white'
        }`}
      >
        <div className="flex items-center gap-2.5 truncate">
          <Sliders className="w-4 h-4 text-amber-400 shrink-0" />
          <span className="truncate">Feature Engine & Tiers</span>
        </div>
        <span className="text-[9px] bg-indigo-950 text-indigo-300 px-1.5 py-0.5 rounded border border-indigo-800/60 font-mono">
          {db.config?.tier || 'ENT'}
        </span>
      </button>

      <button
        type="button"
        onClick={() => handleSuperAdminNav('upgrade_requests')}
        className={`w-full text-left flex items-center gap-2.5 px-3.5 py-2 text-xs font-bold rounded-lg transition border-0 cursor-pointer ${
          isSuperAdminActive && superAdminSubTab === 'upgrade_requests'
            ? 'bg-indigo-600 text-white font-black shadow-sm'
            : 'text-slate-300 hover:bg-slate-800/70 hover:text-white'
        }`}
      >
        <ArrowUpRight className="w-4 h-4 text-amber-400 shrink-0" />
        <span className="truncate">Plan Upgrade Requests</span>
      </button>

      <button
        type="button"
        onClick={() => handleSuperAdminNav('provider_adapters')}
        className={`w-full text-left flex items-center gap-2.5 px-3.5 py-2 text-xs font-bold rounded-lg transition border-0 cursor-pointer ${
          isSuperAdminActive && superAdminSubTab === 'provider_adapters'
            ? 'bg-indigo-600 text-white font-black shadow-sm'
            : 'text-slate-300 hover:bg-slate-800/70 hover:text-white'
        }`}
      >
        <CreditCard className="w-4 h-4 text-emerald-400 shrink-0" />
        <span className="truncate">Provider Adapters & Keys</span>
      </button>

      <button
        type="button"
        onClick={() => handleSuperAdminNav('database_mgmt')}
        className={`w-full text-left flex items-center gap-2.5 px-3.5 py-2 text-xs font-bold rounded-lg transition border-0 cursor-pointer ${
          isSuperAdminActive && superAdminSubTab === 'database_mgmt'
            ? 'bg-indigo-600 text-white font-black shadow-sm'
            : 'text-slate-300 hover:bg-slate-800/70 hover:text-white'
        }`}
      >
        <Database className="w-4 h-4 text-indigo-400 shrink-0" />
        <span className="truncate">Database & Migrations</span>
      </button>

      <button
        type="button"
        onClick={() => handleSuperAdminNav('admin_profiles')}
        className={`w-full text-left flex items-center gap-2.5 px-3.5 py-2 text-xs font-bold rounded-lg transition border-0 cursor-pointer ${
          isSuperAdminActive && superAdminSubTab === 'admin_profiles'
            ? 'bg-indigo-600 text-white font-black shadow-sm'
            : 'text-slate-300 hover:bg-slate-800/70 hover:text-white'
        }`}
      >
        <ShieldCheck className="w-4 h-4 text-sky-400 shrink-0" />
        <span className="truncate">Store Admin Accounts</span>
      </button>

      <button
        type="button"
        onClick={() => handleSuperAdminNav('staff_allocation')}
        className={`w-full text-left flex items-center justify-between px-3.5 py-2 text-xs font-bold rounded-lg transition border-0 cursor-pointer ${
          isSuperAdminActive && superAdminSubTab === 'staff_allocation'
            ? 'bg-indigo-600 text-white font-black shadow-sm'
            : 'text-slate-300 hover:bg-slate-800/70 hover:text-white'
        }`}
      >
        <div className="flex items-center gap-2.5 truncate">
          <Users className="w-4 h-4 text-indigo-400 shrink-0" />
          <span className="truncate">Staff & User Allocation</span>
        </div>
        <span className="text-[9px] bg-slate-800 text-slate-400 px-1.5 py-0.5 rounded font-bold">
          {db.staff?.length || 0}
        </span>
      </button>

      <div className="space-y-0.5">
        <button
          type="button"
          onClick={() => handleSuperAdminNav('telemetry')}
          className={`w-full text-left flex items-center gap-2.5 px-3.5 py-2 text-xs font-bold rounded-lg transition border-0 cursor-pointer ${
            isSuperAdminActive && superAdminSubTab === 'telemetry'
              ? 'bg-indigo-600 text-white font-black shadow-sm'
              : 'text-slate-300 hover:bg-slate-800/70 hover:text-white'
          }`}
        >
          <Activity className="w-4 h-4 text-rose-400 shrink-0" />
          <span className="truncate">Security & Telemetry Audit</span>
        </button>

        <button
          type="button"
          onClick={() => handleSuperAdminNav('privacy_guard')}
          className={`w-full text-left flex items-center justify-between px-3.5 py-2 text-xs font-bold rounded-lg transition border-0 cursor-pointer ${
            isSuperAdminActive && superAdminSubTab === 'privacy_guard'
              ? 'bg-indigo-600 text-white font-black shadow-sm'
              : 'text-slate-300 hover:bg-slate-800/70 hover:text-white'
          }`}
        >
          <div className="flex items-center gap-2.5 truncate">
            <Lock className="w-4 h-4 text-emerald-400 shrink-0" />
            <span className="truncate">Merchant Privacy Guard</span>
          </div>
          <span className="text-[8px] bg-emerald-950 text-emerald-300 px-1.5 py-0.5 rounded border border-emerald-800/50 uppercase font-black">
            REDACTED
          </span>
        </button>
      </div>

      <div className="space-y-0.5">
        <button
          type="button"
          onClick={() => handleSuperAdminNav('hosting_domains')}
          className={`w-full text-left flex items-center gap-2.5 px-3.5 py-2 text-xs font-bold rounded-lg transition border-0 cursor-pointer ${
            isSuperAdminActive && superAdminSubTab === 'hosting_domains'
              ? 'bg-indigo-600 text-white font-black shadow-sm'
              : 'text-slate-300 hover:bg-slate-800/70 hover:text-white'
          }`}
        >
          <Globe className="w-4 h-4 text-purple-400 shrink-0" />
          <span className="truncate">Website Custom Domains</span>
        </button>

        <button
          type="button"
          onClick={() => handleSuperAdminNav('cloudflare_edge')}
          className={`w-full text-left flex items-center gap-2.5 px-3.5 py-2 text-xs font-bold rounded-lg transition border-0 cursor-pointer ${
            isSuperAdminActive && superAdminSubTab === 'cloudflare_edge'
              ? 'bg-indigo-600 text-white font-black shadow-sm'
              : 'text-slate-300 hover:bg-slate-800/70 hover:text-white'
          }`}
        >
          <Server className="w-4 h-4 text-amber-400 shrink-0" />
          <span className="truncate">Cloudflare Edge Check</span>
        </button>

        <button
          type="button"
          onClick={() => handleSuperAdminNav('git_deploy')}
          className={`w-full text-left flex items-center gap-2.5 px-3.5 py-2 text-xs font-bold rounded-lg transition border-0 cursor-pointer ${
            isSuperAdminActive && superAdminSubTab === 'git_deploy'
              ? 'bg-indigo-600 text-white font-black shadow-sm'
              : 'text-slate-300 hover:bg-slate-800/70 hover:text-white'
          }`}
        >
          <Cloud className="w-4 h-4 text-sky-400 shrink-0" />
          <span className="truncate">Git Deploy Pipeline</span>
        </button>

        <button
          type="button"
          onClick={() => handleSuperAdminNav('env_config')}
          className={`w-full text-left flex items-center gap-2.5 px-3.5 py-2 text-xs font-bold rounded-lg transition border-0 cursor-pointer ${
            isSuperAdminActive && superAdminSubTab === 'env_config'
              ? 'bg-indigo-600 text-white font-black shadow-sm'
              : 'text-slate-300 hover:bg-slate-800/70 hover:text-white'
          }`}
        >
          <Key className="w-4 h-4 text-emerald-400 shrink-0" />
          <span className="truncate">Runtime Env Config</span>
        </button>
      </div>
    </div>
  );
};
