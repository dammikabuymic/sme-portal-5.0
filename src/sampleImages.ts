import { LocalizedString } from './types';
import { rawSamples } from './data/sampleImagesData';

export interface SampleImage {
  id: string;
  name: LocalizedString;
  url: string;
  category: 'Spices' | 'Teas' | 'Coconut Products' | 'Wellness & Herbal' | 'Banners & Backgrounds' | 'Farms & Nature';
  description: LocalizedString;
  size: string;
  dimensions: string;
}

export const PRELOADED_IMAGES: SampleImage[] = [];

while (PRELOADED_IMAGES.length < 105) {
  rawSamples.forEach((raw) => {
    if (PRELOADED_IMAGES.length >= 105) return;
    const currentNum = PRELOADED_IMAGES.length + 1;

    const w = raw.category === 'Banners & Backgrounds' ? '1200' : '600';
    const queryAppend = `&sig=${currentNum}`;
    const url = `https://images.unsplash.com/${raw.unsplashId}?auto=format&fit=crop&q=80&w=${w}${queryAppend}`;

    const mockSizes = ['1.2 MB', '850 KB', '1.6 MB', '620 KB', '2.1 MB', '940 KB'];
    const mockDims = raw.category === 'Banners & Backgrounds' ? ['1920x1080', '2560x1440', '1600x900'] : ['1200x800', '1000x1000', '800x600'];

    PRELOADED_IMAGES.push({
      id: `sample-img-${currentNum}`,
      name: {
        en: `${raw.enName} #${currentNum}`,
        si: `${raw.siName} #${currentNum}`,
        ta: `${raw.taName} #${currentNum}`
      },
      url,
      category: raw.category,
      description: {
        en: `${raw.enDesc} Authentic high-resolution photography suitable for ceylon organics web presence (Sample Reference #${currentNum}).`,
        si: `${raw.siDesc} වෙබ් අඩවිය සඳහා සුදුසු ඉහළ විභේදනයකින් යුත් අව්‍යාජ ඡායාරූපකරණය (යොමු අංකය #${currentNum}).`,
        ta: `${raw.taDesc} இணையதள பயன்பாட்டிற்கு ஏற்ற உயர்தர உண்மையான புகைப்படம் (குறிப்பு எண் #${currentNum}).`
      },
      size: mockSizes[currentNum % mockSizes.length],
      dimensions: mockDims[currentNum % mockDims.length]
    });
  });
}
