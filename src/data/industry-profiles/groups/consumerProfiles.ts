import { IndustryProfile, IndustryType } from "../types";
import { beauty_cosmeticsProfile } from "./consumer/beauty_cosmetics";
import { health_wellnessProfile } from "./consumer/health_wellness";
import { home_kitchenProfile } from "./consumer/home_kitchen";
import { furniture_interiorProfile } from "./consumer/furniture_interior";
import { electronics_appliancesProfile } from "./consumer/electronics_appliances";
import { computer_mobileProfile } from "./consumer/computer_mobile";

export const consumerProfiles: Partial<Record<IndustryType, IndustryProfile>> = {
  beauty_cosmetics: beauty_cosmeticsProfile,
  health_wellness: health_wellnessProfile,
  home_kitchen: home_kitchenProfile,
  furniture_interior: furniture_interiorProfile,
  electronics_appliances: electronics_appliancesProfile,
  computer_mobile: computer_mobileProfile,
};
