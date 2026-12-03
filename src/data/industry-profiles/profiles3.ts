import { IndustryProfile, IndustryType } from './types';
import { customRetailProfiles } from './groups/customRetailProfiles';
import { servicesBookingProfiles } from './groups/servicesBookingProfiles';

export { customRetailProfiles } from './groups/customRetailProfiles';
export { servicesBookingProfiles } from './groups/servicesBookingProfiles';

export const profiles3: Partial<Record<IndustryType, IndustryProfile>> = {
  ...customRetailProfiles,
  ...servicesBookingProfiles
};
