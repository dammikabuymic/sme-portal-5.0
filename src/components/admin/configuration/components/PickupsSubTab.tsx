import React from 'react';
import { Lock, Plus, Clock, Info } from 'lucide-react';
import { StoreDatabase } from '../../../../types';
import { PickupLocationState } from '../types';

interface PickupsSubTabProps {
  db: StoreDatabase;
  isFeatureLimitReached: (feature: any) => boolean;
  getFeatureLimit: (feature: any) => number;
  editingPickupLocation: PickupLocationState | null;
  setEditingPickupLocation: (p: PickupLocationState | null) => void;
  handleSavePickupLocation: (p: any) => void;
  handleDeletePickupLocation: (id: string, name: string) => void;
}

export function PickupsSubTab({
  db,
  isFeatureLimitReached,
  getFeatureLimit,
  editingPickupLocation,
  setEditingPickupLocation,
  handleSavePickupLocation,
  handleDeletePickupLocation
}: PickupsSubTabProps) {
  return (
    <div className="bg-white rounded-2xl shadow-xs border border-slate-200/85 p-6 space-y-6 font-sans">
      {isFeatureLimitReached('pickupLocations') && (
        <div className="bg-amber-50 border border-amber-200 text-amber-900 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs animate-fade-in shadow-3xs text-left">
          <div className="flex items-center gap-2">
            <Lock className="w-4 h-4 text-amber-600 animate-pulse shrink-0" />
            <div>
              <p className="font-bold text-slate-800">Central CMS Limit Active</p>
              <p className="text-[11px] text-amber-700">You have reached your allocated limit of {getFeatureLimit('pickupLocations')} physical pickup outlets. Sync with the Central Server or contact your Administrator to expand allocations.</p>
            </div>
          </div>
          <div className="text-left sm:text-right shrink-0">
            <span className="text-[9px] font-bold bg-amber-200/70 text-amber-800 px-2.5 py-1 rounded-md uppercase tracking-wider">Locked</span>
          </div>
        </div>
      )}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center border-b border-slate-100 pb-4 gap-4">
        <div className="text-left">
          <h4 className="text-sm font-bold text-slate-900">Retail & Outlet Pickup Locations</h4>
          <p className="text-xs text-slate-500">Configure physical locations and operational schedules for self-collection orders.</p>
        </div>
        <button
          disabled={isFeatureLimitReached('pickupLocations')}
          onClick={() => setEditingPickupLocation({ name: '', address: '', phone: '', hours: 'Mon-Sat 9.00 AM - 6.00 PM' })}
          className={`px-3.5 py-2 text-xs font-semibold rounded-xl transition flex items-center gap-1.5 cursor-pointer border-0 ${
            isFeatureLimitReached('pickupLocations')
              ? 'bg-slate-100 border border-slate-250 text-slate-400 cursor-not-allowed'
              : 'bg-emerald-700 hover:bg-emerald-800 text-white'
          }`}
        >
          {isFeatureLimitReached('pickupLocations') ? (
            <>
              <Lock className="w-3.5 h-3.5 text-slate-400" /> Limit Reached
            </>
          ) : (
            <>
              <Plus className="w-4 h-4" /> Add Pickup Location
            </>
          )}
        </button>
      </div>

      {editingPickupLocation && (
        <div className="p-5 bg-slate-50 border border-slate-200 rounded-2xl space-y-4 animate-fade-in text-left">
          <h4 className="text-xs font-bold text-slate-750 uppercase tracking-wider">{editingPickupLocation.id ? 'Edit Pickup Location Details' : 'Add Pickup Location'}</h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase">Outlet Name</label>
              <input
                type="text"
                value={editingPickupLocation.name || ''}
                onChange={(e) => setEditingPickupLocation({ ...editingPickupLocation, name: e.target.value })}
                placeholder="e.g. Colombo Showroom"
                className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-emerald-600 mt-1 font-semibold"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase">Phone Number</label>
              <input
                type="text"
                value={editingPickupLocation.phone || ''}
                onChange={(e) => setEditingPickupLocation({ ...editingPickupLocation, phone: e.target.value })}
                placeholder="e.g. 0112345678"
                className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-emerald-600 mt-1 font-mono"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-[10px] font-bold text-slate-500 uppercase">Physical Address</label>
              <input
                type="text"
                value={editingPickupLocation.address || ''}
                onChange={(e) => setEditingPickupLocation({ ...editingPickupLocation, address: e.target.value })}
                placeholder="e.g. 85, Galle Road, Colombo 03"
                className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-emerald-600 mt-1"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-[10px] font-bold text-slate-500 uppercase">Working Days & Operational Time</label>
              <input
                type="text"
                value={editingPickupLocation.hours || ''}
                onChange={(e) => setEditingPickupLocation({ ...editingPickupLocation, hours: e.target.value })}
                placeholder="e.g. Mon-Sat 9.00 AM - 6.00 PM"
                className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-emerald-600 mt-1"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2.5">
            <button
              onClick={() => setEditingPickupLocation(null)}
              className="px-3.5 py-2 border border-slate-200 text-slate-600 text-xs rounded-lg hover:bg-slate-100 transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              onClick={() => {
                if (!editingPickupLocation.name || !editingPickupLocation.address) {
                  alert('Outlet Name and Physical Address are required.');
                  return;
                }
                handleSavePickupLocation(editingPickupLocation);
              }}
              className="bg-emerald-700 hover:bg-emerald-800 text-white px-4 py-2 text-xs rounded-lg font-medium transition cursor-pointer border-0"
            >
              Save Location
            </button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-left font-sans">
        {(!db.pickupLocations || db.pickupLocations.length === 0) ? (
          <div className="p-8 text-center text-slate-400 italic text-xs col-span-2 border border-slate-100 bg-slate-50/20 rounded-xl">
            No pickup locations added yet.
          </div>
        ) : (
          db.pickupLocations.map(p => (
            <div key={p.id} className="border border-slate-200 rounded-xl p-4 bg-white relative group shadow-3xs flex flex-col justify-between">
              <div>
                <div className="flex justify-between items-start">
                  <h4 className="font-bold text-slate-900 text-sm">{p.name}</h4>
                  <div className="flex gap-2">
                    <button
                      onClick={() => setEditingPickupLocation(p)}
                      className="text-xs font-bold text-emerald-700 hover:underline cursor-pointer bg-transparent border-0"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => handleDeletePickupLocation(p.id, p.name)}
                      className="text-xs font-bold text-rose-600 hover:underline cursor-pointer bg-transparent border-0"
                    >
                      Delete
                    </button>
                  </div>
                </div>
                <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">{p.address}</p>
              </div>
              <div className="mt-4 space-y-1 border-t border-slate-100 pt-3">
                <p className="text-xs text-slate-600 flex items-center gap-1.5"><Clock className="w-3.5 h-3.5 text-slate-400" /> <span className="text-slate-500">Working Days & Time:</span> {p.hours}</p>
                {p.phone && (
                  <p className="text-xs text-slate-600 flex items-center gap-1.5"><Info className="w-3.5 h-3.5 text-slate-400" /> <span className="text-slate-500">Phone Contact:</span> {p.phone}</p>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
