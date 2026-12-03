import React from 'react';
import { ShoppingBag, ExternalLink } from 'lucide-react';
import { Order } from '../../../../../types';

interface CustomerOrdersTabProps {
  custOrders: Order[];
  setActiveInvoiceOrder: (order: Order) => void;
  t?: (key: string) => string;
}

export const CustomerOrdersTab: React.FC<CustomerOrdersTabProps> = ({
  custOrders,
  setActiveInvoiceOrder,
  t = (k: string) => k
}) => {
  return (
    <div className="space-y-4 text-left font-sans">
      {custOrders.length === 0 ? (
        <div className="p-12 text-center text-slate-400 space-y-2 bg-slate-50 rounded-xl">
          <ShoppingBag className="w-8 h-8 mx-auto text-slate-300" />
          <p className="text-xs font-semibold">{t('cust_no_order_records')}</p>
        </div>
      ) : (
        <div className="border border-slate-200 rounded-xl overflow-hidden bg-white">
          {/* Mobile Stacked Card List */}
          <div className="md:hidden divide-y divide-slate-100">
            {custOrders.map(order => (
              <div key={order.id} className="p-3.5 space-y-2.5 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <button
                    onClick={() => setActiveInvoiceOrder(order)}
                    className="font-mono font-bold text-emerald-700 hover:text-emerald-900 inline-flex items-center gap-1 cursor-pointer border-0 bg-transparent p-0"
                  >
                    #{order.id} <ExternalLink className="w-3 h-3" />
                  </button>
                  <span className={`px-2 py-0.5 rounded text-[10px] font-black uppercase ${
                    order.status === 'delivered' ? 'bg-emerald-100 text-emerald-800' :
                    order.status === 'cancelled' ? 'bg-rose-100 text-rose-800' : 'bg-amber-100 text-amber-800'
                  }`}>
                    {order.status}
                  </span>
                </div>
                <div className="grid grid-cols-1 min-[360px]:grid-cols-3 gap-2 pt-1 border-t border-slate-100">
                  <div>
                    <span className="block text-[10px] font-bold uppercase text-slate-400">{t('cust_col_order_date')}</span>
                    <span className="text-slate-600 font-mono text-[11px]">{new Date(order.createdAt).toLocaleDateString()}</span>
                  </div>
                  <div>
                    <span className="block text-[10px] font-bold uppercase text-slate-400">{t('cust_col_payment_method')}</span>
                    <span className="uppercase font-bold text-slate-700">{order.paymentMethod}</span>
                  </div>
                  <div className="min-[360px]:text-right">
                    <span className="block text-[10px] font-bold uppercase text-slate-400">{t('cust_col_total_amount')}</span>
                    <span className="font-black font-mono text-slate-900">LKR {order.total.toLocaleString()}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Desktop Table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full min-w-[580px] text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 text-slate-500 font-bold uppercase text-[10px] border-b border-slate-200">
                  <th className="p-3">{t('cust_col_order_id')}</th>
                  <th className="p-3">{t('cust_col_order_date')}</th>
                  <th className="p-3">{t('cust_col_payment_method')}</th>
                  <th className="p-3 text-center">{t('cust_col_status')}</th>
                  <th className="p-3 text-right">{t('cust_col_total_amount')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {custOrders.map(order => (
                  <tr key={order.id} className="hover:bg-slate-50 transition">
                    <td className="p-3">
                      <button
                        onClick={() => setActiveInvoiceOrder(order)}
                        className="font-mono font-bold text-emerald-700 hover:text-emerald-900 flex items-center gap-1 cursor-pointer border-0 bg-transparent"
                      >
                        #{order.id} <ExternalLink className="w-3 h-3" />
                      </button>
                    </td>
                    <td className="p-3 text-slate-500 font-mono text-[11px]">{new Date(order.createdAt).toLocaleDateString()}</td>
                    <td className="p-3 uppercase font-bold text-slate-700">{order.paymentMethod}</td>
                    <td className="p-3 text-center">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-black uppercase ${
                        order.status === 'delivered' ? 'bg-emerald-100 text-emerald-800' :
                        order.status === 'cancelled' ? 'bg-rose-100 text-rose-800' : 'bg-amber-100 text-amber-800'
                      }`}>
                        {order.status}
                      </span>
                    </td>
                    <td className="p-3 text-right font-black font-mono text-slate-900">
                      LKR {order.total.toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
