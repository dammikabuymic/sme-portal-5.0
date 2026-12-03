import { IndustryProfile, IndustryType } from "../types";
import { food_beverageProfile } from "./foodAgriculture/food_beverage";
import { tea_coffeeProfile } from "./foodAgriculture/tea_coffee";
import { spices_condimentsProfile } from "./foodAgriculture/spices_condiments";
import { coconut_productsProfile } from "./foodAgriculture/coconut_products";
import { agricultural_productsProfile } from "./foodAgriculture/agricultural_products";
import { organic_naturalProfile } from "./foodAgriculture/organic_natural";
import { bakery_confectioneryProfile } from "./foodAgriculture/bakery_confectionery";

export const foodAgricultureProfiles: Partial<Record<IndustryType, IndustryProfile>> = {
  food_beverage: food_beverageProfile,
  tea_coffee: tea_coffeeProfile,
  spices_condiments: spices_condimentsProfile,
  coconut_products: coconut_productsProfile,
  agricultural_products: agricultural_productsProfile,
  organic_natural: organic_naturalProfile,
  bakery_confectionery: bakery_confectioneryProfile,
};
