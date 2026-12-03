import { IndustryProfile, IndustryType } from "../types";
import { printing_promotionalProfile } from "./customRetail/printing_promotional";
import { flowers_giftsProfile } from "./customRetail/flowers_gifts";
import { pet_productsProfile } from "./customRetail/pet_products";

export const customRetailProfiles: Partial<Record<IndustryType, IndustryProfile>> = {
  printing_promotional: printing_promotionalProfile,
  flowers_gifts: flowers_giftsProfile,
  pet_products: pet_productsProfile,
};
