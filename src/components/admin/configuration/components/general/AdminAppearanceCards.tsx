import React from 'react';
import { Sparkles } from 'lucide-react';
import { StoreDatabase } from '../../../../../types';
import { ConfigService } from '../../../../../services/configService';
import { AdminLanguageAndCameraCards } from './AdminLanguageAndCameraCards';
import { StorefrontEngagementCards } from './StorefrontEngagementCards';

interface AdminAppearanceCardsProps {
  db: StoreDatabase;
  onSaveDb: (newDb: StoreDatabase) => void;
  triggerStatus: (text: string, type: 'success' | 'error') => void;
  activeLanguage: 'en' | 'si' | 'ta';
  onChangeLanguage?: (lang: 'en' | 'si' | 'ta') => void;
}

export const AdminAppearanceCards: React.FC<AdminAppearanceCardsProps> = ({
  db,
  onSaveDb,
  triggerStatus,
  activeLanguage,
  onChangeLanguage
}) => {
  return (
    <>
      <div className="bg-white rounded-2xl shadow-xs border border-slate-200/85 p-6 space-y-4 text-left font-sans">
        <div>
          <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <Sparkles className="w-4.5 h-4.5 text-indigo-600" />
            Admin Dashboard Color Theme Preset
          </h4>
          <p className="text-xs text-slate-500">
            Customize the visual accent theme and color palette of your administrative workspace.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 md:grid-cols-6 gap-3 pt-2">
          {[
            { id: 'emerald', name: 'Emerald', bg: 'bg-emerald-600', ring: 'ring-emerald-500', activeBg: 'bg-emerald-50 border-emerald-500 text-emerald-950' },
            { id: 'indigo', name: 'Indigo', bg: 'bg-indigo-600', ring: 'ring-indigo-500', activeBg: 'bg-indigo-50 border-indigo-500 text-indigo-950' },
            { id: 'amber', name: 'Amber', bg: 'bg-amber-500', ring: 'ring-amber-500', activeBg: 'bg-amber-50 border-amber-500 text-amber-950' },
            { id: 'slate', name: 'Slate', bg: 'bg-slate-700', ring: 'ring-slate-500', activeBg: 'bg-slate-100 border-slate-600 text-slate-950' },
            { id: 'rose', name: 'Rose', bg: 'bg-rose-600', ring: 'ring-rose-500', activeBg: 'bg-rose-50 border-rose-500 text-rose-950' },
            { id: 'ocean', name: 'Ocean', bg: 'bg-sky-600', ring: 'ring-sky-500', activeBg: 'bg-sky-50 border-sky-500 text-sky-950' }
          ].map((theme) => {
            const isCurrent = (db.config.adminThemeColor || 'emerald') === theme.id;
            return (
              <button
                key={theme.id}
                type="button"
                onClick={() => {
                  const updatedConfig = { ...db.config, adminThemeColor: theme.id as any };
                  ConfigService.saveStoreConfig(updatedConfig).catch(e => {
                    console.warn('[ConfigService] Fallback theme save:', e.message);
                  });
                  onSaveDb({ ...db, config: updatedConfig });
                  triggerStatus(`Admin Dashboard theme updated to: ${theme.name}!`, 'success');
                }}
                className={`p-3.5 rounded-2xl border text-center transition flex flex-col items-center gap-2 cursor-pointer ${
                  isCurrent ? `${theme.activeBg} font-black shadow-3xs ring-2 ${theme.ring}` : 'bg-slate-50/70 border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                <span className={`w-6 h-6 rounded-full ${theme.bg} shadow-xs border border-white/50`} />
                <span className="text-xs font-bold">{theme.name}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-xs border border-slate-200/85 p-6 space-y-4 text-left font-sans">
        <div className="flex items-center justify-between">
          <div>
            <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Sparkles className="w-4.5 h-4.5 text-emerald-600" />
              Maximum Desktop Content Width
            </h4>
            <p className="text-xs text-slate-500 mt-0.5">
              Configure the maximum width for the public storefront viewport on desktop monitors. Standard containers are full-width with responsive gutters by default.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-5 gap-3 pt-1">
          {[
            { id: 'full', label: 'Full Width (100%)', desc: 'Fluid width with responsive gutters' },
            { id: '1920px', label: 'Ultra-Wide (1920px)', desc: 'Constrained at 1920px max' },
            { id: '1600px', label: 'Large (1600px)', desc: 'Balanced wide displays' },
            { id: '1440px', label: 'Standard Desktop (1440px)', desc: 'Standard widescreen constraint' },
            { id: '1280px', label: 'Compact Desktop (1280px)', desc: 'Classic 7XL container' }
          ].map((w) => {
            const isSelected = (db.config.maxDesktopContentWidth || 'full') === w.id;
            return (
              <button
                key={w.id}
                type="button"
                onClick={() => {
                  const updatedConfig = { ...db.config, maxDesktopContentWidth: w.id };
                  ConfigService.saveStoreConfig(updatedConfig).catch(e => {
                    console.warn('[ConfigService] Max width save fallback:', e.message);
                  });
                  onSaveDb({ ...db, config: updatedConfig });
                  triggerStatus(`Desktop content width set to: ${w.label}`, 'success');
                }}
                className={`p-3 rounded-xl border text-left transition cursor-pointer ${
                  isSelected
                    ? 'bg-emerald-50 border-emerald-600 text-emerald-950 font-bold ring-2 ring-emerald-500/20'
                    : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                <div className="text-xs font-bold">{w.label}</div>
                <div className="text-[10px] text-slate-500 mt-0.5">{w.desc}</div>
              </button>
            );
          })}
        </div>
      </div>

      <AdminLanguageAndCameraCards
        db={db}
        onSaveDb={onSaveDb}
        triggerStatus={triggerStatus}
        activeLanguage={activeLanguage}
        onChangeLanguage={onChangeLanguage}
      />

      <StorefrontEngagementCards
        db={db}
        onSaveDb={onSaveDb}
        triggerStatus={triggerStatus}
        activeLanguage={activeLanguage}
      />
    </>
  );
};
