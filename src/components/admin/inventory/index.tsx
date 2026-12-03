import React from 'react';
import { Database, LayoutGrid, Layers, History, ShieldCheck } from 'lucide-react';
import { InventoryTabProps } from './types';
import { useInventoryState } from './useInventoryState';
import { InventoryDashboard } from './components/InventoryDashboard';
import { InventoryStockTable } from './components/InventoryStockTable';
import { InventoryMatrixView } from './components/InventoryMatrixView';
import { InventoryLedgerView } from './components/InventoryLedgerView';
import { InventoryApprovalsView } from './components/InventoryApprovalsView';

export function InventoryTab(props: InventoryTabProps) {
  const { t } = props;
  const state = useInventoryState(props);

  return (
    <div className="space-y-4 sm:space-y-6 animate-fade-in text-left">
      <div className="bg-slate-950 text-white rounded-2xl sm:rounded-3xl p-4 sm:p-6 shadow-xl border border-slate-800 text-center sm:text-left relative overflow-hidden">
        <div className="relative z-10 space-y-2 flex flex-col items-center sm:items-start">
          <span className="text-[9px] sm:text-[10px] font-extrabold text-emerald-400 bg-slate-900 border border-slate-700 px-2.5 sm:px-3 py-1 rounded-md uppercase tracking-widest">
            {t('inv_failsafe_systems') || 'Failsafe Stock Systems'}
          </span>
          <h3 className="text-lg sm:text-2xl font-black tracking-tight break-words">{t('inv_double_entry_ledger') || 'Double-Entry Append-Only Inventory Ledger'}</h3>
          <p className="text-[11px] sm:text-xs text-slate-300 max-w-3xl leading-relaxed">
            {t('inv_double_entry_desc') || 'Protect balance sheet integrity. Every stock change writes a transaction ledger entry with manager review loops and point-in-time timeline reconstruction.'}
          </p>
        </div>
        <div className="hidden sm:flex absolute right-0 bottom-0 top-0 opacity-10 items-center pr-12 pointer-events-none">
          <Database className="w-56 h-56 text-emerald-500" />
        </div>
      </div>

      <div className="flex flex-wrap justify-center sm:justify-start gap-1.5 sm:gap-2 border-b border-slate-200 pb-3">
        <button
          type="button"
          onClick={() => state.setInvTab('dashboard')}
          className={`px-3 sm:px-4 py-1.5 sm:py-2 rounded-xl text-[11px] sm:text-xs font-bold transition flex items-center gap-1.5 sm:gap-2 cursor-pointer ${
            state.invTab === 'dashboard' ? 'bg-slate-900 text-white' : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <LayoutGrid className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" /> {t('inv_stock_control') || 'Stock Control'}
        </button>
        <button
          type="button"
          onClick={() => state.setInvTab('matrix')}
          className={`px-3 sm:px-4 py-1.5 sm:py-2 rounded-xl text-[11px] sm:text-xs font-bold transition flex items-center gap-1.5 sm:gap-2 cursor-pointer ${
            state.invTab === 'matrix' ? 'bg-slate-900 text-white' : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <Layers className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" /> {t('inv_combinatorial_matrix') || 'Combinatorial Matrix'}
        </button>
        <button
          type="button"
          onClick={() => state.setInvTab('ledger')}
          className={`px-3 sm:px-4 py-1.5 sm:py-2 rounded-xl text-[11px] sm:text-xs font-bold transition flex items-center gap-1.5 sm:gap-2 cursor-pointer ${
            state.invTab === 'ledger' ? 'bg-slate-900 text-white' : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <History className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" /> {t('inv_audit_ledger_log') || 'Audit Ledger Log'}
        </button>
        <button
          type="button"
          onClick={() => state.setInvTab('approvals')}
          className={`px-3 sm:px-4 py-1.5 sm:py-2 rounded-xl text-[11px] sm:text-xs font-bold transition flex items-center gap-1.5 sm:gap-2 cursor-pointer relative ${
            state.invTab === 'approvals' ? 'bg-slate-900 text-white' : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <ShieldCheck className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" /> {t('inv_manager_review') || 'Manager Review'}
          {state.ledgerEntries.filter(e => e.status === 'PENDING_APPROVAL').length > 0 && (
            <span className="bg-rose-500 text-white text-[9px] font-black px-1.5 py-0.5 rounded-full">
              {state.ledgerEntries.filter(e => e.status === 'PENDING_APPROVAL').length}
            </span>
          )}
        </button>
      </div>

      {state.invTab === 'dashboard' && (
        <div className="space-y-6">
          <InventoryDashboard
            stockItems={state.stockItems}
            setAdjustType={state.setAdjustType}
            setAdjustDelta={state.setAdjustDelta}
            t={t}
          />
          <InventoryStockTable
            db={props.db}
            filteredItems={state.filteredItems}
            paginatedItems={state.paginatedItems}
            searchQuery={state.searchQuery}
            setSearchQuery={state.setSearchQuery}
            selectedCategory={state.selectedCategory}
            setSelectedCategory={state.setSelectedCategory}
            stockCurrentPage={state.stockCurrentPage}
            setStockCurrentPage={state.setStockCurrentPage}
            totalPages={state.totalPages}
            setSelectedSkuToAdjust={state.setSelectedSkuToAdjust}
            renderLocal={props.renderLocal}
            t={t}
          />
        </div>
      )}

      {state.invTab === 'matrix' && (
        <InventoryMatrixView
          db={props.db}
          selectedParentProduct={state.selectedParentProduct}
          setSelectedParentProduct={state.setSelectedParentProduct}
          selectedTemplate={state.selectedTemplate}
          setSelectedTemplate={state.setSelectedTemplate}
          customAttributes={state.customAttributes}
          setCustomAttributes={state.setCustomAttributes}
          newAttrName={state.newAttrName}
          setNewAttrName={state.setNewAttrName}
          newAttrValue={state.newAttrValue}
          setNewAttrValue={state.setNewAttrValue}
          activeAttrIndexForValue={state.activeAttrIndexForValue}
          setActiveAttrIndexForValue={state.setActiveAttrIndexForValue}
          generatedSkus={state.generatedSkus}
          setGeneratedSkus={state.setGeneratedSkus}
          skuPatternPrefix={state.skuPatternPrefix}
          setSkuPatternPrefix={state.setSkuPatternPrefix}
          handleGenerateMatrix={state.handleGenerateMatrix}
          handleCommitMatrix={state.handleCommitMatrix}
          renderLocal={props.renderLocal}
          t={t}
        />
      )}

      {state.invTab === 'ledger' && (
        <InventoryLedgerView
          ledgerEntries={state.ledgerEntries}
          reconstructionTime={state.reconstructionTime}
          setReconstructionTime={state.setReconstructionTime}
          reconstructedStock={state.reconstructedStock}
          setReconstructedStock={state.setReconstructedStock}
          handleReconstructStock={state.handleReconstructStock}
          t={t}
        />
      )}

      {state.invTab === 'approvals' && (
        <InventoryApprovalsView
          ledgerEntries={state.ledgerEntries}
          handleApproveReject={state.handleApproveReject}
          t={t}
        />
      )}
    </div>
  );
}

export default InventoryTab;
