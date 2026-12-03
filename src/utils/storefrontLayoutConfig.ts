import {
  Config,
  DesktopGridCols,
  HomeSectionKey,
  MobileGridCols,
  ProductGridColumnsConfig,
  ProductGridViewportColumns,
  TabletGridCols,
  ViewportKey
} from '../types';

export interface HomeSectionViewportVisibility {
  mobile: boolean;
  tablet: boolean;
  desktop: boolean;
}

export const HOME_SECTION_KEYS: readonly HomeSectionKey[] = [
  'hero',
  'trustPillars',
  'categories',
  'shoppingHub',
  'promoBanner',
  'latestProducts',
  'brandStory',
  'glossary',
  'testimonials',
  'newsletter',
  'recentOrdersPopup'
];

export const DEFAULT_HOME_VIEWPORTS: Record<ViewportKey, Record<HomeSectionKey, boolean>> = {
  mobile: {
    hero: true,
    trustPillars: true,
    categories: true,
    shoppingHub: true,
    promoBanner: true,
    latestProducts: true,
    brandStory: false,
    glossary: false,
    testimonials: true,
    newsletter: true,
    recentOrdersPopup: false
  },
  tablet: {
    hero: true,
    trustPillars: true,
    categories: true,
    shoppingHub: true,
    promoBanner: true,
    latestProducts: true,
    brandStory: true,
    glossary: true,
    testimonials: true,
    newsletter: true,
    recentOrdersPopup: true
  },
  desktop: {
    hero: true,
    trustPillars: true,
    categories: true,
    shoppingHub: true,
    promoBanner: true,
    latestProducts: true,
    brandStory: true,
    glossary: true,
    testimonials: true,
    newsletter: true,
    recentOrdersPopup: true
  }
};

export const DEFAULT_PRODUCT_GRID_COLUMNS: Required<{
  home: Required<ProductGridViewportColumns>;
  shop: Required<ProductGridViewportColumns>;
}> = {
  home: {
    mobile: 1,
    tablet: 'auto',
    desktop: 'auto'
  },
  shop: {
    mobile: 1,
    tablet: 'auto',
    desktop: 'auto'
  }
};

const VISIBILITY_BLOCK_MAP: Record<string, string> = {
  '111': 'block',
  '110': 'block lg:hidden',
  '101': 'block md:hidden lg:block',
  '100': 'block md:hidden',
  '011': 'hidden md:block',
  '010': 'hidden md:block lg:hidden',
  '001': 'hidden lg:block',
  '000': 'hidden'
};

const VISIBILITY_FLEX_MAP: Record<string, string> = {
  '111': 'flex',
  '110': 'flex lg:hidden',
  '101': 'flex md:hidden lg:flex',
  '100': 'flex md:hidden',
  '011': 'hidden md:flex',
  '010': 'hidden md:flex lg:hidden',
  '001': 'hidden lg:flex',
  '000': 'hidden'
};

const VISIBILITY_GRID_MAP: Record<string, string> = {
  '111': 'grid',
  '110': 'grid lg:hidden',
  '101': 'grid md:hidden lg:grid',
  '100': 'grid md:hidden',
  '011': 'hidden md:grid',
  '010': 'hidden md:grid lg:hidden',
  '001': 'hidden lg:grid',
  '000': 'hidden'
};

export function isHomeSectionVisibleOnViewport(
  config: Partial<Config> | undefined | null,
  key: HomeSectionKey,
  viewport: ViewportKey
): boolean {
  if (config?.pageSections?.home?.[key] === false) return false;
  if (key === 'promoBanner' && config?.homePromoBannerEnabled === false) return false;
  if (key === 'latestProducts' && config?.latestProductsEnabled === false) return false;
  if (key === 'testimonials' && config?.testimonialsEnabled === false) return false;
  if (key === 'recentOrdersPopup' && config?.enableRecentOrdersPopup === false) return false;

  const vpVal = config?.pageSections?.homeViewports?.[viewport]?.[key];
  if (typeof vpVal === 'boolean') return vpVal;

  return DEFAULT_HOME_VIEWPORTS[viewport][key];
}

export function getHomeSectionVisibility(
  config: Partial<Config> | undefined | null,
  key: HomeSectionKey
): HomeSectionViewportVisibility {
  return {
    mobile: isHomeSectionVisibleOnViewport(config, key, 'mobile'),
    tablet: isHomeSectionVisibleOnViewport(config, key, 'tablet'),
    desktop: isHomeSectionVisibleOnViewport(config, key, 'desktop')
  };
}

export function isHomeSectionVisibleAnywhere(
  config: Partial<Config> | undefined | null,
  key: HomeSectionKey
): boolean {
  const vis = getHomeSectionVisibility(config, key);
  return vis.mobile || vis.tablet || vis.desktop;
}

export function getVisibilityClassForFlags(
  vis: HomeSectionViewportVisibility,
  displayMode: 'block' | 'flex' | 'grid' = 'block'
): string {
  const bitKey = `${vis.mobile ? 1 : 0}${vis.tablet ? 1 : 0}${vis.desktop ? 1 : 0}`;
  if (displayMode === 'flex') return VISIBILITY_FLEX_MAP[bitKey] || 'hidden';
  if (displayMode === 'grid') return VISIBILITY_GRID_MAP[bitKey] || 'hidden';
  return VISIBILITY_BLOCK_MAP[bitKey] || 'hidden';
}

