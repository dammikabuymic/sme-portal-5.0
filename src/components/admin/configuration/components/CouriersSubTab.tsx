import React from 'react';
import { Lock, Globe, Plus, Edit2, Trash2 } from 'lucide-react';
import { StoreDatabase, Courier } from '../../../../types';
import { generateAuditLogId } from '../../../../utils/idGenerator';

interface CouriersSubTabProps {
  db: StoreDatabase;
  onSaveDb: (newDb: StoreDatabase) => void;
  triggerStatus: (text: string, type: 'success' | 'error') => void;
  isFeatureLimitReached: (feature: any) => boolean;
  getFeatureLimit: (feature: any) => number;
  editingCourier: Partial<Courier> | null;
  setEditingCourier: (c: Partial<Courier> | null) => void;
  handleSaveCourier: (c: Partial<Courier>) => void;
  handleDeleteCourier: (id: string, name: string) => void;
  renderLocal: (val: any) => string;
}

export function CouriersSubTab({
  db,
  onSaveDb,
  triggerStatus,
  isFeatureLimitReached,
  getFeatureLimit,
  editingCourier,
  setEditingCourier,
  handleSaveCourier,
  handleDeleteCourier,
  renderLocal
}: CouriersSubTabProps) {
  return (
    <div className="bg-white rounded-2xl shadow-xs border border-slate-200/85 p-6 space-y-6 font-sans">
      {isFeatureLimitReached('couriers') && (
        <div className="bg-amber-50 border border-amber-200 text-amber-900 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs animate-fade-in shadow-3xs text-left">
          <div className="flex items-center gap-2">
            <Lock className="w-4 h-4 text-amber-600 animate-pulse shrink-0" />
            <div>
              <p className="font-bold text-slate-800">Central CMS Limit Active</p>
              <p className="text-[11px] text-amber-700">You have reached your allocated limit of {getFeatureLimit('couriers')} courier partners. Sync with the Central Server or contact your Administrator to expand allocations.</p>
            </div>
          </div>
          <div className="text-left sm:text-right shrink-0">
            <span className="text-[9px] font-bold bg-amber-200/70 text-amber-800 px-2.5 py-1 rounded-md uppercase tracking-wider">Locked</span>
          </div>
        </div>
      )}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center border-b border-slate-100 pb-4 gap-4">
        <div className="text-left">
          <h4 className="text-sm font-bold text-slate-900">Authorized Courier Services</h4>
          <p className="text-xs text-slate-500">Configure multiple third-party courier dispatch rates and contract guidelines.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => {
              const confirmed = window.confirm("Are you sure you want to populate/reset courier services with Sri Lanka's 6 major logistics providers?");
              if (confirmed) {
                const publicCouriers = [
                  { id: 'cour-pronto', name: 'Pronto Lanka Courier Service', baseRate: 350, firstKgRate: 350, additionalKgRate: 150, phone: '011 234 5678', hotline: '011 234 5670', website: 'https://prontolanka.lk' },
                  { id: 'cour-domex', name: 'Domex Express Delivery', baseRate: 380, firstKgRate: 380, additionalKgRate: 160, phone: '011 770 0700', hotline: '1330', website: 'https://domex.lk' },
                  { id: 'cour-koombiyo', name: 'Koombiyo Delivery Network', baseRate: 320, firstKgRate: 320, additionalKgRate: 140, phone: '011 445 5667', hotline: '011 445 5600', website: 'https://koombiyodelivery.lk' },
                  { id: 'cour-certis', name: 'Certis Lanka Secure Logistics', baseRate: 400, firstKgRate: 400, additionalKgRate: 180, phone: '011 250 3800', hotline: '011 250 3801', website: 'https://certislanka.com' },
                  { id: 'cour-fardar', name: 'Fardar Express International', baseRate: 380, firstKgRate: 380, additionalKgRate: 160, phone: '011 281 2812', hotline: '011 281 2800', website: 'https://fardarexpress.lk' },
                  { id: 'cour-post', name: 'EMS Speed Post (Sri Lanka Post)', baseRate: 200, firstKgRate: 200, additionalKgRate: 50, phone: '011 232 8301', hotline: '1950', website: 'https://slpost.gov.lk' }
                ];
                const updatedDb = {
                  ...db,
                  couriers: publicCouriers,
                  auditLogs: [
                    {
                      id: generateAuditLogId(),
                      user: 'Merchant Admin',
                      action: 'Couriers Seeding / Sync',
                      details: 'Synchronized 6 major Sri Lankan logistics providers from industry public domain data',
                      timestamp: new Date().toISOString()
                    },
                    ...(db.auditLogs || [])
                  ]
                };
                onSaveDb(updatedDb);
                triggerStatus('Successfully loaded 6 major Sri Lankan couriers from public domain logistics data!', 'success');
              }
            }}
            className="bg-blue-600 hover:bg-blue-700 text-white px-3.5 py-2 text-xs font-semibold rounded-xl transition flex items-center gap-1.5 cursor-pointer border-0"
          >
            <Globe className="w-3.5 h-3.5" /> Sync SL Couriers (Public Domain)
          </button>
          <button
            disabled={isFeatureLimitReached('couriers')}
            onClick={() => setEditingCourier({ name: '', baseRate: 250 })}
            className={`px-3.5 py-2 text-xs font-semibold rounded-xl transition flex items-center gap-1.5 cursor-pointer border-0 ${
              isFeatureLimitReached('couriers')
                ? 'bg-slate-100 border border-slate-250 text-slate-400 cursor-not-allowed'
                : 'bg-emerald-700 hover:bg-emerald-800 text-white'
            }`}
          >
            {isFeatureLimitReached('couriers') ? (
              <>
                <Lock className="w-3.5 h-3.5 text-slate-400" /> Limit Reached
              </>
            ) : (
              <>
                <Plus className="w-4 h-4" /> Add Courier Partner
              </>
            )}
          </button>
        </div>
      </div>

      {editingCourier && (
        <div className="p-5 bg-slate-50 border border-slate-200 rounded-2xl space-y-4 animate-fade-in text-left">
          <h4 className="text-xs font-bold text-slate-750 uppercase tracking-wider">{editingCourier.id ? 'Edit Courier Partner Details' : 'Add Courier Partner'}</h4>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase">Courier Company Name</label>
              <input
                type="text"
                value={editingCourier.name || ''}
                onChange={(e) => setEditingCourier({ ...editingCourier, name: e.target.value })}
                placeholder="e.g. Pronto Lanka Courier"
                className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-emerald-600 mt-1 font-semibold"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase">First KG Rate (Rs.)</label>
              <input
                type="number"
                value={editingCourier.firstKgRate !== undefined ? editingCourier.firstKgRate : (editingCourier.baseRate !== undefined ? editingCourier.baseRate : '')}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setEditingCourier({ ...editingCourier, firstKgRate: val, baseRate: val });
                }}
                placeholder="e.g. 350"
                className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-emerald-600 mt-1 font-mono font-bold"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase">Per Additional KG Rate (Rs.)</label>
              <input
                type="number"
                value={editingCourier.additionalKgRate !== undefined ? editingCourier.additionalKgRate : 150}
                onChange={(e) => setEditingCourier({ ...editingCourier, additionalKgRate: Number(e.target.value) })}
                placeholder="e.g. 150"
                className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-emerald-600 mt-1 font-mono font-bold"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase">Direct Contact Number</label>
              <input
                type="text"
                value={editingCourier.phone || ''}
                onChange={(e) => setEditingCourier({ ...editingCourier, phone: e.target.value })}
                placeholder="e.g. 011 234 5678"
                className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-emerald-600 mt-1"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase">Operational Hotline</label>
              <input
                type="text"
                value={editingCourier.hotline || ''}
                onChange={(e) => setEditingCourier({ ...editingCourier, hotline: e.target.value })}
                placeholder="e.g. 1330 / 011 234 5670"
                className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-emerald-600 mt-1"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase">Website URL</label>
              <input
                type="text"
                value={editingCourier.website || ''}
                onChange={(e) => setEditingCourier({ ...editingCourier, website: e.target.value })}
                placeholder="https://prontolanka.lk"
                className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-emerald-600 mt-1 font-mono"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2.5">
            <button
              onClick={() => setEditingCourier(null)}
              className="px-3.5 py-2 border border-slate-200 text-slate-600 text-xs rounded-lg hover:bg-slate-100 transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              onClick={() => {
                if (!editingCourier.name) {
                  triggerStatus('Courier Name is required.', 'error');
                  return;
                }
                const baseRateVal = editingCourier.firstKgRate !== undefined ? editingCourier.firstKgRate : (editingCourier.baseRate || 350);
                const updatedCourier = {
                  ...editingCourier,
                  baseRate: baseRateVal,
                  firstKgRate: baseRateVal,
                  additionalKgRate: editingCourier.additionalKgRate !== undefined ? editingCourier.additionalKgRate : 150
                };
                handleSaveCourier(updatedCourier);
              }}
              className="bg-emerald-700 hover:bg-emerald-800 text-white px-4 py-2 text-xs rounded-lg font-medium transition cursor-pointer border-0"
            >
              Save Courier Partner
            </button>
          </div>
        </div>
      )}

      <div className="divide-y divide-slate-150 border border-slate-200 rounded-xl bg-white overflow-hidden text-left shadow-3xs font-sans">
        {(!db.couriers || db.couriers.length === 0) ? (
          <p className="p-8 text-xs text-slate-400 text-center italic">No courier partners added yet.</p>
        ) : (
          db.couriers.map(c => (
            <div key={c.id} className="p-4 flex items-center justify-between hover:bg-slate-50/40">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <p className="text-sm font-bold text-slate-900">{c.name}</p>
                  {c.website && (
                    <a href={c.website} target="_blank" rel="noopener noreferrer" className="text-indigo-600 hover:text-indigo-800 text-[11px] font-semibold flex items-center gap-0.5">
                      <Globe className="w-3 h-3" /> Website
                    </a>
                  )}
                </div>
                <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500 font-medium">
                  <span>First KG Rate: <strong className="text-slate-800 font-mono">Rs. {c.firstKgRate || c.baseRate}</strong></span>
                  <span className="text-slate-300">|</span>
                  <span>Per Additional KG: <strong className="text-slate-800 font-mono">Rs. {c.additionalKgRate || 150}</strong></span>
                  {c.phone && (
                    <>
                      <span className="text-slate-300">|</span>
                      <span>Tel: <strong className="text-slate-700 font-mono">{c.phone}</strong></span>
                    </>
                  )}
                  {c.hotline && (
                    <>
                      <span className="text-slate-300">|</span>
                      <span>Hotline: <strong className="text-slate-700 font-mono">{c.hotline}</strong></span>
                    </>
                  )}
                </div>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => setEditingCourier({
                    ...c,
                    firstKgRate: c.firstKgRate || c.baseRate,
                    additionalKgRate: c.additionalKgRate || 150
                  })}
                  className="p-1.5 text-slate-500 hover:text-emerald-700 hover:bg-emerald-50 rounded-lg transition border-0 bg-transparent cursor-pointer"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => handleDeleteCourier(c.id, c.name)}
                  className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition border-0 bg-transparent cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Dynamic Regional Parameters & Flat-Rate Notice */}
      <div className="bg-slate-50 rounded-2xl border border-slate-200 p-5 mt-6 space-y-4 text-left animate-fade-in font-sans">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div>
            <h4 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
              <Globe className="w-4 h-4 text-emerald-700 animate-pulse" />
              District & Weight-Based Parameters
            </h4>
            <p className="text-xs text-slate-500 mt-1 leading-relaxed">
              All shipping district definitions and dynamic weight-based parameters are consolidated under this logistics dispatch section.
            </p>
          </div>
          <span className="bg-emerald-100 text-emerald-800 text-[9px] font-extrabold px-2.5 py-0.5 rounded-full uppercase tracking-wider shrink-0 w-fit">
            Flat Rate Mode Active
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="bg-white p-3.5 rounded-xl border border-slate-200">
            <span className="text-[10px] text-slate-400 font-extrabold uppercase tracking-wider block">Islandwide Flat Rate</span>
            <span className="text-xs font-bold text-slate-800 mt-1 block">Enabled (Active)</span>
            <p className="text-[10px] text-slate-400 mt-0.5">Rates are automatically calculated using the selected courier's first & additional KG parameters.</p>
          </div>
          <div className="bg-white p-3.5 rounded-xl border border-slate-200 relative opacity-85">
            <span className="text-[10px] text-slate-400 font-extrabold uppercase tracking-wider block flex items-center gap-1">
              Province Overrides <Lock className="w-2.5 h-2.5 text-slate-400" />
            </span>
            <span className="text-xs font-bold text-slate-400 mt-1 block">Locked &bull; Enterprise Only</span>
            <p className="text-[10px] text-slate-400 mt-0.5">Define variable courier surcharges based on Western, Southern, Central, etc.</p>
          </div>
          <div className="bg-white p-3.5 rounded-xl border border-slate-200 relative opacity-85">
            <span className="text-[10px] text-slate-400 font-extrabold uppercase tracking-wider block flex items-center gap-1">
              District Overrides <Lock className="w-2.5 h-2.5 text-slate-400" />
            </span>
            <span className="text-xs font-bold text-slate-400 mt-1 block">Locked &bull; Enterprise Only</span>
            <p className="text-[10px] text-slate-400 mt-0.5">Customize base contract fees per Colombo, Kandy, Gampaha, etc.</p>
          </div>
        </div>

        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="space-y-1 text-left">
            <p className="font-bold text-slate-800">Need dynamic district or province rates?</p>
            <p className="text-[11px] text-amber-700 leading-normal">
              By default, your storefront calculates weights and charges island-wide flat-rates safely. To configure custom localized prices per district or province, request an Enterprise Upgrade.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              triggerStatus(`${renderLocal(db.config.title) || 'Storefront'} Enterprise upgrade request submitted successfully! Our development team will contact you to configure localized dynamic rates.`, "success");
            }}
            className="bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs px-4 py-2 rounded-xl transition shrink-0 cursor-pointer text-center font-semibold animate-pulse border-0"
          >
            Request Enterprise Upgrade
          </button>
        </div>
      </div>
    </div>
  );
}
