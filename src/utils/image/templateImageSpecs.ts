export interface TemplateImageSpec {
  templateKey: string;
  templateNumber: string;
  templateLabel: string;
  productCardRatio: string;
  aspectRatioValue: number; // width / height
  recommendedWidth: number;
  recommendedHeight: number;
  detailModalAspectClass: string;
  notes: string;
}

export interface CropPreset {
  id: string;
  label: string;
  ratioLabel: string;
  aspectRatio: number;
  width: number;
  height: number;
  isRecommended?: boolean;
  description: string;
}

export const ALL_TEMPLATE_IMAGE_SPECS: TemplateImageSpec[] = [
  {
    templateKey: 'emerald',
    templateNumber: '01',
    templateLabel: 'Emerald Organic',
    productCardRatio: '1:1',
    aspectRatioValue: 1,
    recommendedWidth: 800,
    recommendedHeight: 800,
    detailModalAspectClass: 'aspect-square',
    notes: '1:1 Square Shop & Home cards (Hero spotlight fits 3:4 & 1:1 cover)'
  },
  {
    templateKey: 'minimalist',
    templateNumber: '02',
    templateLabel: 'Minimalist Showcase',
    productCardRatio: '3:4',
    aspectRatioValue: 3 / 4,
    recommendedWidth: 750,
    recommendedHeight: 1000,
    detailModalAspectClass: 'aspect-[3/4]',
    notes: '3:4 Tall Portrait Shop gallery cards with edge-to-edge cover fill'
  },
  {
    templateKey: 'sage',
    templateNumber: '03',
    templateLabel: 'Sage Social',
    productCardRatio: '1:1',
    aspectRatioValue: 1,
    recommendedWidth: 800,
    recommendedHeight: 800,
    detailModalAspectClass: 'aspect-square',
    notes: '1:1 Square catalog cards & circular category thumbnails'
  },
  {
    templateKey: 'spice',
    templateNumber: '04',
    templateLabel: 'Spice Editorial',
    productCardRatio: '4:5',
    aspectRatioValue: 4 / 5,
    recommendedWidth: 800,
    recommendedHeight: 1000,
    detailModalAspectClass: 'aspect-[4/5]',
    notes: '4:5 Editorial Portrait Shop cards & 1:1 Home showcase cards'
  },
  {
    templateKey: 'gold',
    templateNumber: '05',
    templateLabel: 'Gold Boutique',
    productCardRatio: '1:1',
    aspectRatioValue: 1,
    recommendedWidth: 800,
    recommendedHeight: 800,
    detailModalAspectClass: 'aspect-square',
    notes: '1:1 Square luxury product frames'
  },
  {
    templateKey: 'nordic',
    templateNumber: '06',
    templateLabel: 'Nordic Wood',
    productCardRatio: '1:1',
    aspectRatioValue: 1,
    recommendedWidth: 800,
    recommendedHeight: 800,
    detailModalAspectClass: 'aspect-square',
    notes: '1:1 Square clean architectural framing'
  },
  {
    templateKey: 'amber',
    templateNumber: '07',
    templateLabel: 'Amber Harvest',
    productCardRatio: '1:1',
    aspectRatioValue: 1,
    recommendedWidth: 800,
    recommendedHeight: 800,
    detailModalAspectClass: 'aspect-square',
    notes: '1:1 Square dark-studio artisan frames'
  },
  {
    templateKey: 'royal',
    templateNumber: '08',
    templateLabel: 'Royal Saffron',
    productCardRatio: '1:1',
    aspectRatioValue: 1,
    recommendedWidth: 800,
    recommendedHeight: 800,
    detailModalAspectClass: 'aspect-square',
    notes: '1:1 Square royal gallery framing'
  },
  {
    templateKey: 'ocean',
    templateNumber: '09',
    templateLabel: 'Ocean Breeze',
    productCardRatio: '1:1',
    aspectRatioValue: 1,
    recommendedWidth: 800,
    recommendedHeight: 800,
    detailModalAspectClass: 'aspect-square',
    notes: '1:1 Square crisp coastal product boxes'
  },
  {
    templateKey: 'vintage',
    templateNumber: '10',
    templateLabel: 'Vintage Herb',
    productCardRatio: '1:1',
    aspectRatioValue: 1,
    recommendedWidth: 800,
    recommendedHeight: 800,
    detailModalAspectClass: 'aspect-square',
    notes: '1:1 Square botanical apothecary frames (16:9 story banner)'
  }
];