export function getHomeSectionVisibilityClass(
  config: Partial<Config> | undefined | null,
  key: HomeSectionKey,
  displayMode: 'block' | 'flex' | 'grid' = 'block'
): string {
  return getVisibilityClassForFlags(getHomeSectionVisibility(config, key), displayMode);
}

const MOBILE_COLS_MAP: Record<MobileGridCols, string> = {
  1: 'grid-cols-1',
  2: 'grid-cols-2'
};

const TABLET_COLS_MAP: Record<1 | 2 | 3, string> = {
  1: 'md:grid-cols-1',
  2: 'md:grid-cols-2',
  3: 'md:grid-cols-3'
};

const DESKTOP_COLS_MAP: Record<1 | 2 | 3 | 4, string> = {
  1: 'lg:grid-cols-1',
  2: 'lg:grid-cols-2',
  3: 'lg:grid-cols-3',
  4: 'lg:grid-cols-4'
};

export function resolveProductGridColumns(
  config: Partial<Config> | undefined | null,
  scope: 'home' | 'shop'
): Required<ProductGridViewportColumns> {
  const stored: ProductGridViewportColumns | undefined = config?.pageSections?.productGridColumns?.[scope];
  const defaults = DEFAULT_PRODUCT_GRID_COLUMNS[scope];

  const mobile: MobileGridCols = stored?.mobile === 2 ? 2 : defaults.mobile;
  const tablet: TabletGridCols =
    stored?.tablet === 1 || stored?.tablet === 2 || stored?.tablet === 3 || stored?.tablet === 'auto'
      ? stored.tablet
      : defaults.tablet;
  const desktop: DesktopGridCols =
    stored?.desktop === 1 ||
    stored?.desktop === 2 ||
    stored?.desktop === 3 ||
    stored?.desktop === 4 ||
    stored?.desktop === 'auto'
      ? stored.desktop
      : defaults.desktop;

  return { mobile, tablet, desktop };
}

export function isMobileTwoColumnGrid(
  config: Partial<Config> | undefined | null,
  scope: 'home' | 'shop',
  itemCount = 2
): boolean {
  const cols = resolveProductGridColumns(config, scope);
  return cols.mobile === 2 && itemCount >= 2;
}

export function getConfiguredProductGridClass(
  config: Partial<Config> | undefined | null,
  scope: 'home' | 'shop',
  itemCount: number,
  options?: {
    defaultMaxTablet?: 2 | 3;
    defaultMaxDesktop?: 3 | 4;
  }
): string {
  const safeCount = Math.max(1, itemCount || 1);
  const cols = resolveProductGridColumns(config, scope);
  const maxTabletAuto: 2 | 3 = options?.defaultMaxTablet ?? (scope === 'shop' ? 3 : 2);
  const maxDesktopAuto: 3 | 4 = options?.defaultMaxDesktop ?? (scope === 'shop' ? 3 : 4);

  const mobileCols: MobileGridCols = cols.mobile === 2 && safeCount >= 2 ? 2 : 1;

  let tabletCols: 1 | 2 | 3;
  if (cols.tablet === 'auto') {
    tabletCols = Math.min(safeCount, maxTabletAuto) as 1 | 2 | 3;
  } else {
    tabletCols = cols.tablet;
  }

  let desktopCols: 1 | 2 | 3 | 4;
  if (cols.desktop === 'auto') {
    desktopCols = Math.min(safeCount, maxDesktopAuto) as 1 | 2 | 3 | 4;
  } else {
    desktopCols = cols.desktop;
  }

  return `${MOBILE_COLS_MAP[mobileCols]} ${TABLET_COLS_MAP[tabletCols]} ${DESKTOP_COLS_MAP[desktopCols]}`;
}

export function normalizeProductGridColumnsConfig(
  raw?: ProductGridColumnsConfig
): Required<{
  home: Required<ProductGridViewportColumns>;
  shop: Required<ProductGridViewportColumns>;
}> {
  return {
    home: {
      mobile: raw?.home?.mobile === 2 ? 2 : 1,
      tablet:
        raw?.home?.tablet === 1 || raw?.home?.tablet === 2 || raw?.home?.tablet === 3
          ? raw.home.tablet
          : 'auto',
      desktop:
        raw?.home?.desktop === 1 ||
        raw?.home?.desktop === 2 ||
        raw?.home?.desktop === 3 ||
        raw?.home?.desktop === 4
          ? raw.home.desktop
          : 'auto'
    },
    shop: {
      mobile: raw?.shop?.mobile === 2 ? 2 : 1,
      tablet:
        raw?.shop?.tablet === 1 || raw?.shop?.tablet === 2 || raw?.shop?.tablet === 3
          ? raw.shop.tablet
          : 'auto',
      desktop:
        raw?.shop?.desktop === 1 ||
        raw?.shop?.desktop === 2 ||
        raw?.shop?.desktop === 3 ||
        raw?.shop?.desktop === 4
          ? raw.shop.desktop
          : 'auto'
    }
  };
}
