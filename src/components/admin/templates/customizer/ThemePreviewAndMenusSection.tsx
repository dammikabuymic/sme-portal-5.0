import React from 'react';
import { Eye } from 'lucide-react';
import { StoreDatabase } from '../../../../types';
import { ColorPalette } from '../../../../utils/theme/templatePalettes';
import { ConfigService } from '../../../../services/configService';

interface ThemePreviewAndMenusSectionProps {
  db: StoreDatabase;
  onSaveDb: (newDb: StoreDatabase) => void;
  currentPalette: ColorPalette;
  renderLocal: (val: any) => string;
  triggerStatus: (msg: string, status: any) => void;
  t?: (key: string) => string;
}

export const ThemePreviewAndMenusSection: React.FC<ThemePreviewAndMenusSectionProps> = ({
  db,
  onSaveDb,
  currentPalette,
  renderLocal,
  triggerStatus,
  t = (k: string) => k
}) => {
  const currentMenus = db.config.menuManager || [
    { id: 'home', name: { en: 'Home', si: 'මුල් පිටුව', ta: 'முகப்பு' }, enabled: true },
    { id: 'shop', name: { en: 'Shop', si: 'කඩය', ta: 'கடை' }, enabled: true, showCategories: db.config.shopSubmenuEnabled ?? true, selectedCategories: [] },
    { id: 'about', name: { en: 'About Us', si: 'අප ගැන', ta: 'எங்களைப் பற்றி' }, enabled: true },
    { id: 'contact', name: { en: 'Contact', si: 'සම්බන්ධ වන්න', ta: 'தொடர்பு கொள்ள' }, enabled: true }
  ];

  const handleUpdateMenuField = async (menuId: string, field: string, value: any) => {
    const updatedMenus = currentMenus.map(m => (m.id === menuId ? { ...m, [field]: value } : m));
    const isShopSubmenuToggled = menuId === 'shop' && field === 'showCategories';
    const nextSubmenuEnabled = isShopSubmenuToggled ? Boolean(value) : (db.config.shopSubmenuEnabled ?? true);

    const updatedDb = JSON.parse(JSON.stringify(db));
    if (!updatedDb.config) updatedDb.config = {};
    updatedDb.config.menuManager = updatedMenus;
    if (isShopSubmenuToggled) updatedDb.config.shopSubmenuEnabled = nextSubmenuEnabled;

    onSaveDb(updatedDb);
    try {
      await ConfigService.saveStoreConfig({
        menuManager: updatedMenus,
        ...(isShopSubmenuToggled ? { shopSubmenuEnabled: nextSubmenuEnabled } : {})
      });
      triggerStatus(t('tpl_menu_updated_toast') || 'Navigation menu updated successfully!', 'success');
    } catch (err: any) {
      triggerStatus(err.message, 'error');
    }
  };

  return (
    <>
      <div className="space-y-3 pt-6 border-t border-slate-100">
        <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-800 flex items-center gap-2">
          <Eye className="w-4 h-4 text-emerald-600" />
          <span>{t('tpl_preview_canvas_title') || 'Real-Time Component Preview Canvas (All 8 Palette Tokens)'}</span>
        </h4>
        <div
          className="p-6 sm:p-8 rounded-3xl border shadow-md transition-all space-y-6"
          style={{
            backgroundColor: currentPalette.bgMain,
            color: currentPalette.textMain,
            borderColor: currentPalette.border
          }}
        >
          <div
            className="p-4 rounded-2xl border flex flex-wrap items-center justify-between gap-2 shadow-2xs"
            style={{ backgroundColor: currentPalette.surface, borderColor: currentPalette.border }}
          >
            <span className="font-extrabold text-xs" style={{ color: currentPalette.textMain }}>Header Navigation Title</span>
            <div className="flex items-center gap-2">
              <span className="text-[11px]" style={{ color: currentPalette.textMuted }}>Muted Nav Item</span>
              <button
                type="button"
                className="px-4 py-1.5 rounded-xl text-xs font-extrabold text-white shadow-xs transition"
                style={{ backgroundColor: currentPalette.primary }}
                onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = currentPalette.primaryHover; }}
                onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = currentPalette.primary; }}
              >
                Primary CTA
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div
              className="p-5 rounded-2xl border space-y-3 shadow-2xs"
              style={{ backgroundColor: currentPalette.surface, borderColor: currentPalette.border }}
            >
              <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded" style={{ backgroundColor: currentPalette.secondary, color: '#FFFFFF' }}>
                Badge Accent
              </span>
              <p className="text-xs font-extrabold" style={{ color: currentPalette.textMain }}>Product Card Main Heading</p>
              <p className="text-[11px] leading-relaxed" style={{ color: currentPalette.textMuted }}>
                Supporting subtitle and description copy demonstrating textMuted color token against card surface.
              </p>
            </div>

            <div
              className="p-5 rounded-2xl border space-y-3 shadow-2xs flex flex-col justify-between"
              style={{ backgroundColor: currentPalette.surface, borderColor: currentPalette.border }}
            >
              <div>
                <p className="text-xs font-extrabold" style={{ color: currentPalette.textMain }}>Interactive Action Panel</p>
                <p className="text-[11px] mt-1" style={{ color: currentPalette.textMuted }}>Border and outline tokens verification.</p>
              </div>
              <div
                className="py-2.5 px-4 rounded-xl text-center text-xs font-extrabold text-white shadow-xs"
                style={{ backgroundColor: currentPalette.secondary }}
              >
                Secondary Action Button
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="space-y-4 pt-6 border-t border-slate-100">
        <div>
          <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-800">
            🗺️ {t('tpl_menu_manager_title') || 'Storefront Navigation & Menu Manager'}
          </h4>
          <p className="text-[11px] text-slate-500">
            {t('tpl_menu_manager_desc') || 'Manage header navigation menus and configure Shop dropdown categories.'}
          </p>
        </div>

        <div className="space-y-3">
          {currentMenus.map(menuItem => {
            const itemName = renderLocal(menuItem.name);
            return (
              <div key={menuItem.id} className="p-4 rounded-2xl border border-slate-200 bg-slate-50/60 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2 min-w-0">
                    <span className="text-[10px] font-mono font-extrabold uppercase px-2 py-0.5 bg-slate-200 text-slate-700 rounded-lg">{menuItem.id}</span>
                    <span className="text-xs font-extrabold text-slate-900">{itemName}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleUpdateMenuField(menuItem.id, 'enabled', !menuItem.enabled)}
                    className={`px-3 py-1 rounded-xl text-[10px] font-extrabold uppercase transition cursor-pointer ${
                      menuItem.enabled ? 'bg-emerald-600 text-white shadow-2xs' : 'bg-slate-200 text-slate-600'
                    }`}
                  >
                    {menuItem.enabled ? (t('tpl_enabled') || 'Enabled') : (t('tpl_disabled') || 'Disabled')}
                  </button>
                </div>
                {menuItem.id === 'shop' && (
                  <div className="pt-3 border-t border-slate-200/80 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-700">{t('tpl_shop_dropdown_label') || 'Shop Category Dropdown Menu'}</span>
                      <button
                        type="button"
                        onClick={() => handleUpdateMenuField('shop', 'showCategories', !menuItem.showCategories)}
                        className={`px-3 py-1 rounded-xl text-[10px] font-extrabold uppercase cursor-pointer ${
                          menuItem.showCategories ? 'bg-indigo-600 text-white shadow-2xs' : 'bg-slate-200 text-slate-600'
                        }`}
                      >
                        {menuItem.showCategories ? (t('tpl_dropdown_enabled') || 'Dropdown Enabled') : (t('tpl_dropdown_disabled') || 'Dropdown Disabled')}
                      </button>
                    </div>
                    {menuItem.showCategories && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2 pt-2">
                        {db.categories.map(cat => {
                          const catName = renderLocal(cat.name);
                          const isSel = (menuItem.selectedCategories || []).includes(cat.id);
                          return (
                            <label
                              key={cat.id}
                              className={`p-2.5 rounded-xl border text-xs font-semibold cursor-pointer flex items-center gap-2 transition ${
                                isSel ? 'bg-emerald-50 border-emerald-500 text-emerald-800 shadow-2xs' : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={isSel}
                                onChange={() => {
                                  const currentSel = menuItem.selectedCategories || [];
                                  const nextSel = isSel ? currentSel.filter((id: string) => id !== cat.id) : [...currentSel, cat.id];
                                  handleUpdateMenuField('shop', 'selectedCategories', nextSel);
                                }}
                                className="rounded text-emerald-600 border-slate-300"
                              />
                              <span className="break-words min-w-0">{catName}</span>
                            </label>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </>
  );
};
