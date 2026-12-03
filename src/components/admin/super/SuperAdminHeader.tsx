import React from 'react';
import { Radio, Lock, Cpu } from 'lucide-react';

export const SuperAdminHeader: React.FC = () => {
  return (
    <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white rounded-2xl sm:rounded-3xl p-4 sm:p-6 md:p-8 text-center md:text-left shadow-xl border border-slate-800 relative overflow-hidden select-none font-sans">
      <div className="hidden sm:block absolute right-0 top-0 opacity-10 font-black text-6xl md:text-8xl select-none translate-x-12 translate-y-2 pointer-events-none text-slate-100">
        SUPER ADMIN
      </div>
      <div className="relative z-10 space-y-2.5 sm:space-y-3">
        <div className="flex flex-wrap items-center justify-center md:justify-between gap-2 sm:gap-3">
          <div className="flex flex-wrap items-center justify-center md:justify-start gap-1.5 sm:gap-2">
            <span className="bg-indigo-500/25 text-indigo-300 border border-indigo-500/30 font-black text-[9px] sm:text-[10px] px-2.5 sm:px-3 py-1 rounded-full uppercase tracking-wider inline-flex items-center gap-1.5">
              <Radio className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-indigo-400 animate-pulse shrink-0" />
              Central Service Console
            </span>
            <span className="bg-emerald-500/25 text-emerald-300 border border-emerald-500/30 font-black text-[9px] sm:text-[10px] px-2.5 sm:px-3 py-1 rounded-full uppercase tracking-wider inline-flex items-center gap-1.5">
              <Lock className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-emerald-400 shrink-0" />
              Merchant Confidentiality Guard Active
            </span>
          </div>

          <div className="flex items-center justify-center gap-2 text-[11px] sm:text-xs font-bold text-slate-300 bg-slate-800/80 px-3 sm:px-3.5 py-1 sm:py-1.5 rounded-xl sm:rounded-2xl border border-slate-700/60">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shrink-0"></span>
            <span>Central Link: <span className="text-emerald-400 font-mono">Connected (12ms)</span></span>
          </div>
        </div>

        <div>
          <h3 className="text-base sm:text-xl md:text-3xl font-black tracking-tight text-white flex flex-col sm:flex-row items-center justify-center md:justify-start gap-2 sm:gap-3">
            <Cpu className="w-5 h-5 sm:w-7 sm:h-7 text-indigo-400 shrink-0" />
            <span>Super Administrator Service Operations & Control Center</span>
          </h3>
          <p className="text-[11px] sm:text-xs md:text-sm text-slate-300 leading-relaxed max-w-4xl font-medium mt-1.5 mx-auto md:mx-0">
            Centralized architecture console for server connection handshakes, feature flag matrices, database enhancement facility synchronization, provider adapters, and security telemetry.
            <strong className="text-emerald-300 ml-1">Merchant transactional data (sales revenue, product margins, and customer PII) is strictly redacted for compliance.</strong>
          </p>
        </div>
      </div>
    </div>
  );
};
