import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, ShieldCheck, Lock, Eye, EyeOff } from 'lucide-react';

interface ForgotPasswordVerifyStepProps {
  code: string;
  setCode: (code: string) => void;
  masterSecret: string;
  setMasterSecret: (secret: string) => void;
  portalType: 'customer' | 'admin' | 'superadmin';
  loading: boolean;
  cooldown: number;
  onSubmit: (e: React.FormEvent) => void;
  onBack: () => void;
  onResend: (e: React.FormEvent) => void;
}

export const ForgotPasswordVerifyStep: React.FC<ForgotPasswordVerifyStepProps> = ({
  code,
  setCode,
  masterSecret,
  setMasterSecret,
  portalType,
  loading,
  cooldown,
  onSubmit,
  onBack,
  onResend
}) => {
  const [showMasterSecret, setShowMasterSecret] = useState(false);

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div>
        <div className="flex items-center justify-between mb-1">
          <label className="block text-xs font-bold text-slate-700">
            6-Digit Verification Code *
          </label>
          <span className="text-[10px] text-slate-400 font-mono">10m expiry</span>
        </div>
        <input
          type="text"
          maxLength={6}
          required
          value={code}
          onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
          placeholder="123456"
          className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-center text-base tracking-widest font-mono font-bold text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-emerald-600"
          style={{ color: '#0f172a', backgroundColor: '#f8fafc' }}
        />
      </div>

      {/* Super Admin High-Security Master Recovery Key */}
      {portalType === 'superadmin' && (
        <div className="p-3.5 bg-indigo-50/60 border border-indigo-200 rounded-xl space-y-2">
          <div className="flex items-center gap-1.5 text-indigo-900 font-bold text-xs">
            <ShieldCheck className="w-4 h-4 text-indigo-600" />
            <span>Master Recovery Challenge</span>
          </div>
          <p className="text-[10px] text-indigo-800 leading-normal">
            Enter the System Master Recovery Key or Central Upgrade Secret configured for this cluster.
          </p>
          <div className="relative">
            <input
              type={showMasterSecret ? 'text' : 'password'}
              required
              value={masterSecret}
              onChange={(e) => setMasterSecret(e.target.value)}
              placeholder="Enter Master Recovery Secret"
              className="w-full bg-white border border-indigo-300 rounded-lg pl-8 pr-9 py-2 text-xs font-mono font-bold text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-indigo-600"
              style={{ color: '#0f172a', backgroundColor: '#ffffff' }}
            />
            <Lock className="w-3.5 h-3.5 text-indigo-400 absolute left-2.5 top-2.5" />
            <button
              type="button"
              onClick={() => setShowMasterSecret((prev) => !prev)}
              aria-label={showMasterSecret ? 'Hide recovery secret' : 'Show recovery secret'}
              title={showMasterSecret ? 'Hide recovery secret' : 'Show recovery secret'}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-indigo-400 hover:text-indigo-600 border-0 bg-transparent p-1 cursor-pointer"
            >
              {showMasterSecret ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>
      )}

      <div className="flex gap-2">
        <button
          type="button"
          onClick={onBack}
          className="px-3.5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition cursor-pointer border-0 flex items-center gap-1"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back
        </button>
        <button
          type="submit"
          disabled={loading || code.length < 6}
          className="flex-1 py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold text-xs rounded-xl transition cursor-pointer flex items-center justify-center gap-2 shadow-xs border-0"
        >
          {loading ? (
            <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
          ) : (
            <>
              <span>Verify Code</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </>
          )}
        </button>
      </div>

      {cooldown > 0 ? (
        <p className="text-center text-[10px] text-slate-400">
          Resend available in {cooldown} second(s)
        </p>
      ) : (
        <div className="text-center">
          <button
            type="button"
            onClick={onResend}
            className="text-[11px] font-bold text-emerald-700 hover:underline border-0 bg-transparent cursor-pointer"
          >
            Didn't receive code? Resend
          </button>
        </div>
      )}
    </form>
  );
};
