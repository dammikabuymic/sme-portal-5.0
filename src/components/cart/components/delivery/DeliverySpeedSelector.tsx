import React from 'react';

interface DeliverySpeedSelectorProps {
  deliverySpeed?: 'standard' | 'express';
  setDeliverySpeed?: (val: 'standard' | 'express') => void;
}

export const DeliverySpeedSelector: React.FC<DeliverySpeedSelectorProps> = ({
  deliverySpeed = 'standard',
  setDeliverySpeed,
}) => {
  return (
    <div className="pt-2 border-t border-slate-100 space-y-2">
      <div className="flex items-center justify-between">
        <label className="text-xs font-bold text-slate-700">Delivery Speed</label>
        <span className="text-[10px] text-slate-400">Islandwide Dispatch</span>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <label
          className={`p-3 rounded-xl border cursor-pointer transition flex items-start gap-2.5 ${
            deliverySpeed === 'standard'
              ? 'bg-emerald-50 border-emerald-500 text-emerald-950 shadow-2xs'
              : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
          }`}
        >
          <input
            type="radio"
            name="deliverySpeed"
            value="standard"
            checked={deliverySpeed === 'standard'}
            onChange={() => setDeliverySpeed?.('standard')}
            className="mt-0.5 text-emerald-600 focus:ring-emerald-500"
          />
          <div className="flex-1">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold">Standard Delivery</span>
              <span className="text-[11px] font-semibold text-emerald-700">Included</span>
            </div>
            <p className="text-[10px] text-slate-500 mt-0.5">2–3 business days via national courier</p>
          </div>
        </label>

        <label
          className={`p-3 rounded-xl border cursor-pointer transition flex items-start gap-2.5 ${
            deliverySpeed === 'express'
              ? 'bg-emerald-50 border-emerald-500 text-emerald-950 shadow-2xs'
              : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
          }`}
        >
          <input
            type="radio"
            name="deliverySpeed"
            value="express"
            checked={deliverySpeed === 'express'}
            onChange={() => setDeliverySpeed?.('express')}
            className="mt-0.5 text-emerald-600 focus:ring-emerald-500"
          />
          <div className="flex-1">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold">Express Priority</span>
              <span className="text-[11px] font-semibold text-purple-700">+LKR 200</span>
            </div>
            <p className="text-[10px] text-slate-500 mt-0.5">Next-day priority rush dispatch</p>
          </div>
        </label>
      </div>
    </div>
  );
};
