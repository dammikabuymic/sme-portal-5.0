import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { StoreDatabase, Order, Product, LocalizedString } from '../../../types';
import { ReportSubCategory, getSubCategoryLabel } from './reportsUtils';
import { ReportsOperationalTables } from './ReportsOperationalTables';
import { ReportsManagementTables } from './ReportsManagementTables';
import { ReportsFinancialTables } from './ReportsFinancialTables';

interface ReportsTablesListProps {
  db: StoreDatabase;
  subCategory: ReportSubCategory;
  activeLanguage: string;
  renderLocal: (str: string | LocalizedString | undefined) => string;
  filteredOrders: Order[];
  filteredProducts: Product[];
  currentPage: number;
  setCurrentPage: React.Dispatch<React.SetStateAction<number>>;
  pageSize: number;
  totalGrossRevenue: number;
  t?: (key: string) => string;
}

export const ReportsTablesList: React.FC<ReportsTablesListProps> = ({
  db,
  subCategory,
  activeLanguage,
  renderLocal,
  filteredOrders,
  filteredProducts,
  currentPage,
  setCurrentPage,
  pageSize,
  totalGrossRevenue,
  t = (k) => k
}) => {
  const getActiveReportData = () => {
    if (subCategory === 'ops_stock_levels' || subCategory === 'ops_quantity_amendments') return filteredProducts;
    return filteredOrders;
  };

  const activeDataset = getActiveReportData();
  const totalPages = Math.max(1, Math.ceil(activeDataset.length / pageSize));
  const paginatedOrders = filteredOrders.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const paginatedProducts = filteredProducts.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const isOperational = subCategory.startsWith('ops_');
  const isManagement = subCategory.startsWith('mgmt_');

  return (
    <div id="report_printable_area" className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden font-sans">
      <div className="p-5 border-b border-slate-100 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 bg-slate-50/50">
        <div>
          <h3 className="font-extrabold text-slate-900 text-sm flex items-center gap-2">
            <span>{getSubCategoryLabel(subCategory, activeLanguage)}</span>
            <span className="text-[10px] bg-slate-200 text-slate-700 px-2 py-0.5 rounded-full font-bold">
              {activeDataset.length} {t('reports_records_found')}
            </span>
          </h3>
          <p className="text-[11px] text-slate-500 mt-0.5">{t('reports_dataset_generated_on')} {new Date().toLocaleDateString()}</p>
        </div>

        {/* Pagination controls */}
        <div className="flex items-center gap-2 no-print">
          <button
            type="button"
            disabled={currentPage === 1}
            onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
            className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 disabled:opacity-40 cursor-pointer font-sans"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="text-xs font-bold text-slate-700">
            {t('reports_page_label')} {currentPage} {t('reports_of_word')} {totalPages}
          </span>
          <button
            type="button"
            disabled={currentPage >= totalPages}
            onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
            className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 disabled:opacity-40 cursor-pointer font-sans"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="overflow-x-auto">
        {isOperational && (
          <ReportsOperationalTables
            db={db}
            subCategory={subCategory}
            renderLocal={renderLocal}
            paginatedOrders={paginatedOrders}
            paginatedProducts={paginatedProducts}
            t={t}
          />
        )}

        {isManagement && (
          <ReportsManagementTables
            db={db}
            subCategory={subCategory}
            renderLocal={renderLocal}
            filteredOrders={filteredOrders}
            filteredProducts={filteredProducts}
            totalGrossRevenue={totalGrossRevenue}
            t={t}
          />
        )}

        {!isOperational && !isManagement && (
          <ReportsFinancialTables
            db={db}
            subCategory={subCategory}
            filteredOrders={filteredOrders}
            paginatedOrders={paginatedOrders}
            t={t}
          />
        )}
      </div>
    </div>
  );
};
