import React from 'react';
import { UploadCloud, X, FileSpreadsheet, CheckCircle2, Upload } from 'lucide-react';
import { BulkMode } from '../types';

interface BulkImportModalProps {
  showBulkModal: boolean;
  setShowBulkModal: (val: boolean) => void;
  bulkMode: BulkMode;
  setBulkMode: (mode: BulkMode) => void;
  bulkInputText: string;
  setBulkInputText: (val: string) => void;
  handleDownloadTemplate: () => void;
  handleProcessBulkUpload: () => void;
}

export function BulkImportModal({
  showBulkModal,
  setShowBulkModal,
  bulkMode,
  setBulkMode,
  bulkInputText,
  setBulkInputText,
  handleDownloadTemplate,
  handleProcessBulkUpload
}: BulkImportModalProps) {
  if (!showBulkModal) return null;

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in text-left">
      <div className="bg-white rounded-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto border border-slate-200 shadow-2xl flex flex-col">
        <div className="p-5 border-b border-slate-100 flex justify-between items-center bg-slate-900 text-white rounded-t-2xl">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-emerald-500/20 text-emerald-400 rounded-xl">
              <UploadCloud className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">Bulk Product Import & Catalog Sync</h3>
              <p className="text-xs text-slate-300">Upload or paste batch products via CSV or JSON format</p>
            </div>
          </div>
          <button 
            onClick={() => setShowBulkModal(false)}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg transition border-0 bg-transparent cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5 flex-1">
          {/* Header Controls */}
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 bg-slate-50 p-4 rounded-xl border border-slate-200/80">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-700">Import Format:</span>
              <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5">
                <button
                  type="button"
                  onClick={() => setBulkMode('csv')}
                  className={`px-3 py-1 rounded-md text-xs font-bold transition border-0 cursor-pointer ${bulkMode === 'csv' ? 'bg-emerald-600 text-white' : 'text-slate-600 hover:bg-slate-100'}`}
                >
                  CSV Format
                </button>
                <button
                  type="button"
                  onClick={() => setBulkMode('json')}
                  className={`px-3 py-1 rounded-md text-xs font-bold transition border-0 cursor-pointer ${bulkMode === 'json' ? 'bg-emerald-600 text-white' : 'text-slate-600 hover:bg-slate-100'}`}
                >
                  JSON Format
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={handleDownloadTemplate}
              className="px-3 py-1.5 bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-2xs"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
              Download CSV Template
            </button>
          </div>

          {/* Instructions */}
          <div className="text-xs text-slate-600 bg-emerald-50/60 border border-emerald-100 p-3.5 rounded-xl space-y-1">
            <p className="font-bold text-emerald-950 flex items-center gap-1">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              Supported Columns for CSV:
            </p>
            <p className="font-mono text-[11px] text-emerald-900 leading-relaxed">
              <code>SKU, Name_EN, Name_SI, Name_TA, Category, Price_LKR, Discount_Price_LKR, Stock, Weight_Kg, Description_EN, Badges, Image_URL</code>
            </p>
            <p className="text-[11px] text-emerald-800">
              Note: If a SKU already exists in the system, its details (price, stock, descriptions) will be updated automatically!
            </p>
          </div>

          {/* Data Input Area */}
          <div>
            <div className="flex justify-between items-center mb-1.5">
              <label className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                Paste {bulkMode.toUpperCase()} Raw Data or Drag File
              </label>
              <label className="text-xs font-bold text-emerald-700 hover:underline cursor-pointer flex items-center gap-1">
                <Upload className="w-3.5 h-3.5" />
                Browse File
                <input 
                  type="file" 
                  accept={bulkMode === 'csv' ? '.csv,.txt' : '.json'} 
                  className="hidden" 
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      const reader = new FileReader();
                      reader.onload = (event) => {
                        if (event.target?.result) {
                          setBulkInputText(String(event.target.result));
                        }
                      };
                      reader.readAsText(file);
                    }
                  }}
                />
              </label>
            </div>

            <textarea
              rows={8}
              value={bulkInputText}
              onChange={(e) => setBulkInputText(e.target.value)}
              placeholder={
                bulkMode === 'csv'
                  ? `SKU,Name_EN,Name_SI,Name_TA,Category,Price_LKR,Discount_Price_LKR,Stock,Weight_Kg,Description_EN,Badges,Image_URL\nCO-SP-101,Organic Black Pepper,ගම්මිරිස්,மிளகு,Spices,1800,1650,100,0.25,Highland organic black pepper.,Organic,https://images.unsplash.com/photo-1596040033229-a9821ebd058d`
                  : `[\n  {\n    "sku": "CO-SP-101",\n    "name": { "en": "Organic Black Pepper" },\n    "price": 1800,\n    "stock": 100\n  }\n]`
              }
              className="w-full bg-slate-900 text-emerald-400 font-mono text-xs p-4 rounded-xl border border-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500 leading-relaxed"
            />
          </div>
        </div>

        <div className="p-4 bg-slate-50 border-t border-slate-100 flex justify-end gap-3 rounded-b-2xl">
          <button
            type="button"
            onClick={() => setShowBulkModal(false)}
            className="px-4 py-2 border border-slate-200 text-slate-700 text-xs font-bold rounded-xl hover:bg-slate-100 transition cursor-pointer font-sans bg-white"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleProcessBulkUpload}
            className="bg-emerald-600 hover:bg-emerald-700 text-white px-6 py-2 text-xs font-bold rounded-xl transition flex items-center gap-1.5 cursor-pointer shadow-xs border-0"
          >
            <UploadCloud className="w-4 h-4" />
            Process & Import Batch
          </button>
        </div>
      </div>
    </div>
  );
}
