import React from 'react';
import { Lock } from 'lucide-react';
import { StoreDatabase } from '../../../../types';

interface DistrictsSubTabProps {
  db: StoreDatabase;
  triggerStatus: (text: string, type: 'success' | 'error') => void;
  renderLocal: (val: any) => string;
}

export function DistrictsSubTab({
  db,
  triggerStatus,
  renderLocal
}: DistrictsSubTabProps) {
  return (
    <div className="bg-white rounded-2xl shadow-xs border border-slate-200/85 p-8 text-center space-y-6 animate-fade-in font-sans">
      <div className="w-16 h-16 bg-amber-50 rounded-full flex items-center justify-center text-amber-600 mx-auto border border-amber-200 animate-pulse">
        <Lock className="w-8 h-8" />
      </div>
      <div className="space-y-2 text-center">
        <h3 className="text-lg font-bold text-slate-900">District & Provincial Pricing Overrides Locked</h3>
        <p className="text-xs text-slate-500 leading-relaxed max-w-md mx-auto">
          In this version, {renderLocal(db.config.title) || 'your store'} is limited strictly to <strong>Flat-Rate Islandwide Shipping</strong>. Province-wise and District-wise dynamic rate overrides are locked under your current license tier.
        </p>
      </div>
      <div className="bg-slate-50 p-5 rounded-2xl border text-left text-xs text-slate-600 leading-relaxed space-y-2.5 max-w-md mx-auto">
        <p className="font-bold text-slate-800 flex items-center gap-1">
          <span>🔒 Enterprise Features Include:</span>
        </p>
        <ul className="list-disc list-inside space-y-1.5 text-slate-500 pl-1 font-medium">
          <li>Distinct base delivery fees for Colombo/Gampaha vs distant provinces.</li>
          <li>Custom courier routing rules per postal code/district.</li>
          <li>Variable regional fuel surcharges & express rates.</li>
        </ul>
      </div>
      <div className="pt-2">
        <button
          type="button"
          onClick={() => triggerStatus(`${renderLocal(db.config.title) || 'Storefront'} Enterprise upgrade request submitted successfully! Our development team will contact you shortly.`, "success")}
          className="bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs px-6 py-2.5 rounded-xl transition cursor-pointer inline-flex items-center gap-2 border-0"
        >
          Request Enterprise Upgrade to Unlock Districts
        </button>
      </div>
    </div>
  );
}
