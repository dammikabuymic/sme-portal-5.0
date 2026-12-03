import React, { useState } from 'react';
import { Globe, Shield, Radio, Key } from 'lucide-react';
import { StoreDatabase } from '../../../types';

interface WebsiteHostingProps {
  db: StoreDatabase;
  onSaveDb: (newDb: StoreDatabase) => void;
  triggerStatus: (msg: string, status: 'success' | 'error' | 'sync') => void;
}

export default function WebsiteHosting({ db, onSaveDb, triggerStatus }: WebsiteHostingProps) {
  const [hostingDomain, setHostingDomain] = useState(db.config.hostingDomain || '');
  const [hostingProvider, setHostingProvider] = useState<'cloudflare' | 'vercel' | 'netlify' | 'custom'>(db.config.hostingProvider || 'cloudflare');
  const [hostingSSL, setHostingSSL] = useState(db.config.hostingSSL !== false);
  const [hostingCacheTTL, setHostingCacheTTL] = useState(db.config.hostingCacheTTL || 86400);
  const [hostingBuildDir, setHostingBuildDir] = useState(db.config.hostingBuildDir || 'dist');
  const [hostingTargetBranch, setHostingTargetBranch] = useState(db.config.hostingTargetBranch || 'main');

  const handleSaveHostingSettings = () => {
    const updatedDb = {
      ...db,
      config: {
        ...db.config,
        hostingDomain,
        hostingProvider,
        hostingSSL,
        hostingCacheTTL,
        hostingBuildDir,
        hostingTargetBranch
      }
    };
    onSaveDb(updatedDb);
    triggerStatus('Website hosting settings successfully updated in the persistent config!', 'success');
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl shadow-xs border border-slate-200/85 p-6 space-y-6">
        <div className="text-left border-b border-slate-100 pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h4 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
              <Globe className="w-4 h-4 text-indigo-600" /> Website Domains & CDN Hosting Configuration
            </h4>
            <p className="text-xs text-slate-500">
              Declare custom apex domain mapping, DNS routing, cache control TTL protocols, and active production branches.
            </p>
          </div>
          <button
            type="button"
            onClick={handleSaveHostingSettings}
            className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs px-4 py-2 rounded-xl transition cursor-pointer shrink-0 shadow-3xs"
          >
            Save Hosting Settings
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Left Column */}
          <div className="space-y-4">
            <div>
              <label className="block text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1.5">Custom Domain Mapping</label>
              <div className="flex">
                <span className="inline-flex items-center px-3 rounded-l-xl border border-r-0 border-slate-200 bg-slate-50 text-slate-400 text-xs">https://</span>
                <input
                  type="text"
                  value={hostingDomain}
                  onChange={(e) => setHostingDomain(e.target.value)}
                  placeholder="e.g. ceylonorganics.lk"
                  className="flex-1 min-w-0 block w-full bg-white border border-slate-200 rounded-r-xl px-3.5 py-2 text-xs font-semibold focus:ring-1 focus:ring-indigo-600 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1.5">Active Target Branch</label>
              <input
                type="text"
                value={hostingTargetBranch}
                onChange={(e) => setHostingTargetBranch(e.target.value)}
                placeholder="e.g. main"
                className="w-full bg-white border border-slate-200 rounded-xl px-3.5 py-2 text-xs font-semibold focus:ring-1 focus:ring-indigo-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1.5">Edge Cache TTL Protocol</label>
              <select
                value={hostingCacheTTL}
                onChange={(e) => setHostingCacheTTL(Number(e.target.value))}
                className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs focus:ring-1 focus:ring-indigo-600 focus:outline-none"
              >
                <option value={3600}>1 Hour (3,600s)</option>
                <option value={43200}>12 Hours (43,200s)</option>
                <option value={86400}>1 Day (86,400s) [Recommended]</option>
                <option value={604800}>7 Days (604,800s)</option>
              </select>
            </div>
          </div>

          {/* Right Column */}
          <div className="space-y-4">
            <div>
              <label className="block text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1.5">Vite Output Distribution Directory</label>
              <input
                type="text"
                value={hostingBuildDir}
                onChange={(e) => setHostingBuildDir(e.target.value)}
                placeholder="dist"
                className="w-full bg-white border border-slate-200 rounded-xl px-3.5 py-2 text-xs font-semibold focus:ring-1 focus:ring-indigo-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1.5">CDN Provider Protocol</label>
              <select
                value={hostingProvider}
                onChange={(e) => setHostingProvider(e.target.value as any)}
                className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs focus:ring-1 focus:ring-indigo-600 focus:outline-none font-semibold text-slate-800"
              >
                <option value="cloudflare">Cloudflare Workers & Pages (High Performance)</option>
                <option value="vercel">Vercel Edge Network</option>
                <option value="netlify">Netlify Global CDN</option>
                <option value="custom">Standard VPS Nginx Configuration</option>
              </select>
            </div>

            <div className="bg-slate-50 p-3.5 sm:p-4 rounded-xl border border-slate-200/80 flex items-center justify-between gap-3 select-none">
              <div className="min-w-0 flex-1">
                <span className="text-xs font-bold text-slate-800 flex items-center gap-1">
                  <Shield className="w-3.5 h-3.5 text-indigo-600 shrink-0" /> Force Strict SSL Protocol
                </span>
                <span className="text-[10px] text-slate-400 mt-0.5 block leading-normal">Forces auto-upgrade of HTTP request requests to secure HTTPS endpoints.</span>
              </div>
              <label className="relative inline-flex items-center cursor-pointer shrink-0">
                <input
                  type="checkbox"
                  checked={hostingSSL}
                  onChange={(e) => setHostingSSL(e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-9 h-5 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-indigo-600"></div>
              </label>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