export function normalizeTemplateKey(layout?: string): string {
  const norm = (layout || 'emerald').toLowerCase().trim();
  if (norm === '1' || norm === 'grocery' || norm === 'grocery_grid' || norm === 'emerald') return 'emerald';
  if (norm === '2' || norm === 'minimalist') return 'minimalist';
  if (norm === '3' || norm === 'social' || norm === 'social_chat' || norm === 'sage') return 'sage';
  if (norm === '4' || norm === 'editorial' || norm === 'spice') return 'spice';
  if (norm === '5' || norm === 'boutique' || norm === 'classic' || norm === 'classic_retail' || norm === 'gold') return 'gold';
  if (norm === '6' || norm === 'nordic') return 'nordic';
  if (norm === '7' || norm === 'artisan' || norm === 'artisan_workshop' || norm === 'amber') return 'amber';
  if (norm === '8' || norm === 'saffron' || norm === 'luxury_saffron' || norm === 'royal') return 'royal';
  if (norm === '9' || norm === 'ocean_breeze' || norm === 'technical_blue' || norm === 'ocean') return 'ocean';
  if (norm === '10' || norm === 'vintage_herb' || norm === 'vintage_apothecary' || norm === 'vintage') return 'vintage';
  return 'emerald';
}

export function getTemplateRecommendedProductSpec(layout?: string): TemplateImageSpec {
  const key = normalizeTemplateKey(layout);
  return ALL_TEMPLATE_IMAGE_SPECS.find(s => s.templateKey === key) || ALL_TEMPLATE_IMAGE_SPECS[0];
}

export function getTemplateImagePresets(
  layout?: string,
  mode: 'product' | 'category' = 'product'
): CropPreset[] {
  const activeSpec = getTemplateRecommendedProductSpec(layout);

  if (mode === 'category') {
    return [
      {
        id: 'cat-4-3',
        label: 'Category Card (Recommended)',
        ratioLabel: '4:3',
        aspectRatio: 4 / 3,
        width: 800,
        height: 600,
        isRecommended: true,
        description: 'Balanced category card across all 10 templates'
      },
      {
        id: 'cat-1-1',
        label: 'Square Category Thumb',
        ratioLabel: '1:1',
        aspectRatio: 1,
        width: 600,
        height: 600,
        description: 'Ideal for circular/square category chips (Sage, Emerald)'
      },
      {
        id: 'cat-16-9',
        label: 'Wide Story Banner',
        ratioLabel: '16:9',
        aspectRatio: 16 / 9,
        width: 1200,
        height: 675,
        description: 'Hero & Heritage showcase banners (Vintage, Spice)'
      }
    ];
  }

  const basePresets: CropPreset[] = [
    {
      id: 'preset-1-1',
      label: 'Standard Square',
      ratioLabel: '1:1',
      aspectRatio: 1,
      width: 800,
      height: 800,
      isRecommended: activeSpec.productCardRatio === '1:1',
      description: 'Templates #01, #03, #05–#10 + Home cards'
    },
    {
      id: 'preset-3-4',
      label: 'Minimalist Portrait',
      ratioLabel: '3:4',
      aspectRatio: 3 / 4,
      width: 750,
      height: 1000,
      isRecommended: activeSpec.productCardRatio === '3:4',
      description: 'Minimalist (#02) Shop & Emerald Hero spotlight'
    },
    {
      id: 'preset-4-5',
      label: 'Spice Editorial',
      ratioLabel: '4:5',
      aspectRatio: 4 / 5,
      width: 800,
      height: 1000,
      isRecommended: activeSpec.productCardRatio === '4:5',
      description: 'Spice (#04) Editorial Shop catalog'
    },
    {
      id: 'preset-4-3',
      label: 'Landscape 4:3',
      ratioLabel: '4:3',
      aspectRatio: 4 / 3,
      width: 800,
      height: 600,
      description: 'Wide feature & category tiles'
    },
    {
      id: 'preset-16-9',
      label: 'Widescreen 16:9',
      ratioLabel: '16:9',
      aspectRatio: 16 / 9,
      width: 1200,
      height: 675,
      description: 'Hero sliders & story banners'
    }
  ];

  // Move recommended preset first
  return [...basePresets].sort((a, b) => Number(Boolean(b.isRecommended)) - Number(Boolean(a.isRecommended)));
}

