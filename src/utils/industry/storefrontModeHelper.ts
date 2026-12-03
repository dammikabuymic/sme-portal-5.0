import type { Config } from '../../types/config.types';

export const NON_SHIPPING_INDUSTRY_IDS = [
  'education_training',
  'professional_services',
  'repair_technical',
  'construction_home',
  'salon_personal_care',
  'tourism_travel',
  'rental_equipment'
] as const;

export type ServiceFulfillmentMode = 'facility' | 'onsite' | 'experience' | 'retail';

function normalizeIndustryKey(industryId?: string | null): string {
  return String(industryId || '')
    .trim()
    .toLowerCase()
    .replace(/[\s/]+/g, '_');
}

export function isNonShippingIndustry(industryId?: string | null): boolean {
  if (!industryId) return false;
  const raw = String(industryId).trim();
  if ((NON_SHIPPING_INDUSTRY_IDS as readonly string[]).includes(raw)) return true;
  const norm = normalizeIndustryKey(industryId);
  return (
    norm === 'experience-rental' ||
    norm === 'experience_rental' ||
    norm === 'experience_&_rental' ||
    norm === 'professional-services' ||
    norm === 'professional_services' ||
    norm === 'professional_&_local_services'
  );
}

export function getIndustryServiceMode(industryId?: string | null): ServiceFulfillmentMode {
  const id = String(industryId || '').trim();
  const norm = normalizeIndustryKey(industryId);
  if (
    id === 'salon_personal_care' ||
    id === 'tourism_travel' ||
    id === 'rental_equipment' ||
    norm === 'experience-rental' ||
    norm === 'experience_rental' ||
    norm === 'experience_&_rental'
  ) {
    return 'experience';
  }
  if (id === 'repair_technical' || id === 'construction_home') {
    return 'onsite';
  }
  if (
    id === 'education_training' ||
    id === 'professional_services' ||
    norm === 'professional-services' ||
    norm === 'professional_&_local_services'
  ) {
    return 'facility';
  }
  return 'retail';
}

export function isShippingLogisticsEnabled(config?: Partial<Config> | null): boolean {
  if (!config) return true;
  if (typeof config.enableShippingLogistics === 'boolean') {
    return config.enableShippingLogistics;
  }
  return !isNonShippingIndustry(config.industry || config.industrySector);
}

export function isProductPricesVisible(config?: Partial<Config> | null): boolean {
  if (!config) return true;
  return config.showProductPrices !== false;
}

export interface ServiceFulfillmentLabels {
  mode: ServiceFulfillmentMode;
  stepTitle: string;
  stepperLabel: string;
  paymentStepTitle: string;
  paymentStepperLabel: string;
  confirmStepperLabel: string;
  primaryFulfillmentValue: 'pickup' | 'delivery';
  secondaryFulfillmentValue: 'pickup' | 'delivery';
  primaryOptionLabel: string;
  primaryOptionDesc: string;
  secondaryOptionLabel: string;
  secondaryOptionDesc: string;
  venueSectionTitle: string;
  venueSectionSubtitle: string;
  venueAddressLabel: string;
  venueAddressPlaceholder: string;
  scheduleSectionTitle: string;
  scheduleSectionSubtitle: string;
  partyOrScopeLabel: string;
  partyOrScopePlaceholder: string;
  contactSectionTitle: string;
  contactSectionSubtitle: string;
  notesPlaceholder: string;
  // Step 3: Payment & Billing Details
  paymentMethodSectionTitle: string;
  paymentMethodSectionSubtitle: string;
  payAtVenueLabel: string;
  payAtVenueDesc: string;
  bankTransferTitle: string;
  bankTransferDesc: string;
  bankSlipReconcileNotice: string;
  billingSectionTitle: string;
  billingSectionSubtitle: string;
  billingSameAsClientLabel: string;
  billingSummaryPrefix: string;
  // Step navigation & Step 4 review
  continueToPaymentLabel: string;
  backToStep1Label: string;
  reviewCtaLabel: string;
  confirmStepTitle: string;
  confirmClientHeader: string;
  confirmItemsHeader: string;
  confirmCtaLabel: string;
}

export type FulfillmentLabels = ServiceFulfillmentLabels;

