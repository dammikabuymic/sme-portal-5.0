import React, { useState } from 'react';
import {
  DesktopGridCols,
  HomeSectionKey,
  MobileGridCols,
  StoreDatabase,
  TabletGridCols,
  ViewportKey
} from '../../../types';
import { ConfigService } from '../../../services/configService';
import {
  CheckCircle2,
  Layers,
  Home,
  ShoppingBag,
  Info,
  Phone,
  Save,
  Sparkles
} from 'lucide-react';
import { PageSectionGroup } from './sections/PageSectionGroup';
import {
  homeSections,
  shopSections,
  aboutSections,
  contactSections
} from './sections/sectionDefinitions';
import { RecentOrdersPopupSourceCard } from './sections/RecentOrdersPopupSourceCard';
import { ProductGridColumnsCard } from './sections/ProductGridColumnsCard';
import {
  buildSanitizedRecentOrderHighlights,
  getRecentOrdersPopupSource,
  RecentOrdersPopupSource
} from '../../../utils/recentOrdersPopupHelper';
import {
  DEFAULT_HOME_VIEWPORTS,
  getHomeSectionVisibility,
  HOME_SECTION_KEYS,
  isHomeSectionVisibleAnywhere,
  normalizeProductGridColumnsConfig
} from '../../../utils/storefrontLayoutConfig';

interface CmsSectionsManagerProps {
  db: StoreDatabase;
  onSaveDb: (newDb: StoreDatabase) => void;
  triggerStatus?: (msg: string, type: 'success' | 'error') => void;
}

