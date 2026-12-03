import React from 'react';
import { Folder, FolderPlus } from 'lucide-react';

interface CloudinaryFoldersProps {
  mediaFolders: string[];
  activeMediaFolder: string;
  setActiveMediaFolder: (folder: string) => void;
  onOpenCreateFolderModal: () => void;
  totalAssetsCount: number;
  t?: (key: string) => string;
}

export function CloudinaryFolders({
  mediaFolders,
  activeMediaFolder,
  setActiveMediaFolder,
  onOpenCreateFolderModal,
  totalAssetsCount,
  t = (k: string) => k
}: CloudinaryFoldersProps) {
  const foldersList = ['All Assets', ...mediaFolders];

  return (
    <div className="flex flex-wrap items-center gap-2 pb-3 mb-6">
      {foldersList.map(folder => (
        <button
          key={folder}
          type="button"
          onClick={() => setActiveMediaFolder(folder)}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition whitespace-normal sm:whitespace-nowrap text-left border-0 cursor-pointer ${
            activeMediaFolder === folder
              ? 'bg-slate-900 text-white shadow-xs'
              : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200/80'
          }`}
        >
          <Folder className={`w-3.5 h-3.5 shrink-0 ${activeMediaFolder === folder ? 'text-emerald-400' : 'text-slate-400'}`} />
          <span className="capitalize break-words">{folder === 'All Assets' ? (t('all_assets') || 'All Assets') : folder}</span>
        </button>
      ))}

      <button
        type="button"
        onClick={onOpenCreateFolderModal}
        className="flex items-center gap-1.5 px-3 py-2 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 rounded-xl text-xs font-bold transition whitespace-normal sm:whitespace-nowrap text-left border border-emerald-200/60 cursor-pointer"
      >
        <FolderPlus className="w-3.5 h-3.5 shrink-0" />
        <span>{t('new_folder') || 'New Folder'}</span>
      </button>
    </div>
  );
}
