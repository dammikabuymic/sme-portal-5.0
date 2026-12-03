import { SectorCopyTuple } from './industryFooterSectorTypes';
import {
  getFoodAgricultureDefaults,
  getFashionArtisanDefaults,
  getConsumerProductsDefaults
} from './industryFooterSectorDefaultsPart1';
import {
  getTradeIndustrialDefaults,
  getServicesExperienceDefaults,
  getFallbackSectorDefaults
} from './industryFooterSectorDefaultsPart2';

export type { IndustryPolicyItem, SectorCopyTuple } from './industryFooterSectorTypes';
export { SECTOR_COPY_BY_INDUSTRY } from './industryFooterSectorMap';

export function getGroupDefaults(groupId: string, cleanName: string, siName: string, taName: string): SectorCopyTuple {
  switch (groupId) {
    case 'FOOD & AGRICULTURE':
      return getFoodAgricultureDefaults(cleanName, siName, taName);
    case 'FASHION & ARTISAN':
      return getFashionArtisanDefaults(cleanName, siName, taName);
    case 'CONSUMER PRODUCTS':
      return getConsumerProductsDefaults(cleanName, siName, taName);
    case 'TRADE & INDUSTRIAL':
    case 'CUSTOM & COMMERCIAL PRODUCTION':
      return getTradeIndustrialDefaults(cleanName, siName, taName);
    case 'PROFESSIONAL & LOCAL SERVICES':
    case 'EXPERIENCE & RENTAL':
      return getServicesExperienceDefaults(cleanName, siName, taName);
    default:
      return getFallbackSectorDefaults(cleanName, siName, taName);
  }
}
