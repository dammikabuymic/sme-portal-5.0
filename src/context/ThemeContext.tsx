import React, { createContext, useCallback, useContext, useLayoutEffect, useState } from 'react';
import { ColorPalette, TEMPLATE_DEFAULT_PALETTES } from '../utils/theme/templatePalettes';
import { DEFAULT_TEMPLATE_ID, registerRuntimeSiteTemplates, resolveCanonicalTemplateId, resolveTemplateRenderArchetype } from '../utils/templateHelper';

export interface ThemeSettings {
  activeMode: 'light' | 'dark';
  activeTemplate: string;
  lightPalette: ColorPalette;
  darkPalette: ColorPalette;
  allTemplatePalettes?: Record<string, { light: ColorPalette; dark: ColorPalette }>;
}

interface ThemeContextType {
  settings: ThemeSettings;
  isThemeReady: boolean;
  updatePalette: (mode: 'light' | 'dark', palette: Partial<ColorPalette>) => void;
  setMode: (mode: 'light' | 'dark') => void;
  toggleMode: () => void;
  setActiveTemplate: (templateId: string) => void;
  syncFromDb: (db: any) => void;
  applyResolvedTemplate: (templateId: string, mode?: 'light' | 'dark') => void;
  saveTheme: () => Promise<void>;
  resetToTemplateDefaults: () => void;
  isSaving: boolean;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

function buildPalettesFromDb(db?: any): Record<string, { light: ColorPalette; dark: ColorPalette }> {
  const tmplPalettes: Record<string, { light: ColorPalette; dark: ColorPalette }> = {};
  const extraKeys = new Set<string>();
  if (Array.isArray(db?.siteTemplates)) {
    for (const t of db.siteTemplates) {
      if (t?.template_id) extraKeys.add(String(t.template_id).trim().toLowerCase());
    }
  }
  if (db?.config?.templateSettings && typeof db.config.templateSettings === 'object') {
    for (const k of Object.keys(db.config.templateSettings)) {
      if (k) extraKeys.add(String(k).trim().toLowerCase());
    }
  }

  const allKeys = Array.from(new Set([...Object.keys(TEMPLATE_DEFAULT_PALETTES), ...extraKeys]));
  for (const key of allKeys) {
    const archetype = resolveTemplateRenderArchetype(key, db?.siteTemplates);
    const pair = TEMPLATE_DEFAULT_PALETTES[key] || TEMPLATE_DEFAULT_PALETTES[archetype] || TEMPLATE_DEFAULT_PALETTES[DEFAULT_TEMPLATE_ID];
    const savedTmpl = db?.config?.templateSettings?.[key];
    tmplPalettes[key] = {
      light: savedTmpl?.lightPalette
        ? { ...pair.light, ...savedTmpl.lightPalette }
        : savedTmpl?.primaryColor
          ? {
              ...pair.light,
              primary: savedTmpl.primaryColor,
              secondary: savedTmpl.secondaryColor || pair.light.secondary
            }
          : { ...pair.light },
      dark: savedTmpl?.darkPalette ? { ...pair.dark, ...savedTmpl.darkPalette } : { ...pair.dark }
    };
  }
  return tmplPalettes;
}

function buildSettingsFromDb(db?: any): ThemeSettings {
  if (Array.isArray(db?.siteTemplates)) {
    registerRuntimeSiteTemplates(db.siteTemplates);
  }
  const isConfigured = Boolean(db?.config?.templateConfigured);
  const rawTemplate = isConfigured
    ? (db?.config?.layoutTemplate || db?.config?.activeThemeLayout || DEFAULT_TEMPLATE_ID)
    : DEFAULT_TEMPLATE_ID;
  const activeTemplate = resolveCanonicalTemplateId(rawTemplate, db?.siteTemplates);
  const activeMode = (db?.config?.themeMode === 'dark' ? 'dark' : 'light') as 'light' | 'dark';
  const tmplPalettes = buildPalettesFromDb(db);
  const archetype = resolveTemplateRenderArchetype(activeTemplate, db?.siteTemplates);
  const currentPair = tmplPalettes[activeTemplate] || TEMPLATE_DEFAULT_PALETTES[archetype] || TEMPLATE_DEFAULT_PALETTES[DEFAULT_TEMPLATE_ID];

  return {
    activeMode,
    activeTemplate,
    lightPalette: currentPair.light,
    darkPalette: currentPair.dark,
    allTemplatePalettes: tmplPalettes
  };
}

export const ThemeProvider: React.FC<{ children: React.ReactNode; initialDb?: any }> = ({
  children,
  initialDb
}) => {
  const [settings, setSettings] = useState<ThemeSettings>(() => buildSettingsFromDb(initialDb));
  const [isThemeReady, setIsThemeReady] = useState<boolean>(() => Boolean(initialDb?.config));
  const [isSaving, setIsSaving] = useState(false);

  // Apply CSS variables and theme mode synchronously before browser paint, ONLY after configuration is resolved
  useLayoutEffect(() => {
    if (!isThemeReady) return;
    const root = document.documentElement;
    const activePalette = settings.activeMode === 'dark' ? settings.darkPalette : settings.lightPalette;

    if (activePalette) {
      root.style.setProperty('--color-primary', activePalette.primary);
      root.style.setProperty('--color-primary-hover', activePalette.primaryHover);
      root.style.setProperty('--color-secondary', activePalette.secondary);
      root.style.setProperty('--color-bg-main', activePalette.bgMain);
      root.style.setProperty('--color-surface', activePalette.surface);
      root.style.setProperty('--color-text-main', activePalette.textMain);
      root.style.setProperty('--color-text-muted', activePalette.textMuted);
      root.style.setProperty('--color-border', activePalette.border);
    }

    if (settings.activeMode === 'dark') {
      root.classList.add('dark');
      root.classList.add('dark-theme');
      root.setAttribute('data-theme', 'dark');
      root.style.colorScheme = 'dark';
    } else {
      root.classList.remove('dark');
      root.classList.remove('dark-theme');
      root.setAttribute('data-theme', 'light');
      root.style.colorScheme = 'light';
    }

    try {
      localStorage.setItem('ceylon_organics_theme_mode', settings.activeMode);
      localStorage.setItem('tenant_active_template', settings.activeTemplate);
    } catch {}
  }, [isThemeReady, settings.activeMode, settings.activeTemplate, settings.lightPalette, settings.darkPalette]);

  const syncFromDb = useCallback((db: any) => {
    if (!db?.config) return;
    setSettings(prev => {
      const next = buildSettingsFromDb(db);
      if (
        prev.activeMode === next.activeMode &&
        prev.activeTemplate === next.activeTemplate &&
        JSON.stringify(prev.lightPalette) === JSON.stringify(next.lightPalette) &&
        JSON.stringify(prev.darkPalette) === JSON.stringify(next.darkPalette) &&
        JSON.stringify(prev.allTemplatePalettes) === JSON.stringify(next.allTemplatePalettes)
      ) {
        return prev;
      }
      return next;
    });
    setIsThemeReady(prev => (prev ? prev : true));
  }, []);

  const applyResolvedTemplate = useCallback((templateId: string, mode?: 'light' | 'dark') => {
    const canonicalId = resolveCanonicalTemplateId(templateId);
    const archetype = resolveTemplateRenderArchetype(canonicalId);
    setSettings(prev => {
      const pair = prev.allTemplatePalettes?.[canonicalId] || TEMPLATE_DEFAULT_PALETTES[canonicalId] || TEMPLATE_DEFAULT_PALETTES[archetype] || TEMPLATE_DEFAULT_PALETTES.emerald;
      const nextMode = mode === 'dark' || mode === 'light' ? mode : prev.activeMode;
      if (
        prev.activeTemplate === canonicalId &&
        prev.activeMode === nextMode &&
        prev.lightPalette === pair.light &&
        prev.darkPalette === pair.dark
      ) {
        return prev;
      }
      return {
        ...prev,
        activeMode: nextMode,
        activeTemplate: canonicalId,
        lightPalette: pair.light,
        darkPalette: pair.dark
      };
    });
    setIsThemeReady(prev => (prev ? prev : true));
  }, []);

  const updatePalette = useCallback((mode: 'light' | 'dark', paletteUpdate: Partial<ColorPalette>) => {
    setIsThemeReady(true);
    setSettings(prev => {
      const modeKey = mode === 'light' ? 'lightPalette' : 'darkPalette';
      const updatedPalette = { ...prev[modeKey], ...paletteUpdate };
      const nextAll = {
        ...prev.allTemplatePalettes,
        [prev.activeTemplate]: {
          ...(prev.allTemplatePalettes?.[prev.activeTemplate] || { light: prev.lightPalette, dark: prev.darkPalette }),
          [mode]: updatedPalette
        }
      };

      return {
        ...prev,
        [modeKey]: updatedPalette,
        allTemplatePalettes: nextAll
      };
    });
  }, []);

  const setMode = useCallback((mode: 'light' | 'dark') => {
    setIsThemeReady(true);
    setSettings(prev => ({ ...prev, activeMode: mode }));
  }, []);

  const toggleMode = useCallback(() => {
    setIsThemeReady(true);
    setSettings(prev => ({
      ...prev,
      activeMode: prev.activeMode === 'light' ? 'dark' : 'light'
    }));
  }, []);

  const setActiveTemplate = useCallback((templateId: string) => {
    setIsThemeReady(true);
    const canonicalId = resolveCanonicalTemplateId(templateId);
    const archetype = resolveTemplateRenderArchetype(canonicalId);
    setSettings(prev => {
      const pair = prev.allTemplatePalettes?.[canonicalId] || TEMPLATE_DEFAULT_PALETTES[canonicalId] || TEMPLATE_DEFAULT_PALETTES[archetype] || TEMPLATE_DEFAULT_PALETTES.emerald;
      return {
        ...prev,
        activeTemplate: canonicalId,
        lightPalette: pair.light,
        darkPalette: pair.dark
      };
    });
  }, []);

  const resetToTemplateDefaults = useCallback(() => {
    setIsThemeReady(true);
    setSettings(prev => {
      const archetype = resolveTemplateRenderArchetype(prev.activeTemplate);
      const defaultPair = TEMPLATE_DEFAULT_PALETTES[prev.activeTemplate] || TEMPLATE_DEFAULT_PALETTES[archetype] || TEMPLATE_DEFAULT_PALETTES.emerald;
      const nextAll = {
        ...prev.allTemplatePalettes,
        [prev.activeTemplate]: { light: { ...defaultPair.light }, dark: { ...defaultPair.dark } }
      };
      return {
        ...prev,
        lightPalette: { ...defaultPair.light },
        darkPalette: { ...defaultPair.dark },
        allTemplatePalettes: nextAll
      };
    });
  }, []);

  const saveTheme = useCallback(async () => {
    setIsSaving(true);
    try {
      const token = sessionStorage.getItem('csrlmpToken') || '';
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const payload = {
        layoutTemplate: settings.activeTemplate,
        templateConfigured: true,
        themeMode: settings.activeMode,
        primaryColor: settings.lightPalette.primary,
        secondaryColor: settings.lightPalette.secondary,
        settings: {
          themeMode: settings.activeMode,
          lightPalette: settings.lightPalette,
          darkPalette: settings.darkPalette,
          primaryColor: settings.lightPalette.primary,
          secondaryColor: settings.lightPalette.secondary
        },
        lightPalette: settings.lightPalette,
        darkPalette: settings.darkPalette,
        allTemplatePalettes: settings.allTemplatePalettes
      };

      const res = await fetch('/api/config/theme', {
        method: 'POST',
        headers,
        credentials: 'include',
        body: JSON.stringify(payload)
      });

      if (!res.ok) {
        const errJson = await res.json().catch(() => ({}));
        throw new Error(errJson.message || errJson.error || `HTTP ${res.status}`);
      }

      await fetch('/api/templates/active', {
        method: 'POST',
        headers,
        credentials: 'include',
        body: JSON.stringify({
          templateId: settings.activeTemplate,
          themeMode: settings.activeMode,
          settings: payload.settings
        })
      }).catch(() => {});

      try {
        localStorage.setItem('tenant_theme_settings', JSON.stringify(settings));
      } catch {}
    } catch (err: any) {
      console.error('[ThemeContext] Theme persistence failed:', err);
      throw err;
    } finally {
      setIsSaving(false);
    }
  }, [settings]);

  return (
    <ThemeContext.Provider
      value={{
        settings,
        isThemeReady,
        updatePalette,
        setMode,
        toggleMode,
        setActiveTemplate,
        syncFromDb,
        applyResolvedTemplate,
        saveTheme,
        resetToTemplateDefaults,
        isSaving
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};
