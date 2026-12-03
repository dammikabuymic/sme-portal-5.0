export * from './types';
export * from './industryContentDefaults';
export * from './masterGroups';
export * from './runtimeRegistry';
import { profiles1 } from './profiles1';
import { profiles2 } from './profiles2';
import { profiles3 } from './profiles3';
import { IndustryProfile, IndustryType, MasterIndustryGroup } from './types';
import { MASTER_INDUSTRY_GROUPS } from './masterGroups';
import {
  getRuntimeIndustryTemplate,
  synthesizeIndustryProfileFromRuntime,
  synthesizeNeutralProfile
} from './runtimeRegistry';

export const INDUSTRY_PROFILES: Record<IndustryType, IndustryProfile> = {
  ...profiles1,
  ...profiles2,
  ...profiles3,
  // Backward compatibility alias mappings
  agri_organic: profiles1.spices_condiments || profiles1.agricultural_products,
  fashion_apparel: profiles1.apparel_fashion,
  handicraft_arts: profiles1.handicrafts_artisan,
  health_beauty: profiles2.beauty_cosmetics,
  electronics_home: profiles2.electronics_appliances,
  hardware_industry: profiles2.hardware_building,
  services_pro: profiles3.professional_services,
  printing_packaging: profiles3.printing_promotional,
  automotive_industrial: profiles2.automotive_parts,
  // Canonical Sri Lankan SME aliases
  coconut_oil: {
    ...profiles1.coconut_products,
    id: 'coconut_oil' as any,
    name: {
      en: 'Coconut Oil & Kernel Value-Added',
      si: 'පොල් තෙල් සහ කර්නල් ආශ්‍රිත නිෂ්පාදන',
      ta: 'தேங்காய் எண்ணெய் & விழுதான உற்பத்திப் பொருட்கள்'
    }
  },
  confectionery_bakery: {
    ...profiles1.bakery_confectionery,
    id: 'confectionery_bakery' as any
  },
  ayurveda_herbal: {
    ...profiles2.health_wellness,
    id: 'ayurveda_herbal' as any,
    name: {
      en: 'Ayurveda, Indigenous Herbal & Wellness',
      si: 'ආයුර්වේද සහ දේශීය ඖෂධ',
      ta: 'ஆயுர்வேத & பாரம்பரிய மூலிகை சுகாதாரம்'
    }
  },
  fruits_vegetables: {
    ...profiles1.agricultural_products,
    id: 'fruits_vegetables' as any,
    name: {
      en: 'Fresh Farm Produce, Fruits & Vegetables',
      si: 'නැවුම් එළවළු සහ පලතුරු',
      ta: 'புதிய பண்ணை பழங்கள் & காய்கறிகள்'
    }
  },
  gems_jewellery: {
    ...profiles1.jewellery_accessories,
    id: 'gems_jewellery' as any,
    name: {
      en: 'Ceylon Gems & Fine Handcrafted Jewellery',
      si: 'මැණික් සහ ස්වර්ණාභරණ',
      ta: 'மாணிக்கக் கற்கள் & ஆபரணங்கள்'
    }
  }
} as Record<IndustryType, IndustryProfile>;

export function hasIndustryProfile(industryId?: string): boolean {
  if (!industryId) return false;
  return Boolean(
    INDUSTRY_PROFILES[industryId as IndustryType] ||
    getRuntimeIndustryTemplate(industryId)
  );
}

export function getIndustryProfile(industryId?: string): IndustryProfile {
  if (!industryId) {
    const spiceRuntime = getRuntimeIndustryTemplate('spices_condiments');
    if (spiceRuntime) {
      return synthesizeIndustryProfileFromRuntime(spiceRuntime, INDUSTRY_PROFILES.spices_condiments);
    }
    return INDUSTRY_PROFILES.spices_condiments || INDUSTRY_PROFILES.food_beverage;
  }

  const runtimeTmpl = getRuntimeIndustryTemplate(industryId);
  const staticProf = INDUSTRY_PROFILES[industryId as IndustryType];
  if (runtimeTmpl) {
    return synthesizeIndustryProfileFromRuntime(runtimeTmpl, staticProf);
  }
  if (staticProf) {
    return staticProf;
  }
  return synthesizeNeutralProfile(industryId);
}

export function getMasterGroupForIndustry(industryId?: string): MasterIndustryGroup | undefined {
  const profile = getIndustryProfile(industryId);
  return MASTER_INDUSTRY_GROUPS.find(g => g.id === profile.group);
}
