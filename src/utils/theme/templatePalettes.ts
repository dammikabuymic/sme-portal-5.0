export interface ColorPalette {
  primary: string;
  primaryHover: string;
  secondary: string;
  bgMain: string;
  surface: string;
  textMain: string;
  textMuted: string;
  border: string;
}

export interface TemplateThemePair {
  name: string;
  light: ColorPalette;
  dark: ColorPalette;
}

export const TEMPLATE_DEFAULT_PALETTES: Record<string, TemplateThemePair> = {
  emerald: {
    name: 'High-Density Essentials Grid',
    light: {
      primary: '#059669',
      primaryHover: '#047857',
      secondary: '#064E3B',
      bgMain: '#F8FAF9',
      surface: '#FFFFFF',
      textMain: '#0F172A',
      textMuted: '#475569',
      border: '#E2E8F0'
    },
    dark: {
      primary: '#10B981',
      primaryHover: '#059669',
      secondary: '#065F46',
      bgMain: '#0B1110',
      surface: '#131D1B',
      textMain: '#F8FAFC',
      textMuted: '#94A3B8',
      border: '#1E2D29'
    }
  },
  minimalist: {
    name: 'Minimalist High-End Showcase',
    light: {
      primary: '#18181B',
      primaryHover: '#09090B',
      secondary: '#3F3F46',
      bgMain: '#FAFAFA',
      surface: '#FFFFFF',
      textMain: '#09090B',
      textMuted: '#52525B',
      border: '#E4E4E7'
    },
    dark: {
      primary: '#FAFAFA',
      primaryHover: '#E4E4E7',
      secondary: '#D4D4D8',
      bgMain: '#09090B',
      surface: '#141416',
      textMain: '#FAFAFA',
      textMuted: '#A1A1AA',
      border: '#27272A'
    }
  },
  sage: {
    name: 'Social-First Conversational Catalog',
    light: {
      primary: '#14533C',
      primaryHover: '#0F3F2D',
      secondary: '#1E6B4F',
      bgMain: '#F7F9F7',
      surface: '#FFFFFF',
      textMain: '#11221B',
      textMuted: '#4A6358',
      border: '#D8E4DD'
    },
    dark: {
      primary: '#34D399',
      primaryHover: '#10B981',
      secondary: '#065F46',
      bgMain: '#0D1512',
      surface: '#14221C',
      textMain: '#F2F7F4',
      textMuted: '#A7C4B5',
      border: '#1E3028'
    }
  },
  spice: {
    name: 'The Editorial Storyteller',
    light: {
      primary: '#B45309',
      primaryHover: '#92400E',
      secondary: '#78350F',
      bgMain: '#FDFBF7',
      surface: '#FFFFFF',
      textMain: '#2D1A0E',
      textMuted: '#6B4C35',
      border: '#EAE0D2'
    },
    dark: {
      primary: '#F59E0B',
      primaryHover: '#D97706',
      secondary: '#B45309',
      bgMain: '#15100D',
      surface: '#1F1813',
      textMain: '#FAF3EA',
      textMuted: '#D6B89C',
      border: '#35271E'
    }
  },
  gold: {
    name: 'The Classic Dynamic Boutique',
    light: {
      primary: '#B45309',
      primaryHover: '#92400E',
      secondary: '#78350F',
      bgMain: '#FAF8F5',
      surface: '#FFFFFF',
      textMain: '#1C1917',
      textMuted: '#57534E',
      border: '#E7E5E4'
    },
    dark: {
      primary: '#F59E0B',
      primaryHover: '#D97706',
      secondary: '#B45309',
      bgMain: '#11100E',
      surface: '#1C1917',
      textMain: '#FAFAF9',
      textMuted: '#A8A29E',
      border: '#2E2A26'
    }
  },
  nordic: {
    name: 'Nordic Raw Harvest Cabin',
    light: {
      primary: '#1B4332',
      primaryHover: '#143326',
      secondary: '#2D6A4F',
      bgMain: '#F7F5F0',
      surface: '#FFFFFF',
      textMain: '#1A241E',
      textMuted: '#4B5E54',
      border: '#E2DFD7'
    },
    dark: {
      primary: '#34D399',
      primaryHover: '#10B981',
      secondary: '#065F46',
      bgMain: '#111613',
      surface: '#18211C',
      textMain: '#F2F5F3',
      textMuted: '#9BB5A8',
      border: '#26342C'
    }
  },
  amber: {
    name: 'Amber Precision Craft Studio',
    light: {
      primary: '#B45309',
      primaryHover: '#92400E',
      secondary: '#78350F',
      bgMain: '#FCFBF7',
      surface: '#FFFFFF',
      textMain: '#1C1917',
      textMuted: '#57534E',
      border: '#E7E2D8'
    },
    dark: {
      primary: '#F59E0B',
      primaryHover: '#D97706',
      secondary: '#B45309',
      bgMain: '#0D0C0A',
      surface: '#181612',
      textMain: '#FAF7F0',
      textMuted: '#B8B0A0',
      border: '#2F291E'
    }
  },
  royal: {
    name: 'Royal Court Saffron Heritage',
    light: {
      primary: '#B45309',
      primaryHover: '#92400E',
      secondary: '#4A1C1A',
      bgMain: '#FDFBF7',
      surface: '#FFFFFF',
      textMain: '#241712',
      textMuted: '#6D4C3D',
      border: '#E9DFD3'
    },
    dark: {
      primary: '#F59E0B',
      primaryHover: '#D97706',
      secondary: '#78350F',
      bgMain: '#140F0C',
      surface: '#1E1713',
      textMain: '#FAF5EE',
      textMuted: '#D6C1B1',
      border: '#33261E'
    }
  },
  ocean: {
    name: 'Ocean Breeze Coastal Mineral',
    light: {
      primary: '#0369A1',
      primaryHover: '#075985',
      secondary: '#0F4C81',
      bgMain: '#F5F9FC',
      surface: '#FFFFFF',
      textMain: '#0F172A',
      textMuted: '#475569',
      border: '#DCE8F2'
    },
    dark: {
      primary: '#38BDF8',
      primaryHover: '#0EA5E9',
      secondary: '#0369A1',
      bgMain: '#08131B',
      surface: '#0F1F2B',
      textMain: '#F0F9FF',
      textMuted: '#94A3B8',
      border: '#1B3345'
    }
  },
  vintage: {
    name: 'Vintage Apothecary Catalog',
    light: {
      primary: '#78350F',
      primaryHover: '#451A03',
      secondary: '#292524',
      bgMain: '#FAF6EE',
      surface: '#FFFFFF',
      textMain: '#1C1917',
      textMuted: '#5C4D42',
      border: '#E2D9C8'
    },
    dark: {
      primary: '#D97706',
      primaryHover: '#B45309',
      secondary: '#78350F',
      bgMain: '#16110D',
      surface: '#211A14',
      textMain: '#F5F2EB',
      textMuted: '#B8A99A',
      border: '#33281F'
    }
  }
};

