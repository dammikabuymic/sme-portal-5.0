import React from 'react';
import { StoreDatabase, Order } from '../../../../types';

interface OrderItemsTableProps {
  db: StoreDatabase;
  o: Order;
  activeLanguage: 'en' | 'si' | 'ta';
  t: (key: string) => string;
}

export const OrderItemsTable: React.FC<OrderItemsTableProps> = ({
  db,
  o,
  activeLanguage,
  t
}) => {
  const getItemName = (item: any) => {
    const matchedProduct = db.products.find(p => p.id === item.productId || p.sku === item.sku);
    if (matchedProduct && typeof matchedProduct.name === 'object') {
      return matchedProduct.name[activeLanguage] || matchedProduct.name.en || matchedProduct.name.si || matchedProduct.name.ta;
    }
    if (typeof item.name === 'object') {
      return item.name[activeLanguage] || item.name.en || item.name.si || item.name.ta;
    }
    return item.name;
  };

  return (
    <div className="bg-white border border-slate-200/70 rounded-xl overflow-hidden">
      <div className="hidden sm:grid p-3 bg-slate-50 border-b border-slate-100 font-bold text-slate-600 grid-cols-12 gap-2 text-[11px] font-sans">
        <div className="col-span-6">{t('organic_product_desc') || 'Product Description'}</div>
        <div className="col-span-2 text-right">{t('unit_price_label') || 'Unit Price'}</div>
        <div className="col-span-2 text-center">{t('qty_label') || 'Qty'}</div>
        <div className="col-span-2 text-right">{t('subtotal_label') || 'Subtotal'}</div>
      </div>
      <div className="divide-y divide-slate-100">
        {o.items.map((item, i) => {
          const itemNameStr = getItemName(item);
          const matchedProduct = db.products.find(p => p.id === item.productId || p.sku === item.sku);
          const currentStock = matchedProduct ? matchedProduct.stock : null;
          const isEnoughStock = currentStock !== null && currentStock >= item.quantity;

          return (
            <div key={i} className="p-3.5 flex flex-col sm:grid sm:grid-cols-12 gap-2 sm:items-center text-slate-700 font-medium">
              <div className="sm:col-span-6 flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-emerald-50/50 flex-shrink-0 flex items-center justify-center font-bold text-emerald-800 text-[10px]">
                  🌱
                </div>
                <div>
                  <p className="text-slate-900 text-xs sm:text-sm font-semibold sm:font-medium">{itemNameStr}</p>
                  <div className="flex flex-wrap items-center gap-2 mt-0.5">
                    {item.sku && <span className="text-[9px] font-mono text-slate-400">SKU: {item.sku}</span>}
                    {currentStock !== null && (
                      <span className={`text-[9px] font-extrabold px-1.5 py-0.5 rounded border ${
                        isEnoughStock ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-amber-50 text-amber-700 border-amber-200'
                      }`}>
                        {isEnoughStock ? `In Stock (${currentStock} avail)` : `Low/Allocated (${currentStock} avail)`}
                      </span>
                    )}
                  </div>
                </div>
              </div>
              <div className="sm:col-span-2 text-left sm:text-right font-mono text-xs flex justify-between sm:block mt-1 sm:mt-0">
                <span className="sm:hidden text-slate-400 font-sans text-[11px]">{t('unit_price_label') || 'Price'}</span>
                <span>Rs. {item.price.toLocaleString()}</span>
              </div>
              <div className="sm:col-span-2 text-left sm:text-center font-mono text-xs flex justify-between sm:block">
                <span className="sm:hidden text-slate-400 font-sans text-[11px]">{t('qty_label') || 'Qty'}</span>
                <span className="font-bold">x{item.quantity}</span>
              </div>
              <div className="sm:col-span-2 text-left sm:text-right font-mono text-xs flex justify-between sm:block text-slate-900 font-bold">
                <span className="sm:hidden text-slate-400 font-sans text-[11px] font-medium">{t('subtotal_label') || 'Subtotal'}</span>
                <span>Rs. {(item.price * item.quantity).toLocaleString()}</span>
              </div>
            </div>
          );
        })}
      </div>
      <div className="p-3 bg-slate-50/60 border-t border-slate-200/50 space-y-1.5 font-semibold text-slate-700 font-sans">
        <div className="flex justify-between text-slate-500">
          <span>{t('subtotal_label') || 'Subtotal'}</span>
          <span className="font-mono">Rs. {o.items.reduce((sum, i) => sum + (i.price * i.quantity), 0).toLocaleString()}</span>
        </div>
        {o.couponCode && (
          <div className="flex justify-between text-indigo-600 font-bold text-[11px]">
            <span>{t('applied_coupon_label') || 'Coupon'}: <strong className="font-mono uppercase">{o.couponCode}</strong></span>
            <span>{t('discount_applied_label') || 'Discount Applied'}</span>
          </div>
        )}
        <div className="flex justify-between text-slate-500">
          <span>{(t('shipping_delivery_fee_label') || 'Delivery Fee')} ({o.district} District)</span>
          <span className="font-mono">Rs. {o.shippingFee.toLocaleString()}</span>
        </div>
        <div className="flex justify-between text-slate-900 font-bold text-sm pt-1.5 border-t border-slate-200">
          <span>{t('total_invoice_amount') || 'Total Invoice Amount'}</span>
          <span className="font-mono text-emerald-800">Rs. {o.total.toLocaleString()}</span>
        </div>
      </div>
    </div>
  );
};
