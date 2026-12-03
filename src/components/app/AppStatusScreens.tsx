import React from 'react';
import { ShieldAlert, KeyRound, ShieldCheck, Phone, Mail, MapPin, AlertCircle, RefreshCw } from 'lucide-react';
import { StoreDatabase } from '../../types';

interface AppDbErrorScreenProps {
  dbError: string;
  onRetry: () => void;
  onOpenAdmin: () => void;
}

export function AppDbErrorScreen({ dbError, onRetry, onOpenAdmin }: AppDbErrorScreenProps) {
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#0a0f1d] text-slate-900 dark:text-slate-100 flex flex-col items-center justify-center p-6 text-center font-sans">
      <div className="w-16 h-16 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-500 flex items-center justify-center mb-5">
        <AlertCircle className="w-8 h-8" />
      </div>
      <h2 className="text-xl sm:text-2xl font-bold tracking-tight mb-2 text-slate-800 dark:text-slate-100">
        Storefront Configuration Unavailable
      </h2>
      <p className="text-sm text-slate-600 dark:text-slate-400 max-w-md mb-6 leading-relaxed">
        {dbError.replace(/\.+$/, '')}. The requested storefront content could not be verified from the server.
      </p>
      <div className="flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={onRetry}
          className="px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white text-xs font-bold transition flex items-center gap-2 cursor-pointer shadow-sm"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Retry Connection</span>
        </button>
        <button
          type="button"
          onClick={onOpenAdmin}
          className="px-5 py-2.5 rounded-xl bg-white hover:bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-xs font-bold transition flex items-center gap-2 cursor-pointer"
        >
          <KeyRound className="w-3.5 h-3.5" />
          <span>Admin Console</span>
        </button>
      </div>
    </div>
  );
}

interface AppMaintenanceScreenProps {
  activeDb: StoreDatabase;
  renderLocal: (str: any) => string;
  onOpenAdmin: () => void;
  onOpenSuperAdmin: () => void;
}

export function AppMaintenanceScreen({
  activeDb,
  renderLocal,
  onOpenAdmin,
  onOpenSuperAdmin
}: AppMaintenanceScreenProps) {
  const disabledTitle = activeDb.config.storefrontDisabledTitle || 'Storefront Offline for Scheduled Maintenance';
  const disabledNotice = activeDb.config.storefrontDisabledNotice || 'Our online store is temporarily undergoing scheduled improvements. We apologize for any inconvenience and will be back shortly!';
  const storeTitle = renderLocal(activeDb.config.title) || 'Storefront';
  const phone = activeDb.config.contactPhone || '';
  const email = activeDb.config.contactEmail || '';
  const address = activeDb.config.contactAddress || '';

  return (
    <div className="min-h-screen bg-slate-900 text-white flex flex-col justify-between p-6 sm:p-12 font-sans selection:bg-emerald-500 selection:text-white">
      <header className="flex items-center justify-between border-b border-slate-800 pb-6">
        <div className="flex items-center gap-3">
          <span className="w-3 h-3 rounded-full bg-amber-400 animate-pulse" />
          <h1 className="text-xl font-black tracking-tight text-white">{storeTitle}</h1>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenAdmin}
            className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer"
          >
            <KeyRound className="w-3.5 h-3.5 text-emerald-400" />
            <span>Admin Login</span>
          </button>
          <button
            type="button"
            onClick={onOpenSuperAdmin}
            className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-indigo-400" />
            <span>Service Console</span>
          </button>
        </div>
      </header>

      <main className="max-w-2xl mx-auto py-16 text-center space-y-6">
        <div className="w-16 h-16 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-400 mx-auto flex items-center justify-center">
          <ShieldAlert className="w-8 h-8" />
        </div>
        <h2 className="text-2xl sm:text-4xl font-extrabold text-white tracking-tight">
          {disabledTitle}
        </h2>
        <p className="text-slate-300 text-sm sm:text-base leading-relaxed">
          {disabledNotice}
        </p>

        {(phone || email || address) && (
          <div className="pt-8 border-t border-slate-800 grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs text-slate-400">
            {phone && (
              <div className="flex items-center justify-center gap-2">
                <Phone className="w-4 h-4 text-emerald-400" />
                <span>{phone}</span>
              </div>
            )}
            {email && (
              <div className="flex items-center justify-center gap-2">
                <Mail className="w-4 h-4 text-emerald-400" />
                <span>{email}</span>
              </div>
            )}
            {address && (
              <div className="flex items-center justify-center gap-2">
                <MapPin className="w-4 h-4 text-emerald-400" />
                <span>{address}</span>
              </div>
            )}
          </div>
        )}
      </main>

      <footer className="text-center text-xs text-slate-500 border-t border-slate-800 pt-6">
        <p>© {new Date().getFullYear()} {storeTitle}. Maintenance mode active.</p>
      </footer>
    </div>
  );
}

interface AppStoreSetupPendingScreenProps {
  onOpenAdmin: () => void;
  onOpenSuperAdmin: () => void;
}

export function AppStoreSetupPendingScreen({
  onOpenAdmin,
  onOpenSuperAdmin
}: AppStoreSetupPendingScreenProps) {
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#0a0f1d] text-slate-900 dark:text-slate-100 flex flex-col justify-between p-6 sm:p-12 font-sans">
      <header className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-6">
        <div className="flex items-center gap-3">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
          <h1 className="text-lg font-extrabold tracking-tight text-slate-900 dark:text-white">
            Store Setup in Progress
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenAdmin}
            className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white dark:bg-emerald-600 dark:hover:bg-emerald-500 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer"
          >
            <KeyRound className="w-3.5 h-3.5" />
            <span>Merchant Setup</span>
          </button>
          <button
            type="button"
            onClick={onOpenSuperAdmin}
            className="px-3.5 py-2 rounded-xl bg-white hover:bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-indigo-500" />
            <span>Service Console</span>
          </button>
        </div>
      </header>

      <main className="max-w-xl mx-auto py-16 text-center space-y-5">
        <div className="w-16 h-16 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 mx-auto flex items-center justify-center">
          <ShieldCheck className="w-8 h-8" />
        </div>
        <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
          This Store Is Being Configured
        </h2>
        <p className="text-slate-600 dark:text-slate-400 text-sm sm:text-base leading-relaxed">
          Initial store setup is currently in progress. Purchasing and public catalog browsing will become available once the merchant completes store activation.
        </p>
      </main>

      <footer className="text-center text-xs text-slate-400 dark:text-slate-500 border-t border-slate-200 dark:border-slate-800 pt-6">
        <p>Storefront activation pending.</p>
      </footer>
    </div>
  );
}

