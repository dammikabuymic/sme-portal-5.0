import React from 'react';
import { KeyRound, X, AlertCircle, CheckCircle2, RefreshCw } from 'lucide-react';
import { OtpModalState } from '../../customer/components/CustomerOtpModal';

interface CheckoutCustomerOtpModalProps {
  otpModal: OtpModalState;
  setOtpModal: React.Dispatch<React.SetStateAction<OtpModalState>>;
  onStartOtp: (dest: string, type: 'mobile' | 'whatsapp' | 'email') => void;
  onVerifyOtp: () => void;
}

export const CheckoutCustomerOtpModal: React.FC<CheckoutCustomerOtpModalProps> = ({
  otpModal,
  setOtpModal,
  onStartOtp,
  onVerifyOtp
}) => {
  if (!otpModal.isOpen) return null;

  return (
    <div className="fixed inset-0 z-[60] bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl p-5 w-full max-w-sm shadow-2xl border border-slate-100 space-y-4 animate-in fade-in zoom-in-95">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
              <KeyRound className="w-4 h-4" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-slate-900">
                Verify {otpModal.type === 'mobile' ? 'Mobile' : otpModal.type === 'whatsapp' ? 'WhatsApp' : 'Email'}
              </h4>
              <p className="text-[11px] text-slate-500">Code sent to {otpModal.destination}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setOtpModal(prev => ({ ...prev, isOpen: false }))}
            className="p-1 text-slate-400 hover:text-slate-600 rounded-lg border-0 bg-transparent cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {otpModal.devCode && (
          <div className="p-2.5 bg-amber-50 border border-amber-200/80 rounded-xl text-xs text-amber-900">
            <span className="font-bold">Instant OTP Code: </span>
            <span className="font-mono bg-white px-2 py-0.5 rounded border border-amber-300 font-black tracking-widest text-amber-800">
              {otpModal.devCode}
            </span>
          </div>
        )}

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">Enter 6-Digit Code</label>
          <input
            type="text"
            maxLength={6}
            value={otpModal.otpInput}
            onChange={e => setOtpModal(prev => ({ ...prev, otpInput: e.target.value.replace(/\D/g, '') }))}
            placeholder="123456"
            className="w-full text-center tracking-[0.5em] font-mono text-lg font-bold bg-slate-50 border border-slate-200 rounded-xl py-2.5 text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>

        {otpModal.error && (
          <p className="text-xs text-rose-600 bg-rose-50 p-2 rounded-lg border border-rose-200 flex items-center gap-1.5">
            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
            <span>{otpModal.error}</span>
          </p>
        )}

        {otpModal.success && (
          <p className="text-xs text-emerald-700 bg-emerald-50 p-2 rounded-lg border border-emerald-200 flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
            <span>{otpModal.success}</span>
          </p>
        )}

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => onStartOtp(otpModal.destination, otpModal.type)}
            disabled={otpModal.isSending}
            className="flex-1 py-2 px-3 border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold rounded-xl flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className={`w-3 h-3 ${otpModal.isSending ? 'animate-spin' : ''}`} />
            <span>Resend</span>
          </button>
          <button
            type="button"
            onClick={onVerifyOtp}
            disabled={otpModal.isVerifying || !otpModal.otpInput}
            className="flex-1 py-2 px-3 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            {otpModal.isVerifying ? 'Verifying...' : 'Confirm'}
          </button>
        </div>
      </div>
    </div>
  );
};
