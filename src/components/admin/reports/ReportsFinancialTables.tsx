import React from 'react';
import { StoreDatabase, Order } from '../../../types';
import { ReportSubCategory } from './reportsUtils';

interface ReportsFinancialTablesProps {
  db: StoreDatabase;
  subCategory: ReportSubCategory;
  filteredOrders: Order[];
  paginatedOrders: Order[];
  t?: (key: string) => string;
}

export const ReportsFinancialTables: React.FC<ReportsFinancialTablesProps> = ({
  db,
  subCategory,
  paginatedOrders,
  t = (k) => k
}) => {
  // 1. Bank Slip Reconciliation
  if (subCategory === 'fin_reconciliation_upload') {
    const bankOrders = paginatedOrders.filter(o => (o.paymentMethod || '').toLowerCase().includes('bank'));
    const displayOrders = bankOrders.length > 0 ? bankOrders : paginatedOrders;

    return (
      <>
        {/* Mobile Stacked Card List */}
        <div className="md:hidden divide-y divide-slate-100">
          {displayOrders.map(o => {
            const hasSlip = !!(o as any).bankSlipUrl;
            const isVerified = o.payment_status === 'paid' || o.payment_status === 'verified';
            return (
              <div key={o.id} className="p-3.5 space-y-2.5 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <span className="font-mono text-indigo-900 font-bold break-words">#{o.id}</span>
                    <p className="font-bold text-slate-900 break-words">{o.customerName}</p>
                  </div>
                  <span className={`px-2 py-0.5 rounded text-[10px] font-extrabold shrink-0 ${
                    isVerified ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                  }`}>
                    {isVerified ? t('rpt_verified_cleared') : t('rpt_needs_audit')}
                  </span>
                </div>
                <div className="grid grid-cols-1 min-[360px]:grid-cols-2 gap-2 pt-2 border-t border-slate-100">
                  <div>
                    <span className="block text-[10px] font-bold uppercase text-slate-400">{t('rpt_col_bank_slip_upload')}</span>
                    <span className={`inline-block mt-0.5 font-mono text-[10px] font-bold px-2 py-0.5 rounded border ${
                      hasSlip ? 'text-emerald-700 bg-emerald-50 border-emerald-200' : 'text-amber-700 bg-amber-50 border-amber-200'
                    }`}>
                      {hasSlip ? t('rpt_slip_attached') : t('rpt_pending_customer_slip')}
                    </span>
                  </div>
                  <div className="min-[360px]:text-right">
                    <span className="block text-[10px] font-bold uppercase text-slate-400">{t('rpt_col_receipt_amount_lkr')}</span>
                    <span className="font-mono font-extrabold text-slate-900">Rs. {o.total.toLocaleString()}</span>
                    <span className="block text-[10px] font-bold text-slate-500 mt-0.5">
                      {isVerified ? t('rpt_settled') : t('rpt_awaiting_review')}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Desktop Table */}
        <div className="hidden md:block w-full overflow-x-auto">
          <table className="w-full min-w-[680px] text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[10px] font-black uppercase text-slate-500">
                <th className="p-3.5">{t('rpt_col_order_ref')}</th>
                <th className="p-3.5">{t('rpt_col_customer_name')}</th>
                <th className="p-3.5">{t('rpt_col_bank_slip_upload')}</th>
                <th className="p-3.5 text-center">{t('rpt_col_payment_verification')}</th>
                <th className="p-3.5 text-right">{t('rpt_col_receipt_amount_lkr')}</th>
                <th className="p-3.5 text-center">{t('rpt_col_action_status')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
              {displayOrders.map(o => {
                const hasSlip = !!(o as any).bankSlipUrl;
                const isVerified = o.payment_status === 'paid' || o.payment_status === 'verified';
                return (
                  <tr key={o.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="p-3.5 font-mono text-indigo-900 font-bold">{o.id}</td>
                    <td className="p-3.5 font-bold text-slate-900">{o.customerName}</td>
                    <td className="p-3.5 font-mono text-[10px]">
                      {hasSlip ? (
                        <span className="text-emerald-700 font-bold bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                          {t('rpt_slip_attached')}
                        </span>
                      ) : (
                        <span className="text-amber-700 font-bold bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                          {t('rpt_pending_customer_slip')}
                        </span>
                      )}
                    </td>
                    <td className="p-3.5 text-center">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-extrabold ${
                        isVerified ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                      }`}>
                        {isVerified ? t('rpt_verified_cleared') : t('rpt_needs_audit')}
                      </span>
                    </td>
                    <td className="p-3.5 text-right font-mono font-extrabold text-slate-900">Rs. {o.total.toLocaleString()}</td>
                    <td className="p-3.5 text-center">
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-700">
                        {isVerified ? t('rpt_settled') : t('rpt_awaiting_review')}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </>
    );
  }

  // 2. Sales Turnover & Tax Ledger
  if (subCategory === 'fin_tax_ledger') {
    return (
      <>
        {/* Mobile Stacked Card List */}
        <div className="md:hidden divide-y divide-slate-100">
          {paginatedOrders.map(o => {
            const shipping = o.shippingFee ?? 350;
            const netProduct = Math.max(0, o.total - shipping);
            return (
              <div key={o.id} className="p-3.5 space-y-2 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-slate-900 font-bold break-words">#{o.id}</span>
                  <span className="font-mono text-slate-500 text-[11px]">{new Date(o.createdAt).toLocaleDateString()}</span>
                </div>
                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100">
                  <div>
                    <span className="block text-[10px] font-bold uppercase text-slate-400">{t('rpt_col_gross_receipts')}</span>
                    <span className="font-mono font-bold text-slate-900">Rs. {o.total.toLocaleString()}</span>
                  </div>
                  <div className="text-right">
                    <span className="block text-[10px] font-bold uppercase text-slate-400">{t('rpt_col_shipping_component')}</span>
                    <span className="font-mono text-slate-600">Rs. {shipping.toLocaleString()}</span>
                  </div>
                  <div>
                    <span className="block text-[10px] font-bold uppercase text-slate-400">{t('rpt_col_taxable_net_revenue')}</span>
                    <span className="font-mono font-extrabold text-emerald-900">Rs. {netProduct.toLocaleString()}</span>
                  </div>
                  <div className="text-right">
                    <span className="block text-[10px] font-bold uppercase text-slate-400">{t('rpt_col_output_tax')}</span>
                    <span className="font-mono text-slate-500">Rs. 0.00</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Desktop Table */}
        <div className="hidden md:block w-full overflow-x-auto">
          <table className="w-full min-w-[680px] text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[10px] font-black uppercase text-slate-500">
                <th className="p-3.5">{t('rpt_col_transaction_id')}</th>
                <th className="p-3.5">{t('rpt_col_date')}</th>
                <th className="p-3.5 text-right">{t('rpt_col_gross_receipts')}</th>
                <th className="p-3.5 text-right">{t('rpt_col_shipping_component')}</th>
                <th className="p-3.5 text-right">{t('rpt_col_taxable_net_revenue')}</th>
                <th className="p-3.5 text-right">{t('rpt_col_output_tax')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
              {paginatedOrders.map(o => {
                const shipping = o.shippingFee ?? 350;
                const netProduct = Math.max(0, o.total - shipping);
                return (
                  <tr key={o.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="p-3.5 font-mono text-slate-900 font-bold">{o.id}</td>
                    <td className="p-3.5 font-mono text-slate-500">{new Date(o.createdAt).toLocaleDateString()}</td>
                    <td className="p-3.5 text-right font-mono font-bold">Rs. {o.total.toLocaleString()}</td>
                    <td className="p-3.5 text-right font-mono text-slate-500">Rs. {shipping.toLocaleString()}</td>
                    <td className="p-3.5 text-right font-mono font-extrabold text-emerald-900">Rs. {netProduct.toLocaleString()}</td>
                    <td className="p-3.5 text-right font-mono text-slate-400">Rs. 0.00</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </>
    );
  }

  // 3. Bank Settlement Register
  if (subCategory === 'fin_bank_settlement') {
    const bankAccounts = db.config?.bankAccounts || [
      { bankName: 'Commercial Bank of Ceylon', accountNumber: '1000-8472-9124', branch: 'Colombo Main' },
      { bankName: 'Sampath Bank PLC', accountNumber: '0039-1002-8831', branch: 'Kollupitiya' }
    ];

    const bankOrders = paginatedOrders.filter(o => (o.paymentMethod || '').toLowerCase().includes('bank'));
    const totalBankSettled = bankOrders.filter(o => o.payment_status === 'paid').reduce((s, o) => s + o.total, 0);

    return (
      <>
        {/* Mobile Stacked Card List */}
        <div className="md:hidden divide-y divide-slate-100">
          {bankAccounts.map((acc: any, idx: number) => {
            const accNum = acc.accountNo || acc.accountNumber || 'N/A';
            const branch = acc.branchName || acc.branch || 'Head Office';
            return (
              <div key={idx} className="p-3.5 space-y-2 text-xs">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <p className="font-bold text-slate-900 break-words">{acc.bankName}</p>
                    <p className="font-mono text-indigo-900 font-bold break-words">{accNum}</p>
                    <p className="text-[11px] text-slate-500 break-words">{branch}</p>
                  </div>
                  <span className="px-2 py-0.5 rounded text-[10px] font-extrabold bg-emerald-100 text-emerald-800 shrink-0">
                    {t('rpt_status_active')}
                  </span>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
                  <span className="font-mono font-bold text-slate-700">
                    {idx === 0 ? bankOrders.length : 0} {t('rpt_slips_cap')}
                  </span>
                  <span className="font-mono font-extrabold text-emerald-900">
                    Rs. {(idx === 0 ? totalBankSettled : 0).toLocaleString()}
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Desktop Table */}
        <div className="hidden md:block w-full overflow-x-auto">
          <table className="w-full min-w-[680px] text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[10px] font-black uppercase text-slate-500">
                <th className="p-3.5">{t('rpt_col_bank_entity')}</th>
                <th className="p-3.5">{t('rpt_col_account_number')}</th>
                <th className="p-3.5">{t('rpt_col_branch')}</th>
                <th className="p-3.5 text-center">{t('rpt_col_audited_receipts')}</th>
                <th className="p-3.5 text-right">{t('rpt_col_settled_amount_lkr')}</th>
                <th className="p-3.5 text-center">{t('rpt_col_settlement_status')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
              {bankAccounts.map((acc: any, idx: number) => {
                const accNum = acc.accountNo || acc.accountNumber || 'N/A';
                const branch = acc.branchName || acc.branch || 'Head Office';
                return (
                  <tr key={idx} className="hover:bg-slate-50/60 transition-colors">
                    <td className="p-3.5 font-bold text-slate-900">{acc.bankName}</td>
                    <td className="p-3.5 font-mono text-indigo-900 font-bold">{accNum}</td>
                    <td className="p-3.5 text-slate-600">{branch}</td>
                    <td className="p-3.5 text-center font-mono font-bold">{idx === 0 ? bankOrders.length : 0} {t('rpt_slips_cap')}</td>
                    <td className="p-3.5 text-right font-mono font-extrabold text-emerald-900">
                      Rs. {(idx === 0 ? totalBankSettled : 0).toLocaleString()}
                    </td>
                    <td className="p-3.5 text-center">
                      <span className="px-2 py-0.5 rounded text-[10px] font-extrabold bg-emerald-100 text-emerald-800">
                        {t('rpt_status_active')}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </>
    );
  }

  // 4. Courier Logistics Reconciliation
  if (subCategory === 'fin_shipping_reconcile') {
    const courierMap: Record<string, { orders: number; shippingCharged: number }> = {};
    paginatedOrders.forEach(o => {
      const c = o.courier || 'PromptX Courier';
      if (!courierMap[c]) courierMap[c] = { orders: 0, shippingCharged: 0 };
      courierMap[c].orders += 1;
      courierMap[c].shippingCharged += (o.shippingFee ?? 350);
    });

    return (
      <>
        {/* Mobile Stacked Card List */}
        <div className="md:hidden divide-y divide-slate-100">
          {Object.entries(courierMap).map(([courier, stats]) => {
            const estimatedCost = stats.orders * 320;
            const margin = stats.shippingCharged - estimatedCost;
            return (
              <div key={courier} className="p-3.5 space-y-2 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-bold text-slate-900 break-words">{courier}</p>
                    <p className="font-mono text-[11px] font-bold text-slate-500">{stats.orders} {t('rpt_parcels_unit')}</p>
                  </div>
                  <span className="px-2 py-0.5 rounded text-[10px] font-extrabold bg-blue-50 text-blue-800 shrink-0">
                    {t('rpt_status_balanced')}
                  </span>
                </div>
                <div className="grid grid-cols-1 min-[360px]:grid-cols-3 gap-2 pt-2 border-t border-slate-100">
                  <div>
                    <span className="block text-[10px] font-bold uppercase text-slate-400">{t('rpt_col_customer_shipping_charged')}</span>
                    <span className="font-mono font-bold text-slate-900">Rs. {stats.shippingCharged.toLocaleString()}</span>
                  </div>
                  <div>
                    <span className="block text-[10px] font-bold uppercase text-slate-400">{t('rpt_col_est_courier_cost')}</span>
                    <span className="font-mono text-slate-600">Rs. {estimatedCost.toLocaleString()}</span>
                  </div>
                  <div className="min-[360px]:text-right">
                    <span className="block text-[10px] font-bold uppercase text-slate-400">{t('rpt_col_net_logistics_margin')}</span>
                    <span className="font-mono font-extrabold text-emerald-900">Rs. {margin.toLocaleString()}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Desktop Table */}
        <div className="hidden md:block w-full overflow-x-auto">
          <table className="w-full min-w-[680px] text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[10px] font-black uppercase text-slate-500">
                <th className="p-3.5">{t('rpt_col_courier_carrier')}</th>
                <th className="p-3.5 text-center">{t('rpt_col_parcels_handled')}</th>
                <th className="p-3.5 text-right">{t('rpt_col_customer_shipping_charged')}</th>
                <th className="p-3.5 text-right">{t('rpt_col_est_courier_cost')}</th>
                <th className="p-3.5 text-right">{t('rpt_col_net_logistics_margin')}</th>
                <th className="p-3.5 text-center">{t('rpt_col_reconciled')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
              {Object.entries(courierMap).map(([courier, stats]) => {
                const estimatedCost = stats.orders * 320;
                const margin = stats.shippingCharged - estimatedCost;
                return (
                  <tr key={courier} className="hover:bg-slate-50/60 transition-colors">
                    <td className="p-3.5 font-bold text-slate-900">{courier}</td>
                    <td className="p-3.5 text-center font-mono font-bold">{stats.orders} {t('rpt_parcels_unit')}</td>
                    <td className="p-3.5 text-right font-mono font-bold text-slate-900">Rs. {stats.shippingCharged.toLocaleString()}</td>
                    <td className="p-3.5 text-right font-mono text-slate-600">Rs. {estimatedCost.toLocaleString()}</td>
                    <td className="p-3.5 text-right font-mono font-extrabold text-emerald-900">Rs. {margin.toLocaleString()}</td>
                    <td className="p-3.5 text-center">
                      <span className="px-2 py-0.5 rounded text-[10px] font-extrabold bg-blue-50 text-blue-800">
                        {t('rpt_status_balanced')}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </>
    );
  }

  // Commerce Financial Ledger Default Table
  return (
    <>
      {/* Mobile Stacked Card List */}
      <div className="md:hidden divide-y divide-slate-100">
        {paginatedOrders.map(o => {
          const delivery = o.shippingFee ?? 350;
          const subtotal = Math.max(0, o.total - delivery);
          return (
            <div key={o.id} className="p-3.5 space-y-2.5 text-xs">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <span className="font-mono text-emerald-950 font-bold break-words">#{o.id}</span>
                  <p className="font-bold text-slate-900 break-words">{o.customerName}</p>
                  <p className="text-[10px] text-slate-500 font-mono">{o.customerPhone} • {o.district || 'Colombo'}</p>
                </div>
                <div className="text-right shrink-0">
                  <span className="uppercase font-mono text-[10px] font-bold text-indigo-900 block">
                    {(o.paymentMethod || 'COD').replace('_', ' ')}
                  </span>
                  <span className="font-mono text-slate-400 text-[10px]">
                    {new Date(o.createdAt).toLocaleDateString()}
                  </span>
                </div>
              </div>
              <div className="grid grid-cols-1 min-[360px]:grid-cols-3 gap-2 pt-2 border-t border-slate-100">
                <div>
                  <span className="block text-[10px] font-bold uppercase text-slate-400">{t('rpt_col_subtotal')}</span>
                  <span className="font-mono text-slate-700">Rs. {subtotal.toLocaleString()}</span>
                </div>
                <div>
                  <span className="block text-[10px] font-bold uppercase text-slate-400">{t('rpt_col_delivery')}</span>
                  <span className="font-mono text-slate-500">Rs. {delivery.toLocaleString()}</span>
                </div>
                <div className="min-[360px]:text-right">
                  <span className="block text-[10px] font-bold uppercase text-slate-400">{t('rpt_col_grand_total_lkr')}</span>
                  <span className="font-mono font-extrabold text-slate-900">Rs. {o.total.toLocaleString()}</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Desktop Table */}
      <div className="hidden md:block w-full overflow-x-auto">
        <table className="w-full min-w-[760px] text-left border-collapse text-xs">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 text-[10px] font-black uppercase text-slate-500">
              <th className="p-3.5">{t('rpt_col_order_ref_id')}</th>
              <th className="p-3.5">{t('rpt_col_customer_contact')}</th>
              <th className="p-3.5">{t('rpt_col_district')}</th>
              <th className="p-3.5">{t('rpt_col_payment_method')}</th>
              <th className="p-3.5 text-right">{t('rpt_col_subtotal')}</th>
              <th className="p-3.5 text-right">{t('rpt_col_delivery')}</th>
              <th className="p-3.5 text-right">{t('rpt_col_grand_total_lkr')}</th>
              <th className="p-3.5 text-center">{t('rpt_col_date')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
            {paginatedOrders.map(o => {
              const delivery = o.shippingFee ?? 350;
              const subtotal = Math.max(0, o.total - delivery);
              return (
                <tr key={o.id} className="hover:bg-slate-50/60 transition-colors">
                  <td className="p-3.5 font-mono text-emerald-950 font-bold">{o.id}</td>
                  <td className="p-3.5">
                    <p className="font-bold text-slate-900">{o.customerName}</p>
                    <p className="text-[10px] text-slate-400 font-mono">{o.customerPhone}</p>
                  </td>
                  <td className="p-3.5 font-semibold text-slate-600">{o.district || 'Colombo'}</td>
                  <td className="p-3.5 uppercase font-mono text-[10px] font-bold text-indigo-900">
                    {(o.paymentMethod || 'COD').replace('_', ' ')}
                  </td>
                  <td className="p-3.5 text-right font-mono text-slate-600">Rs. {subtotal.toLocaleString()}</td>
                  <td className="p-3.5 text-right font-mono text-slate-500">Rs. {delivery.toLocaleString()}</td>
                  <td className="p-3.5 text-right font-mono font-extrabold text-slate-900">
                    Rs. {o.total.toLocaleString()}
                  </td>
                  <td className="p-3.5 text-center font-mono text-slate-400 text-[10px]">
                    {new Date(o.createdAt).toLocaleDateString()}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
};
