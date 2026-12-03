import React from 'react';
import { Printer, FileSpreadsheet, Download, Truck, ShoppingBag, CreditCard } from 'lucide-react';
import { ReportMainCategory, ReportSubCategory, getSubCategoryLabel } from './reportsUtils';

interface ReportsHeaderNavProps {
  activeLanguage: string;
  mainCategory: ReportMainCategory;
  subCategory: ReportSubCategory;
  handleMainCategorySwitch: (cat: ReportMainCategory) => void;
  handleSubCategorySwitch: (sub: ReportSubCategory) => void;
  handlePrintReport: () => void;
  handleExportExcel: () => void;
  handleExportCSV: () => void;
  canExport?: boolean;
  t?: (key: string) => string;
}

export const ReportsHeaderNav: React.FC<ReportsHeaderNavProps> = ({
  activeLanguage,
  mainCategory,
  subCategory,
  handleMainCategorySwitch,
  handleSubCategorySwitch,
  handlePrintReport,
  handleExportExcel,
  handleExportCSV,
  canExport = true,
  t = (k) => k
}) => {
  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Top Header & Export Controls */}
      <div className="flex flex-col md:flex-row justify-between items-center gap-3.5 sm:gap-4 bg-white p-3.5 sm:p-6 rounded-xl sm:rounded-2xl border border-slate-200/80 shadow-xs no-print text-center md:text-left">
        <div>
          <div className="flex flex-wrap items-center justify-center md:justify-start gap-1.5 sm:gap-2">
            <span className="bg-emerald-100 text-emerald-800 text-[9px] sm:text-[10px] font-black px-2 py-0.5 rounded-md uppercase tracking-wider font-sans">
              {t('reports_badge_analytics')}
            </span>
            <span className="text-slate-400 text-xs">•</span>
            <span className="text-[11px] sm:text-xs text-slate-500 font-medium font-sans">{t('reports_live_db_synced')}</span>
          </div>
          <h1 className="text-lg sm:text-2xl font-black text-slate-900 mt-1.5 sm:mt-1 font-sans">
            {t('reports_exec_heading')}
          </h1>
          <p className="text-[11px] sm:text-xs text-slate-500 mt-0.5 font-sans">
            {t('reports_exec_subtitle')}
          </p>
        </div>

        {/* Multi-Format Export Buttons */}
        <div className="flex flex-wrap items-center justify-center md:justify-end gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={handlePrintReport}
            className="bg-slate-900 hover:bg-slate-800 text-white px-3 sm:px-3.5 py-1.5 sm:py-2 rounded-xl text-[11px] sm:text-xs font-bold transition flex items-center gap-1.5 cursor-pointer border border-slate-900 shadow-3xs font-sans"
          >
            <Printer className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-400" />
            <span>{t('reports_print_pdf')}</span>
          </button>

          <button
            type="button"
            disabled={!canExport}
            title={!canExport ? 'Export disabled by subscription feature settings' : undefined}
            onClick={handleExportExcel}
            className="bg-emerald-700 hover:bg-emerald-800 disabled:opacity-45 disabled:cursor-not-allowed text-white px-3 sm:px-3.5 py-1.5 sm:py-2 rounded-xl text-[11px] sm:text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-3xs font-sans"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            <span>{t('reports_export_excel')}</span>
          </button>

          <button
            type="button"
            disabled={!canExport}
            title={!canExport ? 'Export disabled by subscription feature settings' : undefined}
            onClick={handleExportCSV}
            className="bg-emerald-50 hover:bg-emerald-100 disabled:opacity-45 disabled:cursor-not-allowed text-emerald-900 border border-emerald-200 px-3 sm:px-3.5 py-1.5 sm:py-2 rounded-xl text-[11px] sm:text-xs font-bold transition flex items-center gap-1.5 cursor-pointer font-sans"
          >
            <Download className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-700" />
            <span>{t('reports_export_csv')}</span>
          </button>
        </div>
      </div>

      {/* Main Category Tabs */}
      <div className="bg-white p-1.5 sm:p-2 rounded-xl sm:rounded-2xl border border-slate-200/80 shadow-xs grid grid-cols-1 min-[440px]:grid-cols-3 md:flex gap-1.5 sm:gap-2 no-print font-sans">
        <button
          type="button"
          onClick={() => handleMainCategorySwitch('operational')}
          className={`flex-1 py-2 sm:py-3 px-2.5 sm:px-4 rounded-xl text-[11px] sm:text-xs font-extrabold transition flex items-center justify-center gap-1.5 sm:gap-2 cursor-pointer ${
            mainCategory === 'operational'
              ? 'bg-emerald-800 text-white shadow-xs'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Truck className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
          <span>{t('reports_cat_operational')}</span>
        </button>

        <button
          type="button"
          onClick={() => handleMainCategorySwitch('management')}
          className={`flex-1 py-2 sm:py-3 px-2.5 sm:px-4 rounded-xl text-[11px] sm:text-xs font-extrabold transition flex items-center justify-center gap-1.5 sm:gap-2 cursor-pointer ${
            mainCategory === 'management'
              ? 'bg-emerald-800 text-white shadow-xs'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <ShoppingBag className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
          <span>{t('reports_cat_management')}</span>
        </button>

        <button
          type="button"
          onClick={() => handleMainCategorySwitch('financial')}
          className={`flex-1 py-2 sm:py-3 px-2.5 sm:px-4 rounded-xl text-[11px] sm:text-xs font-extrabold transition flex items-center justify-center gap-1.5 sm:gap-2 cursor-pointer ${
            mainCategory === 'financial'
              ? 'bg-emerald-800 text-white shadow-xs'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <CreditCard className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
          <span>{t('reports_cat_financial')}</span>
        </button>
      </div>

      {/* Subcategory Pills */}
      <div className="bg-slate-50/80 p-2.5 sm:p-3 rounded-xl sm:rounded-2xl border border-slate-200/60 flex flex-wrap justify-center md:justify-start gap-1.5 sm:gap-2 no-print font-sans">
        {mainCategory === 'operational' && (
          <>
            {(['ops_courier_manifest', 'ops_stock_levels', 'ops_fulfillment_cycle', 'ops_quantity_amendments', 'ops_cod_collection'] as ReportSubCategory[]).map(sub => (
              <button
                key={sub}
                type="button"
                onClick={() => handleSubCategorySwitch(sub)}
                className={`px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-lg text-[11px] sm:text-xs font-bold transition cursor-pointer ${
                  subCategory === sub
                    ? 'bg-emerald-700 text-white shadow-3xs'
                    : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200/60'
                }`}
              >
                {getSubCategoryLabel(sub, activeLanguage)}
              </button>
            ))}
          </>
        )}

        {mainCategory === 'management' && (
          <>
            {(['mgmt_sales_category', 'mgmt_top_products', 'mgmt_demand_areas', 'mgmt_demand_periods', 'mgmt_customer_ltv', 'mgmt_promotions'] as ReportSubCategory[]).map(sub => (
              <button
                key={sub}
                type="button"
                onClick={() => handleSubCategorySwitch(sub)}
                className={`px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-lg text-[11px] sm:text-xs font-bold transition cursor-pointer ${
                  subCategory === sub
                    ? 'bg-emerald-700 text-white shadow-3xs'
                    : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200/60'
                }`}
              >
                {getSubCategoryLabel(sub, activeLanguage)}
              </button>
            ))}
          </>
        )}

        {mainCategory === 'financial' && (
          <>
            {(['fin_commerce_ledgers', 'fin_reconciliation_upload', 'fin_bank_settlement', 'fin_shipping_reconcile', 'fin_tax_ledger'] as ReportSubCategory[]).map(sub => (
              <button
                key={sub}
                type="button"
                onClick={() => handleSubCategorySwitch(sub)}
                className={`px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-lg text-[11px] sm:text-xs font-bold transition cursor-pointer ${
                  subCategory === sub
                    ? 'bg-emerald-700 text-white shadow-3xs'
                    : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200/60'
                }`}
              >
                {getSubCategoryLabel(sub, activeLanguage)}
              </button>
            ))}
          </>
        )}
      </div>
    </div>
  );
};
