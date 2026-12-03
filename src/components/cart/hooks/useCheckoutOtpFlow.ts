import { useState } from 'react';
import { validateCustomerEmail, validateCustomerPhone } from '../../../utils/dataValidation';
import { OtpService } from '../../../services/otpService';
import { OtpModalState } from '../../customer/components/CustomerOtpModal';
import { AvailabilityStatus, ChannelVerificationStatus } from '../../customer/components/CustomerRegisterForm';

export function useCheckoutOtpFlow() {
  // Live availability states
  const [emailCheckStatus, setEmailCheckStatus] = useState<AvailabilityStatus | null>(null);
  const [phoneCheckStatus, setPhoneCheckStatus] = useState<AvailabilityStatus | null>(null);

  // Interactive OTP state
  const [otpModal, setOtpModal] = useState<OtpModalState>({
    isOpen: false,
    destination: '',
    type: 'mobile',
    otpInput: '',
    isSending: false,
    isVerifying: false
  });

  const [verifiedChannels, setVerifiedChannels] = useState<ChannelVerificationStatus>({});

  const handleCheckEmailAvailability = async (email: string) => {
    if (!email.trim()) return;
    const val = validateCustomerEmail(email);
    if (!val.isValid) {
      setEmailCheckStatus({ checking: false, available: false, valid: false, message: val.error });
      return;
    }
    setEmailCheckStatus({ checking: true });
    try {
      const res = await fetch('/api/v1/auth/customer/check-availability', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim() })
      });
      const data = await res.json();
      if (data.email) {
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

  const handleCheckPhoneAvailability = async (phone: string) => {
    if (!phone.trim()) return;
    const val = validateCustomerPhone(phone, 'Mobile');
    if (!val.isValid) {
      setPhoneCheckStatus({ checking: false, available: false, valid: false, message: val.error });
      return;
    }
    setPhoneCheckStatus({ checking: true });
    try {
      const res = await fetch('/api/v1/auth/customer/check-availability', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: phone.trim() })
      });
      const data = await res.json();
      if (data.phone) {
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
      setVerifiedChannels(prev => ({
        ...prev,
        [otpModal.type]: true
      }));
      setOtpModal(prev => ({
        ...prev,
        isVerifying: false,
        success: 'Verified successfully!'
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
    verifiedChannels,
    handleCheckEmailAvailability,
    handleCheckPhoneAvailability,
    handleStartOtp,
    handleVerifyOtp
  };
}
