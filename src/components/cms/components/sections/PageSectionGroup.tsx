import React from 'react';
import { Eye, EyeOff, LucideIcon, Monitor, Smartphone, Tablet } from 'lucide-react';
import { HomeSectionKey, ViewportKey } from '../../../../types';
import { HomeSectionViewportVisibility } from '../../../../utils/storefrontLayoutConfig';

export interface PageSectionItem {
  key: string;
  label: string;
  desc: string;
}

interface PageSectionGroupProps {
  page: 'home' | 'shop' | 'about' | 'contact';
  title: string;
  icon: LucideIcon;
  color: 'emerald' | 'sky' | 'amber' | 'indigo';
  sections: readonly PageSectionItem[];
  isSectionEnabled: (page: 'home' | 'shop' | 'about' | 'contact', key: string) => boolean;
  onToggleSection: (page: 'home' | 'shop' | 'about' | 'contact', key: string, enabled: boolean) => void;
  onBulkToggle: (page: 'home' | 'shop' | 'about' | 'contact', enableAll: boolean) => void;
  getSectionViewports?: (key: HomeSectionKey) => HomeSectionViewportVisibility;
  onToggleSectionViewport?: (key: HomeSectionKey, viewport: ViewportKey, enabled: boolean) => void;
  onBulkViewportToggle?: (viewport: ViewportKey, enableAll: boolean) => void;
}

const colorStyles = {
  emerald: {
    bgIcon: 'bg-emerald-100 text-emerald-800',
    btnEnable: 'text-emerald-700 hover:bg-emerald-50',
    badge: 'bg-emerald-100 text-emerald-800',
    btnActive: 'bg-emerald-600 text-white hover:bg-emerald-700 shadow-2xs',
  },
  sky: {
    bgIcon: 'bg-sky-100 text-sky-800',
    btnEnable: 'text-sky-700 hover:bg-sky-50',
    badge: 'bg-sky-100 text-sky-800',
    btnActive: 'bg-sky-600 text-white hover:bg-sky-700 shadow-2xs',
  },
  amber: {
    bgIcon: 'bg-amber-100 text-amber-800',
    btnEnable: 'text-amber-700 hover:bg-amber-50',
    badge: 'bg-amber-100 text-amber-800',
    btnActive: 'bg-amber-600 text-white hover:bg-amber-700 shadow-2xs',
  },
  indigo: {
    bgIcon: 'bg-indigo-100 text-indigo-800',
    btnEnable: 'text-indigo-700 hover:bg-indigo-50',
    badge: 'bg-indigo-100 text-indigo-800',
    btnActive: 'bg-indigo-600 text-white hover:bg-indigo-700 shadow-2xs',
  },
};

const VIEWPORT_CONTROLS: readonly { key: ViewportKey; label: string; shortLabel: string; icon: LucideIcon }[] = [
  { key: 'mobile', label: 'Mobile View', shortLabel: 'Mobile', icon: Smartphone },
  { key: 'tablet', label: 'Tablet View', shortLabel: 'Tab', icon: Tablet },
  { key: 'desktop', label: 'Desktop View', shortLabel: 'Desktop', icon: Monitor },
];

