import React from 'react';
import { Lock, Plus } from 'lucide-react';
import { StoreDatabase } from '../../../../types';
import { BankAccountState } from '../types';

interface BanksSubTabProps {
  db: StoreDatabase;
  isFeatureLimitReached: (feature: any) => boolean;
  getFeatureLimit: (feature: any) => number;
  editingBankAccount: BankAccountState | null;
  setEditingBankAccount: (bank: BankAccountState | null) => void;
  handleSaveBankAccount: (bank: any) => void;
  handleDeleteBankAccount: (id: string, bankName: string) => void;
  renderLocal: (val: any) => string;
}

export function BanksSubTab({
  db,
  isFeatureLimitReached,
  getFeatureLimit,
  editingBankAccount,
  setEditingBankAccount,
  handleSaveBankAccount,
  handleDeleteBankAccount,
  renderLocal
}: BanksSubTabProps) {
  return (
    <div className="bg-white rounded-2xl shadow-xs border border-slate-200/85 p-6 space-y-6 font-sans">
      {isFeatureLimitReached('bankAccounts') && (
        <div className="bg-amber-50 border border-amber-200 text-amber-900 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs animate-fade-in shadow-3xs text-left">
          <div className="flex items-center gap-2">
            <Lock className="w-4 h-4 text-amber-600 animate-pulse shrink-0" />
            <div>
              <p className="font-bold text-slate-800">Central CMS Limit Active</p>
              <p className="text-[11px] text-amber-700">You have reached your allocated limit of {getFeatureLimit('bankAccounts')} corporate bank accounts. Sync with the Central Server or contact your Administrator to expand allocations.</p>
            </div>
          </div>
          <div className="text-left sm:text-right shrink-0">
            <span className="text-[9px] font-bold bg-amber-200/70 text-amber-800 px-2.5 py-1 rounded-md uppercase tracking-wider">Locked</span>
          </div>
        </div>
      )}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center border-b border-slate-100 pb-4 gap-4">
        <div className="text-left">
          <h4 className="text-sm font-bold text-slate-900">Corporate Bank Accounts</h4>
          <p className="text-xs text-slate-500">Configure bank accounts for receipt of direct bank transfers.</p>
        </div>
        <button
          disabled={isFeatureLimitReached('bankAccounts')}
          onClick={() => setEditingBankAccount({ bankName: '', branchName: '', accountNo: '', holderName: '', swiftCode: '', active: true })}
          className={`px-3.5 py-2 text-xs font-semibold rounded-xl transition flex items-center gap-1.5 cursor-pointer border-0 ${
            isFeatureLimitReached('bankAccounts')
              ? 'bg-slate-100 border border-slate-250 text-slate-400 cursor-not-allowed'
              : 'bg-emerald-700 hover:bg-emerald-800 text-white'
          }`}
        >
          {isFeatureLimitReached('bankAccounts') ? (
            <>
              <Lock className="w-3.5 h-3.5 text-slate-400" /> Limit Reached
            </>
          ) : (
            <>
              <Plus className="w-4 h-4" /> Add Bank Account
            </>
          )}
        </button>
      </div>

      {/* Bank Account Form */}
      {editingBankAccount && (
        <div className="p-5 bg-slate-50 border border-slate-200 rounded-2xl space-y-4 animate-fade-in text-left">
          <h4 className="text-xs font-bold text-slate-750 uppercase tracking-wider">{editingBankAccount.id ? 'Edit Bank Account details' : 'Add Corporate Bank Account'}</h4>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase">Bank Name</label>
              <input
                type="text"
                value={editingBankAccount.bankName || ''}
                onChange={(e) => setEditingBankAccount({ ...editingBankAccount, bankName: e.target.value })}
                placeholder="e.g. Bank of Ceylon (BOC)"
                className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-emerald-600 mt-1 font-semibold"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase">Branch Name</label>
              <input
                type="text"
                value={editingBankAccount.branchName || ''}
                onChange={(e) => setEditingBankAccount({ ...editingBankAccount, branchName: e.target.value })}
                placeholder="e.g. Colombo Main Branch"
                className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-emerald-600 mt-1"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase">Account Number</label>
              <input
                type="text"
                value={editingBankAccount.accountNo || ''}
                onChange={(e) => setEditingBankAccount({ ...editingBankAccount, accountNo: e.target.value })}
                placeholder="e.g. 884392812"
                className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-emerald-600 mt-1 font-mono font-bold"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase">Account Holder / Options</label>
              <input
                type="text"
                value={editingBankAccount.holderName || ''}
                onChange={(e) => setEditingBankAccount({ ...editingBankAccount, holderName: e.target.value })}
                placeholder={`e.g. ${renderLocal(db.config.title) || 'Storefront'} Pvt Ltd`}
                className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-emerald-600 mt-1"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase">SWIFT Code</label>
              <input
                type="text"
                value={editingBankAccount.swiftCode || ''}
                onChange={(e) => setEditingBankAccount({ ...editingBankAccount, swiftCode: e.target.value })}
                placeholder="e.g. BCEYLKL"
                className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-emerald-600 mt-1 uppercase font-mono font-bold"
              />
            </div>
            <div className="flex items-center gap-3 pt-3">
              <span className="text-xs font-bold text-slate-600">Active Status</span>
              <button
                type="button"
                onClick={() => setEditingBankAccount({ ...editingBankAccount, active: !editingBankAccount.active })}
                className={`w-10 h-5 rounded-full transition-colors relative border-0 cursor-pointer ${editingBankAccount.active ? 'bg-emerald-600' : 'bg-slate-300'}`}
              >
                <span className={`absolute top-0.5 left-0.5 bg-white w-4 h-4 rounded-full transition-transform ${editingBankAccount.active ? 'translate-x-5' : 'translate-x-0'}`} />
              </button>
            </div>
          </div>
          <div className="flex justify-end gap-2.5 pt-2">
            <button
              onClick={() => setEditingBankAccount(null)}
              className="px-3.5 py-2 border border-slate-200 text-slate-600 text-xs rounded-lg hover:bg-slate-100 transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              onClick={() => {
                if (!editingBankAccount.bankName || !editingBankAccount.accountNo || !editingBankAccount.holderName) {
                  alert('Bank Name, Account Number, and Account Holder are required.');
                  return;
                }
                handleSaveBankAccount(editingBankAccount);
              }}
              className="bg-emerald-700 hover:bg-emerald-800 text-white px-4 py-2 text-xs rounded-lg font-medium transition cursor-pointer border-0"
            >
              Save Account
            </button>
          </div>
        </div>
      )}

      {/* Bank Accounts Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {(!db.config.bankAccounts || db.config.bankAccounts.length === 0) ? (
          <div className="p-8 text-center text-slate-400 italic text-xs col-span-2 border border-slate-100 bg-slate-50/20 rounded-xl">
            No bank accounts added yet.
          </div>
        ) : (
          db.config.bankAccounts.map(b => (
            <div key={b.id} className="border border-slate-200 rounded-xl p-4 bg-white relative group shadow-3xs text-left">
              <div className="flex justify-between items-start">
                <span className={`text-[9px] font-bold px-2 py-0.5 rounded-md ${b.active ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' : 'bg-slate-100 text-slate-500'}`}>
                  {b.active ? 'ACTIVE' : 'INACTIVE'}
                </span>
                <div className="flex gap-2.5">
                  <button
                    onClick={() => setEditingBankAccount(b)}
                    className="text-xs font-bold text-emerald-700 hover:underline cursor-pointer bg-transparent border-0"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => handleDeleteBankAccount(b.id, b.bankName)}
                    className="text-xs font-bold text-rose-600 hover:underline cursor-pointer bg-transparent border-0"
                  >
                    Delete
                  </button>
                </div>
              </div>
              <h4 className="font-bold text-slate-900 mt-2.5 text-sm">{b.bankName}</h4>
              <p className="text-xs text-slate-400 font-medium">{b.branchName || 'No branch specified'}</p>
              <div className="mt-3.5 space-y-1 bg-slate-50 p-3 rounded-lg border border-slate-100 font-sans">
                <p className="text-xs text-slate-700"><span className="text-slate-400 font-medium">Account No:</span> <strong className="font-mono text-slate-900">{b.accountNo}</strong></p>
                <p className="text-xs text-slate-700"><span className="text-slate-400 font-medium">Holder:</span> <strong className="text-slate-900">{b.holderName}</strong></p>
                {b.swiftCode && (
                  <p className="text-xs text-slate-700"><span className="text-slate-400 font-medium">SWIFT:</span> <strong className="font-mono text-slate-900 uppercase">{b.swiftCode}</strong></p>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