export function getServiceFulfillmentLabels(industryId?: string | null): ServiceFulfillmentLabels {
  const mode = getIndustryServiceMode(industryId);
  if (mode === 'experience') {
    return {
      mode,
      stepTitle: 'Experience & Venue Reservation',
      stepperLabel: '2. Experience & Venue Reservation',
      paymentStepTitle: 'Payment & Billing Details',
      paymentStepperLabel: '3. Payment & Billing Details',
      confirmStepperLabel: '4. Review & Confirm',
      primaryFulfillmentValue: 'pickup',
      secondaryFulfillmentValue: 'delivery',
      primaryOptionLabel: 'Experience at Our Location / Venue',
      primaryOptionDesc: 'Salon session, tour departure, studio visit, or equipment counter check-in on-site',
      secondaryOptionLabel: 'Requested Off-Site / Pickup Point',
      secondaryOptionDesc: 'Coordinate a hotel lobby, private venue, or custom equipment drop-off point',
      venueSectionTitle: 'A. Experience Format & Venue Selection',
      venueSectionSubtitle: 'Choose whether your reservation takes place at our host venue or a coordinated off-site location.',
      venueAddressLabel: 'Off-Site Venue / Hotel / Meeting Point (Optional)',
      venueAddressPlaceholder: 'e.g. Galle Face Hotel Lobby, Colombo 03 or Private Villa Address',
      scheduleSectionTitle: 'B. Preferred Date, Time Slot & Guest Count',
      scheduleSectionSubtitle: 'Specify your preferred session date, time window, and guest or rental duration requirements.',
      partyOrScopeLabel: 'Guests / Participants / Rental Duration',
      partyOrScopePlaceholder: 'e.g. 2 guests, 2-hour session / 3-day rental',
      contactSectionTitle: 'C. Primary Reservation Contact & Guest Details',
      contactSectionSubtitle: 'Used for venue check-in passes, booking confirmation, and official digital receipts.',
      notesPlaceholder: 'Special requests, dietary or accessibility notes, or rental gear sizing preferences...',
      paymentMethodSectionTitle: 'A. Reservation Settlement & Payment Method',
      paymentMethodSectionSubtitle: 'Select how you wish to settle your venue booking, slot deposit, or rental balance.',
      payAtVenueLabel: 'Pay at Venue / Experience Location',
      payAtVenueDesc: 'Settle in cash or card upon venue arrival / reservation check-in at our studio, tour departure, or rental counter.',
      bankTransferTitle: 'Direct Bank Transfer (Slot Deposit / Prepayment)',
      bankTransferDesc: 'Transfer directly to our corporate bank account to lock in your reserved date and venue slot.',
      bankSlipReconcileNotice: 'Our reservations desk will reconcile your uploaded bank slip and booking reference details against our bank statement before confirming your reserved venue slot.',
      billingSectionTitle: 'B. Billing & Tax Receipt Details',
      billingSectionSubtitle: 'Confirm the individual or corporate entity details for your official reservation receipt.',
      billingSameAsClientLabel: 'Billing address is same as primary reservation contact',
      billingSummaryPrefix: 'Reservation receipt & invoice issued to',
      continueToPaymentLabel: 'Continue to Payment & Billing Details',
      backToStep1Label: 'Back to Experience & Venue Reservation',
      reviewCtaLabel: 'Review Reservation Details',
      confirmStepTitle: 'Review & Confirm Reservation',
      confirmClientHeader: 'Primary Guest & Venue Reservation',
      confirmItemsHeader: 'Reserved Experiences & Venue Packages',
      confirmCtaLabel: 'Confirm & Reserve Experience'
    };
  }

  if (mode === 'onsite') {
    return {
      mode,
      stepTitle: 'Service & Session Reservation',
      stepperLabel: '2. Service & Session Reservation',
      paymentStepTitle: 'Payment & Billing Details',
      paymentStepperLabel: '3. Payment & Billing Details',
      confirmStepperLabel: '4. Review & Confirm',
      primaryFulfillmentValue: 'delivery',
      secondaryFulfillmentValue: 'pickup',
      primaryOptionLabel: 'Service at Client Location',
      primaryOptionDesc: 'Certified specialist or field engineer visits your premises or project site',
      secondaryOptionLabel: 'Consultation / Drop-Off at Our Facility',
      secondaryOptionDesc: 'Meet our specialists or bring your unit to our dedicated service facility',
      venueSectionTitle: 'A. Service Engagement & Location Mode',
      venueSectionSubtitle: 'Select an on-site service visit at your premises or an in-person workshop consultation.',
      venueAddressLabel: 'Client Service Site / Premises Address (Optional)',
      venueAddressPlaceholder: 'e.g. No. 45/A Temple Road, Colombo 03 (Access / Gate instructions)',
      scheduleSectionTitle: 'B. Appointment Window & Service Scope',
      scheduleSectionSubtitle: 'Indicate your preferred inspection date, arrival slot, and technical or project scope.',
      partyOrScopeLabel: 'Unit / System / Project Scope',
      partyOrScopePlaceholder: 'e.g. 2 AC units / Ground floor inspection & diagnostics',
      contactSectionTitle: 'C. Primary Client & Site Contact Details',
      contactSectionSubtitle: 'Used for technician dispatch updates, site arrival coordination, and completion sign-off.',
      notesPlaceholder: 'Fault symptoms, site access instructions, parking notes, or urgent timing...',
      paymentMethodSectionTitle: 'A. Service Settlement & Payment Method',
      paymentMethodSectionSubtitle: 'Choose how you prefer to settle your consultation, inspection, or service invoice.',
      payAtVenueLabel: 'Pay on Delivery / Service Visit',
      payAtVenueDesc: 'Settle after your on-site service visit or consultation completion, or at our facility counter.',
      bankTransferTitle: 'Direct Bank Transfer (Booking Advance / Settlement)',
      bankTransferDesc: 'Transfer directly to our corporate bank account for scheduled appointment dispatch or project advance.',
      bankSlipReconcileNotice: 'Our service coordinator will verify your uploaded bank slip and appointment reference before confirming your scheduled technician session.',
      billingSectionTitle: 'B. Billing & Invoice Details',
      billingSectionSubtitle: 'Specify personal or corporate billing details for your official service tax invoice.',
      billingSameAsClientLabel: 'Billing address is same as primary client contact',
      billingSummaryPrefix: 'Service tax invoice issued to',
      continueToPaymentLabel: 'Continue to Payment & Billing Details',
      backToStep1Label: 'Back to Service & Session Reservation',
      reviewCtaLabel: 'Review Appointment Details',
      confirmStepTitle: 'Review & Confirm Reservation',
      confirmClientHeader: 'Primary Client & Service Appointment',
      confirmItemsHeader: 'Selected Services & Work Packages',
      confirmCtaLabel: 'Confirm & Book Appointment'
    };
  }

  if (mode === 'facility') {
    return {
      mode,
      stepTitle: 'Service & Session Reservation',
      stepperLabel: '2. Service & Session Reservation',
      paymentStepTitle: 'Payment & Billing Details',
      paymentStepperLabel: '3. Payment & Billing Details',
      confirmStepperLabel: '4. Review & Confirm',
      primaryFulfillmentValue: 'pickup',
      secondaryFulfillmentValue: 'delivery',
      primaryOptionLabel: 'At Our Facility / Office',
      primaryOptionDesc: 'In-person consultation, training session, or reserved meeting room on-site',
      secondaryOptionLabel: 'At Client Location / Remote Session',
      secondaryOptionDesc: 'Scheduled visit at your corporate premises or hosted virtual session',
      venueSectionTitle: 'A. Session Format & Engagement Venue',
      venueSectionSubtitle: 'Select an in-person facility appointment or an on-site / virtual consultation.',
      venueAddressLabel: 'Client Office / Venue or Virtual Preference (Optional)',
      venueAddressPlaceholder: 'e.g. Client Boardroom, WTC Tower or Google Meet / Zoom link',
      scheduleSectionTitle: 'B. Preferred Date, Time Window & Attendance',
      scheduleSectionSubtitle: 'Specify your preferred session date, time slot, and attendee or advisory scope.',
      partyOrScopeLabel: 'Attendees / Session Count / Program Track',
      partyOrScopePlaceholder: 'e.g. 1 attendee / 4-person executive workshop',
      contactSectionTitle: 'C. Primary Client & Booking Contact Details',
      contactSectionSubtitle: 'Used for calendar invites, facility passes, and official fee invoicing.',
      notesPlaceholder: 'Agenda topics, presenter requirements, or scheduling preferences...',
      paymentMethodSectionTitle: 'A. Fee Settlement & Payment Method',
      paymentMethodSectionSubtitle: 'Select your preferred payment method for consultation fees or program registration.',
      payAtVenueLabel: 'Pay on Delivery / Service Visit',
      payAtVenueDesc: 'Settle at our reception desk or upon service visit / consultation completion.',
      bankTransferTitle: 'Direct Bank Transfer (Session Retainer / Registration)',
      bankTransferDesc: 'Transfer directly to our corporate bank account to confirm your session slot or seat allocation.',
      bankSlipReconcileNotice: 'Our administrative desk will reconcile your uploaded bank slip against the session reference before confirming your appointment.',
      billingSectionTitle: 'B. Billing & Tax Invoice Details',
      billingSectionSubtitle: 'Confirm personal or corporate entity details for official fee invoicing.',
      billingSameAsClientLabel: 'Billing address is same as primary client contact',
      billingSummaryPrefix: 'Official invoice issued to',
      continueToPaymentLabel: 'Continue to Payment & Billing Details',
      backToStep1Label: 'Back to Service & Session Reservation',
      reviewCtaLabel: 'Review Session Details',
      confirmStepTitle: 'Review & Confirm Reservation',
      confirmClientHeader: 'Primary Client & Session Reservation',
      confirmItemsHeader: 'Reserved Services & Advisory Sessions',
      confirmCtaLabel: 'Confirm & Book Appointment'
    };
  }

  return {
    mode: 'retail',
    stepTitle: 'Shipping & Delivery',
    stepperLabel: '2. Shipping & Delivery',
    paymentStepTitle: 'Payment Method',
    paymentStepperLabel: '3. Payment Method',
    confirmStepperLabel: '4. Review & Confirm Order',
    primaryFulfillmentValue: 'delivery',
    secondaryFulfillmentValue: 'pickup',
    primaryOptionLabel: 'Home Delivery',
    primaryOptionDesc: 'Islandwide courier dispatch to your doorstep',
    secondaryOptionLabel: 'Store Pickup (Free)',
    secondaryOptionDesc: 'Collect directly from our store counter',
    venueSectionTitle: 'A. Fulfillment & Delivery Options',
    venueSectionSubtitle: 'Choose home courier delivery or self collection at our store.',
    venueAddressLabel: 'Delivery Address',
    venueAddressPlaceholder: 'Enter full delivery address',
    scheduleSectionTitle: 'B. Delivery Speed',
    scheduleSectionSubtitle: 'Select courier dispatch speed.',
    partyOrScopeLabel: 'Delivery Instructions',
    partyOrScopePlaceholder: 'Optional notes for courier',
    contactSectionTitle: 'C. Recipient Contact Details',
    contactSectionSubtitle: 'Used for courier updates and order confirmation.',
    notesPlaceholder: 'e.g. Leave with security guard, call before delivery, etc.',
    paymentMethodSectionTitle: 'A. Payment Method',
    paymentMethodSectionSubtitle: 'Select your preferred payment method to complete checkout.',
    payAtVenueLabel: 'Cash on Delivery (COD)',
    payAtVenueDesc: 'Pay in cash to the delivery driver upon receiving your package.',
    bankTransferTitle: 'Direct Bank Transfer',
    bankTransferDesc: 'Deposit or transfer directly to our corporate bank account.',
    bankSlipReconcileNotice: 'Our administrative accounts desk will verify your uploaded bank slip and reference details against the bank statement before dispatching items.',
    billingSectionTitle: 'B. Billing Address Details',
    billingSectionSubtitle: 'Confirm where your order receipt and invoice should be billed.',
    billingSameAsClientLabel: 'Billing address is the same as shipping address',
    billingSummaryPrefix: 'Will bill to',
    continueToPaymentLabel: 'Continue to Payment',
    backToStep1Label: 'Back to Shipping',
    reviewCtaLabel: 'Review Order Details',
    confirmStepTitle: 'Review & Confirm Order',
    confirmClientHeader: 'Customer Details',
    confirmItemsHeader: 'Order Items',
    confirmCtaLabel: 'Confirm & Place Order'
  };
}

export function getFulfillmentLabels(
  industryId?: string | null,
  isShippingEnabled: boolean = true
): ServiceFulfillmentLabels {
  if (isShippingEnabled) {
    return getServiceFulfillmentLabels('retail');
  }
  return getServiceFulfillmentLabels(industryId);
}
