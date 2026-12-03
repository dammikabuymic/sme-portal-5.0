import React from 'react';
import { HomePageProps } from './types';
import { useHomePageState } from './useHomePageState';
import { NeutralStorefrontSkeleton } from '../common/NeutralStorefrontSkeleton';
import { createPreloadableLayout, PreloadableLayout } from '../../utils/lazyLayoutHelper';
import { resolveTemplateRenderArchetype } from '../../utils/templateHelper';

const HOME_LAYOUT_LOADERS: Record<string, PreloadableLayout<any>> = {
  emerald: createPreloadableLayout(() => import('./layouts/EmeraldHomeLayout').then(m => m.EmeraldHomeLayout)),
  minimalist: createPreloadableLayout(() => import('./layouts/MinimalistHomeLayout').then(m => m.MinimalistHomeLayout)),
  sage: createPreloadableLayout(() => import('./layouts/SageHomeLayout').then(m => m.SageHomeLayout)),
  spice: createPreloadableLayout(() => import('./layouts/SpiceHomeLayout').then(m => m.SpiceHomeLayout)),
  gold: createPreloadableLayout(() => import('./layouts/GoldHomeLayout').then(m => m.GoldHomeLayout)),
  nordic: createPreloadableLayout(() => import('./layouts/NordicHomeLayout').then(m => m.NordicHomeLayout)),
  amber: createPreloadableLayout(() => import('./layouts/AmberHomeLayout').then(m => m.AmberHomeLayout)),
  royal: createPreloadableLayout(() => import('./layouts/RoyalHomeLayout').then(m => m.RoyalHomeLayout)),
  ocean: createPreloadableLayout(() => import('./layouts/OceanHomeLayout').then(m => m.OceanHomeLayout)),
  vintage: createPreloadableLayout(() => import('./layouts/VintageHomeLayout').then(m => m.VintageHomeLayout))
};

export function preloadHomeLayout(layoutId?: string | null, siteTemplates?: any[]): Promise<any> {
  const archetypeId = resolveTemplateRenderArchetype(layoutId, siteTemplates);
  const entry = HOME_LAYOUT_LOADERS[archetypeId] || HOME_LAYOUT_LOADERS.emerald;
  return entry.preload();
}

export function HomePage(props: HomePageProps) {
  const state = useHomePageState(props);

  if (state.isMinimalist) {
    const Layout = HOME_LAYOUT_LOADERS.minimalist.Component;
    return <Layout {...props} {...state} />;
  }
  if (state.isSage) {
    const Layout = HOME_LAYOUT_LOADERS.sage.Component;
    return <Layout {...props} {...state} />;
  }
  if (state.isSpice) {
    const Layout = HOME_LAYOUT_LOADERS.spice.Component;
    return <Layout {...props} {...state} />;
  }
  if (state.isGold) {
    const Layout = HOME_LAYOUT_LOADERS.gold.Component;
    return <Layout {...props} {...state} />;
  }
  if (state.isNordic) {
    const Layout = HOME_LAYOUT_LOADERS.nordic.Component;
    return <Layout {...props} {...state} />;
  }
  if (state.isAmber) {
    const Layout = HOME_LAYOUT_LOADERS.amber.Component;
    return <Layout {...props} {...state} />;
  }
  if (state.isRoyal) {
    const Layout = HOME_LAYOUT_LOADERS.royal.Component;
    return <Layout {...props} {...state} />;
  }
  if (state.isOcean) {
    const Layout = HOME_LAYOUT_LOADERS.ocean.Component;
    return <Layout {...props} {...state} />;
  }
  if (state.isVintage) {
    const Layout = HOME_LAYOUT_LOADERS.vintage.Component;
    return <Layout {...props} {...state} />;
  }
  if (state.isEmerald || props.layout) {
    const Layout = HOME_LAYOUT_LOADERS.emerald.Component;
    return <Layout {...props} {...state} />;
  }

  return (
    <NeutralStorefrontSkeleton
      statusMessage="Preparing storefront home template..."
      progressPercent={90}
    />
  );
}

export default HomePage;
