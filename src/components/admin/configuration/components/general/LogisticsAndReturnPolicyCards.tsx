import React, { useState } from 'react';
import { Truck, Save, Loader2, RotateCcw, Tag, Sliders } from 'lucide-react';
import { StoreDatabase } from '../../../../../types';
import { ConfigService } from '../../../../../services/configService';
import {
  isNonShippingIndustry,
  isShippingLogisticsEnabled,
  isProductPricesVisible
} from '../../../../../utils/industry/storefrontModeHelper';

interface LogisticsAndReturnPolicyCardsProps {
  db: StoreDatabase;
  onSaveDb: (newDb: StoreDatabase) => void;
  triggerStatus: (text: string, type: 'success' | 'error') => void;
  defaultCourier: string;
  setDefaultCourier: (val: string) => void;
  deliveryTimeframe: string;
  setDeliveryTimeframe: (val: string) => void;
  isSavingLogistics: boolean;
  setIsSavingLogistics: (val: boolean) => void;
  isSavingPolicy: boolean;
  setIsSavingPolicy: (val: boolean) => void;
  returnPolicyEnabled: boolean;
  setReturnPolicyEnabled: (val: boolean) => void;
  returnWindowDays: number;
  setReturnWindowDays: (val: number) => void;
  restockingFeePercentage: number;
  setRestockingFeePercentage: (val: number) => void;
  allowDefective: boolean;
  setAllowDefective: (val: boolean) => void;
  allowChangeOfMind: boolean;
  setAllowChangeOfMind: (val: boolean) => void;
  requireProofImages: boolean;
  setRequireProofImages: (val: boolean) => void;
  policyNotes: string;
  setPolicyNotes: (val: string) => void;
  onLogout?: () => void;
}

