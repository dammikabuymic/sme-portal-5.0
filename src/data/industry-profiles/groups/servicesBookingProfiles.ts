import { IndustryProfile, IndustryType } from "../types";
import { education_trainingProfile } from "./servicesBooking/education_training";
import { professional_servicesProfile } from "./servicesBooking/professional_services";
import { repair_technicalProfile } from "./servicesBooking/repair_technical";
import { construction_homeProfile } from "./servicesBooking/construction_home";
import { salon_personal_careProfile } from "./servicesBooking/salon_personal_care";
import { tourism_travelProfile } from "./servicesBooking/tourism_travel";
import { rental_equipmentProfile } from "./servicesBooking/rental_equipment";

export const servicesBookingProfiles: Partial<Record<IndustryType, IndustryProfile>> = {
  education_training: education_trainingProfile,
  professional_services: professional_servicesProfile,
  repair_technical: repair_technicalProfile,
  construction_home: construction_homeProfile,
  salon_personal_care: salon_personal_careProfile,
  tourism_travel: tourism_travelProfile,
  rental_equipment: rental_equipmentProfile,
};
