import React from 'react';
import { KeyRound, X, AlertCircle, CheckCircle2 } from 'lucide-react';

export interface OtpModalState {
  isOpen: boolean;
  destination: string;
  type: 'mobile' | 'whatsapp' | 'email';
  otpInput: string;
  isSending: boolean;
  isVerifying: boolean;
  devCode?: string;
  error?: string;
  success?: string;
  cooldown?: number;
}

interface CustomerOtpModalProps {
  otpModal: OtpModalState;
  setOtpModal: React.Dispatch<React.SetStateAction<OtpModalState>>;
  onVerifyOtp: () => void;
  onResendOtp: (dest: string, type: 'mobile' | 'whatsapp' | 'email') => void;
}

export const CustomerOtpModal: React.FC<CustomerOtpModalProps> = ({
  otpModal,
  setOtpModal,
  onVerifyOtp,
  onResendOtp
}) => {
  if (!otpModal.isOpen) return null;

  return (
    <div className="p-4 bg-amber-50/90 border border-amber-200 rounded-2xl space-y-3 animate-in fade-in zoom-in-95">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <KeyRound className="w-4 h-4 text-amber-600" />
          <span className="text-xs font-bold text-amber-950">
            Verify {otpModal.type === 'email' ? 'Email Address' : otpModal.type === 'whatsapp' ? 'WhatsApp' : 'Mobile Number'}
          </span>
        </div>
        <button
          type="button"
          onClick={() => setOtpModal(prev => ({ ...prev, isOpen: false }))}
          className="p-1 text-amber-700 hover:text-amber-900 bg-transparent border-0 cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      <p className="text-[11px] text-amber-800">
        A 6-digit one-time validation code was generated for <span className="font-bold">{otpModal.destination}</span>.
      </p>

      {otpModal.devCode && (
        <div className="p-2 bg-white/90 border border-amber-300 rounded-xl text-xs flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] font-medium text-slate-600">Simulated SMS / OTP Gateway:</span>
          <span className="font-mono font-black text-slate-900 bg-amber-100 px-2 py-0.5 rounded tracking-widest text-sm">
            {otpModal.devCode}
          </span>
        </div>
      )}

      {otpModal.error && (
        <p className="text-[11px] font-bold text-rose-600 flex items-center gap-1">
          <AlertCircle className="w-3 h-3" />
          {otpModal.error}
        </p>
      )}

      {otpModal.success && (
        <p className="text-[11px] font-bold text-emerald-700 flex items-center gap-1">
          <CheckCircle2 className="w-3 h-3" />
          {otpModal.success}
        </p>
      )}

      <div className="flex flex-col min-[360px]:flex-row items-stretch min-[360px]:items-center gap-2">
        <input
          type="text"
          maxLength={6}
          value={otpModal.otpInput}
          onChange={(e) => setOtpModal(prev => ({ ...prev, otpInput: e.target.value.replace(/\D/g, '') }))}
          placeholder="Enter 6-digit code"
          className="flex-1 min-w-0 bg-white border border-amber-300 rounded-xl px-3 py-2 text-xs font-mono font-bold tracking-widest text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500"
          style={{ color: '#0f172a', backgroundColor: '#ffffff' }}
        />
        <button
          type="button"
          disabled={otpModal.isVerifying || otpModal.otpInput.length < 4}
          onClick={onVerifyOtp}
          className="px-4 py-2 bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white rounded-xl text-xs font-bold transition border-0 cursor-pointer shadow-2xs shrink-0"
        >
          {otpModal.isVerifying ? 'Verifying...' : 'Verify OTP'}
        </button>
      </div>

      <div className="flex flex-wrap justify-between items-center gap-2 text-[10px] text-amber-800 pt-1">
        <span>Provision for instant SMS/WhatsApp gateway</span>
        <button
          type="button"
          onClick={() => onResendOtp(otpModal.destination, otpModal.type)}
          className="font-bold underline hover:no-underline bg-transparent border-0 text-amber-900 cursor-pointer"
        >
          Resend Code
        </button>
      </div>
    </div>
  );
};
