import React from 'react';
import { AboutPageProps } from './types';
import { createPreloadableLayout, PreloadableLayout } from '../../utils/lazyLayoutHelper';
import { resolveTemplateRenderArchetype } from '../../utils/templateHelper';

const ABOUT_LAYOUT_LOADERS: Record<string, PreloadableLayout<AboutPageProps>> = {
  emerald: createPreloadableLayout(() => import('./components/AboutEmeraldLayout').then(m => m.AboutEmeraldLayout)),
  minimalist: createPreloadableLayout(() => import('./components/AboutMinimalistLayout').then(m => m.AboutMinimalistLayout)),
  sage: createPreloadableLayout(() => import('./components/AboutSageLayout').then(m => m.AboutSageLayout)),
  spice: createPreloadableLayout(() => import('./components/AboutSpiceLayout').then(m => m.AboutSpiceLayout)),
  gold: createPreloadableLayout(() => import('./components/AboutGoldLayout').then(m => m.AboutGoldLayout)),
  nordic: createPreloadableLayout(() => import('./components/AboutNordicLayout').then(m => m.AboutNordicLayout)),
  amber: createPreloadableLayout(() => import('./components/AboutAmberLayout').then(m => m.AboutAmberLayout)),
  royal: createPreloadableLayout(() => import('./components/AboutRoyalLayout').then(m => m.AboutRoyalLayout)),
  ocean: createPreloadableLayout(() => import('./components/AboutOceanLayout').then(m => m.AboutOceanLayout)),
  vintage: createPreloadableLayout(() => import('./components/AboutVintageLayout').then(m => m.AboutVintageLayout)),
  standard: createPreloadableLayout(() => import('./components/AboutStandardLayout').then(m => m.AboutStandardLayout))
};

export function preloadAboutLayout(layoutId?: string | null, siteTemplates?: any[]): Promise<any> {
  const archetypeId = resolveTemplateRenderArchetype(layoutId, siteTemplates);
  const entry = ABOUT_LAYOUT_LOADERS[archetypeId] || ABOUT_LAYOUT_LOADERS.standard;
  return entry.preload();
}

export default function AboutPage(props: AboutPageProps) {
  const l = (props.layout || '').toLowerCase().trim();

  if (l === 'emerald' || l === '1' || l === 'grocery' || l === 'agri_organic' || l === 'fresh_grocery' || l === 'fresh_grocery_grid' || l === 'agri/organic grid' || l === 'fresh grocery grid') {
    const Layout = ABOUT_LAYOUT_LOADERS.emerald.Component;
    return <Layout {...props} />;
  }

  if (l === 'minimalist' || l === '2' || l === 'minimalist_split' || l === 'studio' || l === 'minimalist split') {
    const Layout = ABOUT_LAYOUT_LOADERS.minimalist.Component;
    return <Layout {...props} />;
  }

  if (l === 'sage' || l === '3' || l === 'social' || l === 'interactive_interior' || l === 'interior' || l === 'interactive interior') {
    const Layout = ABOUT_LAYOUT_LOADERS.sage.Component;
    return <Layout {...props} />;
  }

  if (l === 'spice' || l === '4' || l === 'editorial' || l === 'editorial_fashion' || l === 'fashion' || l === 'editorial fashion') {
    const Layout = ABOUT_LAYOUT_LOADERS.spice.Component;
    return <Layout {...props} />;
  }

  if (l === 'gold' || l === '5' || l === 'boutique' || l === 'luxury_showcase' || l === 'luxury' || l === 'luxury showcase') {
    const Layout = ABOUT_LAYOUT_LOADERS.gold.Component;
    return <Layout {...props} />;
  }

  if (l === 'nordic' || l === '6' || l === 'clinical_breakdown' || l === 'clinical' || l === 'cabin' || l === 'clinical breakdown') {
    const Layout = ABOUT_LAYOUT_LOADERS.nordic.Component;
    return <Layout {...props} />;
  }

  if (l === 'amber' || l === '7' || l === 'artisan' || l === 'artisan_workshop' || l === 'industrial_metrics' || l === 'industrial' || l === 'industrial metrics') {
    const Layout = ABOUT_LAYOUT_LOADERS.amber.Component;
    return <Layout {...props} />;
  }

  if (l === 'royal' || l === '8' || l === 'saffron' || l === 'luxury_saffron') {
    const Layout = ABOUT_LAYOUT_LOADERS.royal.Component;
    return <Layout {...props} />;
  }

  if (l === 'ocean' || l === '9' || l === 'ocean_breeze' || l === 'technical_blue' || l === 'technical_spec' || l === 'technical_spec_map' || l === 'technical spec map') {
    const Layout = ABOUT_LAYOUT_LOADERS.ocean.Component;
    return <Layout {...props} />;
  }

  if (l === 'vintage' || l === '10' || l === 'vintage_herb' || l === 'apothecary' || l === 'modular_tabbed' || l === 'modular tabbed') {
    const Layout = ABOUT_LAYOUT_LOADERS.vintage.Component;
    return <Layout {...props} />;
  }

  const archetype = resolveTemplateRenderArchetype(props.layout, props.db?.siteTemplates);
  const Layout = (ABOUT_LAYOUT_LOADERS[archetype] || ABOUT_LAYOUT_LOADERS.standard).Component;
  return <Layout {...props} />;
}
