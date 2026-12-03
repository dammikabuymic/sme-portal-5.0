import React from 'react';
import { KeyRound, X, AlertCircle, CheckCircle2, RefreshCw } from 'lucide-react';
import { OtpModalState } from '../../customer/components/CustomerOtpModal';

interface WishlistOtpModalProps {
  otpModal: OtpModalState;
  setOtpModal: React.Dispatch<React.SetStateAction<OtpModalState>>;
  onStartOtp: (dest: string, type: 'mobile' | 'whatsapp' | 'email') => void;
  onVerifyOtp: () => void;
}

export const WishlistOtpModal: React.FC<WishlistOtpModalProps> = ({
  otpModal,
  setOtpModal,
  onStartOtp,
  onVerifyOtp
}) => {
  if (!otpModal.isOpen) return null;

  return (
    <div className="absolute inset-0 z-70 bg-slate-900/80 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white w-full max-w-sm rounded-2xl p-5 shadow-2xl border border-slate-200 text-slate-800 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600">
              <KeyRound className="w-4 h-4" />
            </div>
            <div>
              <h4 className="text-xs font-bold text-slate-900">OTP Verification</h4>
              <p className="text-[10px] text-slate-500">{otpModal.destination}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setOtpModal(prev => ({ ...prev, isOpen: false }))}
            className="text-slate-400 hover:text-slate-600 border-0 bg-transparent cursor-pointer p-1"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {otpModal.error && (
          <div className="p-2.5 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 flex items-center gap-2">
            <AlertCircle className="w-3.5 h-3.5 text-rose-500 shrink-0" />
            <span>{otpModal.error}</span>
          </div>
        )}

        {otpModal.success && (
          <div className="p-2.5 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-700 flex items-center gap-2">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            <span>{otpModal.success}</span>
          </div>
        )}

        {otpModal.devCode && (
          <div className="p-2.5 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-800">
            <span className="font-bold">Sandbox Dev Code: </span>
            <span className="font-mono font-black text-amber-900 tracking-widest">{otpModal.devCode}</span>
          </div>
        )}

        <div>
          <label className="block text-[11px] font-bold text-slate-600 mb-1">
            Enter 6-Digit Code
          </label>
          <input
            type="text"
            maxLength={6}
            value={otpModal.otpInput}
            onChange={(e) => setOtpModal(prev => ({ ...prev, otpInput: e.target.value.replace(/\D/g, '') }))}
            placeholder="• • • • • •"
            className="w-full text-center tracking-widest text-base font-black py-2 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        <div className="flex gap-2 pt-1">
          <button
            type="button"
            onClick={() => onStartOtp(otpModal.destination, otpModal.type)}
            disabled={otpModal.isSending}
            className="px-3 py-2 border border-slate-200 hover:bg-slate-50 rounded-xl text-xs font-bold text-slate-600 flex items-center gap-1 cursor-pointer bg-white"
          >
            <RefreshCw className={`w-3 h-3 ${otpModal.isSending ? 'animate-spin' : ''}`} />
            <span>Resend</span>
          </button>
          <button
            type="button"
            onClick={onVerifyOtp}
            disabled={otpModal.isVerifying || otpModal.otpInput.length < 4}
            className="flex-1 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer border-0 shadow-xs"
          >
            {otpModal.isVerifying ? <span>Verifying...</span> : <span>Confirm & Verify</span>}
          </button>
        </div>
      </div>
    </div>
  );
};
