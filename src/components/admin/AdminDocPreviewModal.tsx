import React from 'react';
import { X, Printer, Download, FileText, CheckSquare, Truck } from 'lucide-react';
import { Order, StoreDatabase } from '../../types';
import { generateDocumentHtml, escapeHtml } from './docs/docTemplates';
import { getIndustryContentDefaults } from '../../data/industry-profiles/industryContentDefaults';

export function sanitizeRenderedHtml(rawHtml: string): string {
  if (!rawHtml) return '';
  return rawHtml
    .replace(/<(?:script|iframe|object|embed|style)\b[^<]*(?:(?!<\/(?:script|iframe|object|embed|style)>)<[^<]*)*<\/(?:script|iframe|object|embed|style)>/gi, '')
    .replace(/<(?:script|iframe|object|embed|base|meta)\b[^>]*>/gi, '')
    .replace(/[\s\t\n\r\/]on[a-z]+=(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/(?:href|src|data)\s*=\s*(?:["']\s*(?:javascript|vbscript|data):[^"']*["']|(?:javascript|vbscript|data):[^\s>]+)/gi, '');
}

interface AdminDocPreviewModalProps {
  db: StoreDatabase;
  previewDoc: {
    order: Order;
    type: 'invoice' | 'packing_list' | 'delivery_note';
  };
  onClose: () => void;
  activeLanguage: 'en' | 'si' | 'ta';
}

export function AdminDocPreviewModal({
  db,
  previewDoc,
  onClose,
  activeLanguage
}: AdminDocPreviewModalProps) {
  const { order, type } = previewDoc;

  const resolveLocal = (val: any): string => {
    if (!val) return '';
    if (typeof val === 'string') return val;
    return val.en || val.si || val.ta || '';
  };

  const industryDefaults = getIndustryContentDefaults(db.config?.industry || db.config?.industrySector);
  const businessName = resolveLocal(db.config?.title) || resolveLocal(industryDefaults.title) || 'Storefront';
  const tagline = resolveLocal(db.config?.tagline) || resolveLocal(industryDefaults.tagline) || 'Official Order Document';
  const phone = db.config?.contactPhone || '';
  const email = db.config?.contactEmail || 'support@storefront.lk';

  const handlePrint = () => {
    window.print();
  };

  const documentContentHtml = React.useMemo(() => {
    const raw = generateDocumentHtml(type, order, businessName, phone, email, resolveLocal, tagline);
    return sanitizeRenderedHtml(raw);
  }, [type, order, businessName, phone, email, tagline]);

  const handleDownloadHtml = () => {
    const documentTitle = `${type.toUpperCase()}-${order.id}`;

    const fullHtml = `
      <!DOCTYPE html>
      <html>
        <head>
          <title>${escapeHtml(documentTitle)}</title>
          <meta charset="utf-8" />
          <style>
            body { font-family: sans-serif; background: #f8fafc; padding: 20px; }
            @media print {
              body { background: white; padding: 0; }
            }
          </style>
        </head>
        <body>
          ${documentContentHtml}
        </body>
      </html>
    `;

    const blob = new Blob([fullHtml], { type: 'text/html;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `${documentTitle}.html`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 animate-fade-in font-sans">
      <div className="modal-container bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-4xl max-h-[calc(100dvh-1.5rem)] sm:max-h-[min(90dvh,calc(100dvh-3rem))] flex flex-col overflow-hidden">
        {/* Header toolbar */}
        <div className="p-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between no-print">
          <div className="flex items-center gap-2">
            {type === 'invoice' && <FileText className="w-5 h-5 text-emerald-700" />}
            {type === 'packing_list' && <CheckSquare className="w-5 h-5 text-indigo-700" />}
            {type === 'delivery_note' && <Truck className="w-5 h-5 text-orange-700" />}
            <div>
              <h3 className="font-extrabold text-slate-900 text-sm uppercase tracking-wide">
                Document Preview: {type.replace('_', ' ')}
              </h3>
              <p className="text-[11px] text-slate-500 font-mono">Order Reference #{order.id}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrint}
              className="bg-emerald-700 hover:bg-emerald-800 text-white font-bold px-3.5 py-1.5 rounded-lg text-xs transition flex items-center gap-1.5 cursor-pointer border-0"
            >
              <Printer className="w-4 h-4" /> Print Document
            </button>
            <button
              type="button"
              onClick={handleDownloadHtml}
              className="bg-slate-800 hover:bg-slate-900 text-white font-bold px-3.5 py-1.5 rounded-lg text-xs transition flex items-center gap-1.5 cursor-pointer border-0"
            >
              <Download className="w-4 h-4" /> Download HTML
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 hover:bg-slate-200 text-slate-500 hover:text-slate-800 rounded-lg transition cursor-pointer border-0 bg-transparent"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Document Body */}
        <div className="p-8 overflow-y-auto flex-1 bg-slate-100/50 print:p-0 print:bg-white" id="document_preview_container">
          <div dangerouslySetInnerHTML={{ __html: documentContentHtml }} />
        </div>
      </div>
    </div>
  );
}
