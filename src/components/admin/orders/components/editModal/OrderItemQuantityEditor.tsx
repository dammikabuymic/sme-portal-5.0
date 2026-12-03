import React from 'react';
import { Minus, Plus } from 'lucide-react';
import { Order } from '../../../../../types';

interface OrderItemQuantityEditorProps {
  editingOrderDetails: Order;
  setEditingOrderDetails: (order: Order | null) => void;
  getItemName: (item: any) => string;
}

export const OrderItemQuantityEditor: React.FC<OrderItemQuantityEditorProps> = ({
  editingOrderDetails,
  setEditingOrderDetails,
  getItemName
}) => {
  return (
    <div className="border border-slate-200 rounded-xl overflow-hidden mt-2 text-left font-sans">
      <div className="bg-slate-50 px-3 py-2 border-b border-slate-200 font-bold text-slate-600 text-[11px] uppercase flex justify-between items-center">
        <span>Itemized Order Quantities</span>
        <span className="text-[10px] text-slate-400 font-normal">Adjust quantity using - / +</span>
      </div>
      
      <div className="divide-y divide-slate-100">
        {editingOrderDetails.items.map((item, idx) => {
          const itemNameTranslated = getItemName(item);

          return (
            <div key={idx} className="p-3.5 flex items-center justify-between text-xs bg-white" id={`edit_item_line_${idx}`}>
              <div className="space-y-0.5 pr-2">
                <p className="font-bold text-slate-900">{itemNameTranslated}</p>
                <p className="text-[11px] font-mono text-slate-500">
                  Rs. {item.price.toLocaleString()} <span className="text-slate-400">per unit</span>
                </p>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <div className="flex items-center gap-1 bg-slate-50 border border-slate-200 rounded-xl p-1">
                  <button
                    type="button"
                    id={`edit_item_minus_${idx}`}
                    onClick={() => {
                      const updatedItems = editingOrderDetails.items.map((it, k) => {
                        if (k === idx) {
                          return { ...it, quantity: Math.max(1, it.quantity - 1) };
                        }
                        return it;
                      });
                      setEditingOrderDetails({ ...editingOrderDetails, items: updatedItems });
                    }}
                    className="p-1 hover:bg-slate-200 rounded-lg text-slate-700 transition cursor-pointer"
                    title="Decrease Quantity"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  
                  <input
                    type="number"
                    min={1}
                    value={item.quantity}
                    onChange={(e) => {
                      const newQty = Math.max(1, parseInt(e.target.value) || 1);
                      const updatedItems = editingOrderDetails.items.map((it, k) => {
                        if (k === idx) {
                          return { ...it, quantity: newQty };
                        }
                        return it;
                      });
                      setEditingOrderDetails({ ...editingOrderDetails, items: updatedItems });
                    }}
                    className="w-12 text-center font-mono font-bold text-slate-900 text-xs bg-white border border-slate-200 rounded-md py-0.5 focus:outline-none focus:ring-1 focus:ring-emerald-600"
                  />

                  <button
                    type="button"
                    id={`edit_item_plus_${idx}`}
                    onClick={() => {
                      const updatedItems = editingOrderDetails.items.map((it, k) => {
                        if (k === idx) {
                          return { ...it, quantity: it.quantity + 1 };
                        }
                        return it;
                      });
                      setEditingOrderDetails({ ...editingOrderDetails, items: updatedItems });
                    }}
                    className="p-1 hover:bg-slate-200 rounded-lg text-slate-700 transition cursor-pointer"
                    title="Increase Quantity"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="w-24 text-right font-mono font-bold text-slate-900">
                  Rs. {(item.price * item.quantity).toLocaleString()}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
