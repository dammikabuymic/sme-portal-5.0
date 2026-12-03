import React from 'react';
import { StoreDatabase, Product, ProductVariant } from '../../types';
import { NeutralStorefrontSkeleton } from '../common/NeutralStorefrontSkeleton';
import { createPreloadableLayout, PreloadableLayout } from '../../utils/lazyLayoutHelper';
import { resolveTemplateRenderArchetype } from '../../utils/templateHelper';

interface LayoutFactoryProps {
  layout: string;
  db: StoreDatabase;
  renderLocal: (str: any) => string;
  selectedCategory: string;
  setSelectedCategory: (catId: string) => void;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  filteredProducts: Product[];
  setSelectedProduct: (product: Product) => void;
  addToCart: (product: Product, quantity?: number, variant?: ProductVariant) => void;
  toggleWishlist: (id: string) => void;
  wishlist: string[];
  primaryColor: string;
  buttonClass?: string;
  onSelectProduct?: (product: Product) => void;
}

const SHOP_LAYOUT_LOADERS: Record<string, PreloadableLayout<any>> = {
  emerald: createPreloadableLayout(() => import('./GroceryGridLayout').then(m => m.default)),
  minimalist: createPreloadableLayout(() => import('./MinimalistShowcaseLayout').then(m => m.default)),
  sage: createPreloadableLayout(() => import('./SocialCatalogLayout').then(m => m.default)),
  spice: createPreloadableLayout(() => import('./EditorialStoryLayout').then(m => m.default)),
  gold: createPreloadableLayout(() => import('./ClassicBoutiqueLayout').then(m => m.default)),
  nordic: createPreloadableLayout(() => import('./NordicWoodLayout').then(m => m.default)),
  amber: createPreloadableLayout(() => import('./AmberHarvestLayout').then(m => m.default)),
  royal: createPreloadableLayout(() => import('./RoyalSaffronLayout').then(m => m.default)),
  ocean: createPreloadableLayout(() => import('./OceanBreezeLayout').then(m => m.default)),
  vintage: createPreloadableLayout(() => import('./VintageHerbLayout').then(m => m.default))
};

export function preloadShopLayout(layoutId?: string | null, siteTemplates?: any[]): Promise<any> {
  const archetypeId = resolveTemplateRenderArchetype(layoutId, siteTemplates);
  const entry = SHOP_LAYOUT_LOADERS[archetypeId] || SHOP_LAYOUT_LOADERS.emerald;
  return entry.preload();
}

