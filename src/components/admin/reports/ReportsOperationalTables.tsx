import React from 'react';
import { StoreDatabase, Order, Product, LocalizedString } from '../../../types';
import { ReportSubCategory } from './reportsUtils';

interface ReportsOperationalTablesProps {
  db: StoreDatabase;
  subCategory: ReportSubCategory;
  renderLocal: (str: string | LocalizedString | undefined) => string;
  paginatedOrders: Order[];
  paginatedProducts: Product[];
  t?: (key: string) => string;
}

export const ReportsOperationalTables: React.FC<ReportsOperationalTablesProps> = ({
  db,
  subCategory,
  renderLocal,
  paginatedOrders,
  paginatedProducts,
  t = (k) => k
}) => {
  if (subCategory === 'ops_stock_levels') {
    return (
      <>
        {/* Mobile Stacked Card List */}
        <div className="md:hidden divide-y divide-slate-100">
          {paginatedProducts.flatMap(p => {
            const cat = (db.categories || []).find(c => c.id === p.categoryId);
            const categoryName = cat ? renderLocal(cat.name) : t('reports_general_cat');

            if (p.variants && p.variants.length > 0) {
              return p.variants.map((v, vIdx) => {
                const sku = v.sku || `${p.sku || 'PROD'}-V${vIdx + 1}`;
                const price = v.price ?? p.price;
                const stock = v.stock ?? 0;
                const valuation = price * stock;
                return (
                  <div key={`${p.id}-${v.id || vIdx}`} className="p-3.5 space-y-2 text-xs">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <span className="font-mono text-indigo-900 font-extrabold text-[11px] break-words">{sku}</span>
                        <p className="font-bold text-slate-900 break-words">{renderLocal(p.name)}</p>
                        <p className="text-[10px] text-indigo-700 font-bold break-words">↳ {t('rpt_variant_prefix')} {v.name} • {categoryName}</p>
                      </div>
                      <span className={`px-2 py-0.5 rounded text-[10px] font-extrabold shrink-0 ${
                        stock === 0 ? 'bg-rose-100 text-rose-800' :
                        stock < 10 ? 'bg-amber-100 text-amber-800' :
                        'bg-emerald-100 text-emerald-800'
                      }`}>
                        {stock === 0 ? t('rpt_out_of_stock') : stock < 10 ? t('rpt_low_stock') : t('rpt_available')}
                      </span>
                    </div>
                    <div className="grid grid-cols-1 min-[360px]:grid-cols-3 gap-2 pt-2 border-t border-slate-100">
                      <div>
                        <span className="block text-[10px] font-bold uppercase text-slate-400">{t('rpt_col_unit_price')}</span>
                        <span className="font-mono font-bold text-slate-800">Rs. {price.toLocaleString()}</span>
                      </div>
                      <div>
                        <span className="block text-[10px] font-bold uppercase text-slate-400">{t('rpt_col_in_stock')}</span>
                        <span className="font-mono font-bold text-slate-900">{stock}</span>
                      </div>
                      <div className="min-[360px]:text-right">
                        <span className="block text-[10px] font-bold uppercase text-slate-400">{t('rpt_col_valuation_lkr')}</span>
                        <span className="font-mono font-bold text-slate-900">Rs. {valuation.toLocaleString()}</span>
                      </div>
                    </div>
                  </div>
                );
              });
            }

            const stock = p.stock ?? 0;
            const valuation = p.price * stock;
            return [(
              <div key={p.id} className="p-3.5 space-y-2 text-xs">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <span className="font-mono text-emerald-950 font-bold text-[11px] break-words">{p.sku || 'N/A'}</span>
                    <p className="font-bold text-slate-900 break-words">{renderLocal(p.name)}</p>
                    <p className="text-[10px] text-slate-500 break-words">{categoryName}</p>
                  </div>
                  <span className={`px-2 py-0.5 rounded text-[10px] font-extrabold shrink-0 ${
                    stock === 0 ? 'bg-rose-100 text-rose-800' :
                    stock < 10 ? 'bg-amber-100 text-amber-800' :
                    'bg-emerald-100 text-emerald-800'
                  }`}>
                    {stock === 0 ? t('rpt_out_of_stock') : stock < 10 ? t('rpt_low_stock') : t('rpt_available')}
                  </span>
                </div>
                <div className="grid grid-cols-1 min-[360px]:grid-cols-3 gap-2 pt-2 border-t border-slate-100">
                  <div>
                    <span className="block text-[10px] font-bold uppercase text-slate-400">{t('rpt_col_unit_price')}</span>
                    <span className="font-mono font-bold text-slate-800">Rs. {p.price.toLocaleString()}</span>
                  </div>
                  <div>
                    <span className="block text-[10px] font-bold uppercase text-slate-400">{t('rpt_col_in_stock')}</span>
                    <span className="font-mono font-bold text-slate-900">{stock}</span>
                  </div>
                  <div className="min-[360px]:text-right">
                    <span className="block text-[10px] font-bold uppercase text-slate-400">{t('rpt_col_valuation_lkr')}</span>
                    <span className="font-mono font-bold text-slate-900">Rs. {valuation.toLocaleString()}</span>
                  </div>
                </div>
              </div>
            )];
          })}
        </div>

        {/* Desktop Table */}
        <div className="hidden md:block w-full overflow-x-auto">
          <table className="w-full min-w-[740px] text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[10px] font-black uppercase text-slate-500">
                <th className="p-3.5">{t('rpt_col_sku_code')}</th>
                <th className="p-3.5">{t('rpt_col_product_variant')}</th>
                <th className="p-3.5">{t('rpt_col_category')}</th>
                <th className="p-3.5 text-right">{t('rpt_col_unit_price')}</th>
                <th className="p-3.5 text-center">{t('rpt_col_in_stock')}</th>
                <th className="p-3.5 text-right">{t('rpt_col_valuation_lkr')}</th>
                <th className="p-3.5 text-center">{t('rpt_col_status')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
              {paginatedProducts.flatMap(p => {
                const cat = (db.categories || []).find(c => c.id === p.categoryId);
                const categoryName = cat ? renderLocal(cat.name) : t('reports_general_cat');

                if (p.variants && p.variants.length > 0) {
                  return p.variants.map((v, vIdx) => {
                    const sku = v.sku || `${p.sku || 'PROD'}-V${vIdx + 1}`;
                    const price = v.price ?? p.price;
                    const stock = v.stock ?? 0;
                    const valuation = price * stock;
                    return (
                      <tr key={`${p.id}-${v.id || vIdx}`} className="hover:bg-slate-50/60 transition-colors">
                        <td className="p-3.5 font-mono text-indigo-900 font-extrabold">{sku}</td>
                        <td className="p-3.5">
                          <p className="font-bold text-slate-900">{renderLocal(p.name)}</p>
                          <p className="text-[10px] text-indigo-700 font-bold">↳ {t('rpt_variant_prefix')} {v.name}</p>
                        </td>
                        <td className="p-3.5 text-slate-500">{categoryName}</td>
                        <td className="p-3.5 text-right font-mono font-bold">Rs. {price.toLocaleString()}</td>
                        <td className="p-3.5 text-center font-mono font-bold">{stock}</td>
                        <td className="p-3.5 text-right font-mono font-bold text-slate-900">Rs. {valuation.toLocaleString()}</td>
                        <td className="p-3.5 text-center">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-extrabold ${
                            stock === 0 ? 'bg-rose-100 text-rose-800' :
                            stock < 10 ? 'bg-amber-100 text-amber-800' :
                            'bg-emerald-100 text-emerald-800'
                          }`}>
                            {stock === 0 ? t('rpt_out_of_stock') : stock < 10 ? t('rpt_low_stock') : t('rpt_available')}
                          </span>
                        </td>
                      </tr>
                    );
                  });
                }

                const stock = p.stock ?? 0;
                const valuation = p.price * stock;
                return [(
                  <tr key={p.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="p-3.5 font-mono text-emerald-950 font-bold">{p.sku || 'N/A'}</td>
                    <td className="p-3.5 font-bold text-slate-900">{renderLocal(p.name)}</td>
                    <td className="p-3.5 text-slate-500">{categoryName}</td>
                    <td className="p-3.5 text-right font-mono font-bold">Rs. {p.price.toLocaleString()}</td>
                    <td className="p-3.5 text-center font-mono font-bold">{stock}</td>
                    <td className="p-3.5 text-right font-mono font-bold text-slate-900">Rs. {valuation.toLocaleString()}</td>
                    <td className="p-3.5 text-center">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-extrabold ${
                        stock === 0 ? 'bg-rose-100 text-rose-800' :
                        stock < 10 ? 'bg-amber-100 text-amber-800' :
                        'bg-emerald-100 text-emerald-800'
                      }`}>
                        {stock === 0 ? t('rpt_out_of_stock') : stock < 10 ? t('rpt_low_stock') : t('rpt_available')}
                      </span>
                    </td>
                  </tr>
                )];
              })}
            </tbody>
          </table>
        </div>
      </>
    );
  }

  if (subCategory === 'ops_quantity_amendments') {
    const lowStockItems = paginatedProducts.filter(p => (p.stock ?? 0) < 15);
    return (
      <>
        {/* Mobile Stacked Card List */}
        <div className="md:hidden divide-y divide-slate-100">
          {lowStockItems.length === 0 ? (
            <div className="p-6 text-center text-slate-400 font-bold text-xs">{t('rpt_all_stock_healthy')}</div>
          ) : (
            lowStockItems.map(p => {
              const currentStock = p.stock ?? 0;
              const threshold = 20;
              const deficit = Math.max(0, threshold - currentStock);
              return (
                <div key={p.id} className="p-3.5 space-y-2 text-xs">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <span className="font-mono font-bold text-indigo-900 text-[11px] break-words">{p.sku || 'SKU-GEN'}</span>
                      <p className="font-bold text-slate-900 break-words">{renderLocal(p.name)}</p>
                    </div>
                    <span className="px-2 py-0.5 rounded text-[10px] font-extrabold bg-rose-100 text-rose-800 shrink-0">
                      {t('rpt_restock_po')}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 min-[360px]:grid-cols-3 gap-2 pt-2 border-t border-slate-100">
                    <div>
                      <span className="block text-[10px] font-bold uppercase text-slate-400">{t('rpt_col_current_stock')}</span>
                      <span className="font-mono font-black text-rose-700">{currentStock}</span>
                    </div>
                    <div>
                      <span className="block text-[10px] font-bold uppercase text-slate-400">{t('rpt_col_target_threshold')}</span>
                      <span className="font-mono text-slate-600">{threshold}</span>
                    </div>
                    <div className="min-[360px]:text-right">
                      <span className="block text-[10px] font-bold uppercase text-slate-400">{t('rpt_col_reorder_deficit')}</span>
                      <span className="font-mono font-bold text-amber-700">+{deficit} {t('rpt_units_lowercase')}</span>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Desktop Table */}
        <div className="hidden md:block w-full overflow-x-auto">
          <table className="w-full min-w-[680px] text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[10px] font-black uppercase text-slate-500">
                <th className="p-3.5">{t('rpt_col_sku')}</th>
                <th className="p-3.5">{t('rpt_col_item_name')}</th>
                <th className="p-3.5 text-center">{t('rpt_col_current_stock')}</th>
                <th className="p-3.5 text-center">{t('rpt_col_target_threshold')}</th>
                <th className="p-3.5 text-center">{t('rpt_col_reorder_deficit')}</th>
                <th className="p-3.5 text-center">{t('rpt_col_action_required')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
              {lowStockItems.length === 0 ? (
                <tr><td colSpan={6} className="p-6 text-center text-slate-400 font-bold">{t('rpt_all_stock_healthy')}</td></tr>
              ) : (
                lowStockItems.map(p => {
                  const currentStock = p.stock ?? 0;
                  const threshold = 20;
                  const deficit = Math.max(0, threshold - currentStock);
                  return (
                    <tr key={p.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="p-3.5 font-mono font-bold text-indigo-900">{p.sku || 'SKU-GEN'}</td>
                      <td className="p-3.5 font-bold text-slate-900">{renderLocal(p.name)}</td>
                      <td className="p-3.5 text-center font-mono font-black text-rose-700">{currentStock}</td>
                      <td className="p-3.5 text-center font-mono text-slate-500">{threshold}</td>
                      <td className="p-3.5 text-center font-mono font-bold text-amber-700">+{deficit} {t('rpt_units_lowercase')}</td>
                      <td className="p-3.5 text-center">
                        <span className="px-2 py-0.5 rounded text-[10px] font-extrabold bg-rose-100 text-rose-800">
                          {t('rpt_restock_po')}
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </>
    );
  }

  if (subCategory === 'ops_fulfillment_cycle') {
    return (
      <>
        {/* Mobile Stacked Card List */}
        <div className="md:hidden divide-y divide-slate-100">
          {paginatedOrders.map(o => {
            const placedDate = new Date(o.createdAt);
            const isDelivered = o.fulfillment_status === 'delivered';
            return (
              <div key={o.id} className="p-3.5 space-y-2 text-xs">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <span className="font-mono text-indigo-950 font-bold break-words">#{o.id}</span>
                    <p className="font-bold text-slate-900 break-words">{o.customerName}</p>
                    <p className="font-mono text-slate-500 text-[10px]">{placedDate.toLocaleDateString()}</p>
                  </div>
                  <div className="flex flex-col items-end gap-1 shrink-0">
                    <span className="px-2 py-0.5 rounded text-[10px] font-extrabold uppercase bg-slate-100 text-slate-800">
                      {(o.fulfillment_status || 'pending').replace('_', ' ')}
                    </span>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                      isDelivered ? 'bg-emerald-100 text-emerald-800' : 'bg-blue-50 text-blue-800'
                    }`}>
                      {isDelivered ? t('rpt_fulfilled_ontime') : t('rpt_active_pipeline')}
                    </span>
                  </div>
                </div>
                <div className="grid grid-cols-1 min-[360px]:grid-cols-2 gap-2 pt-2 border-t border-slate-100">
                  <div>
                    <span className="block text-[10px] font-bold uppercase text-slate-400">{t('rpt_col_courier_carrier')}</span>
                    <span className="font-bold text-slate-700">{o.courier || 'PromptX'}</span>
                  </div>
                  <div className="min-[360px]:text-right">
                    <span className="block text-[10px] font-bold uppercase text-slate-400">{t('rpt_col_tracking_number')}</span>
                    <span className="font-mono text-slate-600 text-[11px] break-words">{o.trackingNumber || t('rpt_pending_waybill')}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Desktop Table */}
        <div className="hidden md:block w-full overflow-x-auto">
          <table className="w-full min-w-[740px] text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[10px] font-black uppercase text-slate-500">
                <th className="p-3.5">{t('rpt_col_order_ref')}</th>
                <th className="p-3.5">{t('rpt_col_recipient')}</th>
                <th className="p-3.5">{t('rpt_col_placed_on')}</th>
                <th className="p-3.5">{t('rpt_col_courier_carrier')}</th>
                <th className="p-3.5">{t('rpt_col_tracking_number')}</th>
                <th className="p-3.5 text-center">{t('rpt_col_pipeline_state')}</th>
                <th className="p-3.5 text-center">{t('rpt_col_dispatch_sla')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
              {paginatedOrders.map(o => {
                const placedDate = new Date(o.createdAt);
                const isDelivered = o.fulfillment_status === 'delivered';
                return (
                  <tr key={o.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="p-3.5 font-mono text-indigo-950 font-bold">{o.id}</td>
                    <td className="p-3.5 font-bold text-slate-900">{o.customerName}</td>
                    <td className="p-3.5 font-mono text-slate-500">{placedDate.toLocaleDateString()}</td>
                    <td className="p-3.5 font-bold text-slate-700">{o.courier || 'PromptX'}</td>
                    <td className="p-3.5 font-mono text-slate-600 text-[11px]">{o.trackingNumber || t('rpt_pending_waybill')}</td>
                    <td className="p-3.5 text-center">
                      <span className="px-2 py-0.5 rounded text-[10px] font-extrabold uppercase bg-slate-100 text-slate-800">
                        {(o.fulfillment_status || 'pending').replace('_', ' ')}
                      </span>
                    </td>
                    <td className="p-3.5 text-center">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        isDelivered ? 'bg-emerald-100 text-emerald-800' : 'bg-blue-50 text-blue-800'
                      }`}>
                        {isDelivered ? t('rpt_fulfilled_ontime') : t('rpt_active_pipeline')}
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

  if (subCategory === 'ops_cod_collection') {
    const codOrders = paginatedOrders.filter(o => (o.paymentMethod || 'cod').toLowerCase() === 'cod');
    const displayOrders = codOrders.length > 0 ? codOrders : paginatedOrders;
    return (
      <>
        {/* Mobile Stacked Card List */}
        <div className="md:hidden divide-y divide-slate-100">
          {displayOrders.map(o => (
            <div key={o.id} className="p-3.5 space-y-2 text-xs">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <span className="font-mono text-emerald-950 font-bold break-words">#{o.id}</span>
                  <p className="font-bold text-slate-900 break-words">{o.customerName}</p>
                  <p className="text-[10px] text-slate-500 font-mono">{o.customerPhone || '07XXXXXXXX'} • {o.district || 'Colombo'}</p>
                </div>
                <span className={`px-2 py-0.5 rounded text-[10px] font-extrabold shrink-0 ${
                  o.payment_status === 'paid' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                }`}>
                  {o.payment_status === 'paid' ? t('rpt_remitted_badge') : t('rpt_custody_badge')}
                </span>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
                <span className="font-bold text-indigo-900">{o.courier || 'PromptX Courier'}</span>
                <span className="font-mono font-extrabold text-slate-900">Rs. {o.total.toLocaleString()}</span>
              </div>
            </div>
          ))}
        </div>

        {/* Desktop Table */}
        <div className="hidden md:block w-full overflow-x-auto">
          <table className="w-full min-w-[680px] text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[10px] font-black uppercase text-slate-500">
                <th className="p-3.5">{t('rpt_col_order_ref')}</th>
                <th className="p-3.5">{t('rpt_col_customer_contact')}</th>
                <th className="p-3.5">{t('rpt_col_district')}</th>
                <th className="p-3.5">{t('rpt_col_carrier_partner')}</th>
                <th className="p-3.5 text-right">{t('rpt_col_collectable_cod_lkr')}</th>
                <th className="p-3.5 text-center">{t('rpt_col_remittance_status')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
              {displayOrders.map(o => (
                <tr key={o.id} className="hover:bg-slate-50/60 transition-colors">
                  <td className="p-3.5 font-mono text-emerald-950 font-bold">{o.id}</td>
                  <td className="p-3.5">
                    <p className="font-bold text-slate-900">{o.customerName}</p>
                    <p className="text-[10px] text-slate-400 font-mono">{o.customerPhone || '07XXXXXXXX'}</p>
                  </td>
                  <td className="p-3.5 font-semibold text-slate-600">{o.district || 'Colombo'}</td>
                  <td className="p-3.5 font-bold text-indigo-900">{o.courier || 'PromptX Courier'}</td>
                  <td className="p-3.5 text-right font-mono font-extrabold text-slate-900">Rs. {o.total.toLocaleString()}</td>
                  <td className="p-3.5 text-center">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-extrabold ${
                      o.payment_status === 'paid' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                    }`}>
                      {o.payment_status === 'paid' ? t('rpt_remitted_badge') : t('rpt_custody_badge')}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </>
    );
  }

  // Courier Manifest Default Table
  return (
    <>
      {/* Mobile Stacked Card List */}
      <div className="md:hidden divide-y divide-slate-100">
        {paginatedOrders.map(o => {
          const courierName = o.courier || (db.couriers && db.couriers[0]?.name) || 'PromptX Courier';
          const isCod = (o.paymentMethod || 'cod').toLowerCase() === 'cod';
          return (
            <div key={o.id} className="p-3.5 space-y-2 text-xs">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <span className="font-mono text-emerald-950 font-bold break-words">#{o.id}</span>
                  <p className="font-bold text-slate-900 break-words">{o.customerName}</p>
                  <p className="text-[10px] text-slate-500 font-mono">{o.customerPhone || '077XXXXXXX'}</p>
                </div>
                <span className="px-2 py-0.5 rounded text-[10px] font-extrabold bg-slate-100 text-slate-800 uppercase shrink-0">
                  {(o.fulfillment_status || 'pending').replace('_', ' ')}
                </span>
              </div>
              <div className="text-[11px] text-slate-600">
                <span className="font-semibold text-slate-700">{o.district || 'Colombo'}</span>
                {o.shippingAddress && <p className="text-[10px] text-slate-500 break-words">{o.shippingAddress}</p>}
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
                <div>
                  <span className="font-bold text-indigo-900">{courierName}</span>
                  <span className="ml-2 uppercase font-mono text-[10px] font-bold text-slate-500">
                    {(o.paymentMethod || 'COD').replace('_', ' ')}
                  </span>
                </div>
                <span className="font-mono font-extrabold text-slate-900">
                  {isCod ? `Rs. ${o.total.toLocaleString()}` : t('rpt_prepaid_badge')}
                </span>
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
              <th className="p-3.5">{t('rpt_col_order_ref')}</th>
              <th className="p-3.5">{t('rpt_col_recipient_phone')}</th>
              <th className="p-3.5">{t('rpt_col_district_address')}</th>
              <th className="p-3.5">{t('rpt_col_courier_carrier')}</th>
              <th className="p-3.5">{t('rpt_col_payment')}</th>
              <th className="p-3.5 text-right">{t('rpt_col_collectable_cod')}</th>
              <th className="p-3.5 text-center">{t('rpt_col_dispatch_status')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
            {paginatedOrders.map(o => {
              const courierName = o.courier || (db.couriers && db.couriers[0]?.name) || 'PromptX Courier';
              const isCod = (o.paymentMethod || 'cod').toLowerCase() === 'cod';
              return (
                <tr key={o.id} className="hover:bg-slate-50/60 transition-colors">
                  <td className="p-3.5 font-mono text-emerald-950 font-bold">{o.id}</td>
                  <td className="p-3.5">
                    <p className="font-bold text-slate-900">{o.customerName}</p>
                    <p className="text-[10px] text-slate-400 font-mono">{o.customerPhone || '077XXXXXXX'}</p>
                  </td>
                  <td className="p-3.5">
                    <p className="font-semibold text-slate-700">{o.district || 'Colombo'}</p>
                    <p className="text-[10px] text-slate-400 break-words max-w-[180px]">{o.shippingAddress}</p>
                  </td>
                  <td className="p-3.5 font-bold text-indigo-900">{courierName}</td>
                  <td className="p-3.5 uppercase font-mono text-[10px] font-bold text-slate-500">
                    {(o.paymentMethod || 'COD').replace('_', ' ')}
                  </td>
                  <td className="p-3.5 text-right font-mono font-extrabold text-slate-900">
                    {isCod ? `Rs. ${o.total.toLocaleString()}` : t('rpt_prepaid_badge')}
                  </td>
                  <td className="p-3.5 text-center">
                    <span className="px-2 py-0.5 rounded text-[10px] font-extrabold bg-slate-100 text-slate-800 uppercase">
                      {(o.fulfillment_status || 'pending').replace('_', ' ')}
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
};
