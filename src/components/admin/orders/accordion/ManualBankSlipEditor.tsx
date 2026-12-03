import React from 'react';
import { BankSlipUploader, UploadedSlipMeta } from '../../../cart/BankSlipUploader';
import { getLocalDateString } from '../../../../utils/orderUtils';

interface ManualBankSlipEditorProps {
  orderId: string;
  referenceNo: string;
  setReferenceNo: (val: string) => void;
  depositorName: string;
  setDepositorName: (val: string) => void;
  depositDate: string;
  setDepositDate: (val: string) => void;
  depositAmount: number;
  setDepositAmount: (val: number) => void;
  bankName: string;
  setBankName: (val: string) => void;
  branchName: string;
  setBranchName: (val: string) => void;
  manualSlipUrl: string;
  setManualSlipUrl: (val: string, meta?: UploadedSlipMeta) => void;
  isSaving?: boolean;
  onCancel: () => void;
  onSave: () => void;
}

export const ManualBankSlipEditor: React.FC<ManualBankSlipEditorProps> = ({
  orderId,
  referenceNo,
  setReferenceNo,
  depositorName,
  setDepositorName,
  depositDate,
  setDepositDate,
  depositAmount,
  setDepositAmount,
  bankName,
  setBankName,
  branchName,
  setBranchName,
  manualSlipUrl,
  setManualSlipUrl,
  isSaving = false,
  onCancel,
  onSave
}) => {
  return (
    <div className="pt-2 border-t border-slate-100 space-y-3">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        <div>
          <label className="block text-[10px] font-bold text-slate-600 mb-0.5">Bank Reference No *</label>
          <input
            type="text"
            value={referenceNo}
            onChange={e => setReferenceNo(e.target.value.toUpperCase())}
            placeholder="TXN-123456"
            className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2 py-1 text-xs font-mono font-bold"
          />
        </div>
        <div>
          <label className="block text-[10px] font-bold text-slate-600 mb-0.5">Depositor Name *</label>
          <input
            type="text"
            value={depositorName}
            onChange={e => setDepositorName(e.target.value)}
            placeholder="Depositor Name"
            className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2 py-1 text-xs"
          />
        </div>
        <div>
          <label className="block text-[10px] font-bold text-slate-600 mb-0.5">Deposit Date *</label>
          <input
            type="date"
            value={getLocalDateString(depositDate)}
            onChange={e => setDepositDate(e.target.value)}
            className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2 py-1 text-xs"
          />
        </div>
        <div>
          <label className="block text-[10px] font-bold text-slate-600 mb-0.5">Deposited Amount (LKR) *</label>
          <input
            type="number"
            value={depositAmount}
            onChange={e => setDepositAmount(Number(e.target.value))}
            className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2 py-1 text-xs font-bold"
          />
        </div>
        <div>
          <label className="block text-[10px] font-bold text-slate-600 mb-0.5">Bank Name *</label>
          <input
            type="text"
            value={bankName}
            onChange={e => setBankName(e.target.value)}
            placeholder="e.g. Commercial Bank"
            className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2 py-1 text-xs"
          />
        </div>
        <div>
          <label className="block text-[10px] font-bold text-slate-600 mb-0.5">Branch</label>
          <input
            type="text"
            value={branchName}
            onChange={e => setBranchName(e.target.value)}
            placeholder="e.g. Kollupitiya"
            className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2 py-1 text-xs"
          />
        </div>
      </div>

      <div className="space-y-1">
        <label className="block text-[10px] font-bold text-slate-600">Attach Bank Slip Image / PDF</label>
        <BankSlipUploader
          orderId={orderId}
          currentSlipUrl={manualSlipUrl}
          onSlipUploaded={setManualSlipUrl}
          onClearSlip={() => setManualSlipUrl('')}
        />
      </div>

      <div className="flex justify-end gap-2 pt-1">
        <button
          type="button"
          onClick={onCancel}
          className="px-3 py-1 bg-slate-100 text-slate-600 rounded-lg text-xs font-bold hover:bg-slate-200 border-0 cursor-pointer"
        >
          Cancel
        </button>
        <button
          type="button"
          disabled={isSaving || !manualSlipUrl}
          onClick={onSave}
          className="px-3 py-1 bg-purple-700 disabled:opacity-50 text-white rounded-lg text-xs font-bold hover:bg-purple-800 border-0 cursor-pointer shadow-xs"
        >
          {isSaving ? 'Saving...' : 'Save Slip & Details'}
        </button>
      </div>
    </div>
  );
};