export const PageSectionGroup: React.FC<PageSectionGroupProps> = ({
  page,
  title,
  icon: Icon,
  color,
  sections,
  isSectionEnabled,
  onToggleSection,
  onBulkToggle,
  getSectionViewports,
  onToggleSectionViewport,
  onBulkViewportToggle,
}) => {
  const styles = colorStyles[color];
  const isViewportMatrix = page === 'home' && Boolean(getSectionViewports && onToggleSectionViewport);
  const activeCount = sections.filter(s => isSectionEnabled(page, s.key)).length;

  const getViewportCount = (vp: ViewportKey) =>
    getSectionViewports
      ? sections.filter(s => getSectionViewports(s.key as HomeSectionKey)[vp]).length
      : activeCount;

  return (
    <div className="p-5 bg-slate-50/80 rounded-2xl border border-slate-200/80 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-200/60">
        <div className="flex items-center gap-2.5">
          <div className={`w-8 h-8 rounded-xl ${styles.bgIcon} flex items-center justify-center font-bold`}>
            <Icon className="w-4 h-4" />
          </div>
          <div>
            <h4 className="text-sm font-black text-slate-900">{title}</h4>
            <p className="text-[11px] text-slate-500">
              {isViewportMatrix
                ? `${activeCount} of ${sections.length} sections visible on at least one device`
                : `${activeCount} of ${sections.length} sections active`}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isViewportMatrix && onBulkViewportToggle && (
            <div className="flex items-center gap-1.5 mr-1">
              {VIEWPORT_CONTROLS.map((vp) => {
                const VpIcon = vp.icon;
                const count = getViewportCount(vp.key);
                const allOn = count === sections.length;
                return (
                  <button
                    key={vp.key}
                    type="button"
                    onClick={() => onBulkViewportToggle(vp.key, !allOn)}
                    title={allOn ? `Disable all sections on ${vp.label}` : `Enable all sections on ${vp.label}`}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold rounded-lg border transition cursor-pointer ${
                      allOn
                        ? 'bg-emerald-600 text-white border-emerald-600'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    <VpIcon className="w-3 h-3" />
                    <span>{vp.shortLabel} ({count}/{sections.length})</span>
                  </button>
                );
              })}
            </div>
          )}

          <button
            type="button"
            onClick={() => onBulkToggle(page, true)}
            className={`px-2.5 py-1 text-[11px] font-bold rounded-lg bg-white border border-slate-200 ${styles.btnEnable} transition cursor-pointer`}
          >
            Enable All
          </button>
          <button
            type="button"
            onClick={() => onBulkToggle(page, false)}
            className="px-2.5 py-1 text-[11px] font-bold rounded-lg bg-white border border-slate-200 text-slate-600 hover:bg-slate-100 transition cursor-pointer"
          >
            Disable All
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {sections.map(sec => {
          if (isViewportMatrix && getSectionViewports && onToggleSectionViewport) {
            const vis = getSectionViewports(sec.key as HomeSectionKey);
            const anyVisible = vis.mobile || vis.tablet || vis.desktop;
            const enabledLabels = [
              vis.mobile ? 'Mobile' : null,
              vis.tablet ? 'Tab' : null,
              vis.desktop ? 'Desktop' : null
            ].filter(Boolean);
            const summaryLabel =
              enabledLabels.length === 3
                ? 'All Devices'
                : enabledLabels.length === 0
                ? 'Hidden'
                : enabledLabels.join(' · ');

            return (
              <div
                key={sec.key}
                className={`p-3.5 rounded-xl border transition-all flex flex-col justify-between gap-3 ${
                  anyVisible
                    ? 'bg-white border-slate-200/90 shadow-3xs'
                    : 'bg-slate-100/70 border-slate-200/60 opacity-75'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-bold text-xs text-slate-800">{sec.label}</span>
                      <span className={`text-[9px] font-extrabold uppercase px-1.5 py-0.5 rounded ${
                        anyVisible ? styles.badge : 'bg-slate-200 text-slate-500'
                      }`}>
                        {summaryLabel}
                      </span>
                    </div>
                    <p className="text-[10px] text-slate-500 mt-1 leading-normal">{sec.desc}</p>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-1.5 pt-2 border-t border-slate-100">
                  {VIEWPORT_CONTROLS.map((vp) => {
                    const VpIcon = vp.icon;
                    const isOn = vis[vp.key];
                    return (
                      <button
                        key={vp.key}
                        type="button"
                        aria-pressed={isOn}
                        onClick={() => onToggleSectionViewport(sec.key as HomeSectionKey, vp.key, !isOn)}
                        title={`${isOn ? 'Hide' : 'Show'} "${sec.label}" on ${vp.label}`}
                        className={`min-h-[34px] px-2 py-1.5 rounded-lg border text-[11px] font-bold transition cursor-pointer flex items-center justify-center gap-1.5 ${
                          isOn
                            ? 'bg-emerald-600 text-white border-emerald-600 shadow-2xs hover:bg-emerald-700'
                            : 'bg-slate-100 text-slate-500 border-slate-200 hover:bg-slate-200'
                        }`}
                      >
                        <VpIcon className="w-3.5 h-3.5 shrink-0" />
                        <span>{vp.shortLabel}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          }

          const enabled = isSectionEnabled(page, sec.key);
          return (
            <div
              key={sec.key}
              className={`p-3.5 rounded-xl border transition-all flex items-start justify-between gap-3 ${
                enabled
                  ? 'bg-white border-slate-200/90 shadow-3xs'
                  : 'bg-slate-100/60 border-slate-200/50 opacity-60'
              }`}
            >
              <div className="flex-1 min-w-0 pr-2">
                <div className="flex items-center gap-1.5">
                  <span className="font-bold text-xs text-slate-800">{sec.label}</span>
                  <span className={`text-[9px] font-extrabold uppercase px-1.5 py-0.2 rounded ${
                    enabled ? styles.badge : 'bg-slate-200 text-slate-500'
                  }`}>
                    {enabled ? 'Visible' : 'Hidden'}
                  </span>
                </div>
                <p className="text-[10px] text-slate-500 mt-1 leading-normal">{sec.desc}</p>
              </div>

              <button
                type="button"
                onClick={() => onToggleSection(page, sec.key, !enabled)}
                className={`p-1.5 rounded-xl transition cursor-pointer shrink-0 ${
                  enabled
                    ? styles.btnActive
                    : 'bg-slate-200 text-slate-500 hover:bg-slate-300'
                }`}
                title={enabled ? 'Click to hide section' : 'Click to show section'}
              >
                {enabled ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
};
