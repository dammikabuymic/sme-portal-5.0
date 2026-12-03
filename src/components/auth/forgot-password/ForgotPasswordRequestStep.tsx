import React from 'react';
import { Mail, ArrowRight } from 'lucide-react';

interface ForgotPasswordRequestStepProps {
  email: string;
  setEmail: (email: string) => void;
  onSubmit: (e: React.FormEvent) => void;
  loading: boolean;
  cooldown: number;
}

export const ForgotPasswordRequestStep: React.FC<ForgotPasswordRequestStepProps> = ({
  email,
  setEmail,
  onSubmit,
  loading,
  cooldown
}) => {
  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div>
        <label className="block text-xs font-bold text-slate-700 mb-1">
          Registered Account Email
        </label>
        <div className="relative">
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Enter registered email address"
            className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-2.5 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-emerald-600 font-medium"
            style={{ color: '#0f172a', backgroundColor: '#f8fafc' }}
          />
          <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
        </div>
      </div>

      <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 text-[11px] text-slate-500 leading-relaxed">
        <span className="font-bold text-slate-700">Security Safeguard:</span> A rate-limited 6-digit one-time code will be dispatched to your email. Codes remain valid for 10 minutes.
      </div>

      <button
        type="submit"
        disabled={loading || cooldown > 0}
        className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold text-xs rounded-xl transition cursor-pointer flex items-center justify-center gap-2 shadow-xs border-0"
      >
        {loading ? (
          <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
        ) : (
          <>
            <span>{cooldown > 0 ? `Wait ${cooldown}s` : 'Send Verification Code'}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </>
        )}
      </button>
    </form>
  );
};