export function CmsSectionsManager({ db, onSaveDb, triggerStatus }: CmsSectionsManagerProps) {
  const [activeGroup, setActiveGroup] = useState<'all' | 'home' | 'shop' | 'about' | 'contact'>('all');
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const sectionsConfig = db.config.pageSections || {};

  const isSectionEnabled = (page: 'home' | 'shop' | 'about' | 'contact', key: string): boolean => {
    if (page === 'home') {
      return isHomeSectionVisibleAnywhere(db.config, key as HomeSectionKey);
    }
    const pageObj = sectionsConfig[page] as any;
    if (!pageObj) return true;
    return pageObj[key] !== false;
  };

  const getSectionViewports = (key: HomeSectionKey) => getHomeSectionVisibility(db.config, key);

  const buildSyncedHomeFlags = (homeObj: Record<string, any>): Record<string, boolean> => ({
    homePromoBannerEnabled: homeObj.promoBanner !== false,
    latestProductsEnabled: homeObj.latestProducts !== false,
    testimonialsEnabled: homeObj.testimonials !== false,
    enableRecentOrdersPopup: homeObj.recentOrdersPopup !== false
  });

  const handleToggleHomeViewport = async (key: HomeSectionKey, viewport: ViewportKey, enabled: boolean) => {
    const currentVis = getHomeSectionVisibility(db.config, key);
    const nextVis = {
      ...currentVis,
      [viewport]: enabled
    };
    const anyEnabled = nextVis.mobile || nextVis.tablet || nextVis.desktop;

    const existingHomeViewports = sectionsConfig.homeViewports || {};
    const updatedHomeViewports = {
      mobile: { ...DEFAULT_HOME_VIEWPORTS.mobile, ...(existingHomeViewports.mobile || {}), [key]: nextVis.mobile },
      tablet: { ...DEFAULT_HOME_VIEWPORTS.tablet, ...(existingHomeViewports.tablet || {}), [key]: nextVis.tablet },
      desktop: { ...DEFAULT_HOME_VIEWPORTS.desktop, ...(existingHomeViewports.desktop || {}), [key]: nextVis.desktop }
    };

    const updatedHomeObj = {
      ...(sectionsConfig.home || {}),
      [key]: anyEnabled
    };

    const updatedSections = {
      ...sectionsConfig,
      home: updatedHomeObj,
      homeViewports: updatedHomeViewports
    };

    const syncedFlags = buildSyncedHomeFlags(updatedHomeObj);
    const updatedConfig = {
      ...db.config,
      ...syncedFlags,
      pageSections: updatedSections
    };

    onSaveDb({
      ...db,
      config: updatedConfig
    });

    setIsSaving(true);
    try {
      await ConfigService.savePageSections(updatedSections);
      await ConfigService.saveStoreConfig(syncedFlags);
      setSavedSuccess(true);
      if (triggerStatus) {
        triggerStatus(
          `Section "${key}" ${enabled ? 'enabled' : 'disabled'} for ${viewport} view and saved!`,
          'success'
        );
      }
      setTimeout(() => setSavedSuccess(false), 2000);
    } catch (err: any) {
      setSavedSuccess(false);
      if (triggerStatus) {
        triggerStatus(`Failed to persist section viewport setting: ${err.message}`, 'error');
      }
    } finally {
      setIsSaving(false);
    }
  };

  const handleBulkHomeViewportToggle = async (viewport: ViewportKey, enableAll: boolean) => {
    const existingHomeViewports = sectionsConfig.homeViewports || {};
    const nextViewportMap: Record<string, boolean> = {};
    HOME_SECTION_KEYS.forEach((k) => {
      nextViewportMap[k] = enableAll;
    });

    const updatedHomeViewports = {
      mobile: viewport === 'mobile' ? nextViewportMap : { ...DEFAULT_HOME_VIEWPORTS.mobile, ...(existingHomeViewports.mobile || {}) },
      tablet: viewport === 'tablet' ? nextViewportMap : { ...DEFAULT_HOME_VIEWPORTS.tablet, ...(existingHomeViewports.tablet || {}) },
      desktop: viewport === 'desktop' ? nextViewportMap : { ...DEFAULT_HOME_VIEWPORTS.desktop, ...(existingHomeViewports.desktop || {}) }
    };

    const updatedHomeObj: Record<string, boolean> = {};
    HOME_SECTION_KEYS.forEach((k) => {
      updatedHomeObj[k] = Boolean(
        updatedHomeViewports.mobile[k] || updatedHomeViewports.tablet[k] || updatedHomeViewports.desktop[k]
      );
    });

    const updatedSections = {
      ...sectionsConfig,
      home: updatedHomeObj,
      homeViewports: updatedHomeViewports
    };
    const syncedFlags = buildSyncedHomeFlags(updatedHomeObj);
    const updatedConfig = {
      ...db.config,
      ...syncedFlags,
      pageSections: updatedSections
    };

    onSaveDb({
      ...db,
      config: updatedConfig
    });

    setIsSaving(true);
    try {
      await ConfigService.saveStoreConfig(updatedConfig);
      setSavedSuccess(true);
      if (triggerStatus) {
        triggerStatus(`All Home sections ${enableAll ? 'enabled' : 'disabled'} for ${viewport} view!`, 'success');
      }
      setTimeout(() => setSavedSuccess(false), 2000);
    } catch (err: any) {
      setSavedSuccess(false);
      if (triggerStatus) {
        triggerStatus(`Failed to update ${viewport} sections: ${err.message}`, 'error');
      }
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggleSection = async (page: 'home' | 'shop' | 'about' | 'contact', key: string, enabled: boolean) => {
    const currentParam = sectionsConfig[page] || {};
    const updatedPageObj = {
      ...currentParam,
      [key]: enabled
    };

    const updatedSections: any = {
      ...sectionsConfig,
      [page]: updatedPageObj
    };

    const syncedFlags: Record<string, boolean> = {};
    if (page === 'home') {
      if (key === 'promoBanner') syncedFlags.homePromoBannerEnabled = enabled;
      if (key === 'latestProducts') syncedFlags.latestProductsEnabled = enabled;
      if (key === 'testimonials') syncedFlags.testimonialsEnabled = enabled;
      if (key === 'recentOrdersPopup') syncedFlags.enableRecentOrdersPopup = enabled;

      const existingHomeViewports = sectionsConfig.homeViewports || {};
      updatedSections.homeViewports = {
        mobile: { ...DEFAULT_HOME_VIEWPORTS.mobile, ...(existingHomeViewports.mobile || {}), [key]: enabled },
        tablet: { ...DEFAULT_HOME_VIEWPORTS.tablet, ...(existingHomeViewports.tablet || {}), [key]: enabled },
        desktop: { ...DEFAULT_HOME_VIEWPORTS.desktop, ...(existingHomeViewports.desktop || {}), [key]: enabled }
      };
    }

    const updatedConfig = {
      ...db.config,
      ...syncedFlags,
      pageSections: updatedSections
    };

    onSaveDb({
      ...db,
      config: updatedConfig
    });

    setIsSaving(true);
    try {
      await ConfigService.saveSectionVisibility(page, key, enabled);
      if (Object.keys(syncedFlags).length > 0) {
        await ConfigService.saveStoreConfig(syncedFlags);
      }
      setSavedSuccess(true);
      if (triggerStatus) {
        triggerStatus(`Section "${key}" on ${page} page successfully ${enabled ? 'enabled' : 'disabled'} and saved to database!`, 'success');
      }
      setTimeout(() => setSavedSuccess(false), 2000);
    } catch (err: any) {
      setSavedSuccess(false);
      if (triggerStatus) {
        triggerStatus(`Failed to persist section change: ${err.message}`, 'error');
      }
    } finally {
      setIsSaving(false);
    }
  };

  const handleBulkToggle = async (page: 'home' | 'shop' | 'about' | 'contact', enableAll: boolean) => {
    let keys: readonly string[] = [];
    if (page === 'home') keys = homeSections.map(s => s.key);
    if (page === 'shop') keys = shopSections.map(s => s.key);
    if (page === 'about') keys = aboutSections.map(s => s.key);
    if (page === 'contact') keys = contactSections.map(s => s.key);

    const newPageObj: Record<string, boolean> = {};
    keys.forEach(k => {
      newPageObj[k] = enableAll;
    });

    const updatedSections: any = {
      ...sectionsConfig,
      [page]: newPageObj
    };

    if (page === 'home') {
      updatedSections.homeViewports = {
        mobile: { ...newPageObj },
        tablet: { ...newPageObj },
        desktop: { ...newPageObj }
      };
    }

    const syncedFlags: Record<string, boolean> = page === 'home' ? {
      homePromoBannerEnabled: enableAll,
      latestProductsEnabled: enableAll,
      testimonialsEnabled: enableAll,
      enableRecentOrdersPopup: enableAll
    } : {};

    const updatedConfig = {
      ...db.config,
      ...syncedFlags,
      pageSections: updatedSections
    };

    onSaveDb({
      ...db,
      config: updatedConfig
    });

    setIsSaving(true);
    try {
      await ConfigService.saveStoreConfig(updatedConfig);
      setSavedSuccess(true);
      if (triggerStatus) {
        triggerStatus(`All ${page} sections successfully ${enableAll ? 'enabled' : 'disabled'}!`, 'success');
      }
      setTimeout(() => setSavedSuccess(false), 2000);
    } catch (err: any) {
      setSavedSuccess(false);
      if (triggerStatus) {
        triggerStatus(`Failed to update page sections: ${err.message}`, 'error');
      }
    } finally {
      setIsSaving(false);
    }
  };

  const handleGridColumnsChange = async (
    scope: 'home' | 'shop',
    viewport: 'mobile' | 'tablet' | 'desktop',
    cols: MobileGridCols | TabletGridCols | DesktopGridCols
  ) => {
    const currentNormalized = normalizeProductGridColumnsConfig(sectionsConfig.productGridColumns);
    const updatedProductGridColumns = {
      ...currentNormalized,
      [scope]: {
        ...currentNormalized[scope],
        [viewport]: cols
      }
    };

    const updatedSections = {
      ...sectionsConfig,
      productGridColumns: updatedProductGridColumns
    };

    const updatedConfig = {
      ...db.config,
      pageSections: updatedSections
    };

    onSaveDb({
      ...db,
      config: updatedConfig
    });

    setIsSaving(true);
    try {
      await ConfigService.savePageSections(updatedSections);
      setSavedSuccess(true);
      if (triggerStatus) {
        const label = cols === 'auto' ? 'Auto (Content Fit)' : `${cols} Column${cols === 1 ? '' : 's'}`;
        triggerStatus(`${scope === 'home' ? 'Home' : 'Shop'} ${viewport} product grid set to ${label}!`, 'success');
      }
      setTimeout(() => setSavedSuccess(false), 2000);
    } catch (err: any) {
      setSavedSuccess(false);
      if (triggerStatus) {
        triggerStatus(`Failed to save grid column layout: ${err.message}`, 'error');
      }
    } finally {
      setIsSaving(false);
    }
  };

  const handlePopupSourceChange = async (nextSource: RecentOrdersPopupSource) => {
    const popupEnabled = isSectionEnabled('home', 'recentOrdersPopup');
    const updatedConfig = {
      ...db.config,
      enableRecentOrdersPopup: popupEnabled,
      recentOrdersPopupSource: nextSource,
      pageSections: {
        ...sectionsConfig,
        home: {
          ...(sectionsConfig.home || {}),
          recentOrdersPopup: popupEnabled
        }
      }
    };

    onSaveDb({
      ...db,
      config: updatedConfig
    });

    setIsSaving(true);
    try {
      await ConfigService.saveStoreConfig({
        recentOrdersPopupSource: nextSource,
        enableRecentOrdersPopup: popupEnabled,
        pageSections: updatedConfig.pageSections
      });
      setSavedSuccess(true);
      if (triggerStatus) {
        triggerStatus(
          nextSource === 'actual'
            ? 'Recently ordered popup assigned to actual placed customer orders!'
            : 'Recently ordered popup set to rotate random catalog items!',
          'success'
        );
      }
      setTimeout(() => setSavedSuccess(false), 2000);
    } catch (err: any) {
      setSavedSuccess(false);
      if (triggerStatus) {
        triggerStatus(`Failed to save popup source setting: ${err.message}`, 'error');
      }
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveAllSections = async () => {
    setIsSaving(true);
    try {
      await ConfigService.saveStoreConfig({
        pageSections: sectionsConfig,
        homePromoBannerEnabled: isSectionEnabled('home', 'promoBanner'),
        latestProductsEnabled: isSectionEnabled('home', 'latestProducts'),
        testimonialsEnabled: isSectionEnabled('home', 'testimonials'),
        enableRecentOrdersPopup: isSectionEnabled('home', 'recentOrdersPopup'),
        recentOrdersPopupSource: getRecentOrdersPopupSource(db.config)
      });
      setSavedSuccess(true);
      if (triggerStatus) {
        triggerStatus('All storefront page section preferences saved to database!', 'success');
      }
      setTimeout(() => setSavedSuccess(false), 2000);
    } catch (err: any) {
      setSavedSuccess(false);
      if (triggerStatus) {
        triggerStatus(`Failed to persist section preferences: ${err.message}`, 'error');
      }
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs space-y-6 max-w-5xl text-left">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
        <div>
          <h3 className="text-base font-black text-slate-800 flex items-center gap-2">
            <Layers className="w-5 h-5 text-emerald-600" />
            <span>Storefront Page Sections &amp; Responsive Grid Manager</span>
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Control Home page section visibility independently for Mobile, Tablet, and Desktop views, and arrange Home &amp; Shop product grid columns per device.
          </p>
        </div>

        {savedSuccess && (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-emerald-50 text-emerald-700 text-xs font-bold border border-emerald-200 animate-fade-in">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
            <span>Changes Live</span>
          </span>
        )}
      </div>

      <div className="flex flex-wrap gap-2 border-b border-slate-100 pb-3">
        {[
          { id: 'all', label: 'All Pages', icon: Sparkles },
          { id: 'home', label: 'Home Page', icon: Home },
          { id: 'shop', label: 'Shop Catalog', icon: ShoppingBag },
          { id: 'about', label: 'About Us', icon: Info },
          { id: 'contact', label: 'Contact Us', icon: Phone }
        ].map(tab => {
          const Icon = tab.icon;
          const isActive = activeGroup === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveGroup(tab.id as any)}
              className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer whitespace-normal sm:whitespace-nowrap text-left ${
                isActive
                  ? 'bg-emerald-600 text-white shadow-2xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {(activeGroup === 'all' || activeGroup === 'home' || activeGroup === 'shop') && (
        <ProductGridColumnsCard
          value={sectionsConfig.productGridColumns}
          activeScope={activeGroup === 'home' ? 'home' : activeGroup === 'shop' ? 'shop' : 'all'}
          isSaving={isSaving}
          onChange={handleGridColumnsChange}
        />
      )}

      {(activeGroup === 'all' || activeGroup === 'home') && (
        <div className="space-y-4">
          <PageSectionGroup
            page="home"
            title="Home Page Sections (Mobile · Tablet · Desktop)"
            icon={Home}
            color="emerald"
            sections={homeSections}
            isSectionEnabled={isSectionEnabled}
            onToggleSection={handleToggleSection}
            onBulkToggle={handleBulkToggle}
            getSectionViewports={getSectionViewports}
            onToggleSectionViewport={handleToggleHomeViewport}
            onBulkViewportToggle={handleBulkHomeViewportToggle}
          />

          <RecentOrdersPopupSourceCard
            popupEnabled={isSectionEnabled('home', 'recentOrdersPopup')}
            popupSource={getRecentOrdersPopupSource(db.config)}
            productsCount={(db.products || []).length}
            realOrdersCount={buildSanitizedRecentOrderHighlights(db.orders, 50).length}
            onChangeSource={handlePopupSourceChange}
          />
        </div>
      )}

      {(activeGroup === 'all' || activeGroup === 'shop') && (
        <PageSectionGroup
          page="shop"
          title="Shop Catalog Page Sections"
          icon={ShoppingBag}
          color="sky"
          sections={shopSections}
          isSectionEnabled={isSectionEnabled}
          onToggleSection={handleToggleSection}
          onBulkToggle={handleBulkToggle}
        />
      )}

      {(activeGroup === 'all' || activeGroup === 'about') && (
        <PageSectionGroup
          page="about"
          title="About Us Page Sections"
          icon={Info}
          color="amber"
          sections={aboutSections}
          isSectionEnabled={isSectionEnabled}
          onToggleSection={handleToggleSection}
          onBulkToggle={handleBulkToggle}
        />
      )}

      {(activeGroup === 'all' || activeGroup === 'contact') && (
        <PageSectionGroup
          page="contact"
          title="Contact Us Page Sections"
          icon={Phone}
          color="indigo"
          sections={contactSections}
          isSectionEnabled={isSectionEnabled}
          onToggleSection={handleToggleSection}
          onBulkToggle={handleBulkToggle}
        />
      )}

      <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500">
        <span>Toggles instantly update live storefront preview and synchronize with database.</span>
        <button
          type="button"
          onClick={handleSaveAllSections}
          disabled={isSaving}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 text-white font-bold hover:bg-slate-800 disabled:opacity-50 transition cursor-pointer"
        >
          <Save className="w-3.5 h-3.5" />
          <span>{isSaving ? 'Saving...' : 'Save Changes'}</span>
        </button>
      </div>
    </div>
  );
}
