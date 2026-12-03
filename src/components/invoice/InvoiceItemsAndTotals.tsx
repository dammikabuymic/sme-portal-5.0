import React from 'react';
import { Order } from '../../types';

interface InvoiceItemsAndTotalsProps {
  order: Order;
  resolveLocal: (val: any) => string;
}

export function InvoiceItemsAndTotals({ order, resolveLocal }: InvoiceItemsAndTotalsProps) {
  return (
    <>
      <div>
        <h5 className="text-[11px] font-bold text-slate-400 dark:text-slate-400 uppercase tracking-wider mb-2.5">
          Ordered Items ({order.items.length})
        </h5>
        <div className="border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden bg-white dark:bg-slate-900 shadow-xs">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold border-b border-slate-200 dark:border-slate-700">
                <th className="px-4 py-3">Product Name</th>
                <th className="px-4 py-3 text-center">Qty</th>
                <th className="px-4 py-3 text-right">Unit Price</th>
                <th className="px-4 py-3 text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {order.items.map((item, idx) => (
                <tr key={idx} className="hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors">
                  <td className="px-4 py-3">
                    <span className="font-semibold text-slate-900 dark:text-slate-100">
                      {resolveLocal(item.name)}
                    </span>
                    {item.selectedVariantName && (
                      <span className="block text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
                        Variant: {item.selectedVariantName}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-center font-semibold text-slate-700 dark:text-slate-300 font-mono">
                    {item.quantity}
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-slate-600 dark:text-slate-400">
                    Rs. {item.price.toLocaleString()}
                  </td>
                  <td className="px-4 py-3 text-right font-mono font-bold text-slate-900 dark:text-slate-100">
                    Rs. {(item.price * item.quantity).toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="flex justify-end pt-1">
        <div className="w-full sm:w-72 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-4 rounded-xl space-y-2 text-xs shadow-xs">
          <div className="flex justify-between text-slate-600 dark:text-slate-400">
            <span>Subtotal</span>
            <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">
              Rs. {(order.total - order.shippingFee).toLocaleString()}
            </span>
          </div>
          <div className="flex justify-between text-slate-600 dark:text-slate-400 border-b border-slate-200 dark:border-slate-700 pb-2">
            <span>Shipping Fee</span>
            <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">
              {order.shippingFee === 0 ? 'FREE' : `Rs. ${order.shippingFee.toLocaleString()}`}
            </span>
          </div>
          <div className="flex justify-between items-center font-bold text-sm text-slate-900 dark:text-slate-100 pt-1">
            <span>Grand Total</span>
            <span className="font-mono text-lg font-black text-emerald-700 dark:text-emerald-400">
              Rs. {order.total.toLocaleString()}
            </span>
          </div>
        </div>
      </div>
    </>
  );
}
