import { useEffect } from 'react';

export type ThemeMode = 'light' | 'dark';

/**
 * Normalizes input to either 'light' or 'dark', strictly defaulting to 'light'.
 * Does NOT rely on OS media preferences to override explicit admin setting.
 */
export function normalizeThemeMode(mode: unknown): ThemeMode {
  if (typeof mode === 'string') {
    const clean = mode.trim().toLowerCase();
    if (clean === 'dark') return 'dark';
    if (clean === 'light') return 'light';
  }
  // If undefined / not set yet, check persisted user preference in localStorage
  try {
    if (typeof localStorage !== 'undefined') {
      const saved = localStorage.getItem('ceylon_organics_theme_mode');
      if (saved === 'dark' || saved === 'light') return saved;
    }
  } catch {}
  return 'light';
}

/**
 * Applies the given theme mode ('light' | 'dark') to document root.
 * Safe for server-side execution and build-time rendering.
 */
export function applyDocumentTheme(mode?: unknown): ThemeMode {
  const targetMode = normalizeThemeMode(mode);

  if (typeof document === 'undefined' || !document.documentElement) {
    return targetMode;
  }

  const root = document.documentElement;
  const isDark = targetMode === 'dark';

  if (isDark) {
    if (!root.classList.contains('dark')) {
      root.classList.add('dark');
    }
    root.setAttribute('data-theme', 'dark');
    root.style.colorScheme = 'dark';
  } else {
    if (root.classList.contains('dark')) {
      root.classList.remove('dark');
    }
    root.setAttribute('data-theme', 'light');
    root.style.colorScheme = 'light';
  }

  try {
    localStorage.setItem('ceylon_organics_theme_mode', targetMode);
  } catch {}

  return targetMode;
}

/**
 * Single global theme controller React hook.
 * Reacts immediately to changes in db.config.themeMode, avoids redundant DOM writes,
 * and maintains synchronous state across application lifecycles.
 */
export function useGlobalTheme(themeMode?: unknown): ThemeMode {
  const normalized = normalizeThemeMode(themeMode);

  useEffect(() => {
    applyDocumentTheme(normalized);
  }, [normalized]);

  return normalized;
}

/**
 * Returns container max-width class according to CMS configured maxDesktopContentWidth setting.
 * Defaults to 'full' (fluid 100% width with appropriate responsive gutters).
 */
export function getContentWidthClass(maxWidthSetting?: string): string {
  switch (maxWidthSetting) {
    case '1200px':
      return 'max-w-[1200px] mx-auto';
    case '1280px':
      return 'max-w-7xl mx-auto';
    case '1440px':
      return 'max-w-[1440px] mx-auto';
    case '1600px':
      return 'max-w-[1600px] mx-auto';
    case '1920px':
      return 'max-w-[1920px] mx-auto';
    case 'full':
    default:
      return 'w-full';
  }
}