export default function LayoutFactory({
  layout,
  db,
  renderLocal,
  selectedCategory,
  setSelectedCategory,
  searchQuery,
  setSearchQuery,
  filteredProducts,
  setSelectedProduct,
  addToCart,
  toggleWishlist,
  wishlist,
  primaryColor
}: LayoutFactoryProps) {
  const activeLayout = resolveTemplateRenderArchetype(layout, db?.siteTemplates).toUpperCase();

  if (activeLayout === 'EMERALD' || activeLayout === 'GROCERY' || activeLayout === 'GROCERY_GRID' || activeLayout === '1') {
    const Layout = SHOP_LAYOUT_LOADERS.emerald.Component;
    return (
      <Layout
        db={db}
        renderLocal={renderLocal}
        selectedCategory={selectedCategory}
        setSelectedCategory={setSelectedCategory}
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        filteredProducts={filteredProducts}
        setSelectedProduct={setSelectedProduct}
        addToCart={addToCart}
        toggleWishlist={toggleWishlist}
        wishlist={wishlist}
        primaryColor={primaryColor}
      />
    );
  }

  if (activeLayout === 'MINIMALIST' || activeLayout === '2') {
    const Layout = SHOP_LAYOUT_LOADERS.minimalist.Component;
    return (
      <Layout
        db={db}
        renderLocal={renderLocal}
        selectedCategory={selectedCategory}
        setSelectedCategory={setSelectedCategory}
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        filteredProducts={filteredProducts}
        setSelectedProduct={setSelectedProduct}
        addToCart={addToCart}
        toggleWishlist={toggleWishlist}
        wishlist={wishlist}
      />
    );
  }

  if (activeLayout === 'SAGE' || activeLayout === 'SOCIAL' || activeLayout === 'SOCIAL_CHAT' || activeLayout === '3') {
    const Layout = SHOP_LAYOUT_LOADERS.sage.Component;
    return (
      <Layout
        db={db}
        renderLocal={renderLocal}
        selectedCategory={selectedCategory}
        setSelectedCategory={setSelectedCategory}
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        filteredProducts={filteredProducts}
        setSelectedProduct={setSelectedProduct}
        toggleWishlist={toggleWishlist}
        wishlist={wishlist}
        addToCart={addToCart}
      />
    );
  }

  if (activeLayout === 'SPICE' || activeLayout === 'EDITORIAL' || activeLayout === '4') {
    const Layout = SHOP_LAYOUT_LOADERS.spice.Component;
    return (
      <Layout
        db={db}
        renderLocal={renderLocal}
        selectedCategory={selectedCategory}
        setSelectedCategory={setSelectedCategory}
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        filteredProducts={filteredProducts}
        setSelectedProduct={setSelectedProduct}
        addToCart={addToCart}
        toggleWishlist={toggleWishlist}
        wishlist={wishlist}
        primaryColor={primaryColor}
      />
    );
  }

  if (activeLayout === 'GOLD' || activeLayout === 'BOUTIQUE' || activeLayout === 'CLASSIC' || activeLayout === 'CLASSIC_RETAIL' || activeLayout === '5') {
    const Layout = SHOP_LAYOUT_LOADERS.gold.Component;
    return (
      <Layout
        db={db}
        renderLocal={renderLocal}
        selectedCategory={selectedCategory}
        setSelectedCategory={setSelectedCategory}
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        filteredProducts={filteredProducts}
        setSelectedProduct={setSelectedProduct}
        addToCart={addToCart}
        toggleWishlist={toggleWishlist}
        wishlist={wishlist}
        primaryColor={primaryColor}
      />
    );
  }

  if (activeLayout === 'NORDIC' || activeLayout === '6') {
    const Layout = SHOP_LAYOUT_LOADERS.nordic.Component;
    return (
      <Layout
        db={db}
        renderLocal={renderLocal}
        selectedCategory={selectedCategory}
        setSelectedCategory={setSelectedCategory}
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        filteredProducts={filteredProducts}
        setSelectedProduct={setSelectedProduct}
        addToCart={addToCart}
        toggleWishlist={toggleWishlist}
        wishlist={wishlist}
        primaryColor={primaryColor}
      />
    );
  }

  if (activeLayout === 'AMBER' || activeLayout === 'ARTISAN' || activeLayout === 'ARTISAN_WORKSHOP' || activeLayout === '7') {
    const Layout = SHOP_LAYOUT_LOADERS.amber.Component;
    return (
      <Layout
        db={db}
        renderLocal={renderLocal}
        selectedCategory={selectedCategory}
        setSelectedCategory={setSelectedCategory}
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        filteredProducts={filteredProducts}
        setSelectedProduct={setSelectedProduct}
        addToCart={addToCart}
        toggleWishlist={toggleWishlist}
        wishlist={wishlist}
        primaryColor={primaryColor}
      />
    );
  }

  if (activeLayout === 'ROYAL' || activeLayout === 'SAFFRON' || activeLayout === 'LUXURY_SAFFRON' || activeLayout === '8') {
    const Layout = SHOP_LAYOUT_LOADERS.royal.Component;
    return (
      <Layout
        db={db}
        renderLocal={renderLocal}
        selectedCategory={selectedCategory}
        setSelectedCategory={setSelectedCategory}
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        filteredProducts={filteredProducts}
        setSelectedProduct={setSelectedProduct}
        addToCart={addToCart}
        toggleWishlist={toggleWishlist}
        wishlist={wishlist}
        primaryColor={primaryColor}
      />
    );
  }

  if (activeLayout === 'OCEAN' || activeLayout === 'OCEAN_BREEZE' || activeLayout === 'TECHNICAL_BLUE' || activeLayout === '9') {
    const Layout = SHOP_LAYOUT_LOADERS.ocean.Component;
    return (
      <Layout
        db={db}
        renderLocal={renderLocal}
        selectedCategory={selectedCategory}
        setSelectedCategory={setSelectedCategory}
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        filteredProducts={filteredProducts}
        setSelectedProduct={setSelectedProduct}
        addToCart={addToCart}
        toggleWishlist={toggleWishlist}
        wishlist={wishlist}
        primaryColor={primaryColor}
      />
    );
  }

  if (activeLayout === 'VINTAGE' || activeLayout === 'VINTAGE_HERB' || activeLayout === 'VINTAGE_APOTHECARY' || activeLayout === '10') {
    const Layout = SHOP_LAYOUT_LOADERS.vintage.Component;
    return (
      <Layout
        db={db}
        renderLocal={renderLocal}
        selectedCategory={selectedCategory}
        setSelectedCategory={setSelectedCategory}
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        filteredProducts={filteredProducts}
        setSelectedProduct={setSelectedProduct}
        addToCart={addToCart}
        toggleWishlist={toggleWishlist}
        wishlist={wishlist}
        primaryColor={primaryColor}
      />
    );
  }

  return (
    <NeutralStorefrontSkeleton
      statusMessage="Preparing shop catalog template..."
      progressPercent={90}
    />
  );
}