export const CURATED_PRESETS: Record<string, ColorPalette> = {
  'Ceylon Spice Gold': {
    primary: '#B45309',
    primaryHover: '#92400E',
    secondary: '#78350F',
    bgMain: '#FDFBF7',
    surface: '#FFFFFF',
    textMain: '#2D1A0E',
    textMuted: '#6B4C35',
    border: '#EAE0D2'
  },
  'Agri Green': {
    primary: '#059669',
    primaryHover: '#047857',
    secondary: '#064E3B',
    bgMain: '#F8FAF9',
    surface: '#FFFFFF',
    textMain: '#0F172A',
    textMuted: '#475569',
    border: '#E2E8F0'
  },
  'Modern Ocean': {
    primary: '#0369A1',
    primaryHover: '#075985',
    secondary: '#0F4C81',
    bgMain: '#F5F9FC',
    surface: '#FFFFFF',
    textMain: '#0F172A',
    textMuted: '#475569',
    border: '#DCE8F2'
  },
  'Corporate Slate': {
    primary: '#18181B',
    primaryHover: '#09090B',
    secondary: '#3F3F46',
    bgMain: '#FAFAFA',
    surface: '#FFFFFF',
    textMain: '#09090B',
    textMuted: '#52525B',
    border: '#E4E4E7'
  },
  'Luxury Emerald': {
    primary: '#14533C',
    primaryHover: '#0F3F2D',
    secondary: '#1E6B4F',
    bgMain: '#F7F9F7',
    surface: '#FFFFFF',
    textMain: '#11221B',
    textMuted: '#4A6358',
    border: '#D8E4DD'
  },
  'SME Vibrant Crimson': {
    primary: '#BE123C',
    primaryHover: '#9F1239',
    secondary: '#881337',
    bgMain: '#FFF5F7',
    surface: '#FFFFFF',
    textMain: '#1F1215',
    textMuted: '#6E4952',
    border: '#F5D0D8'
  }
};
