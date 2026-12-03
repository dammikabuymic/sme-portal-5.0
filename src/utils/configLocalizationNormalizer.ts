/**
 * Self-healing normalization for corrupted Sinhala characters accidentally saved
 * inside Tamil fields of persisted store navigation (`menuManager`, `footerQuickLinks`,
 * `footerSubBand`). Intentionally leaves empty or untranslated merchant fields untouched.
 */

const SINHALA_CHAR_RE = /[\u0D80-\u0DFF]/;

const CORRUPTED_MENU_TAMIL_REPLACEMENTS: Record<string, Record<string, string>> = {
  home: { en: 'Home', ta: 'முகப்பு' },
  shop: { en: 'Shop', ta: 'கடை' },
  about: { en: 'About Us', ta: 'எங்களைப் பற்றி' },
  contact: { en: 'Contact', ta: 'தொடர்பு கொள்ள' }
};

function sanitizeMenuTaText(id: string | undefined, taValue: string): string {
  const trimmed = taValue.trim();
  if (!trimmed) return taValue;

  if (
    trimmed === 'එලිදරව්ව' ||
    trimmed === 'තොඩර්බු කොල්ල' ||
    trimmed === 'තොරතුරු' ||
    SINHALA_CHAR_RE.test(trimmed)
  ) {
    if (id && CORRUPTED_MENU_TAMIL_REPLACEMENTS[id]) {
      return CORRUPTED_MENU_TAMIL_REPLACEMENTS[id].ta;
    }
    if (trimmed === 'එලිදරව්ව') return 'எங்களைப் பற்றி';
    if (trimmed === 'තොඩර්බු කොල්ල' || trimmed === 'තොරතුරු') return 'தொடர்பு கொள்ள';
  }
  return taValue;
}

export function normalizeConfigLocalization(config: any): any {
  if (!config || typeof config !== 'object') return config;

  if (Array.isArray(config.menuManager)) {
    for (const item of config.menuManager) {
      if (item && item.name && typeof item.name === 'object' && typeof item.name.ta === 'string') {
        item.name.ta = sanitizeMenuTaText(item.id, item.name.ta);
      }
    }
  }

  if (Array.isArray(config.footerQuickLinks)) {
    for (const link of config.footerQuickLinks) {
      if (link && link.title && typeof link.title === 'object' && typeof link.title.ta === 'string') {
        link.title.ta = sanitizeMenuTaText(link.page || link.id, link.title.ta);
      }
    }
  }

  if (
    config.footerSubBand &&
    config.footerSubBand.buttonText &&
    typeof config.footerSubBand.buttonText === 'object' &&
    typeof config.footerSubBand.buttonText.ta === 'string'
  ) {
    const bt = config.footerSubBand.buttonText.ta;
    const corruptedBt = '\u0B85\u0BB1\u0BC1\u0DC0\u0B9F\u0BC8\u0BAF\u0BC8';
    if (bt.includes(corruptedBt)) {
      config.footerSubBand.buttonText.ta = bt.split(corruptedBt).join('அறுவடையை');
    } else if (SINHALA_CHAR_RE.test(bt)) {
      config.footerSubBand.buttonText.ta = 'அறுவடையை ஆராயுங்கள்';
    }
  }

  return config;
}
