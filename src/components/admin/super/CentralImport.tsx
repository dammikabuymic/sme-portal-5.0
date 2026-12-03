import React from 'react';
import { Upload, AlertTriangle } from 'lucide-react';
import { CentralImportProps } from './central-import/types';
import { useCentralImportLogic } from './central-import/useCentralImportLogic';
import { ImportPreviewPanel } from './central-import/ImportPreviewPanel';
import { ImportLoggerConsole } from './central-import/ImportLoggerConsole';

export default function CentralImport(props: CentralImportProps) {
  const {
    importLog,
    isImporting,
    importSuccess,
    importPreviewData,
    setImportPreviewData,
    importFileError,
    importOptions,
    setImportOptions,
    handleFileChange,
    handleDragOver,
    handleDrop,
    handleImportExecute
  } = useCentralImportLogic(props);

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl shadow-xs border border-slate-200/85 p-6 space-y-6">
        <div className="text-left">
          <h4 className="text-sm font-bold text-slate-900">Import Central Master Export</h4>
          <p className="text-xs text-slate-500">Provide the JSON export file from the Central Management Server to synchronize categories, products, couriers, and regional districts.</p>
        </div>

        <div
          onDragOver={handleDragOver}
          onDrop={handleDrop}
          className="border-2 border-dashed border-slate-200 hover:border-indigo-500 rounded-2xl p-8 text-center transition bg-slate-50 hover:bg-indigo-50/20 cursor-pointer flex flex-col items-center justify-center space-y-3"
        >
          <div className="w-12 h-12 rounded-full bg-indigo-50 flex items-center justify-center text-indigo-600">
            <Upload className="w-6 h-6 animate-bounce" />
          </div>
          <div className="space-y-1">
            <p className="text-xs font-bold text-slate-800">Drag & drop your exported file here, or click to browse</p>
            <p className="text-[10px] text-slate-400">Supports central export JSON format (.json)</p>
          </div>
          <input
            type="file"
            accept=".json"
            onChange={handleFileChange}
            className="hidden"
            id="super-admin-file-picker"
          />
          <label
            htmlFor="super-admin-file-picker"
            className="bg-indigo-600 hover:bg-indigo-700 text-white px-3.5 py-1.5 text-xs font-semibold rounded-xl transition cursor-pointer"
          >
            Choose Export File
          </label>
        </div>

        {importFileError && (
          <div className="bg-rose-50 border border-rose-200 text-rose-900 rounded-xl p-4 flex items-center gap-2 text-xs">
            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{importFileError}</span>
          </div>
        )}

        {importPreviewData && (
          <ImportPreviewPanel
            importPreviewData={importPreviewData}
            importOptions={importOptions}
            setImportOptions={setImportOptions}
            isImporting={isImporting}
            onCancel={() => { setImportPreviewData(null); }}
            onExecute={handleImportExecute}
          />
        )}
      </div>

      <ImportLoggerConsole
        importLog={importLog}
        isImporting={isImporting}
        importSuccess={importSuccess}
      />
    </div>
  );
}
