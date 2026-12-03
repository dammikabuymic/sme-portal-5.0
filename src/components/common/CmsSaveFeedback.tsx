import React from 'react';
import { Loader2, CheckCircle2, AlertCircle, RefreshCw } from 'lucide-react';

export type SaveState = 'idle' | 'processing' | 'success' | 'error';

interface CmsSaveFeedbackProps {
  status: SaveState;
  errorMessage?: string;
  onRetry?: () => void;
  className?: string;
}

export const CmsSaveFeedback: React.FC<CmsSaveFeedbackProps> = ({
  status,
  errorMessage,
  onRetry,
  className = ''
}) => {
  if (status === 'idle') {
    return null;
  }

  return (
    <div className={`flex items-center gap-2.5 px-3.5 py-2 rounded-xl text-xs font-medium transition-all animate-fade-in ${
      status === 'processing' ? 'bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-900' :
      status === 'success' ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-900' :
      'bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-300 border border-rose-200 dark:border-rose-900'
    } ${className}`}>
      {status === 'processing' && (
        <>
          <Loader2 className="w-4 h-4 animate-spin shrink-0 text-amber-600 dark:text-amber-400" />
          <span>Saving changes in progress...</span>
        </>
      )}
      {status === 'success' && (
        <>
          <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
          <span>Save completed successfully!</span>
        </>
      )}
      {status === 'error' && (
        <>
          <AlertCircle className="w-4 h-4 shrink-0 text-rose-600 dark:text-rose-400" />
          <span className="flex-1">{errorMessage || 'Save operation failed. Please check your data and retry.'}</span>
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex items-center gap-1 px-2 py-1 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-[11px] font-bold transition cursor-pointer border-0"
            >
              <RefreshCw className="w-3 h-3" />
              <span>Retry</span>
            </button>
          )}
        </>
      )}
    </div>
  );
};