export const LogisticsAndReturnPolicyCards: React.FC<LogisticsAndReturnPolicyCardsProps> = ({
  db,
  onSaveDb,
  triggerStatus,
  defaultCourier,
  setDefaultCourier,
  deliveryTimeframe,
  setDeliveryTimeframe,
  isSavingLogistics,
  setIsSavingLogistics,
  isSavingPolicy,
  setIsSavingPolicy,
  returnPolicyEnabled,
  setReturnPolicyEnabled,
  returnWindowDays,
  setReturnWindowDays,
  restockingFeePercentage,
  setRestockingFeePercentage,
  allowDefective,
  setAllowDefective,
  allowChangeOfMind,
  setAllowChangeOfMind,
  requireProofImages,
  setRequireProofImages,
  policyNotes,
  setPolicyNotes,
  onLogout
}) => {
  const [isSavingDisplayModes, setIsSavingDisplayModes] = useState(false);
  const shippingEnabled = isShippingLogisticsEnabled(db?.config);
  const pricesVisible = isProductPricesVisible(db?.config);
  const nonShippingSector = isNonShippingIndustry(db?.config?.industry || db?.config?.industrySector);

  const handleToggleConfigFlag = async (field: 'enableShippingLogistics' | 'showProductPrices', value: boolean) => {
    setIsSavingDisplayModes(true);
    try {
      const updatedConfig = {
        ...db.config,
        [field]: value
      };
      await ConfigService.saveStoreConfig(updatedConfig);
      onSaveDb({ ...db, config: updatedConfig });
      triggerStatus(
        field === 'enableShippingLogistics'
          ? `Shopping Cart Shipping & Logistics ${value ? 'enabled' : 'disabled'}!`
          : `Web Storefront Product Prices ${value ? 'visible (Standard E-Commerce)' : 'hidden (Customer Qualification Inquiry Mode)'}!`,
        'success'
      );
    } catch (err: any) {
      triggerStatus(`Failed to update configuration: ${err.message}`, 'error');
    } finally {
      setIsSavingDisplayModes(false);
    }
  };

  return (
    <>
      {/* Shopping Cart Shipping & Price Visibility Controls */}
      <div className="bg-white rounded-2xl shadow-xs border border-slate-200/85 p-6 space-y-5 text-left font-sans">
        <div>
          <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <Sliders className="w-4.5 h-4.5 text-emerald-700" />
            Shopping Cart Shipping & Catalog Price Visibility
          </h4>
          <p className="text-xs text-slate-500 mt-0.5">
            Control whether courier shipping/logistics apply in checkout, and whether product prices are displayed or replaced with customer qualification inquiries.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Toggle 1: Enable/Disable Shipping Logistics in Shopping Cart */}
          <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 space-y-2.5 flex flex-col justify-between">
            <div className="space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                  <Truck className="w-4 h-4 text-emerald-700" />
                  Shopping Cart Shipping & Logistics
                </span>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                  shippingEnabled ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                }`}>
                  {shippingEnabled ? 'Enabled' : 'Disabled'}
                </span>
              </div>
              <p className="text-[11px] text-slate-600 leading-relaxed">
                {nonShippingSector
                  ? 'Active industry is a Service / Experience & Rental sector, so physical delivery addresses and courier fees default to disabled.'
                  : 'Include islandwide courier delivery addresses, weight tiers, and shipping fees during checkout.'}
              </p>
            </div>

            <label className="flex items-center justify-between pt-2 border-t border-slate-200/70 text-xs font-bold text-slate-800 cursor-pointer">
              <span>{shippingEnabled ? 'Shipping active in cart' : 'No shipping / service arrangement mode'}</span>
              <input
                type="checkbox"
                disabled={isSavingDisplayModes}
                checked={shippingEnabled}
                onChange={(e) => handleToggleConfigFlag('enableShippingLogistics', e.target.checked)}
                className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500 cursor-pointer"
              />
            </label>
          </div>

          {/* Toggle 2: Include or Exclude Product Prices (Qualification Inquiry Mode) */}
          <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 space-y-2.5 flex flex-col justify-between">
            <div className="space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                  <Tag className="w-4 h-4 text-indigo-700" />
                  Display Product Prices on Web
                </span>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                  pricesVisible ? 'bg-emerald-100 text-emerald-800' : 'bg-indigo-100 text-indigo-800'
                }`}>
                  {pricesVisible ? 'Prices Shown' : 'Inquiry-Only Mode'}
                </span>
              </div>
              <p className="text-[11px] text-slate-600 leading-relaxed">
                When excluded, product & service prices are hidden across the storefront and visitors submit Customer Qualification Inquiries instead of purchasing via cart.
              </p>
            </div>

            <label className="flex items-center justify-between pt-2 border-t border-slate-200/70 text-xs font-bold text-slate-800 cursor-pointer">
              <span>{pricesVisible ? 'Include prices in catalog display' : 'Exclude prices (Customer Qualification Inquiries)'}</span>
              <input
                type="checkbox"
                disabled={isSavingDisplayModes}
                checked={pricesVisible}
                onChange={(e) => handleToggleConfigFlag('showProductPrices', e.target.checked)}
                className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 cursor-pointer"
              />
            </label>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-xs border border-slate-200/85 p-6 space-y-6 text-left font-sans">
        <div>
          <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <Truck className="w-4.5 h-4.5 text-emerald-700" />
            Logistics Services & Delivery Configurations
          </h4>
          <p className="text-xs text-slate-500">
            Configure logistic courier services, preferred delivery partners, standard durations, and regional transport configurations.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="block text-[10px] font-bold text-slate-500 uppercase">Default Courier Partner</label>
            <select
              value={defaultCourier}
              onChange={(e) => setDefaultCourier(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-emerald-600"
            >
              <option value="">Choose a courier partner...</option>
              {(db.couriers || []).map((c) => (
                <option key={c.id} value={c.name}>{c.name}</option>
              ))}
            </select>
            <p className="text-[9px] text-slate-400">Preferred logistics partner pre-selected for bulk shipment dispatches.</p>
          </div>

          <div className="space-y-1.5">
            <label className="block text-[10px] font-bold text-slate-500 uppercase">Estimated Delivery Timeframe</label>
            <input
              type="text"
              value={deliveryTimeframe}
              onChange={(e) => setDeliveryTimeframe(e.target.value)}
              placeholder="e.g. 2-4 Business Days"
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-emerald-600"
            />
            <p className="text-[9px] text-slate-400">Displayed directly to customers during checkout and in PDF invoice statements.</p>
          </div>
        </div>

        <div className="flex justify-end pt-2 border-t border-slate-100">
          <button
            type="button"
            disabled={isSavingLogistics}
            onClick={async () => {
              setIsSavingLogistics(true);
              try {
                const updatedConfig = {
                  ...db.config,
                  defaultCourier,
                  deliveryTimeframe
                };
                await ConfigService.saveStoreConfig(updatedConfig);
                onSaveDb({ ...db, config: updatedConfig });
                triggerStatus('Logistics & Courier configurations saved successfully!', 'success');
              } catch (err: any) {
                triggerStatus(`Failed to save logistics configurations: ${err.message}`, 'error');
              } finally {
                setIsSavingLogistics(false);
              }
            }}
            className="bg-emerald-700 hover:bg-emerald-800 text-white px-4 py-2 text-xs font-bold rounded-xl transition flex items-center gap-1.5 cursor-pointer border-0 disabled:opacity-50"
          >
            {isSavingLogistics ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
            <span>{isSavingLogistics ? 'Saving...' : 'Save Logistics Configurations'}</span>
          </button>
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-xs border border-slate-200/85 p-6 space-y-6 text-left font-sans">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <RotateCcw className="w-4.5 h-4.5 text-amber-700" />
              <span>Customer Return Policy & RMA Settings</span>
            </h4>
            <p className="text-xs text-slate-500">
              Configure eligible return windows, allowable return reasons, and restocking fees enforced during customer return submission.
            </p>
          </div>

          <label className="flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer self-start sm:self-auto bg-slate-50 px-3 py-1.5 rounded-xl border border-slate-200">
            <input
              type="checkbox"
              checked={returnPolicyEnabled}
              onChange={(e) => setReturnPolicyEnabled(e.target.checked)}
              className="rounded text-emerald-600 focus:ring-emerald-500"
            />
            <span>{returnPolicyEnabled ? 'Returns Allowed' : 'Returns Disabled'}</span>
          </label>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="block text-[10px] font-bold text-slate-500 uppercase">Return Window (Days from Delivery)</label>
            <input
              type="number"
              min="1"
              max="90"
              value={returnWindowDays}
              onChange={(e) => setReturnWindowDays(Math.max(1, Number(e.target.value) || 14))}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-emerald-600 font-mono"
            />
            <p className="text-[9px] text-slate-400">Orders older than this timeframe are rejected automatically by the server.</p>
          </div>

          <div className="space-y-1.5">
            <label className="block text-[10px] font-bold text-slate-500 uppercase">Restocking Fee Percentage (%)</label>
            <input
              type="number"
              min="0"
              max="50"
              value={restockingFeePercentage}
              onChange={(e) => setRestockingFeePercentage(Math.max(0, Math.min(50, Number(e.target.value) || 0)))}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-emerald-600 font-mono"
            />
            <p className="text-[9px] text-slate-400">Deducted from refund estimate when return reason is 'Change of Mind'.</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <label className="flex items-center gap-2 p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold cursor-pointer">
            <input
              type="checkbox"
              checked={allowDefective}
              onChange={(e) => setAllowDefective(e.target.checked)}
              className="rounded text-emerald-600 focus:ring-emerald-500"
            />
            <span>Allow Defective Returns</span>
          </label>

          <label className="flex items-center gap-2 p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold cursor-pointer">
            <input
              type="checkbox"
              checked={allowChangeOfMind}
              onChange={(e) => setAllowChangeOfMind(e.target.checked)}
              className="rounded text-emerald-600 focus:ring-emerald-500"
            />
            <span>Allow Change of Mind</span>
          </label>

          <label className="flex items-center gap-2 p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold cursor-pointer">
            <input
              type="checkbox"
              checked={requireProofImages}
              onChange={(e) => setRequireProofImages(e.target.checked)}
              className="rounded text-emerald-600 focus:ring-emerald-500"
            />
            <span>Require Evidence Proof</span>
          </label>
        </div>

        <div className="space-y-1.5">
          <label className="block text-[10px] font-bold text-slate-500 uppercase">Return Policy Notice & Customer Instructions</label>
          <input
            type="text"
            value={policyNotes}
            onChange={(e) => setPolicyNotes(e.target.value)}
            placeholder="e.g. Products must be unopened with unbroken tamper seal..."
            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-emerald-600"
          />
        </div>

        <div className="flex justify-end pt-2 border-t border-slate-100">
          <button
            type="button"
            disabled={isSavingPolicy}
            onClick={async () => {
              setIsSavingPolicy(true);
              try {
                const updatedPolicy = {
                  enabled: returnPolicyEnabled,
                  windowDays: returnWindowDays,
                  restockingFeePercentage,
                  allowDefective,
                  allowChangeOfMind,
                  requireProofImages,
                  policyNotes
                };
                const updatedConfig = {
                  ...db.config,
                  returnPolicy: updatedPolicy
                };
                await ConfigService.saveStoreConfig(updatedConfig);
                onSaveDb({ ...db, config: updatedConfig });
                triggerStatus('Return Policy & RMA configurations saved and synced to database!', 'success');
              } catch (err: any) {
                triggerStatus(`Failed to save return policy: ${err.message}`, 'error');
              } finally {
                setIsSavingPolicy(false);
              }
            }}
            className="bg-emerald-700 hover:bg-emerald-800 text-white px-4 py-2 text-xs font-bold rounded-xl transition flex items-center gap-1.5 cursor-pointer border-0 disabled:opacity-50"
          >
            {isSavingPolicy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
            <span>{isSavingPolicy ? 'Saving...' : 'Save Return Policy'}</span>
          </button>
        </div>
      </div>

      {onLogout && (
        <div className="bg-slate-50 rounded-2xl border border-slate-200/80 p-5 flex flex-col sm:flex-row justify-between items-center gap-4 text-left font-sans">
          <div>
            <h5 className="text-xs font-bold text-slate-900">Sign Out of Admin Console</h5>
            <p className="text-[10px] text-slate-400">Locks the admin dashboard and requires entering staff security credentials to log in again.</p>
          </div>
          <button
            type="button"
            onClick={onLogout}
            className="bg-slate-900 hover:bg-slate-850 text-white px-4 py-2 text-xs font-bold rounded-xl transition cursor-pointer border-0"
          >
            Secure Logout
          </button>
        </div>
      )}
    </>
  );
};
