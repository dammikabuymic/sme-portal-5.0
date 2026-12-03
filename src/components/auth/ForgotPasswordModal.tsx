import React, { useState, useEffect } from 'react';
import { 
  KeyRound, ShieldCheck, AlertCircle, 
  CheckCircle2, X, ShieldAlert 
} from 'lucide-react';
import { checkPasswordCriteria } from '../customer/components/PasswordStrengthIndicator';
import { ForgotPasswordRequestStep } from './forgot-password/ForgotPasswordRequestStep';
import { ForgotPasswordVerifyStep } from './forgot-password/ForgotPasswordVerifyStep';
import { ForgotPasswordResetStep } from './forgot-password/ForgotPasswordResetStep';
import { authFetchJson, formatAuthError } from '../../utils/authFetch';

interface ForgotPasswordModalProps {
  isOpen: boolean;
  portalType: 'customer' | 'admin' | 'superadmin';
  initialEmail?: string;
  onClose: () => void;
  onSuccess: (newToken?: string) => void;
}

export const ForgotPasswordModal: React.FC<ForgotPasswordModalProps> = ({
  isOpen,
  portalType,
  initialEmail = '',
  onClose,
  onSuccess
}) => {
  const [step, setStep] = useState<'request' | 'verify' | 'reset'>('request');
  const [email, setEmail] = useState(initialEmail);
  const [code, setCode] = useState('');
  const [masterSecret, setMasterSecret] = useState('');
  const [resetToken, setResetToken] = useState('');
  
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (initialEmail) setEmail(initialEmail);
  }, [initialEmail]);

  // Countdown timer for cooldown
  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setInterval(() => {
      setCooldown(prev => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  if (!isOpen) return null;

  const passChecks = checkPasswordCriteria(newPassword);
  const isPassStrong = passChecks.length && passChecks.upper && passChecks.lower && passChecks.number && passChecks.symbol;
  const isMatch = newPassword.length > 0 && newPassword === confirmPassword;

  // Step 1: Request Code
  const handleRequestCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfoMessage(null);

    if (!email.trim() || !email.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }

    setLoading(true);
    try {
      const { ok, data, errorMessage } = await authFetchJson('/api/v1/auth/forgot-password/request', {
        method: 'POST',
        retryOnNetworkError: true,
        body: JSON.stringify({ email: email.trim(), portalType })
      });

      if (!ok || !data?.success) {
        throw new Error(errorMessage || data?.error || 'Failed to dispatch verification code.');
      }

      setInfoMessage(data.message || 'Verification code has been dispatched.');
      setCooldown(data.cooldown || 60);
      setStep('verify');
    } catch (err: any) {
      setError(formatAuthError(err, 'An error occurred. Please try again.'));
    } finally {
      setLoading(false);
    }
  };

  // Step 2: Verify Code
  const handleVerifyCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfoMessage(null);

    if (!code.trim() || code.trim().length < 6) {
      setError('Please enter the 6-digit verification code.');
      return;
    }

    if (portalType === 'superadmin' && !masterSecret.trim()) {
      setError('Platform Master System Recovery Key is required for Super Admin reset.');
      return;
    }

    setLoading(true);
    try {
      const { ok, data, errorMessage } = await authFetchJson('/api/v1/auth/forgot-password/verify-code', {
        method: 'POST',
        retryOnNetworkError: true,
        body: JSON.stringify({
          email: email.trim(),
          code: code.trim(),
          portalType,
          masterSecret: masterSecret.trim() || undefined
        })
      });

      if (!ok || !data?.success) {
        throw new Error(errorMessage || data?.error || 'Code verification failed.');
      }

      setResetToken(data.resetToken);
      setInfoMessage('Verification successful! You can now configure your new password.');
      setStep('reset');
    } catch (err: any) {
      setError(formatAuthError(err, 'Verification rejected.'));
    } finally {
      setLoading(false);
    }
  };

  // Step 3: Complete Reset
  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfoMessage(null);

    if (!isPassStrong) {
      setError('New password must meet all security requirements.');
      return;
    }
    if (!isMatch) {
      setError('New password and confirmation do not match.');
      return;
    }

    setLoading(true);
    try {
      const { ok, data, errorMessage } = await authFetchJson('/api/v1/auth/forgot-password/reset', {
        method: 'POST',
        body: JSON.stringify({
          email: email.trim(),
          resetToken,
          newPassword,
          confirmPassword,
          portalType,
          masterSecret: masterSecret.trim() || undefined
        })
      });

      if (!ok || !data?.success) {
        throw new Error(errorMessage || data?.error || 'Failed to complete password reset.');
      }

      setInfoMessage(data.message || 'Password reset successfully!');
      setTimeout(() => {
        onSuccess(data.token);
        onClose();
      }, 1500);
    } catch (err: any) {
      setError(formatAuthError(err, 'Password reset failed.'));
    } finally {
      setLoading(false);
    }
  };

  const getPortalTitle = () => {
    if (portalType === 'superadmin') return 'Super Admin System Recovery';
    if (portalType === 'admin') return 'Administrative Credential Recovery';
    return 'Reset Customer Password';
  };

  const getPortalSubtitle = () => {
    if (portalType === 'superadmin') return 'Two-Factor Verification & System Master Recovery Protocol';
    if (portalType === 'admin') return 'Restricted Staff & Merchant Administrator Key Recovery';
    return 'Dispatches a secure 6-digit one-time code to your registered email';
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="forgot-password-modal-title"
      className="login-window-viewport fixed inset-0 z-[9999] bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div className="w-full max-w-md max-h-[88vh] flex flex-col bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden text-left animate-fade-in relative">
        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          className="absolute top-5 right-5 p-2 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer border-0 z-10"
          aria-label="Close"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Header */}
        <div className={`p-6 text-white text-center shrink-0 ${
          portalType === 'superadmin' 
            ? 'bg-slate-950 border-b border-indigo-900/60' 
            : portalType === 'admin' 
            ? 'bg-slate-900' 
            : 'bg-gradient-to-r from-emerald-600 to-teal-700'
        }`}>
          <div className="w-11 h-11 bg-white/10 rounded-2xl flex items-center justify-center mx-auto mb-2.5 shadow-inner">
            {portalType === 'superadmin' ? (
              <ShieldAlert className="w-6 h-6 text-indigo-400" />
            ) : (
              <KeyRound className="w-6 h-6 text-white" />
            )}
          </div>
          <h3 id="forgot-password-modal-title" className="text-base font-bold tracking-tight">{getPortalTitle()}</h3>
          <p className="text-[11px] opacity-80 mt-1 max-w-xs mx-auto leading-relaxed">
            {getPortalSubtitle()}
          </p>
        </div>

        {/* Form Body with Right-Hand Vertical Scroller */}
        <div className="login-window-scroll flex-1 min-h-0 p-6 space-y-4">
          {error && (
            <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl font-semibold flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {infoMessage && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-xl font-semibold flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{infoMessage}</span>
            </div>
          )}

          {/* STEP 1: Request Code */}
          {step === 'request' && (
            <ForgotPasswordRequestStep
              email={email}
              setEmail={setEmail}
              onSubmit={handleRequestCode}
              loading={loading}
              cooldown={cooldown}
            />
          )}

          {/* STEP 2: Verify Code & Master Secret */}
          {step === 'verify' && (
            <ForgotPasswordVerifyStep
              code={code}
              setCode={setCode}
              masterSecret={masterSecret}
              setMasterSecret={setMasterSecret}
              portalType={portalType}
              loading={loading}
              cooldown={cooldown}
              onSubmit={handleVerifyCode}
              onBack={() => setStep('request')}
              onResend={handleRequestCode}
            />
          )}

          {/* STEP 3: Enter New Password */}
          {step === 'reset' && (
            <ForgotPasswordResetStep
              newPassword={newPassword}
              setNewPassword={setNewPassword}
              confirmPassword={confirmPassword}
              setConfirmPassword={setConfirmPassword}
              passChecks={passChecks}
              isPassStrong={Boolean(isPassStrong)}
              isMatch={Boolean(isMatch)}
              loading={loading}
              onSubmit={handleResetPassword}
            />
          )}
        </div>
      </div>
    </div>
  );
};
