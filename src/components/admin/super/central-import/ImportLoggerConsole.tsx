import React from 'react';

interface ImportLoggerConsoleProps {
  importLog: string[];
  isImporting: boolean;
  importSuccess: boolean;
}

export const ImportLoggerConsole: React.FC<ImportLoggerConsoleProps> = ({
  importLog,
  isImporting,
  importSuccess
}) => {
  return (
    <>
      {(isImporting || importLog.length > 0) && (
        <div className="bg-slate-950 rounded-2xl border border-slate-800 shadow-xl overflow-hidden animate-fade-in">
          <div className="px-4 py-3 bg-slate-900 border-b border-slate-800 flex justify-between items-center">
            <span className="text-[10px] font-mono font-bold text-indigo-400">CMS SETUP TRANSACTION LOGGER</span>
            <div className="flex gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-slate-800" />
              <span className="w-2.5 h-2.5 rounded-full bg-slate-800" />
              <span className="w-2.5 h-2.5 rounded-full bg-slate-800" />
            </div>
          </div>
          <div className="p-4 font-mono text-[10px] text-slate-300 space-y-1.5 max-h-60 overflow-y-auto text-left leading-relaxed">
            {importLog.map((log, i) => (
              <div key={i} className={log.includes('✔') ? 'text-emerald-400' : log.includes('⚠️') ? 'text-amber-400' : log.includes('❌') ? 'text-rose-400' : ''}>
                {log}
              </div>
            ))}
            {isImporting && (
              <div className="text-indigo-400 animate-pulse flex items-center gap-1">
                <span>▋ Operating core processes...</span>
              </div>
            )}
          </div>
        </div>
      )}

      {importSuccess && (
        <div className="bg-gradient-to-r from-emerald-500/10 to-teal-500/10 border border-emerald-200/60 rounded-2xl p-6 text-center space-y-3 shadow-xs max-w-xl mx-auto animate-scale-up">
          <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto text-lg font-black">✔</div>
          <h4 className="text-sm font-extrabold text-slate-800">Store Setup Completed Successfully</h4>
          <p className="text-xs text-slate-500 leading-normal">
            All imported master configurations, localized spices catalog, couriers, and regional rates are now loaded into memory, committed to disk, and pushed into active relational states. Proceed with deploying to your custom GitHub repository and hosting provider.
          </p>
        </div>
      )}
    </>
  );
};
