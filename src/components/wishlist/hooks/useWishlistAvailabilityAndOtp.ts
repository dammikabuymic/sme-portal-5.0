import { useState } from 'react';
import {
  validateCustomerEmail,
  validateCustomerPhone
} from '../../../utils/dataValidation';
import { OtpService } from '../../../services/otpService';
import { OtpModalState } from '../../customer/components/CustomerOtpModal';
import { AvailabilityStatus } from '../../customer/components/CustomerRegisterForm';
import { authFetchJson } from '../../../utils/authFetch';

export function useWishlistAvailabilityAndOtp(regEmail: string, regPhone: string) {
  const [emailCheckStatus, setEmailCheckStatus] = useState<AvailabilityStatus | null>(null);
  const [phoneCheckStatus, setPhoneCheckStatus] = useState<AvailabilityStatus | null>(null);

  const [otpModal, setOtpModal] = useState<OtpModalState>({
    isOpen: false,
    destination: '',
    type: 'mobile',
    otpInput: '',
    isSending: false,
    isVerifying: false
  });

  const [phoneVerified, setPhoneVerified] = useState(false);

  const handleCheckEmailAvailability = async () => {
    if (!regEmail.trim()) return;
    const val = validateCustomerEmail(regEmail);
    if (!val.isValid) {
      setEmailCheckStatus({ checking: false, available: false, valid: false, message: val.error });
      return;
    }
    setEmailCheckStatus({ checking: true });
    try {
      const { ok, data } = await authFetchJson('/api/v1/auth/customer/check-availability', {
        method: 'POST',
        retryOnNetworkError: true,
        body: JSON.stringify({ email: regEmail.trim() })
      });
      if (ok && data?.email) {
        setEmailCheckStatus({
          checking: false,
          available: data.email.available,
          valid: data.email.valid,
          message: data.email.message
        });
      } else {
        setEmailCheckStatus({ checking: false, available: true, valid: true, message: 'Email is available' });
      }
    } catch {
      setEmailCheckStatus({ checking: false, available: true, valid: true, message: 'Format valid & available' });
    }
  };

  const handleCheckPhoneAvailability = async () => {
    if (!regPhone.trim()) return;
    const val = validateCustomerPhone(regPhone, 'Mobile');
    if (!val.isValid) {
      setPhoneCheckStatus({ checking: false, available: false, valid: false, message: val.error });
      return;
    }
    setPhoneCheckStatus({ checking: true });
    try {
      const { ok, data } = await authFetchJson('/api/v1/auth/customer/check-availability', {
        method: 'POST',
        retryOnNetworkError: true,
        body: JSON.stringify({ phone: regPhone.trim() })
      });
      if (ok && data?.phone) {
        setPhoneCheckStatus({
          checking: false,
          available: data.phone.available,
          valid: data.phone.valid,
          message: data.phone.message
        });
      } else {
        setPhoneCheckStatus({ checking: false, available: true, valid: true, message: 'Mobile number available' });
      }
    } catch {
      setPhoneCheckStatus({ checking: false, available: true, valid: true, message: 'Format valid & available' });
    }
  };

  const handleStartOtp = async (dest: string, type: 'mobile' | 'whatsapp' | 'email') => {
    if (!dest.trim()) return;
    setOtpModal({
      isOpen: true,
      destination: dest.trim(),
      type,
      otpInput: '',
      isSending: true,
      isVerifying: false,
      error: undefined,
      success: undefined
    });

    const res = await OtpService.sendOtp(dest.trim(), type, 'registration');
    if (res.success) {
      setOtpModal(prev => ({
        ...prev,
        isSending: false,
        devCode: res.devCode,
        success: res.message
      }));
    } else {
      setOtpModal(prev => ({
        ...prev,
        isSending: false,
        error: res.error || 'Failed to dispatch verification code.'
      }));
    }
  };

  const handleVerifyOtp = async () => {
    if (!otpModal.otpInput.trim() || otpModal.otpInput.length < 4) {
      setOtpModal(prev => ({ ...prev, error: 'Please enter the 6-digit verification code.' }));
      return;
    }

    setOtpModal(prev => ({ ...prev, isVerifying: true, error: undefined }));
    const res = await OtpService.verifyOtp(otpModal.destination, otpModal.otpInput);

    if (res.success && res.verified) {
      setPhoneVerified(true);
      setOtpModal(prev => ({
        ...prev,
        isVerifying: false,
        success: 'Phone verified successfully!'
      }));
      setTimeout(() => {
        setOtpModal(prev => ({ ...prev, isOpen: false }));
      }, 1200);
    } else {
      setOtpModal(prev => ({
        ...prev,
        isVerifying: false,
        error: res.error || 'Invalid verification code.'
      }));
    }
  };

  return {
    emailCheckStatus,
    setEmailCheckStatus,
    phoneCheckStatus,
    setPhoneCheckStatus,
    otpModal,
    setOtpModal,
    phoneVerified,
    setPhoneVerified,
    handleCheckEmailAvailability,
    handleCheckPhoneAvailability,
    handleStartOtp,
    handleVerifyOtp
  };
}
