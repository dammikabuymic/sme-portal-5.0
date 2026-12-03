import React from 'react';
import { StoreDatabase, Order, Product, LocalizedString } from '../../../types';
import { ReportSubCategory, sriLankanDistricts } from './reportsUtils';

interface ReportsManagementTablesProps {
  db: StoreDatabase;
  subCategory: ReportSubCategory;
  renderLocal: (str: string | LocalizedString | undefined) => string;
  filteredOrders: Order[];
  filteredProducts: Product[];
  totalGrossRevenue: number;
  t?: (key: string) => string;
}

export const ReportsManagementTables: React.FC<ReportsManagementTablesProps> = ({
  db,
  subCategory,
  renderLocal,
  filteredOrders,
  totalGrossRevenue,
  t = (k) => k
}) => {
  // 1. Category Sales Share
  if (subCategory === 'mgmt_sales_category') {
    return (
      <>
        {/* Mobile Stacked Card List */}
        <div className="md:hidden divide-y divide-slate-100">
          {(db.categories || []).map(cat => {
            const catProds = (db.products || []).filter(p => p.categoryId === cat.id);
            const catProdIds = catProds.map(p => p.id);
            let unitsSold = 0;
            let rev = 0;
            filteredOrders.forEach(o => {
              (o.items || []).forEach(it => {
                if (catProdIds.includes(it.productId)) {
                  unitsSold += it.quantity;
                  rev += (it.price * it.quantity);
                }
              });
            });
            const share = totalGrossRevenue > 0 ? Math.round((rev / totalGrossRevenue) * 100) : 0;
            return (
              <div key={cat.id} className="p-3.5 space-y-2 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold text-slate-900 break-words">{renderLocal(cat.name)}</span>
                  <span className="font-mono font-extrabold text-indigo-700 shrink-0">{share}%</span>
                </div>
                <div className="grid grid-cols-1 min-[360px]:grid-cols-3 gap-2 pt-2 border-t border-slate-100">
                  <div>
                    <span className="block text-[10px] font-bold uppercase text-slate-400">{t('rpt_col_active_products')}</span>
                    <span className="font-mono text-slate-700">{catProds.length} {t('reports_items_word')}</span>
                  </div>
                  <div>
                    <span className="block text-[10px] font-bold uppercase text-slate-400">{t('reports_kpi_units_sold')}</span>
                    <span className="font-mono font-bold text-slate-800">{unitsSold} {t('rpt_units_unit')}</span>
                  </div>
                  <div className="min-[360px]:text-right">
                    <span className="block text-[10px] font-bold uppercase text-slate-400">{t('rpt_col_gross_sales_lkr')}</span>
                    <span className="font-mono font-bold text-emerald-900">Rs. {rev.toLocaleString()}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Desktop Table */}
        <div className="hidden md:block w-full overflow-x-auto">
          <table className="w-full min-w-[640px] text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[10px] font-black uppercase text-slate-500">
                <th className="p-3.5">{t('rpt_col_category_name')}</th>
                <th className="p-3.5 text-center">{t('rpt_col_active_products')}</th>
                <th className="p-3.5 text-center">{t('reports_kpi_units_sold')}</th>
                <th className="p-3.5 text-right">{t('rpt_col_gross_sales_lkr')}</th>
                <th className="p-3.5 text-right">{t('rpt_col_revenue_share')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
              {(db.categories || []).map(cat => {
                const catProds = (db.products || []).filter(p => p.categoryId === cat.id);
                const catProdIds = catProds.map(p => p.id);
                let unitsSold = 0;
                let rev = 0;
                filteredOrders.forEach(o => {
                  (o.items || []).forEach(it => {
                    if (catProdIds.includes(it.productId)) {
                      unitsSold += it.quantity;
                      rev += (it.price * it.quantity);
                    }
                  });
                });
                const share = totalGrossRevenue > 0 ? Math.round((rev / totalGrossRevenue) * 100) : 0;
                return (
                  <tr key={cat.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="p-3.5 font-bold text-slate-900">{renderLocal(cat.name)}</td>
                    <td className="p-3.5 text-center font-mono">{catProds.length} {t('reports_items_word')}</td>
                    <td className="p-3.5 text-center font-mono font-bold">{unitsSold} {t('rpt_units_unit')}</td>
                    <td className="p-3.5 text-right font-mono font-bold text-emerald-900">Rs. {rev.toLocaleString()}</td>
                    <td className="p-3.5 text-right font-mono font-extrabold text-indigo-700">{share}%</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </>
    );
  }

  // 2. Top Performing Products
  if (subCategory === 'mgmt_top_products') {
    const productStats = (db.products || []).map(p => {
      let unitsSold = 0;
      let rev = 0;
      filteredOrders.forEach(o => {
        (o.items || []).forEach(it => {
          if (it.productId === p.id) {
            unitsSold += it.quantity;
            rev += (it.price * it.quantity);
          }
        });
      });
      return { product: p, unitsSold, rev };
    }).sort((a, b) => b.rev - a.rev);

    return (
      <>
        {/* Mobile Stacked Card List */}
        <div className="md:hidden divide-y divide-slate-100">
          {productStats.map((item, idx) => (
            <div key={item.product.id} className="p-3.5 space-y-2 text-xs">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className="font-mono font-extrabold text-slate-400">#{idx + 1}</span>
                    <span className="font-bold text-slate-900 break-words">{renderLocal(item.product.name)}</span>
                  </div>
                  <span className="font-mono text-indigo-900 font-bold text-[11px] break-words">
                    {item.product.sku || 'N/A'}
                  </span>
                </div>
                <span className="font-mono font-bold text-slate-900 shrink-0">
                  Rs. {item.rev.toLocaleString()}
                </span>
              </div>
              <div className="grid grid-cols-1 min-[360px]:grid-cols-3 gap-2 pt-2 border-t border-slate-100">
                <div>
                  <span className="block text-[10px] font-bold uppercase text-slate-400">{t('rpt_col_price')}</span>
                  <span className="font-mono text-slate-700">Rs. {item.product.price.toLocaleString()}</span>
                </div>
                <div>
                  <span className="block text-[10px] font-bold uppercase text-slate-400">{t('reports_kpi_units_sold')}</span>
                  <span className="font-mono font-extrabold text-emerald-900">{item.unitsSold}</span>
                </div>
                <div className="min-[360px]:text-right">
                  <span className="block text-[10px] font-bold uppercase text-slate-400">{t('rpt_col_stock_left')}</span>
                  <span className="font-mono font-bold text-slate-600">{item.product.stock ?? 0}</span>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Desktop Table */}
        <div className="hidden md:block w-full overflow-x-auto">
          <table className="w-full min-w-[720px] text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[10px] font-black uppercase text-slate-500">
                <th className="p-3.5 text-center">{t('rpt_col_rank')}</th>
                <th className="p-3.5">{t('rpt_col_product_name')}</th>
                <th className="p-3.5">{t('rpt_col_sku')}</th>
                <th className="p-3.5 text-right">{t('rpt_col_price')}</th>
                <th className="p-3.5 text-center">{t('reports_kpi_units_sold')}</th>
                <th className="p-3.5 text-right">{t('rpt_col_total_revenue')}</th>
                <th className="p-3.5 text-center">{t('rpt_col_stock_left')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
              {productStats.map((item, idx) => (
                <tr key={item.product.id} className="hover:bg-slate-50/60 transition-colors">
                  <td className="p-3.5 text-center font-mono font-extrabold text-slate-400">#{idx + 1}</td>
                  <td className="p-3.5 font-bold text-slate-900">{renderLocal(item.product.name)}</td>
                  <td className="p-3.5 font-mono text-indigo-900 font-bold">{item.product.sku || 'N/A'}</td>
                  <td className="p-3.5 text-right font-mono">Rs. {item.product.price.toLocaleString()}</td>
                  <td className="p-3.5 text-center font-mono font-extrabold text-emerald-900">{item.unitsSold}</td>
                  <td className="p-3.5 text-right font-mono font-bold text-slate-900">Rs. {item.rev.toLocaleString()}</td>
                  <td className="p-3.5 text-center font-mono font-bold text-slate-600">{item.product.stock ?? 0}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </>
    );
  }

  // 3. District Demand Distribution
  if (subCategory === 'mgmt_demand_areas') {
    const districtMap: Record<string, { count: number; rev: number }> = {};
    sriLankanDistricts.forEach(d => { districtMap[d] = { count: 0, rev: 0 }; });

    filteredOrders.forEach(o => {
      const d = o.district || 'Colombo';
      if (!districtMap[d]) districtMap[d] = { count: 0, rev: 0 };
      districtMap[d].count += 1;
      districtMap[d].rev += o.total;
    });

    const activeDistricts = Object.entries(districtMap)
      .map(([district, stats]) => ({ district, ...stats }))
      .filter(d => d.count > 0 || d.district === 'Colombo' || d.district === 'Gampaha' || d.district === 'Kandy')
      .sort((a, b) => b.rev - a.rev);

    return (
      <>
        {/* Mobile Stacked Card List */}
        <div className="md:hidden divide-y divide-slate-100">
          {activeDistricts.map(d => {
            const share = totalGrossRevenue > 0 ? Math.round((d.rev / totalGrossRevenue) * 100) : 0;
            return (
              <div key={d.district} className="p-3.5 space-y-2 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold text-slate-900">{d.district}</span>
                  <span className="font-mono font-extrabold text-indigo-700">{share}%</span>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
                  <span className="font-mono font-bold text-slate-700">{d.count} {t('reports_kpi_orders_unit')}</span>
                  <span className="font-mono font-extrabold text-emerald-950">Rs. {d.rev.toLocaleString()}</span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Desktop Table */}
        <div className="hidden md:block w-full overflow-x-auto">
          <table className="w-full min-w-[580px] text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[10px] font-black uppercase text-slate-500">
                <th className="p-3.5">{t('rpt_col_district_name')}</th>
                <th className="p-3.5 text-center">{t('rpt_col_orders_count')}</th>
                <th className="p-3.5 text-right">{t('rpt_col_gross_turnover_lkr')}</th>
                <th className="p-3.5 text-right">{t('rpt_col_market_share')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
              {activeDistricts.map(d => {
                const share = totalGrossRevenue > 0 ? Math.round((d.rev / totalGrossRevenue) * 100) : 0;
                return (
                  <tr key={d.district} className="hover:bg-slate-50/60 transition-colors">
                    <td className="p-3.5 font-bold text-slate-900">{d.district}</td>
                    <td className="p-3.5 text-center font-mono font-bold">{d.count} {t('reports_kpi_orders_unit')}</td>
                    <td className="p-3.5 text-right font-mono font-extrabold text-emerald-950">Rs. {d.rev.toLocaleString()}</td>
                    <td className="p-3.5 text-right font-mono font-extrabold text-indigo-700">{share}%</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </>
    );
  }

  // 4. Promotions and Campaign Revenue
  if (subCategory === 'mgmt_promotions') {
    const promoOrders = filteredOrders.filter(o => !!o.couponCode);
    return (
      <>
        {/* Mobile Stacked Card List */}
        <div className="md:hidden divide-y divide-slate-100">
          {promoOrders.length === 0 ? (
            <div className="p-6 text-center text-slate-400 font-bold text-xs">{t('rpt_no_coupon_orders')}</div>
          ) : (
            promoOrders.map(o => (
              <div key={o.id} className="p-3.5 space-y-2 text-xs">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <span className="font-mono text-indigo-900 font-bold break-words">#{o.id}</span>
                    <p className="font-bold text-slate-900 break-words">{o.customerName}</p>
                  </div>
                  <span className="font-mono text-emerald-700 font-extrabold bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 shrink-0">
                    {o.couponCode}
                  </span>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
                  <span className="uppercase font-mono text-[10px] font-bold text-slate-500">
                    {o.payment_status || 'pending'} • {new Date(o.createdAt).toLocaleDateString()}
                  </span>
                  <span className="font-mono font-bold text-slate-900">Rs. {o.total.toLocaleString()}</span>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Desktop Table */}
        <div className="hidden md:block w-full overflow-x-auto">
          <table className="w-full min-w-[680px] text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[10px] font-black uppercase text-slate-500">
                <th className="p-3.5">{t('rpt_col_order_ref')}</th>
                <th className="p-3.5">{t('rpt_col_customer_name')}</th>
                <th className="p-3.5">{t('rpt_col_coupon_applied')}</th>
                <th className="p-3.5 text-right">{t('rpt_col_order_value_lkr')}</th>
                <th className="p-3.5 text-center">{t('rpt_col_payment_status')}</th>
                <th className="p-3.5 text-center">{t('rpt_col_order_date')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
              {promoOrders.length === 0 ? (
                <tr><td colSpan={6} className="p-6 text-center text-slate-400 font-bold">{t('rpt_no_coupon_orders')}</td></tr>
              ) : (
                promoOrders.map(o => (
                  <tr key={o.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="p-3.5 font-mono text-indigo-900 font-bold">{o.id}</td>
                    <td className="p-3.5 font-bold text-slate-900">{o.customerName}</td>
                    <td className="p-3.5">
                      <span className="font-mono text-emerald-700 font-extrabold bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 inline-block">{o.couponCode}</span>
                    </td>
                    <td className="p-3.5 text-right font-mono font-bold">Rs. {o.total.toLocaleString()}</td>
                    <td className="p-3.5 text-center uppercase font-mono text-[10px] font-bold text-slate-500">{o.payment_status || 'pending'}</td>
                    <td className="p-3.5 text-center font-mono text-slate-400">{new Date(o.createdAt).toLocaleDateString()}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </>
    );
  }

  // 5. Customer LTV (Lifetime Value) & Default Management View
  const customerMap: Record<string, { name: string; phone: string; district: string; ordersCount: number; totalSpent: number }> = {};
  filteredOrders.forEach(o => {
    const key = o.customerPhone || o.customerName || 'Guest';
    if (!customerMap[key]) {
      customerMap[key] = {
        name: o.customerName,
        phone: o.customerPhone || 'N/A',
        district: o.district || 'Colombo',
        ordersCount: 0,
        totalSpent: 0
      };
    }
    customerMap[key].ordersCount += 1;
    customerMap[key].totalSpent += o.total;
  });

  const topCustomers = Object.values(customerMap).sort((a, b) => b.totalSpent - a.totalSpent);

  return (
    <>
      {/* Mobile Stacked Card List */}
      <div className="md:hidden divide-y divide-slate-100">
        {topCustomers.map((c, idx) => {
          const aov = c.ordersCount > 0 ? Math.round(c.totalSpent / c.ordersCount) : 0;
          return (
            <div key={idx} className="p-3.5 space-y-2 text-xs">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <p className="font-bold text-slate-900 break-words">{c.name}</p>
                  <p className="font-mono text-[11px] text-slate-500">{c.phone} • {c.district}</p>
                </div>
                <span className="font-mono font-extrabold text-emerald-900 shrink-0">
                  Rs. {c.totalSpent.toLocaleString()}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100">
                <div>
                  <span className="block text-[10px] font-bold uppercase text-slate-400">{t('rpt_col_total_orders')}</span>
                  <span className="font-mono font-bold text-indigo-900">{c.ordersCount}</span>
                </div>
                <div className="text-right">
                  <span className="block text-[10px] font-bold uppercase text-slate-400">{t('rpt_col_aov_lkr')}</span>
                  <span className="font-mono font-bold text-slate-700">Rs. {aov.toLocaleString()}</span>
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
              <th className="p-3.5">{t('rpt_col_customer_name')}</th>
              <th className="p-3.5">{t('rpt_col_phone_number')}</th>
              <th className="p-3.5">{t('rpt_col_primary_district')}</th>
              <th className="p-3.5 text-center">{t('rpt_col_total_orders')}</th>
              <th className="p-3.5 text-right">{t('rpt_col_ltv_lkr')}</th>
              <th className="p-3.5 text-right">{t('rpt_col_aov_lkr')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
            {topCustomers.map((c, idx) => {
              const aov = c.ordersCount > 0 ? Math.round(c.totalSpent / c.ordersCount) : 0;
              return (
                <tr key={idx} className="hover:bg-slate-50/60 transition-colors">
                  <td className="p-3.5 font-bold text-slate-900">{c.name}</td>
                  <td className="p-3.5 font-mono text-slate-500">{c.phone}</td>
                  <td className="p-3.5 font-semibold text-slate-600">{c.district}</td>
                  <td className="p-3.5 text-center font-mono font-bold text-indigo-900">{c.ordersCount}</td>
                  <td className="p-3.5 text-right font-mono font-extrabold text-emerald-900">Rs. {c.totalSpent.toLocaleString()}</td>
                  <td className="p-3.5 text-right font-mono font-bold text-slate-700">Rs. {aov.toLocaleString()}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
};
