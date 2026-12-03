import { useState, useEffect } from 'react';
import { StorefrontCartProps } from './types';
import { isShippingLogisticsEnabled } from '../../utils/industry/storefrontModeHelper';

const SPAM_KEYWORDS = ['test', 'fake', 'abc', 'asd', 'xyz', 'qwe', 'none', 'null', 'undefined', 'dummy', 'junk', 'customer', 'guest', 'asdf', 'zxcv', 'qwer', '12345'];

export const isSpamText = (text: string): boolean => {
  const clean = text.trim().toLowerCase();
  if (clean.length < 2) return true;
  if (/^(.)\1+$/.test(clean)) return true;
  return SPAM_KEYWORDS.some(k => clean === k || (clean.length < 5 && clean.includes(k)));
};

export const isFakePhone = (phone: string): boolean => {
  const clean = phone.replace(/[^0-9]/g, '');
  if (clean.length < 9 || clean.length > 12) return true;
  if (/^(.)\1+$/.test(clean.substring(2))) return true;
  if ('1234567890'.includes(clean) || '0123456789'.includes(clean)) return true;
  return false;
};

export interface DeliveryValidationErrors {
  firstName?: string;
  surname?: string;
  phone?: string;
  email?: string;
  addrHomeNo?: string;
  addrStreet?: string;
  addrLine1?: string;
  postalCode?: string;
  general?: string;
}

