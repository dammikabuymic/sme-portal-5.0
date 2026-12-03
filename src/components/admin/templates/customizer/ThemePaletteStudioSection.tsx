import React from 'react';
import { Loader2, Sun, Moon, Copy, Check } from 'lucide-react';
import { ColorPalette } from '../../../../utils/theme/templatePalettes';

const TOKEN_LABELS: Record<keyof ColorPalette, { label: string; desc: string }> = {
  primary: { label: 'Primary Brand Accent', desc: 'Main brand color for primary CTAs, active tab indicators, and key buttons.' },
  primaryHover: { label: 'Primary Hover / Active', desc: 'Button hover and active interaction state color.' },
  secondary: { label: 'Secondary Accent', desc: 'Badges, secondary buttons, and highlight accents.' },
  bgMain: { label: 'Page Canvas Background', desc: 'Main application body canvas background color.' },
  surface: { label: 'Card & Surface Background', desc: 'Modals, card wrappers, dropdown menus, and table rows.' },
  textMain: { label: 'Primary Typography Color', desc: 'Headings, primary body copy, and table text.' },
  textMuted: { label: 'Muted Sub-Text', desc: 'Captions, subtitles, breadcrumbs, and placeholder text.' },
  border: { label: 'Border & Divider', desc: 'Form borders, card dividers, and table borders.' }
};

interface ThemePaletteStudioSectionProps {
  activeTemplateDisplayName: string;
  selectedMode: 'light' | 'dark';
  isSaving: boolean;
  modeSaving: 'light' | 'dark' | null;
  currentPalette: ColorPalette;
  copiedToken: string | null;
  onModeSwitch: (mode: 'light' | 'dark') => void;
  onTokenChange: (tokenKey: keyof ColorPalette, hexVal: string) => void;
  onCopyHex: (tokenKey: string, hexVal: string) => void;
  t?: (key: string) => string;
}

export const ThemePaletteStudioSection: React.FC<ThemePaletteStudioSectionProps> = ({
  activeTemplateDisplayName,
  selectedMode,
  isSaving,
  modeSaving,
  currentPalette,
  copiedToken,
  onModeSwitch,
  onTokenChange,
  onCopyHex,
  t = (k: string) => k
}) => {
  return (
    <>
      <div className="bg-slate-900 text-white p-5 sm:p-6 rounded-3xl shadow-md space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="text-[10px] font-mono font-extrabold uppercase text-emerald-400 tracking-wider">{t('tpl_palette_config_badge') || 'Template Palette Configuration'}</span>
            <h4 className="text-sm font-black text-white mt-0.5">
              {t('tpl_mode_palette_studio') || '1. Mode Palette Studio'} [{activeTemplateDisplayName}]
            </h4>
            <p className="text-[11px] text-slate-400 mt-0.5">
              {t('tpl_mode_palette_desc') || 'Configure independent token hierarchies for Light Mode and Dark Mode for this template.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-950 rounded-2xl border border-slate-800 self-start sm:self-auto max-w-full">
            <button
              type="button"
              disabled={isSaving}
              onClick={() => onModeSwitch('light')}
              className={`flex items-center gap-2 px-4 py-2 text-xs font-extrabold rounded-xl transition cursor-pointer border-0 disabled:opacity-60 ${
                selectedMode === 'light'
                  ? 'bg-amber-500 text-slate-950 shadow-sm'
                  : 'text-slate-400 hover:text-white hover:bg-slate-900'
              }`}
            >
              {modeSaving === 'light' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sun className="w-3.5 h-3.5" />}
              <span>{t('tpl_light_mode') || 'Light Mode'}</span>
            </button>
            <button
              type="button"
              disabled={isSaving}
              onClick={() => onModeSwitch('dark')}
              className={`flex items-center gap-2 px-4 py-2 text-xs font-extrabold rounded-xl transition cursor-pointer border-0 disabled:opacity-60 ${
                selectedMode === 'dark'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-white hover:bg-slate-900'
              }`}
            >
              {modeSaving === 'dark' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Moon className="w-3.5 h-3.5" />}
              <span>{t('tpl_dark_mode') || 'Dark Mode'}</span>
            </button>
          </div>
        </div>
      </div>

      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
            {t('tpl_tokenized_colors') || '2. Tokenized Palette Colors'} ({selectedMode.toUpperCase()})
          </h4>
          <span className="text-[11px] font-mono text-slate-400">{t('tpl_8_tokens') || '8 Custom CSS Tokens'}</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
          {(Object.keys(TOKEN_LABELS) as Array<keyof ColorPalette>).map(tokenKey => {
            const info = TOKEN_LABELS[tokenKey];
            const val = currentPalette[tokenKey] || '#000000';
            const isCopied = copiedToken === tokenKey;
            return (
              <div key={tokenKey} className="bg-slate-50/90 border border-slate-200/90 rounded-2xl p-4 space-y-3 flex flex-col justify-between transition hover:border-slate-300 shadow-2xs">
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-900">{info.label}</span>
                    <button
                      type="button"
                      onClick={() => onCopyHex(tokenKey, val)}
                      className="text-slate-400 hover:text-slate-700 transition p-1 cursor-pointer"
                      title="Copy Hex Code"
                    >
                      {isCopied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                  <p className="text-[10px] text-slate-500 mt-1 leading-snug">{info.desc}</p>
                </div>
                <div className="flex items-center gap-2 pt-2 border-t border-slate-200/70">
                  <input
                    type="color"
                    value={val}
                    onChange={e => onTokenChange(tokenKey, e.target.value)}
                    className="w-9 h-9 rounded-xl cursor-pointer border border-slate-300 shrink-0 bg-transparent p-0"
                  />
                    <input
                    type="text"
                    value={val}
                    onChange={e => onTokenChange(tokenKey, e.target.value)}
                    className="w-full min-w-0 bg-white border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-mono font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                    placeholder="#HEX"
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </>
  );
};
