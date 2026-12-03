import React from 'react';
import { HomePageProps } from './types';
import { normalizeProductBadgeText } from '../../utils/productBadgeHelper';
import { resolveTemplateRenderArchetype } from '../../utils/templateHelper';

export function useHomePageState({ db, layout }: HomePageProps) {
  const activeLayout = resolveTemplateRenderArchetype(layout, db?.siteTemplates);
  
  const isMinimalist = activeLayout === 'minimalist';
  const isSage = activeLayout === 'sage';
  const isSpice = activeLayout === 'spice';
  const isGold = activeLayout === 'gold';
  const isNordic = activeLayout === 'nordic';
  const isAmber = activeLayout === 'amber';
  const isRoyal = activeLayout === 'royal';
  const isOcean = activeLayout === 'ocean';
  const isVintage = activeLayout === 'vintage';
  const isEmerald = activeLayout === 'emerald';

  const getLatestProducts = () => {
    const products = Array.isArray(db?.products) ? db.products : [];
    const featured = products.filter(p => {
      const badgeStr = normalizeProductBadgeText(p.badges).toLowerCase();
      return p.isFeatured || badgeStr.includes('new') || badgeStr.includes('seller') || badgeStr.includes('fast');
    });
    if (featured.length >= 6) {
      return featured.slice(0, 6);
    }
    const featuredIds = new Set(featured.map(p => p.id));
    const remaining = products.filter(p => !featuredIds.has(p.id));
    return [...featured, ...remaining].slice(0, 6);
  };

  const latestProducts = getLatestProducts();

  const [hubCat, setHubCat] = React.useState('all');
  const [hubSearch, setHubSearch] = React.useState('');

  return {
    isMinimalist,
    isSage,
    isSpice,
    isGold,
    isNordic,
    isAmber,
    isRoyal,
    isOcean,
    isVintage,
    isEmerald,
    latestProducts,
    hubCat,
    setHubCat,
    hubSearch,
    setHubSearch
  };
}
