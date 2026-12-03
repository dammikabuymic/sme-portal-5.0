import React from 'react';
import { Terminal } from 'lucide-react';

interface CentralTerminalProps {
  logs: string[];
}

export function CentralTerminal({ logs }: CentralTerminalProps) {
  return (
    <div className="bg-slate-900 text-emerald-400 rounded-3xl p-6 shadow-md font-mono text-xs space-y-2">
      <div className="flex items-center gap-2 pb-2 border-b border-slate-800 text-slate-400">
        <Terminal className="w-4 h-4 text-emerald-500" />
        <span className="font-bold">Central Client Telemetry Logs</span>
      </div>
      <div className="space-y-1 max-h-48 overflow-y-auto font-mono text-[11px]">
        {logs.map((log, idx) => (
          <p key={idx}>{log}</p>
        ))}
      </div>
    </div>
  );
}
