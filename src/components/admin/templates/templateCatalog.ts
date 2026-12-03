export interface BuiltinTemplateCard {
  id: string;
  refNum: string;
  name: string;
  tagline: string;
  desc: string;
  colors: string[];
  font: string;
}

export const BUILTIN_TEMPLATE_CARDS: BuiltinTemplateCard[] = [
  {
    id: 'emerald',
    refNum: '01',
    name: 'Template #01: High-Density Essentials Grid',
    tagline: 'REF #01 | GROCERY_GRID (Agribusiness & FMCG)',
    desc: 'Features a sticky left category sidebar, compact cards optimized for quick bulk orders, immediate qty widgets ([-] 1 [+]), and weight indicators. Ideal for fast agricultural produce.',
    colors: ['#047857', '#065f46', '#064e3b'],
    font: 'Serif (Classical)',
  },
  {
    id: 'minimalist',
    refNum: '02',
    name: 'Template #02: Minimalist High-End Showcase',
    tagline: 'REF #02 | MINIMALIST (Luxury & Boutique)',
    desc: 'Generous asymmetric negative space, crisp 1px architectural gallery borders, clean modern editorial typography. Specs and pricing reveal cleanly to elevate product desire.',
    colors: ['#18181b', '#09090b', '#52525b'],
    font: 'Editorial Sans & Serif (Luxury)',
  },
  {
    id: 'sage',
    refNum: '03',
    name: 'Template #03: Social-First Conversational Catalog',
    tagline: 'REF #03 | SOCIAL_CHAT (Instagram & WhatsApp Shop)',
    desc: 'Designed like a clean WhatsApp/Instagram Business feed. Features 1:1 media grids, star ratings, carousel review snippets, and deep-linked green "Inquire via WhatsApp" action buttons.',
    colors: ['#0f766e', '#115e59', '#14b8a6'],
    font: 'Sans-Serif (Modern)',
  },
  {
    id: 'spice',
    refNum: '04',
    name: 'Template #04: The Editorial Storyteller',
    tagline: 'REF #04 | EDITORIAL (Single Product / Hero Launch)',
    desc: 'Cozy terracotta and rich amber tones. Merges a beautiful magazine narrative with products. Features visual documentaries, sourcing accordions, and a structured baseline checkout form.',
    colors: ['#b45309', '#78350f', '#f59e0b'],
    font: 'Display (Earthy)',
  },
  {
    id: 'gold',
    refNum: '05',
    name: 'Template #05: The Classic Dynamic Boutique',
    tagline: 'REF #05 | CLASSIC_RETAIL (Standard Multi-Category)',
    desc: 'A premium 4-column masonry-like grid scaling to mobile devices. Includes horizontal floating sorting/filtering, interactive pack-size swatches directly on cards, and mini cart overlays.',
    colors: ['#b45309', '#1e1b4b', '#f59e0b'],
    font: 'Regal Serif (Luxury)',
  },
  {
    id: 'nordic',
    refNum: '06',
    name: 'Template #06: Nordic Clean Cabin Studio',
    tagline: 'REF #06 | NORDIC (Clean Natural & Minimal Studio)',
    desc: 'A calm Nordic-inspired template using soft warm creams and forest accents. Designed for artisanal goods, natural collections, and detailed product specs.',
    colors: ['#065f46', '#047857', '#064e3b'],
    font: 'Sans-Serif (Cozy Warm)',
  },
  {
    id: 'amber',
    refNum: '07',
    name: 'Template #07: Amber Monospace Laboratory',
    tagline: 'REF #07 | AMBER (Luxury Technical Dark)',
    desc: 'A glowing dark mode terminal with high-contrast amber accents, monospace compound indexes, lab analysis reports, and dynamic pouch weight options.',
    colors: ['#f59e0b', '#b45309', '#1e1b4b'],
    font: 'Monospace (Technical Luxe)',
  },
  {
    id: 'royal',
    refNum: '08',
    name: 'Template #08: Royal Court Saffron Heritage',
    tagline: 'REF #08 | ROYAL (Insured Premium Split)',
    desc: 'An elite layout featuring gold highlights and a sticky side filter column. Designed to showcase highly potent single-estate saffron, cardamom, and premium tea reserves.',
    colors: ['#b45309', '#78350f', '#fcd34d'],
    font: 'Editorial Serif (Heritage)',
  },
  {
    id: 'ocean',
    refNum: '09',
    name: 'Template #09: Ocean Breeze Sea Spa',
    tagline: 'REF #09 | OCEAN (Seaside Marine Wellness)',
    desc: 'Crisp light coastal aesthetic with seafoam overlays. Ideal for mineral salt scrubs, iodine kelp, marine herbs, and ocean botanical remedies.',
    colors: ['#075985', '#0369a1', '#0c4a6e'],
    font: 'Clean Sans (Refreshing)',
  },
  {
    id: 'vintage',
    refNum: '10',
    name: 'Template #10: Vintage Apothecary Catalog',
    tagline: 'REF #10 | VINTAGE (Ancestral Heritage Woodcut)',
    desc: 'Warm parchment paper styling with classic heritage woodcut borders, old-world serif lettering, and detailed historical trade notes for heirloom items.',
    colors: ['#78350f', '#451a03', '#fcfafe'],
    font: 'Antique Serif (Woodcut)',
  }
];
