import React from 'react';
import { Loader2 } from 'lucide-react';

export interface NeutralStorefrontSkeletonProps {
  statusMessage?: string;
  stageLabel?: string;
  progressPercent?: number;
}

/**
 * Brand-neutral loading shell with reassuring browser interaction status bar.
 * Renders while storefront configuration, catalog data, and lazy template modules
 * are pooled and preloaded to guarantee zero layout/color flicker on first paint.
 */
export function NeutralStorefrontSkeleton({
  statusMessage = 'Preparing your storefront experience...',
  stageLabel = 'Loading',
  progressPercent = 45
}: NeutralStorefrontSkeletonProps) {
  const clampedProgress = Math.max(8, Math.min(100, Math.round(progressPercent)));

  return (
    <div
      className="min-h-screen bg-slate-50 dark:bg-[#0a0f1d] text-slate-900 dark:text-slate-100 flex flex-col font-sans transition-colors duration-200"
      aria-busy="true"
      aria-label="Loading storefront"
    >
      {/* Browser Interaction Progress Bar */}
      <div
        role="status"
        aria-live="polite"
        className="sticky top-0 z-50 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <Loader2 className="w-4 h-4 text-slate-600 dark:text-slate-300 animate-spin shrink-0" />
            <div className="min-w-0 text-left">
              <p className="text-xs font-semibold text-slate-800 dark:text-slate-100 truncate">
                {statusMessage}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <span className="hidden sm:inline text-[11px] font-medium text-slate-500 dark:text-slate-400">
              {stageLabel}
            </span>
            <span className="text-[11px] font-mono font-bold text-slate-600 dark:text-slate-300">
              {clampedProgress}%
            </span>
          </div>
        </div>
        <div className="h-0.5 w-full bg-slate-200/70 dark:bg-slate-800 overflow-hidden">
          <div
            className="h-full bg-slate-700 dark:bg-slate-300 transition-all duration-300 ease-out"
            style={{ width: `${clampedProgress}%` }}
          />
        </div>
      </div>

      {/* Brand-Neutral Header Skeleton */}
      <header className="bg-white/80 dark:bg-slate-900/80 border-b border-slate-200/60 dark:border-slate-800/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-slate-200 dark:bg-slate-800 animate-pulse shrink-0" />
            <div className="space-y-1.5 hidden xs:block">
              <div className="h-4 w-28 bg-slate-200 dark:bg-slate-800 rounded animate-pulse" />
              <div className="h-2.5 w-20 bg-slate-200/70 dark:bg-slate-800/70 rounded animate-pulse" />
            </div>
          </div>

          <div className="hidden md:flex items-center gap-2 bg-slate-100/70 dark:bg-slate-800/50 p-1 rounded-xl border border-slate-200/40 dark:border-slate-700/40">
            <div className="h-7 w-16 bg-slate-200 dark:bg-slate-700 rounded-lg animate-pulse" />
            <div className="h-7 w-16 bg-slate-200/60 dark:bg-slate-700/60 rounded-lg animate-pulse" />
            <div className="h-7 w-16 bg-slate-200/60 dark:bg-slate-700/60 rounded-lg animate-pulse" />
            <div className="h-7 w-16 bg-slate-200/60 dark:bg-slate-700/60 rounded-lg animate-pulse" />
          </div>

          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-slate-200 dark:bg-slate-800 animate-pulse" />
            <div className="w-8 h-8 rounded-lg bg-slate-200 dark:bg-slate-800 animate-pulse" />
          </div>
        </div>
      </header>

      {/* Main Content Skeleton */}
      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8 space-y-10">
        <div className="rounded-2xl bg-gradient-to-br from-slate-200/70 via-slate-100 to-slate-200/50 dark:from-slate-800/60 dark:via-slate-800/30 dark:to-slate-800/50 border border-slate-200/60 dark:border-slate-800/60 p-8 sm:p-12 min-h-[260px] sm:min-h-[320px] flex flex-col justify-center space-y-4 animate-pulse">
          <div className="h-3 w-28 bg-slate-300 dark:bg-slate-700 rounded-full" />
          <div className="h-8 sm:h-10 w-2/3 max-w-md bg-slate-300 dark:bg-slate-700 rounded-lg" />
          <div className="h-4 w-4/5 max-w-lg bg-slate-300/80 dark:bg-slate-700/80 rounded" />
          <div className="pt-2">
            <div className="h-10 w-36 bg-slate-300 dark:bg-slate-700 rounded-xl" />
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/60 dark:border-slate-800/60 flex items-center gap-3 animate-pulse"
            >
              <div className="w-9 h-9 rounded-lg bg-slate-200 dark:bg-slate-800 shrink-0" />
              <div className="space-y-1.5 flex-1">
                <div className="h-3.5 w-3/4 bg-slate-200 dark:bg-slate-800 rounded" />
                <div className="h-2.5 w-1/2 bg-slate-200/60 dark:bg-slate-800/60 rounded" />
              </div>
            </div>
          ))}
        </div>

        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="h-6 w-40 bg-slate-200 dark:bg-slate-800 rounded animate-pulse" />
            <div className="h-4 w-20 bg-slate-200/70 dark:bg-slate-800/70 rounded animate-pulse" />
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/60 dark:border-slate-800/60 p-3.5 sm:p-4 space-y-3 animate-pulse flex flex-col justify-between"
              >
                <div className="aspect-square w-full rounded-xl bg-slate-200 dark:bg-slate-800" />
                <div className="space-y-2 pt-1">
                  <div className="h-2.5 w-16 bg-slate-200/80 dark:bg-slate-800/80 rounded" />
                  <div className="h-4 w-5/6 bg-slate-200 dark:bg-slate-800 rounded" />
                  <div className="h-4 w-1/3 bg-slate-300 dark:bg-slate-700 rounded pt-1" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </main>

      <footer className="mt-auto border-t border-slate-200/60 dark:border-slate-800/80 bg-white/50 dark:bg-slate-900/50 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="h-4 w-44 bg-slate-200 dark:bg-slate-800 rounded animate-pulse" />
          <div className="flex items-center gap-3">
            <div className="h-3 w-16 bg-slate-200 dark:bg-slate-800 rounded animate-pulse" />
            <div className="h-3 w-16 bg-slate-200 dark:bg-slate-800 rounded animate-pulse" />
            <div className="h-3 w-16 bg-slate-200 dark:bg-slate-800 rounded animate-pulse" />
          </div>
        </div>
      </footer>
    </div>
  );
}
