import { IndustryProfile, IndustryType } from './types';
import { foodAgricultureProfiles } from './groups/foodAgricultureProfiles';
import { fashionArtisanProfiles } from './groups/fashionArtisanProfiles';

export { foodAgricultureProfiles } from './groups/foodAgricultureProfiles';
export { fashionArtisanProfiles } from './groups/fashionArtisanProfiles';

export const profiles1: Partial<Record<IndustryType, IndustryProfile>> = {
  ...foodAgricultureProfiles,
  ...fashionArtisanProfiles
};
