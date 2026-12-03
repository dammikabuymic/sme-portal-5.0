import React from 'react';
import { Mail, Users, Building2 } from 'lucide-react';

export interface RecipientItem {
  email: string;
  name?: string;
  tenantId?: string;
}

interface RecipientAudienceSelectorProps {
  isSuperAdmin: boolean;
  target: 'all_merchants' | 'all_customers' | 'custom';
  setTarget: (target: 'all_merchants' | 'all_customers' | 'custom') => void;
  merchantsCount: number;
  customersCount: number;
  customEmailsInput: string;
  setCustomEmailsInput: (val: string) => void;
  directoryList: RecipientItem[];
  selectedEmails: string[];
  toggleRecipientEmail: (email: string) => void;
}

export const RecipientAudienceSelector: React.FC<RecipientAudienceSelectorProps> = ({
  isSuperAdmin,
  target,
  setTarget,
  merchantsCount,
  customersCount,
  customEmailsInput,
  setCustomEmailsInput,
  directoryList,
  selectedEmails,
  toggleRecipientEmail
}) => {
  return (
    <>
      {/* Audience Selection */}
      <div className="space-y-2">
        <label className="text-xs font-semibold text-slate-700 block">Recipient Audience</label>
        <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-100 rounded-xl w-full sm:w-fit">
          {isSuperAdmin && (
            <button
              type="button"
              onClick={() => setTarget('all_merchants')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition border-0 cursor-pointer whitespace-normal sm:whitespace-nowrap text-left ${
                target === 'all_merchants'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 bg-transparent'
              }`}
            >
              <Building2 className="w-3.5 h-3.5 shrink-0" />
              <span>All Merchant Admins</span>
              <span className="font-mono tabular-nums text-slate-500">({merchantsCount})</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setTarget('all_customers')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition border-0 cursor-pointer whitespace-normal sm:whitespace-nowrap text-left ${
              target === 'all_customers'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900 bg-transparent'
            }`}
          >
            <Users className="w-3.5 h-3.5 shrink-0" />
            <span>{isSuperAdmin ? 'All Platform Customers' : 'All Store Customers'}</span>
            <span className="font-mono tabular-nums text-slate-500">({customersCount})</span>
          </button>

          <button
            type="button"
            onClick={() => setTarget('custom')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition border-0 cursor-pointer whitespace-normal sm:whitespace-nowrap text-left ${
              target === 'custom'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900 bg-transparent'
            }`}
          >
            <Mail className="w-3.5 h-3.5 shrink-0" />
            <span>Specific Recipients</span>
          </button>
        </div>
      </div>

      {/* Custom recipient picker & manual email input */}
      {target === 'custom' && (
        <div className="space-y-3 p-4 bg-slate-50 rounded-xl border border-slate-200">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700 block">
              Enter Email Addresses (comma or newline separated)
            </label>
            <textarea
              rows={2}
              value={customEmailsInput}
              onChange={(e) => setCustomEmailsInput(e.target.value)}
              placeholder="e.g. customer@example.com, merchant@store.lk"
              className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-1 focus:ring-emerald-600"
            />
          </div>

          {directoryList.length > 0 && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span className="font-semibold text-slate-700">Quick-Select from Directory</span>
                <span className="font-mono tabular-nums">{selectedEmails.length} selected</span>
              </div>
              <div className="max-h-36 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-1.5 pr-1">
                {directoryList.slice(0, 40).map((item) => {
                  const em = item.email.toLowerCase();
                  const checked = selectedEmails.includes(em);
                  return (
                    <label
                      key={em}
                      className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg border text-xs cursor-pointer transition ${
                        checked
                          ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                          : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleRecipientEmail(em)}
                        className="rounded border-slate-300 text-emerald-700 focus:ring-emerald-600"
                      />
                      <span className="truncate font-medium">{item.name || em}</span>
                      <span className="truncate text-slate-400 font-mono text-[11px] ml-auto">{em}</span>
                    </label>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </>
  );
};