export function useCartState({
  cart,
  db,
  isCheckingOut,
  custName,
  custFirstName = '',
  custSurname = '',
  custPhone,
  custEmail = '',
  custAddress,
  addrHomeNo = '',
  addrStreet = '',
  addrLine1 = '',
  addrLine2 = '',
  postalCode = '',
  fulfillmentType
}: StorefrontCartProps) {
  const [checkoutStep, setCheckoutStep] = useState<1 | 2 | 3>(1);
  const [deliverySpeed, setDeliverySpeed] = useState<'standard' | 'express'>('standard');
  const [billingSameAsShipping, setBillingSameAsShipping] = useState(true);
  const [billingName, setBillingName] = useState('');
  const [billingAddress, setBillingAddress] = useState('');
  const [isAddressConfirmed, setIsAddressConfirmed] = useState(false);
  const [promoCodeInput, setPromoCodeInput] = useState('');
  const [appliedPromo, setAppliedPromo] = useState<{ code: string; discountPercent: number } | null>(null);
  const [promoError, setPromoError] = useState('');
  const [validationErrors, setValidationErrors] = useState<DeliveryValidationErrors>({});

  // Service & Experience Reservation Schedule Details (when shipping logistics disabled)
  const [reservationDate, setReservationDate] = useState('');
  const [reservationTimeSlot, setReservationTimeSlot] = useState('Flexible / Any Time');
  const [reservationPartyOrScope, setReservationPartyOrScope] = useState('');
  const [reservationVenueLocation, setReservationVenueLocation] = useState('');

  useEffect(() => {
    if (!isCheckingOut) {
      setCheckoutStep(1);
      setIsAddressConfirmed(false);
      setValidationErrors({});
    }
  }, [isCheckingOut]);

  const subtotal = cart.reduce((sum, item) => sum + ((item.unitPrice || item.price || 0) * item.quantity), 0);
  const discountAmount = appliedPromo ? (subtotal * appliedPromo.discountPercent) / 100 : 0;
  const netSubtotal = Math.max(0, subtotal - discountAmount);

  const totalWeightKg = cart.reduce((sum, item) => {
    const p = db?.products?.find((prod: any) => prod.id === item.productId);
    const itemWeight = p?.weight || 0.25;
    return sum + (itemWeight * item.quantity);
  }, 0);

  const shippingEnabled = isShippingLogisticsEnabled(db?.config);
  const baseWeightThresholdKg = 1.0;
  const baseDeliveryFee = 350;
  const additionalWeightKg = Math.max(0, Math.ceil(totalWeightKg - baseWeightThresholdKg));
  const speedFee = (shippingEnabled && fulfillmentType === 'delivery' && deliverySpeed === 'express') ? 200 : 0;
  const deliveryFee = (!shippingEnabled || fulfillmentType === 'pickup')
    ? 0
    : baseDeliveryFee + (additionalWeightKg * 100) + speedFee;

  const grandTotal = netSubtotal + deliveryFee;

  const handleApplyPromo = () => {
    setPromoError('');
    if (!promoCodeInput.trim()) return;
    const clean = promoCodeInput.trim().toUpperCase();
    if (clean === 'WELCOME10') {
      setAppliedPromo({ code: 'WELCOME10', discountPercent: 10 });
    } else if (clean === 'CEYLON20') {
      setAppliedPromo({ code: 'CEYLON20', discountPercent: 20 });
    } else {
      setPromoError('Invalid coupon code');
    }
  };

  const validateDeliveryDetails = (): { isValid: boolean; errors: DeliveryValidationErrors } => {
    const errors: DeliveryValidationErrors = {};

    const fn = custFirstName.trim() || custName.trim().split(' ')[0] || '';
    if (!fn) {
      errors.firstName = 'First name is required before proceeding.';
    } else if (fn.length < 2) {
      errors.firstName = 'First name must have at least 2 characters.';
    } else if (isSpamText(fn)) {
      errors.firstName = 'Please enter a valid personal first name.';
    }

    const sn = custSurname.trim() || custName.trim().split(' ').slice(1).join(' ') || '';
    if (!sn) {
      errors.surname = 'Surname is required before proceeding.';
    } else if (sn.length < 2) {
      errors.surname = 'Surname must have at least 2 characters.';
    } else if (isSpamText(sn)) {
      errors.surname = 'Please enter a valid family surname.';
    }

    const phoneClean = custPhone.replace(/[^0-9]/g, '');
    if (!custPhone.trim()) {
      errors.phone = 'Mobile contact number is required before proceeding.';
    } else if (phoneClean.length < 9 || phoneClean.length > 12) {
      errors.phone = 'Please enter a valid 10-digit mobile number (e.g. 0771234567).';
    } else if (isFakePhone(custPhone)) {
      errors.phone = 'Please enter an active, non-placeholder mobile number.';
    }

    if (custEmail.trim()) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(custEmail.trim())) {
        errors.email = 'Please provide a valid email format (e.g. name@domain.com).';
      }
    }

    if (shippingEnabled && fulfillmentType === 'delivery') {
      if (!addrHomeNo.trim() && !custAddress.trim()) {
        errors.addrHomeNo = 'Home or apartment number is required before proceeding.';
      }

      if (!addrStreet.trim() && !custAddress.trim()) {
        errors.addrStreet = 'Street or building name is required before proceeding.';
      }

      if (!addrLine1.trim() && !custAddress.trim()) {
        errors.addrLine1 = 'Area, city, or locality name is required before proceeding.';
      }

      const cleanPostal = postalCode.trim().replace(/[^0-9]/g, '');
      if (!cleanPostal && !custAddress.trim()) {
        errors.postalCode = 'Postal code is required before proceeding.';
      } else if (cleanPostal && (cleanPostal.length < 4 || cleanPostal.length > 6)) {
        errors.postalCode = 'Postal code should be 4 to 5 digits.';
      }
    }

    const isValid = Object.keys(errors).length === 0;
    if (!isValid) {
      errors.general = 'Please complete all required fields with valid details before proceeding.';
    }
    return { isValid, errors };
  };

  const validateStep1 = (): boolean => {
    const { isValid, errors } = validateDeliveryDetails();
    setValidationErrors(errors);
    return isValid;
  };

  return {
    checkoutStep, setCheckoutStep,
    deliverySpeed, setDeliverySpeed,
    billingSameAsShipping, setBillingSameAsShipping,
    billingName, setBillingName,
    billingAddress, setBillingAddress,
    isAddressConfirmed, setIsAddressConfirmed,
    promoCodeInput, setPromoCodeInput,
    appliedPromo, setAppliedPromo,
    promoError,
    subtotal, discountAmount, netSubtotal,
    totalWeightKg, deliveryFee, grandTotal,
    shippingEnabled,
    reservationDate, setReservationDate,
    reservationTimeSlot, setReservationTimeSlot,
    reservationPartyOrScope, setReservationPartyOrScope,
    reservationVenueLocation, setReservationVenueLocation,
    validationErrors, setValidationErrors,
    validateDeliveryDetails,
    handleApplyPromo,
    validateStep1
  };
}
