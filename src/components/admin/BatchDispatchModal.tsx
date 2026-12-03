import React, { useState } from 'react';
import { Truck, X, Check } from 'lucide-react';
import { StoreDatabase, Order } from '../../types';
import { generateAuditLogId, generateRawUuid } from '../../utils/idGenerator';

interface BatchDispatchModalProps {
  db: StoreDatabase;
  onSaveDb: (newDb: StoreDatabase) => void;
  selectedOrders: Record<string, boolean>;
  setSelectedOrders: (orders: Record<string, boolean>) => void;
  setIsBatchDispatching: (val: boolean) => void;
  triggerStatus: (text: string, type: 'success' | 'error') => void;
}

export function BatchDispatchModal({
  db,
  onSaveDb,
  selectedOrders,
  setSelectedOrders,
  setIsBatchDispatching,
  triggerStatus
}: BatchDispatchModalProps) {
  const [batchCourier, setBatchCourier] = useState('');
  const [batchTrackingPrefix, setBatchTrackingPrefix] = useState('');

  const handleBatchDispatch = () => {
    const selectedIds = Object.keys(selectedOrders).filter(id => selectedOrders[id]);
    if (selectedIds.length === 0 || !batchCourier) return;

    const updatedOrders = db.orders.map((o, idx) => {
      if (selectedIds.includes(o.id)) {
        const trkCode = batchTrackingPrefix 
          ? `${batchTrackingPrefix}-${o.id}` 
          : `TRK-${batchCourier.slice(0, 3).toUpperCase()}-${generateRawUuid().split('-')[0].toUpperCase()}-${idx}`;
        return {
          ...o,
          fulfillment_status: 'in_transit' as const,
          courier: batchCourier,
          trackingNumber: trkCode,
          last_courier_update: new Date().toISOString()
        } as Order;
      }
      return o;
    });

    const updatedDb = { ...db, orders: updatedOrders };
    if (!updatedDb.auditLogs) updatedDb.auditLogs = [];
    updatedDb.auditLogs.unshift({
      id: generateAuditLogId(),
      user: 'Admin Ceylon',
      action: 'Batch Courier Dispatch',
      details: `Dispatched ${selectedIds.length} orders via courier "${batchCourier}" with bulk tracking codes.`,
      timestamp: new Date().toISOString()
    });

    onSaveDb(updatedDb);
    setSelectedOrders({});
    setIsBatchDispatching(false);
    setBatchCourier('');
    setBatchTrackingPrefix('');
    triggerStatus(`Successfully dispatched ${selectedIds.length} orders via ${batchCourier}!`, 'success');
  };

  return (
    <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-slate-200 overflow-hidden animate-fade-in" id="batch_dispatch_modal_root">
        <div className="bg-slate-50 border-b border-slate-100 p-5 flex items-center justify-between">
          <div>
            <h4 className="text-sm font-black text-slate-900 flex items-center gap-2">
              <Truck className="w-5 h-5 text-emerald-700" />
              Bulk Courier Dispatch Allocation
            </h4>
            <p className="text-[11px] text-slate-500 mt-0.5">Assign courier and auto-generate tracking for selected orders.</p>
          </div>
          <button
            type="button"
            id="batch_dispatch_close_btn"
            onClick={() => setIsBatchDispatching(false)}
            className="text-slate-400 hover:text-slate-600 p-1 rounded-lg hover:bg-slate-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        
        <div className="p-5 space-y-4">
          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider">Select Courier Partner</label>
            <select
              id="batch_courier_select"
              value={batchCourier}
              onChange={(e) => setBatchCourier(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:bg-white focus:outline-none focus:ring-1 focus:ring-emerald-600 transition mt-1.5 cursor-pointer"
            >
              <option value="">-- Choose Courier --</option>
              {(db.couriers || []).map(c => (
                <option key={c.id} value={c.name}>{c.name}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider">Tracking Number Prefix (Optional)</label>
            <input
              type="text"
              id="batch_tracking_prefix_input"
              value={batchTrackingPrefix}
              onChange={(e) => setBatchTrackingPrefix(e.target.value)}
              placeholder="e.g. DOMEX-BLK, KMB-JULY"
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:bg-white focus:outline-none focus:ring-1 focus:ring-emerald-600 transition mt-1.5"
            />
            <p className="text-[10px] text-slate-400 mt-1">If blank, Ceylon tracking templates are automatically assigned.</p>
          </div>
        </div>

        <div className="bg-slate-50 px-5 py-4 border-t border-slate-100 flex items-center justify-end gap-2">
          <button
            type="button"
            id="batch_dispatch_cancel_btn"
            onClick={() => setIsBatchDispatching(false)}
            className="px-3.5 py-2 text-xs font-bold text-slate-500 hover:text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 transition cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            id="batch_dispatch_submit_btn"
            disabled={!batchCourier}
            onClick={handleBatchDispatch}
            className="px-4 py-2 text-xs font-black text-white bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 disabled:cursor-not-allowed rounded-xl transition flex items-center gap-1.5 cursor-pointer"
          >
            <Check className="w-4 h-4" />
            Assign & Dispatch
          </button>
        </div>
      </div>
    </div>
  );
}
