import React from 'react';
import { Columns3, Home, Monitor, ShoppingBag, Smartphone, Tablet } from 'lucide-react';
import {
  DesktopGridCols,
  MobileGridCols,
  ProductGridColumnsConfig,
  TabletGridCols
} from '../../../../types';
import { normalizeProductGridColumnsConfig } from '../../../../utils/storefrontLayoutConfig';

interface ProductGridColumnsCardProps {
  value?: ProductGridColumnsConfig;
  activeScope: 'all' | 'home' | 'shop';
  isSaving?: boolean;
  onChange: (
    scope: 'home' | 'shop',
    viewport: 'mobile' | 'tablet' | 'desktop',
    cols: MobileGridCols | TabletGridCols | DesktopGridCols
  ) => void;
}

const MOBILE_OPTIONS: readonly { value: MobileGridCols; label: string }[] = [
  { value: 1, label: '1 Col (Default)' },
  { value: 2, label: '2 Cols' }
];

const TABLET_OPTIONS: readonly { value: TabletGridCols; label: string }[] = [
  { value: 'auto', label: 'Auto (Content)' },
  { value: 1, label: '1 Col' },
  { value: 2, label: '2 Cols' },
  { value: 3, label: '3 Cols' }
];

const DESKTOP_OPTIONS: readonly { value: DesktopGridCols; label: string }[] = [
  { value: 'auto', label: 'Auto (Content)' },
  { value: 1, label: '1 Col' },
  { value: 2, label: '2 Cols' },
  { value: 3, label: '3 Cols' },
  { value: 4, label: '4 Cols' }
];

export const ProductGridColumnsCard: React.FC<ProductGridColumnsCardProps> = ({
  value,
  activeScope,
  isSaving = false,
  onChange
}) => {
  const normalized = normalizeProductGridColumnsConfig(value);
  const scopes: readonly ('home' | 'shop')[] =
    activeScope === 'home' ? ['home'] : activeScope === 'shop' ? ['shop'] : ['home', 'shop'];

  return (
    <div className="p-5 bg-slate-50/80 rounded-2xl border border-slate-200/80 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-200/60">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center shrink-0">
            <Columns3 className="w-4 h-4" />
          </div>
          <div>
            <h4 className="text-sm font-black text-slate-900">Product Grid Columns Per Device</h4>
            <p className="text-[11px] text-slate-500">
              Mobile defaults to 1 column. Tablet &amp; Desktop default to Auto, adapting to available content in each section.
            </p>
          </div>
        </div>
      </div>

      <div className={`grid grid-cols-1 ${scopes.length > 1 ? 'lg:grid-cols-2' : ''} gap-4`}>
        {scopes.map((scope) => {
          const cfg = normalized[scope];
          const isHome = scope === 'home';
          const ScopeIcon = isHome ? Home : ShoppingBag;

          return (
            <div
              key={scope}
              className="bg-white rounded-xl border border-slate-200/90 p-4 space-y-4 shadow-3xs"
            >
              <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <div className={`w-7 h-7 rounded-lg flex items-center justify-center ${isHome ? 'bg-emerald-50 text-emerald-700' : 'bg-sky-50 text-sky-700'}`}>
                    <ScopeIcon className="w-3.5 h-3.5" />
                  </div>
                  <div>
                    <h5 className="text-xs font-black text-slate-800">
                      {isHome ? 'Home Page Product Views' : 'Shop Page Product Grid'}
                    </h5>
                    <p className="text-[10px] text-slate-500">
                      {isHome
                        ? 'Applies to Featured Spotlight, Shopping Hub & Latest Products'
                        : 'Applies to full Storefront Catalog grid'}
                    </p>
                  </div>
                </div>
              </div>

              {/* Mobile */}
              <div className="space-y-1.5">
                <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-700">
                  <Smartphone className="w-3.5 h-3.5 text-slate-500" />
                  <span>Mobile View</span>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {MOBILE_OPTIONS.map((opt) => {
                    const selected = cfg.mobile === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        disabled={isSaving}
                        aria-pressed={selected}
                        onClick={() => onChange(scope, 'mobile', opt.value)}
                        className={`min-h-[36px] px-2.5 py-1.5 rounded-lg text-[11px] font-bold border transition cursor-pointer ${
                          selected
                            ? 'bg-emerald-600 text-white border-emerald-600 shadow-2xs'
                            : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Tablet */}
              <div className="space-y-1.5">
                <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-700">
                  <Tablet className="w-3.5 h-3.5 text-slate-500" />
                  <span>Tablet View</span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                  {TABLET_OPTIONS.map((opt) => {
                    const selected = cfg.tablet === opt.value;
                    return (
                      <button
                        key={String(opt.value)}
                        type="button"
                        disabled={isSaving}
                        aria-pressed={selected}
                        onClick={() => onChange(scope, 'tablet', opt.value)}
                        className={`min-h-[36px] px-2 py-1.5 rounded-lg text-[11px] font-bold border transition cursor-pointer ${
                          selected
                            ? 'bg-emerald-600 text-white border-emerald-600 shadow-2xs'
                            : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Desktop */}
              <div className="space-y-1.5">
                <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-700">
                  <Monitor className="w-3.5 h-3.5 text-slate-500" />
                  <span>Desktop View</span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
                  {DESKTOP_OPTIONS.map((opt) => {
                    const selected = cfg.desktop === opt.value;
                    return (
                      <button
                        key={String(opt.value)}
                        type="button"
                        disabled={isSaving}
                        aria-pressed={selected}
                        onClick={() => onChange(scope, 'desktop', opt.value)}
                        className={`min-h-[36px] px-2 py-1.5 rounded-lg text-[11px] font-bold border transition cursor-pointer ${
                          selected
                            ? 'bg-emerald-600 text-white border-emerald-600 shadow-2xs'
                            : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
