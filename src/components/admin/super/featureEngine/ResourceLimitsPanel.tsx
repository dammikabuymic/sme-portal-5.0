import React from 'react';

interface ResourceLimitsPanelProps {
  limitsActive: boolean;
  setLimitsActive: (val: boolean) => void;
  featureLimitsProducts: number;
  setFeatureLimitsProducts: (val: number) => void;
  featureLimitsCategories: number;
  setFeatureLimitsCategories: (val: number) => void;
  featureLimitsBankAccounts: number;
  setFeatureLimitsBankAccounts: (val: number) => void;
  featureLimitsPickupLocations: number;
  setFeatureLimitsPickupLocations: (val: number) => void;
  featureLimitsDeliveryDistricts: number;
  setFeatureLimitsDeliveryDistricts: (val: number) => void;
  featureLimitsCouriers: number;
  setFeatureLimitsCouriers: (val: number) => void;
  featureLimitsAdminUsers: number;
  setFeatureLimitsAdminUsers: (val: number) => void;
  featureLimitsVariants: number;
  setFeatureLimitsVariants: (val: number) => void;
  featureLimitsBanners?: number;
  setFeatureLimitsBanners?: (val: number) => void;
  maintenanceMode: boolean;
  setMaintenanceMode: (val: boolean) => void;
  maintenanceMessage: string;
  setMaintenanceMessage: (val: string) => void;
  maxSingleOrderLimit: number;
  setMaxSingleOrderLimit: (val: number) => void;
  restrictToRegisteredDistrictsOnly: boolean;
  setRestrictToRegisteredDistrictsOnly: (val: boolean) => void;
  enableCod: boolean;
  setEnableCod: (val: boolean) => void;
}

