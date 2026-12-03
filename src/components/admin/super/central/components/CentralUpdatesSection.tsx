import React from 'react';
import { Cpu, CloudDownload } from 'lucide-react';

interface CentralUpdatesSectionProps {
  updateChannel: 'stable' | 'beta' | 'enterprise';
  setUpdateChannel: (channel: 'stable' | 'beta' | 'enterprise') => void;
  isDeploying: boolean;
  onDeployUpdate: () => void;
}

export function CentralUpdatesSection({
  updateChannel,
  setUpdateChannel,
  isDeploying,
  onDeployUpdate
}: CentralUpdatesSectionProps) {
  return (
    <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Cpu className="w-5 h-5 text-indigo-600" />
          <h3 className="text-base font-black text-slate-800">Software Update Channel</h3>
        </div>
        <button
          type="button"
          onClick={onDeployUpdate}
          disabled={isDeploying}
          className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
        >
          <CloudDownload className="w-3.5 h-3.5" />
          <span>{isDeploying ? 'Deploying...' : 'Deploy Core Update'}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {(['stable', 'beta', 'enterprise'] as const).map(c => (
          <button
            key={c}
            type="button"
            onClick={() => setUpdateChannel(c)}
            className={`p-3 rounded-2xl text-xs font-bold border capitalize cursor-pointer ${
              updateChannel === c ? 'bg-indigo-50 border-indigo-500 text-indigo-900' : 'bg-slate-50 border-slate-200 text-slate-600'
            }`}
          >
            {c} Channel
          </button>
        ))}
      </div>
    </div>
  );
}
