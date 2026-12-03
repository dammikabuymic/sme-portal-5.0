import { IndustryProfile, IndustryType } from "../types";
import { apparel_fashionProfile } from "./fashionArtisan/apparel_fashion";
import { footwear_leatherProfile } from "./fashionArtisan/footwear_leather";
import { jewellery_accessoriesProfile } from "./fashionArtisan/jewellery_accessories";
import { handicrafts_artisanProfile } from "./fashionArtisan/handicrafts_artisan";

export const fashionArtisanProfiles: Partial<Record<IndustryType, IndustryProfile>> = {
  apparel_fashion: apparel_fashionProfile,
  footwear_leather: footwear_leatherProfile,
  jewellery_accessories: jewellery_accessoriesProfile,
  handicrafts_artisan: handicrafts_artisanProfile,
};
