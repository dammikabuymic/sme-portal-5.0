import React from 'react';
import { Globe, Sparkles, Camera } from 'lucide-react';
import { StoreDatabase } from '../../../../../types';
import { ConfigService } from '../../../../../services/configService';

interface AdminLanguageAndCameraCardsProps {
  db: StoreDatabase;
  onSaveDb: (newDb: StoreDatabase) => void;
  triggerStatus: (text: string, type: 'success' | 'error') => void;
  activeLanguage: 'en' | 'si' | 'ta';
  onChangeLanguage?: (lang: 'en' | 'si' | 'ta') => void;
}

export const AdminLanguageAndCameraCards: React.FC<AdminLanguageAndCameraCardsProps> = ({
  db,
  onSaveDb,
  triggerStatus,
  activeLanguage,
  onChangeLanguage
}) => (
  <>
    <div className="bg-white rounded-2xl shadow-xs border border-slate-200/85 p-6 space-y-6 text-left font-sans">
      <div>
        <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
          <Globe className="w-4.5 h-4.5 text-emerald-700" />
          Dashboard Default Language &amp; Translation Engine
        </h4>
        <p className="text-xs text-slate-500">
          Choose the default system language for administrative pages and set up the translation service.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
        <div className="space-y-3">
          <label className="block text-xs font-bold text-slate-700 uppercase">System Dashboard Language</label>
          <p className="text-[11px] text-slate-400 leading-normal">
            This controls the active text localization for the entire administrative interface and lists.
          </p>
          <div className="flex gap-2.5">
            {[
              { code: 'en', label: 'English (EN)' },
              { code: 'si', label: 'සිංහල (Sinhala)' },
              { code: 'ta', label: 'தமிழ் (Tamil)' }
            ].map((opt) => {
              const isSelected = activeLanguage === opt.code;
              return (
                <button
                  key={opt.code}
                  type="button"
                  onClick={() => {
                    if (onChangeLanguage) onChangeLanguage(opt.code as any);
                    onSaveDb({
                      ...db,
                      config: { ...db.config, adminDefaultLanguage: opt.code as any }
                    });
                    triggerStatus(`Default admin dashboard language successfully updated to: ${opt.label}!`, 'success');
                  }}
                  className={`flex-1 px-3 py-2 text-xs font-bold border rounded-xl transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-emerald-50 border-emerald-600 text-emerald-950 shadow-3xs ring-1 ring-emerald-600'
                      : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-3">
          <label className="block text-xs font-bold text-slate-700 uppercase">Translation Engine Mode</label>
          <p className="text-[11px] text-slate-400 leading-normal">
            When Gemini AI is enabled, the backend utilizes the <span className="font-mono bg-slate-100 px-1 py-0.5 rounded text-slate-950">gemini-3.5-flash</span> model to dynamically translate storefront elements in real-time.
          </p>
          <div className="flex gap-2.5">
            {[
              { id: 'static', label: 'Static Dictionary Fallback', desc: 'Uses pre-seeded local keys' },
              { id: 'gemini', label: 'Gemini AI Live Engine', desc: 'Real-time server-side translation' }
            ].map((engine) => {
              const isSelected = (db.config.translationEngine || 'static') === engine.id;
              return (
                <button
                  key={engine.id}
                  type="button"
                  onClick={() => {
                    onSaveDb({
                      ...db,
                      config: { ...db.config, translationEngine: engine.id as any }
                    });
                    triggerStatus(`Translation Engine set to: ${engine.label}!`, 'success');
                  }}
                  className={`flex-1 p-2.5 border rounded-xl flex flex-col text-left transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-emerald-50 border-emerald-600 text-emerald-950 shadow-3xs ring-1 ring-emerald-600'
                      : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <span className="text-xs font-bold flex items-center gap-1">
                    {engine.id === 'gemini' && <Sparkles className="w-3.5 h-3.5 text-emerald-700 animate-pulse" />}
                    {engine.label}
                  </span>
                  <span className="text-[9px] text-slate-400 mt-0.5">{engine.desc}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>

    <div className="bg-white rounded-2xl shadow-xs border border-slate-200/85 p-6 space-y-4 text-left font-sans">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <Camera className="w-4.5 h-4.5 text-emerald-700" />
            Admin Camera Access (Products &amp; Store Media)
          </h4>
          <p className="text-xs text-slate-500 max-w-2xl leading-relaxed">
            Disabled by default so visitors and staff never receive automatic browser camera popups. Enable this only when an authenticated administrator wants to capture product photos or store content images directly from a device camera.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <span className={`text-xs font-bold ${db.config.enableAdminCamera === true ? 'text-emerald-700' : 'text-slate-500'}`}>
            {db.config.enableAdminCamera === true ? 'Enabled' : 'Disabled'}
          </span>
          <button
            type="button"
            role="switch"
            aria-checked={db.config.enableAdminCamera === true}
            aria-label="Toggle Admin Camera Access"
            onClick={() => {
              const nextEnabled = !(db.config.enableAdminCamera === true);
              const updatedConfig = { ...db.config, enableAdminCamera: nextEnabled };
              ConfigService.saveStoreConfig(updatedConfig).catch(e => {
                console.warn('[ConfigService] Admin camera setting fallback:', e.message);
              });
              onSaveDb({ ...db, config: updatedConfig });
              triggerStatus(
                nextEnabled ? 'Admin Camera Access enabled for product and media capture.' : 'Admin Camera Access disabled.',
                'success'
              );
            }}
            className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:ring-offset-2 ${
              db.config.enableAdminCamera === true ? 'bg-emerald-600' : 'bg-slate-300'
            }`}
          >
            <span
              className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out ${
                db.config.enableAdminCamera === true ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>
      </div>
    </div>
  </>
);
