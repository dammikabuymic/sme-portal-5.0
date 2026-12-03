import React from 'react';
import { ShieldCheck } from 'lucide-react';

interface SidebarBrandHeaderProps {
  superAdminOnly: boolean;
  t?: (key: string) => string;
}

export const SidebarBrandHeader: React.FC<SidebarBrandHeaderProps> = ({ superAdminOnly, t }) => {
  return (
    <div className="p-5 border-b border-slate-800/80 flex items-center gap-3 bg-slate-950/40 text-left">
      <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border ${
        superAdminOnly 
          ? 'bg-indigo-500/10 border-indigo-500/30 text-indigo-400 shadow-[0_0_15px_rgba(99,102,241,0.15)]' 
          : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400 shadow-[0_0_15px_rgba(16,185,129,0.15)]'
      }`}>
        <ShieldCheck className="w-5 h-5" />
      </div>
      <div>
        <h1 className="font-extrabold text-sm text-white tracking-wider uppercase leading-none">
          {superAdminOnly ? 'CEYLON PLATFORM' : (t?.('store_brand_title') || 'STORE COMMERCE')}
        </h1>
        <span className={`text-[9px] font-black tracking-widest uppercase block mt-1.5 px-1.5 py-0.5 rounded-md w-fit border ${
          superAdminOnly 
            ? 'bg-indigo-950 text-indigo-300 border-indigo-800/60' 
            : 'bg-emerald-950 text-emerald-300 border-emerald-800/60'
        }`}>
          {superAdminOnly ? 'SERVICE CONSOLE (SUPER ADMIN)' : (t?.('store_admin_console') || 'STORE ADMIN CONSOLE')}
        </span>
      </div>
    </div>
  );
};