/**
 * Pure geometry calculator ensuring edge-to-edge cover rendering with zero blank margins.
 */
export function calculateCoverDrawRect(
  sourceW: number,
  sourceH: number,
  targetW: number,
  targetH: number,
  zoom: number = 1,
  offsetXNorm: number = 0, // -1..1
  offsetYNorm: number = 0, // -1..1
  allowFitShrink: boolean = false
): {
  drawX: number;
  drawY: number;
  drawW: number;
  drawH: number;
  coverScale: number;
} {
  const safeSrcW = Math.max(1, sourceW);
  const safeSrcH = Math.max(1, sourceH);
  const safeTgtW = Math.max(1, targetW);
  const safeTgtH = Math.max(1, targetH);

  // Scale required so the image completely covers the target rectangle with zero blank margin
  const coverScale = Math.max(safeTgtW / safeSrcW, safeTgtH / safeSrcH);
  const clampedZoom = allowFitShrink ? Math.max(0.4, zoom) : Math.max(1, zoom);
  const effectiveScale = coverScale * clampedZoom;

  const drawW = safeSrcW * effectiveScale;
  const drawH = safeSrcH * effectiveScale;

  const maxPanX = Math.max(0, (drawW - safeTgtW) / 2);
  const maxPanY = Math.max(0, (drawH - safeTgtH) / 2);

  // When filling edge-to-edge (drawW >= targetW), clamp offset strictly so no edge pulls inward
  const clampedPanX = drawW >= safeTgtW
    ? Math.max(-maxPanX, Math.min(maxPanX, offsetXNorm * maxPanX))
    : offsetXNorm * (safeTgtW * 0.35);
  const clampedPanY = drawH >= safeTgtH
    ? Math.max(-maxPanY, Math.min(maxPanY, offsetYNorm * maxPanY))
    : offsetYNorm * (safeTgtH * 0.35);

  const drawX = (safeTgtW - drawW) / 2 + clampedPanX;
  const drawY = (safeTgtH - drawH) / 2 + clampedPanY;

  return {
    drawX,
    drawY,
    drawW,
    drawH,
    coverScale
  };
}

/**
 * Inspects RGBA pixel buffer to locate bounding box of non-blank content,
 * stripping surrounding near-white or transparent padding.
 */
export function detectContentTrimBounds(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  whiteThreshold: number = 246,
  alphaThreshold: number = 20
): { x: number; y: number; w: number; h: number; trimmed: boolean } {
  let minX = width;
  let minY = height;
  let maxX = -1;
  let maxY = -1;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * 4;
      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];
      const a = data[idx + 3];

      const isTransparent = a < alphaThreshold;
      const isNearWhite = r >= whiteThreshold && g >= whiteThreshold && b >= whiteThreshold;

      if (!isTransparent && !isNearWhite) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (maxX <= minX || maxY <= minY) {
    return { x: 0, y: 0, w: width, h: height, trimmed: false };
  }

  const trimW = maxX - minX + 1;
  const trimH = maxY - minY + 1;

  // Guard against overly tiny noise crops (<10% of frame)
  if (trimW < width * 0.12 || trimH < height * 0.12) {
    return { x: 0, y: 0, w: width, h: height, trimmed: false };
  }

  const didTrim = minX > 0 || minY > 0 || maxX < width - 1 || maxY < height - 1;
  return {
    x: minX,
    y: minY,
    w: trimW,
    h: trimH,
    trimmed: didTrim
  };
}
