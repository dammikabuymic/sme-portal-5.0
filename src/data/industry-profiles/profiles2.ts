import { IndustryProfile, IndustryType } from './types';
import { consumerProfiles } from './groups/consumerProfiles';
import { tradeIndustrialProfiles } from './groups/tradeIndustrialProfiles';

export { consumerProfiles } from './groups/consumerProfiles';
export { tradeIndustrialProfiles } from './groups/tradeIndustrialProfiles';

export const profiles2: Partial<Record<IndustryType, IndustryProfile>> = {
  ...consumerProfiles,
  ...tradeIndustrialProfiles
};
