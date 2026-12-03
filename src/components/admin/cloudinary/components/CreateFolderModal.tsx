import React from 'react';
import { FolderPlus, X, Check } from 'lucide-react';

interface CreateFolderModalProps {
  showCreateFolderModal: boolean;
  newFolderName: string;
  setNewFolderName: (val: string) => void;
  onCreateFolder: () => void;
  onClose: () => void;
  t?: (key: string) => string;
}

export function CreateFolderModal({
  showCreateFolderModal,
  newFolderName,
  setNewFolderName,
  onCreateFolder,
  onClose,
  t = (k: string) => k
}: CreateFolderModalProps) {
  if (!showCreateFolderModal) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/80 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl p-6 max-w-sm w-full shadow-2xl relative space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <FolderPlus className="w-5 h-5 text-emerald-600" />
            <h3 className="text-base font-black text-slate-800">{t('cld_folder_modal_title')}</h3>
          </div>
          <button type="button" onClick={onClose} className="p-1 text-slate-400 hover:text-slate-600 border-0 bg-transparent cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">{t('cld_folder_identifier')}</label>
          <input
            type="text"
            value={newFolderName}
            onChange={(e) => setNewFolderName(e.target.value)}
            placeholder={t('cld_folder_ph')}
            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none"
          />
          <p className="text-[10px] text-slate-400 mt-1">{t('cld_folder_hint')}</p>
        </div>

        <div className="flex justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-slate-100 text-slate-700 font-bold text-xs rounded-xl hover:bg-slate-200 border-0 cursor-pointer"
          >
            {t('cancel')}
          </button>
          <button
            type="button"
            onClick={onCreateFolder}
            className="px-4 py-2 bg-emerald-600 text-white font-bold text-xs rounded-xl hover:bg-emerald-700 border-0 cursor-pointer flex items-center gap-1.5"
          >
            <Check className="w-4 h-4" /> {t('cld_folder_create_btn')}
          </button>
        </div>
      </div>
    </div>
  );
}