export function ResourceLimitsPanel({
  limitsActive,
  setLimitsActive,
  featureLimitsProducts,
  setFeatureLimitsProducts,
  featureLimitsCategories,
  setFeatureLimitsCategories,
  featureLimitsBankAccounts,
  setFeatureLimitsBankAccounts,
  featureLimitsPickupLocations,
  setFeatureLimitsPickupLocations,
  featureLimitsDeliveryDistricts,
  setFeatureLimitsDeliveryDistricts,
  featureLimitsCouriers,
  setFeatureLimitsCouriers,
  featureLimitsAdminUsers,
  setFeatureLimitsAdminUsers,
  featureLimitsVariants,
  setFeatureLimitsVariants,
  featureLimitsBanners = 1,
  setFeatureLimitsBanners,
  maintenanceMode,
  setMaintenanceMode,
  maintenanceMessage,
  setMaintenanceMessage,
  maxSingleOrderLimit,
  setMaxSingleOrderLimit,
  restrictToRegisteredDistrictsOnly,
  setRestrictToRegisteredDistrictsOnly,
  enableCod,
  setEnableCod
}: ResourceLimitsPanelProps) {
  return (
    <div className="space-y-6">
      {/* Resource Constraints Card */}
      <div className="bg-white rounded-2xl shadow-xs border border-slate-200/85 p-6 space-y-4 text-left">
        <div className="border-b border-slate-100 pb-3 flex flex-wrap items-center justify-between gap-2">
          <h4 className="text-xs font-black text-slate-900 uppercase tracking-wider">
            Resource Limit Constraints
          </h4>
          <label className="flex items-center gap-1.5 text-[10px] font-bold text-indigo-600 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={limitsActive}
              onChange={(e) => setLimitsActive(e.target.checked)}
              className="text-indigo-600 focus:ring-indigo-500 rounded h-3 w-3"
            />
            Force Limits
          </label>
        </div>

        <div className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <div className="flex justify-between text-[10px] font-semibold text-slate-500 mb-1">
                <span>Max Products</span>
                <span className="font-bold text-indigo-600">{!limitsActive ? 'Unlimited (∞)' : `${featureLimitsProducts}`}</span>
              </div>
              <input
                type="number"
                disabled={!limitsActive}
                value={featureLimitsProducts}
                onChange={(e) => setFeatureLimitsProducts(Number(e.target.value))}
                className="w-full bg-slate-50 disabled:bg-slate-100/75 border border-slate-200 rounded-xl px-3 py-1.5 text-xs focus:ring-1 focus:ring-indigo-600 font-bold text-slate-800"
              />
            </div>

            <div>
              <div className="flex justify-between text-[10px] font-semibold text-slate-500 mb-1">
                <span>Max Categories</span>
                <span className="font-bold text-indigo-600">{!limitsActive ? 'Unlimited (∞)' : `${featureLimitsCategories}`}</span>
              </div>
              <input
                type="number"
                disabled={!limitsActive}
                value={featureLimitsCategories}
                onChange={(e) => setFeatureLimitsCategories(Number(e.target.value))}
                className="w-full bg-slate-50 disabled:bg-slate-100/75 border border-slate-200 rounded-xl px-3 py-1.5 text-xs focus:ring-1 focus:ring-indigo-600 font-bold text-slate-800"
              />
            </div>

            <div>
              <div className="flex justify-between text-[10px] font-semibold text-slate-500 mb-1">
                <span>Max Bank Accounts</span>
                <span className="font-bold text-indigo-600">{!limitsActive ? 'Unlimited (∞)' : `${featureLimitsBankAccounts}`}</span>
              </div>
              <input
                type="number"
                disabled={!limitsActive}
                value={featureLimitsBankAccounts}
                onChange={(e) => setFeatureLimitsBankAccounts(Number(e.target.value))}
                className="w-full bg-slate-50 disabled:bg-slate-100/75 border border-slate-200 rounded-xl px-3 py-1.5 text-xs focus:ring-1 focus:ring-indigo-600 font-bold text-slate-800"
              />
            </div>

            <div>
              <div className="flex justify-between text-[10px] font-semibold text-slate-500 mb-1">
                <span>Max Outlets</span>
                <span className="font-bold text-indigo-600">{!limitsActive ? 'Unlimited (∞)' : `${featureLimitsPickupLocations}`}</span>
              </div>
              <input
                type="number"
                disabled={!limitsActive}
                value={featureLimitsPickupLocations}
                onChange={(e) => setFeatureLimitsPickupLocations(Number(e.target.value))}
                className="w-full bg-slate-50 disabled:bg-slate-100/75 border border-slate-200 rounded-xl px-3 py-1.5 text-xs focus:ring-1 focus:ring-indigo-600 font-bold text-slate-800"
              />
            </div>

            <div>
              <div className="flex justify-between text-[10px] font-semibold text-slate-500 mb-1">
                <span>Max Districts</span>
                <span className="font-bold text-indigo-600">{!limitsActive ? 'Unlimited (∞)' : `${featureLimitsDeliveryDistricts}`}</span>
              </div>
              <input
                type="number"
                disabled={!limitsActive}
                value={featureLimitsDeliveryDistricts}
                onChange={(e) => setFeatureLimitsDeliveryDistricts(Number(e.target.value))}
                className="w-full bg-slate-50 disabled:bg-slate-100/75 border border-slate-200 rounded-xl px-3 py-1.5 text-xs focus:ring-1 focus:ring-indigo-600 font-bold text-slate-800"
              />
            </div>

            <div>
              <div className="flex justify-between text-[10px] font-semibold text-slate-500 mb-1">
                <span>Max Couriers</span>
                <span className="font-bold text-indigo-600">{!limitsActive ? 'Unlimited (∞)' : `${featureLimitsCouriers}`}</span>
              </div>
              <input
                type="number"
                disabled={!limitsActive}
                value={featureLimitsCouriers}
                onChange={(e) => setFeatureLimitsCouriers(Number(e.target.value))}
                className="w-full bg-slate-50 disabled:bg-slate-100/75 border border-slate-200 rounded-xl px-3 py-1.5 text-xs focus:ring-1 focus:ring-indigo-600 font-bold text-slate-800"
              />
            </div>

            <div>
              <div className="flex justify-between text-[10px] font-semibold text-slate-500 mb-1">
                <span>Max Admin Staff Accounts</span>
                <span className="font-bold text-indigo-600">{!limitsActive ? 'Unlimited (∞)' : `${featureLimitsAdminUsers}`}</span>
              </div>
              <input
                type="number"
                disabled={!limitsActive}
                value={featureLimitsAdminUsers}
                onChange={(e) => setFeatureLimitsAdminUsers(Number(e.target.value))}
                className="w-full bg-slate-50 disabled:bg-slate-100/75 border border-slate-200 rounded-xl px-3 py-1.5 text-xs focus:ring-1 focus:ring-indigo-600 font-bold text-slate-800 animate-fade-in"
              />
            </div>

            <div>
              <div className="flex justify-between text-[10px] font-semibold text-slate-500 mb-1">
                <span>Max Variants / Product</span>
                <span className="font-bold text-indigo-600">{!limitsActive ? 'Unlimited (∞)' : `${featureLimitsVariants}`}</span>
              </div>
              <input
                type="number"
                disabled={!limitsActive}
                value={featureLimitsVariants}
                onChange={(e) => setFeatureLimitsVariants(Number(e.target.value))}
                className="w-full bg-slate-50 disabled:bg-slate-100/75 border border-slate-200 rounded-xl px-3 py-1.5 text-xs focus:ring-1 focus:ring-indigo-600 font-bold text-slate-800 animate-fade-in"
              />
            </div>

            <div>
              <div className="flex justify-between text-[10px] font-semibold text-slate-500 mb-1">
                <span>Max Promotional Banners</span>
                <span className="font-bold text-indigo-600">{!limitsActive ? 'Unlimited (∞)' : `${featureLimitsBanners}`}</span>
              </div>
              <input
                type="number"
                disabled={!limitsActive}
                min="1"
                value={featureLimitsBanners}
                onChange={(e) => setFeatureLimitsBanners && setFeatureLimitsBanners(Math.max(1, Number(e.target.value)))}
                className="w-full bg-slate-50 disabled:bg-slate-100/75 border border-slate-200 rounded-xl px-3 py-1.5 text-xs focus:ring-1 focus:ring-indigo-600 font-bold text-slate-800 animate-fade-in"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Maintenance & Rules Card */}
      <div className="bg-white rounded-2xl shadow-xs border border-slate-200/85 p-6 text-left space-y-4">
        <div className="border-b border-slate-100 pb-3">
          <h4 className="text-xs font-black text-slate-900 uppercase tracking-wider">
            Storefront Maintenance & Checkout Rules
          </h4>
        </div>

        <div className="space-y-4">
          <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-bold text-slate-800">Global Maintenance Mode</p>
              <label className="relative inline-flex items-center cursor-pointer select-none shrink-0">
                <input
                  type="checkbox"
                  checked={maintenanceMode}
                  onChange={(e) => setMaintenanceMode(e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-9 h-5 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-indigo-600"></div>
              </label>
            </div>
            <p className="text-[10px] text-slate-400 leading-normal">Renders an elegant holding message across the entire store.</p>
            
            {maintenanceMode && (
              <div className="pt-2 animate-scale-up">
                <label className="block text-[9px] font-bold text-slate-500 mb-1">Custom Notice Message</label>
                <textarea
                  rows={2}
                  value={maintenanceMessage}
                  onChange={(e) => setMaintenanceMessage(e.target.value)}
                  className="w-full bg-white border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs focus:ring-1 focus:ring-indigo-600 focus:outline-none text-slate-800 font-semibold"
                />
              </div>
            )}
          </div>

          <div className="space-y-3">
            <div>
              <label className="block text-[10px] font-bold text-slate-500 mb-1">Max Single Order Limit (LKR)</label>
              <input
                type="number"
                value={maxSingleOrderLimit}
                onChange={(e) => setMaxSingleOrderLimit(Number(e.target.value))}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs focus:ring-1 focus:ring-indigo-600 focus:outline-none font-bold text-slate-800"
              />
            </div>

            <label className="flex items-center justify-between gap-2 text-xs cursor-pointer select-none py-1.5 border-t border-slate-100">
              <div>
                <span className="font-bold text-slate-800 block">Force District Validation</span>
                <span className="text-[10px] text-slate-400">Lock checkouts to registered zones.</span>
              </div>
              <input
                type="checkbox"
                checked={restrictToRegisteredDistrictsOnly}
                onChange={(e) => setRestrictToRegisteredDistrictsOnly(e.target.checked)}
                className="text-indigo-600 focus:ring-indigo-500 rounded shrink-0"
              />
            </label>

            <label className="flex items-center justify-between gap-2 text-xs cursor-pointer select-none py-1.5 border-t border-slate-100">
              <div>
                <span className="font-bold text-slate-800 block">Enable Cash on Delivery (COD)</span>
                <span className="text-[10px] text-slate-400">Allow pay-on-arrival checks.</span>
              </div>
              <input
                type="checkbox"
                checked={enableCod}
                onChange={(e) => setEnableCod(e.target.checked)}
                className="text-indigo-600 focus:ring-indigo-500 rounded shrink-0"
              />
            </label>
          </div>
        </div>
      </div>
    </div>
  );
}
