import React from 'react';
import { ShieldAlert, Plus } from 'lucide-react';

interface BlacklistManagerViewProps {
  riskBlacklist: { phones: string[]; emails: string[] };
  setRiskBlacklist: (bl: { phones: string[]; emails: string[] }) => void;
  triggerStatus: (msg: string, type: 'success' | 'error') => void;
  t?: (key: string) => string;
}

export function BlacklistManagerView({
  riskBlacklist,
  setRiskBlacklist,
  triggerStatus,
  t = (k: string) => k
}: BlacklistManagerViewProps) {
  return (
    <div className="p-6 space-y-6 text-left animate-fade-in bg-white rounded-2xl border border-slate-200/85">
      <div>
        <h4 className="text-sm font-extrabold text-slate-900">{t('cust_blacklist_title')}</h4>
        <p className="text-xs text-slate-500 mt-1">{t('cust_blacklist_desc')}</p>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-slate-50 p-5 rounded-2xl border border-slate-200/80 space-y-4 text-left">
          <h5 className="text-xs font-black text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
            <ShieldAlert className="w-4 h-4 text-rose-600" />
            {t('cust_add_manual_block')}
          </h5>
          
          <div className="space-y-3">
            <button
              onClick={() => {
                const val = prompt(t('cust_prompt_phone'));
                if (!val) return;
                const currentList = riskBlacklist || { phones: [], emails: [] };
                const updated = { ...currentList, phones: [...new Set([...(currentList.phones || []), val])] };
                setRiskBlacklist(updated);
                triggerStatus(`${t('cust_blocked_phone_msg')} ${val}`, 'success');
              }}
              className="w-full bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs py-2.5 rounded-xl transition flex items-center justify-center gap-1.5 border-0 cursor-pointer shadow-xs"
            >
              <Plus className="w-4 h-4" /> {t('cust_blacklist_phone_btn')}
            </button>

            <button
              onClick={() => {
                const val = prompt(t('cust_prompt_email'));
                if (!val) return;
                const currentList = riskBlacklist || { phones: [], emails: [] };
                const updated = { ...currentList, emails: [...new Set([...(currentList.emails || []), val.trim().toLowerCase()])] };
                setRiskBlacklist(updated);
                triggerStatus(`${t('cust_blocked_email_msg')} ${val}`, 'success');
              }}
              className="w-full bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs py-2.5 rounded-xl transition flex items-center justify-center gap-1.5 border-0 cursor-pointer shadow-xs"
            >
              <Plus className="w-4 h-4" /> {t('cust_blacklist_email_btn')}
            </button>
          </div>
        </div>

        <div className="space-y-4 text-left">
          <div className="bg-white border border-slate-200 p-4 rounded-2xl shadow-3xs">
            <h6 className="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest mb-2">{t('cust_blacklisted_phones_heading')}</h6>
            <div className="flex flex-wrap gap-1.5">
              {(riskBlacklist?.phones || []).map(phone => (
                <span key={phone} className="bg-rose-50 border border-rose-200 text-rose-700 text-[11px] font-mono font-bold px-2.5 py-1 rounded-xl flex items-center gap-2">
                  {phone}
                  <button
                    onClick={() => {
                      const updated = { ...riskBlacklist, phones: (riskBlacklist.phones || []).filter(p => p !== phone) };
                      setRiskBlacklist(updated);
                      triggerStatus(`${t('cust_unblocked_phone_msg')} ${phone}`, 'success');
                    }}
                    className="hover:text-rose-950 font-black border-0 bg-transparent cursor-pointer"
                  >
                    ×
                  </button>
                </span>
              ))}
              {(riskBlacklist?.phones || []).length === 0 && <p className="text-xs text-slate-400 italic">{t('cust_no_phones_blocked')}</p>}
            </div>
          </div>

          <div className="bg-white border border-slate-200 p-4 rounded-2xl shadow-3xs">
            <h6 className="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest mb-2">{t('cust_blacklisted_emails_heading')}</h6>
            <div className="flex flex-wrap gap-1.5">
              {(riskBlacklist?.emails || []).map(email => (
                <span key={email} className="bg-rose-50 border border-rose-200 text-rose-700 text-[11px] font-mono font-bold px-2.5 py-1 rounded-xl flex items-center gap-2">
                  {email}
                  <button
                    onClick={() => {
                      const updated = { ...riskBlacklist, emails: (riskBlacklist.emails || []).filter(e => e !== email) };
                      setRiskBlacklist(updated);
                      triggerStatus(`${t('cust_unblocked_email_msg')} ${email}`, 'success');
                    }}
                    className="hover:text-rose-950 font-black border-0 bg-transparent cursor-pointer"
                  >
                    ×
                  </button>
                </span>
              ))}
              {(riskBlacklist?.emails || []).length === 0 && <p className="text-xs text-slate-400 italic">{t('cust_no_emails_blocked')}</p>}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
