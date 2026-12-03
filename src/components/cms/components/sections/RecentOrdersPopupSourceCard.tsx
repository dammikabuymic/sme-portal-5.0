import React from 'react';
import { CheckCircle2, ShoppingBag, Shuffle } from 'lucide-react';
import { RecentOrdersPopupSource } from '../../../../utils/recentOrdersPopupHelper';

interface RecentOrdersPopupSourceCardProps {
  popupEnabled: boolean;
  popupSource: RecentOrdersPopupSource;
  productsCount: number;
  realOrdersCount: number;
  onChangeSource: (nextSource: RecentOrdersPopupSource) => void;
}

export const RecentOrdersPopupSourceCard: React.FC<RecentOrdersPopupSourceCardProps> = ({
  popupEnabled,
  popupSource,
  productsCount,
  realOrdersCount,
  onChangeSource
}) => {
  return (
    <div className={`p-4 rounded-2xl border border-emerald-200/80 bg-emerald-50/40 space-y-3 transition-opacity ${!popupEnabled ? 'opacity-60' : ''}`}>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h5 className="text-xs font-black text-slate-900 flex items-center gap-2">
            <ShoppingBag className="w-4 h-4 text-emerald-700" />
            <span>Recently Ordered Popup Window Source (Desktop Bottom-Left)</span>
          </h5>
          <p className="text-[11px] text-slate-500 mt-0.5">
            Choose whether the bottom-left desktop popup showcases random catalog items by default or is assigned to actual customer orders placed in your store.
          </p>
        </div>
        <span className={`text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full self-start sm:self-center shrink-0 ${
          popupEnabled ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-600'
        }`}>
          {popupEnabled ? 'Popup Visible' : 'Popup Hidden'}
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => onChangeSource('random')}
          className={`p-3 rounded-xl border text-left transition cursor-pointer flex items-start gap-2.5 ${
            popupSource === 'random'
              ? 'bg-white border-emerald-600 text-emerald-950 ring-1 ring-emerald-600 shadow-2xs'
              : 'bg-white/70 border-slate-200 text-slate-700 hover:bg-white'
          }`}
        >
          <Shuffle className={`w-4 h-4 mt-0.5 shrink-0 ${popupSource === 'random' ? 'text-emerald-700' : 'text-slate-400'}`} />
          <div className="min-w-0">
            <div className="text-xs font-bold flex items-center gap-1.5">
              <span>Random Catalog Items</span>
              <span className="text-[9px] font-bold uppercase px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                Default
              </span>
            </div>
            <p className="text-[10px] text-slate-500 mt-0.5 leading-snug">
              Cycles random active products from your catalog ({productsCount} items).
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onChangeSource('actual')}
          className={`p-3 rounded-xl border text-left transition cursor-pointer flex items-start gap-2.5 ${
            popupSource === 'actual'
              ? 'bg-white border-emerald-600 text-emerald-950 ring-1 ring-emerald-600 shadow-2xs'
              : 'bg-white/70 border-slate-200 text-slate-700 hover:bg-white'
          }`}
        >
          <CheckCircle2 className={`w-4 h-4 mt-0.5 shrink-0 ${popupSource === 'actual' ? 'text-emerald-700' : 'text-slate-400'}`} />
          <div className="min-w-0">
            <div className="text-xs font-bold flex items-center gap-1.5">
              <span>Actual Ordered Items</span>
              <span className="text-[9px] font-mono font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200 tabular-nums">
                {realOrdersCount} orders
              </span>
            </div>
            <p className="text-[10px] text-slate-500 mt-0.5 leading-snug">
              {realOrdersCount > 0
                ? 'Assigned to privacy-safe recent orders placed by real customers.'
                : 'Assigned to real orders (stays hidden until your store receives placed orders).'}
            </p>
          </div>
        </button>
      </div>
    </div>
  );
};
