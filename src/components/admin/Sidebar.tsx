import React from 'react';
import { SidebarProps } from './sidebar/types';
import { SidebarBrandHeader } from './sidebar/SidebarBrandHeader';
import { SidebarQuickActionDropdown } from './sidebar/SidebarQuickActionDropdown';
import { SuperAdminNavGroup } from './sidebar/SuperAdminNavGroup';
import { MerchantNavGroup } from './sidebar/MerchantNavGroup';
import { SidebarFooter } from './sidebar/SidebarFooter';

export type { SidebarProps };

export default function Sidebar(props: SidebarProps) {
  const {
    superAdminOnly,
    activeTab,
    setActiveTab,
    superAdminSubTab,
    setSuperAdminSubTab,
    db,
    purgeUnusedImages,
    onLogout,
    t
  } = props;

  return (
    <aside className="hidden lg:flex flex-col w-72 shrink-0 bg-slate-900 border-r border-slate-800 h-screen sticky top-0 z-30 text-slate-300">
      <SidebarBrandHeader superAdminOnly={superAdminOnly} t={!superAdminOnly ? t : undefined} />

      {!superAdminOnly && <SidebarQuickActionDropdown {...props} />}

      <nav className="flex-1 px-3 py-4 space-y-4 overflow-y-auto custom-scrollbar text-left">
        {superAdminOnly ? (
          <SuperAdminNavGroup
            activeTab={activeTab}
            setActiveTab={setActiveTab}
            superAdminSubTab={superAdminSubTab}
            setSuperAdminSubTab={setSuperAdminSubTab}
            db={db}
          />
        ) : (
          <MerchantNavGroup {...props} />
        )}
      </nav>

      <SidebarFooter
        superAdminOnly={superAdminOnly}
        db={db}
        purgeUnusedImages={purgeUnusedImages}
        onLogout={onLogout}
        t={!superAdminOnly ? t : undefined}
        effectiveViewMode={props.effectiveViewMode}
      />
    </aside>
  );
}
