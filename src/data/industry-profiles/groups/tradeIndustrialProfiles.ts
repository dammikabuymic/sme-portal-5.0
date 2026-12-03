import { IndustryProfile, IndustryType } from "../types";
import { hardware_buildingProfile } from "./tradeIndustrial/hardware_building";
import { automotive_partsProfile } from "./tradeIndustrial/automotive_parts";
import { wholesale_distributionProfile } from "./tradeIndustrial/wholesale_distribution";
import { industrial_machineryProfile } from "./tradeIndustrial/industrial_machinery";

export const tradeIndustrialProfiles: Partial<Record<IndustryType, IndustryProfile>> = {
  hardware_building: hardware_buildingProfile,
  automotive_parts: automotive_partsProfile,
  wholesale_distribution: wholesale_distributionProfile,
  industrial_machinery: industrial_machineryProfile,
};
