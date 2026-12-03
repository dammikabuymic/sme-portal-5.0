import React, { useState } from 'react';
import { Search, Activity, Trash2, Filter, Archive, Download, ShieldCheck, Database, Calendar, Clock, RefreshCw } from 'lucide-react';
import { StoreDatabase, AuditLog } from '../../types';
import { getT } from './adminHelpers';
import { generateAuditLogId } from '../../utils/idGenerator';
import { hasPermission } from '../../utils/rbac';
import { isAuditCsvEnabled } from '../../utils/adminViewMode';

interface AuditTabProps {
  db: StoreDatabase;
  onSaveDb: (newDb: StoreDatabase) => void;
  triggerStatus: (msg: string, status: any) => void;
  t?: (key: string) => string;
  activeLanguage?: 'en' | 'si' | 'ta';
  renderLocal?: (val: any) => string;
}

export default function AuditTab(props: AuditTabProps) {
  const { db, onSaveDb, triggerStatus, activeLanguage } = props;
  const t = props.t || getT(activeLanguage || (db.config.adminDefaultLanguage as any) || 'en');
  const [auditSearch, setAuditSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [userFilter, setUserFilter] = useState<string>('all');
  const [timeframeFilter, setTimeframeFilter] = useState<string>('all');
  const [isArchiving, setIsArchiving] = useState(false);

  const userRole = (() => {
    try {
      const raw = typeof window !== 'undefined' ? sessionStorage.getItem('currentUser') : null;
      return raw ? JSON.parse(raw)?.role || 'MerchantAdmin' : 'MerchantAdmin';
    } catch {
      return 'MerchantAdmin';
    }
  })();
  const canPurgeAudit = hasPermission(userRole, 'audit', 'export');
  const canExportCsv = isAuditCsvEnabled(db.config);

  // Helper to categorize log based on action and details
  const getLogCategory = (log: AuditLog): { key: string; label: string; color: string } => {
    const act = (log.action || '').toLowerCase();
    const det = (log.details || '').toLowerCase();

    if (act.includes('security') || act.includes('session') || act.includes('login') || act.includes('staff') || act.includes('password')) {
      return { key: 'security', label: t('category_security_access') || 'Security & Access', color: 'bg-rose-50 text-rose-700 border-rose-200' };
    }
    if (act.includes('config') || act.includes('system') || act.includes('database') || act.includes('cache')) {
      return { key: 'system', label: t('category_system_config') || 'System Config', color: 'bg-blue-50 text-blue-700 border-blue-200' };
    }
    if (act.includes('product') || act.includes('category') || act.includes('inventory') || act.includes('stock')) {
      return { key: 'catalog', label: t('category_catalog_inventory') || 'Catalog & Inventory', color: 'bg-amber-50 text-amber-700 border-amber-200' };
    }
    if (act.includes('order') || act.includes('fulfillment') || act.includes('courier') || act.includes('invoice')) {
      return { key: 'orders', label: t('category_orders_shipping') || 'Orders & Shipping', color: 'bg-indigo-50 text-indigo-700 border-indigo-200' };
    }
    if (act.includes('template') || act.includes('theme') || act.includes('cms') || act.includes('glossary')) {
      return { key: 'cms', label: t('category_cms_design') || 'CMS & Design', color: 'bg-emerald-50 text-emerald-700 border-emerald-200' };
    }
    return { key: 'general', label: t('general_operation_label') || 'General Operation', color: 'bg-slate-100 text-slate-700 border-slate-200' };
  };

  const logs = db.auditLogs || [];

  // Extract unique users
  const uniqueUsers = Array.from(new Set(logs.map(l => l.user).filter(Boolean)));

  // Filtering
  const filteredLogs = logs.filter(log => {
    const cat = getLogCategory(log);
    const matchesCategory = categoryFilter === 'all' || cat.key === categoryFilter;
    const matchesUser = userFilter === 'all' || log.user === userFilter;
    
    const query = auditSearch.toLowerCase().trim();
    const matchesSearch = !query || 
      log.action.toLowerCase().includes(query) ||
      log.details.toLowerCase().includes(query) ||
      log.user.toLowerCase().includes(query);

    let matchesTimeframe = true;
    if (timeframeFilter !== 'all' && log.timestamp) {
      const logDate = new Date(log.timestamp).getTime();
      const now = Date.now();
      const daysDiff = (now - logDate) / (1000 * 60 * 60 * 24);
      if (timeframeFilter === '7d') matchesTimeframe = daysDiff <= 7;
      else if (timeframeFilter === '30d') matchesTimeframe = daysDiff <= 30;
      else if (timeframeFilter === '45d') matchesTimeframe = daysDiff <= 45;
      else if (timeframeFilter === 'older_30') matchesTimeframe = daysDiff > 30;
      else if (timeframeFilter === 'older_45') matchesTimeframe = daysDiff > 45;
    }

    return matchesCategory && matchesUser && matchesSearch && matchesTimeframe;
  });

  // Purge/Archive logic
  const handlePurgeOlderThan = (days: number) => {
    if (!canPurgeAudit) {
      triggerStatus('Restricted: Only Merchant Administrators can archive or purge audit logs.', 'error');
      return;
    }
    const cutoffMs = Date.now() - (days * 24 * 60 * 60 * 1000);
    const logsToKeep: AuditLog[] = [];
    const logsToPurge: AuditLog[] = [];

    logs.forEach(log => {
      const logTime = new Date(log.timestamp).getTime();
      if (isNaN(logTime) || logTime >= cutoffMs) {
        logsToKeep.push(log);
      } else {
        logsToPurge.push(log);
      }
    });

    if (logsToPurge.length === 0) {
      triggerStatus(`No audit logs found older than ${days} days to purge.`, 'error');
      return;
    }

    if (!window.confirm(`Found ${logsToPurge.length} audit logs older than ${days} days. Are you sure you want to archive & purge them?`)) {
      return;
    }

    // Export purged logs to CSV download
    const headers = ['ID', 'User', 'Action', 'Category', 'Details', 'Timestamp'];
    const rows = logsToPurge.map(l => [
      l.id,
      `"${(l.user || '').replace(/"/g, '""')}"`,
      `"${(l.action || '').replace(/"/g, '""')}"`,
      `"${getLogCategory(l).label}"`,
      `"${(l.details || '').replace(/"/g, '""')}"`,
      l.timestamp
    ]);
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(r => r.join(',')).join('\n')];
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `audit_trail_archive_older_${days}days_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    // Add new audit log recording the purge event
    logsToKeep.unshift({
      id: generateAuditLogId(),
      user: 'Merchant Admin',
      action: `Audit Trail Purged (${days} Days)`,
      details: `Archived & purged ${logsToPurge.length} logs older than ${days} days to CSV file.`,
      timestamp: new Date().toISOString()
    });

    onSaveDb({ ...db, auditLogs: logsToKeep });
    triggerStatus(`Successfully purged ${logsToPurge.length} logs older than ${days} days. Archive CSV downloaded!`, 'success');
  };

  const handleExportCSV = () => {
    if (!canExportCsv) {
      triggerStatus('Audit CSV export is disabled under your subscription feature settings.', 'error');
      return;
    }
    if (filteredLogs.length === 0) {
      triggerStatus('No logs matching current filter to export.', 'error');
      return;
    }
    const headers = ['ID', 'User', 'Action', 'Category', 'Details', 'Timestamp'];
    const rows = filteredLogs.map(l => [
      l.id,
      `"${(l.user || '').replace(/"/g, '""')}"`,
      `"${(l.action || '').replace(/"/g, '""')}"`,
      `"${getLogCategory(l).label}"`,
      `"${(l.details || '').replace(/"/g, '""')}"`,
      l.timestamp
    ]);
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(r => r.join(',')).join('\n')];
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `audit_trail_filtered_export_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    triggerStatus(`Exported ${filteredLogs.length} audit logs to CSV.`, 'success');
  };

  const handleClearAll = () => {
    if (!canPurgeAudit) {
      triggerStatus('Restricted: Only Merchant Administrators can clear audit history.', 'error');
      return;
    }
    if (!window.confirm('Wipe entire audit trail history? This action is permanent.')) return;
    const resetLogs = [
      { id: generateAuditLogId(), user: 'Merchant Admin', action: 'Audit Trail Purged', details: 'Full audit history cleared.', timestamp: new Date().toISOString() }
    ];
    onSaveDb({ ...db, auditLogs: resetLogs });
    triggerStatus('All audit logs cleared.', 'success');
  };

  return (
    <div className="space-y-4 sm:space-y-6 animate-fade-in text-slate-800 text-left">
      {/* Header Banner */}
      <div className="bg-slate-900 text-white rounded-xl sm:rounded-2xl p-4 sm:p-6 shadow-sm border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-3.5 sm:gap-4 text-center md:text-left">
        <div>
          <div className="flex flex-wrap items-center justify-center md:justify-start gap-2">
            <Activity className="w-4 h-4 sm:w-5 sm:h-5 text-emerald-400 shrink-0" />
            <h3 className="text-sm sm:text-base font-bold text-white">
              {t('audit_trail_title') || 'System Audit Trail & Categorized Activity Logs'}
            </h3>
            <span className="bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[9px] font-black px-2 py-0.5 rounded-full uppercase">
              {t('compliance_tracing') || 'Compliance Tracing'}
            </span>
          </div>
          <p className="text-[11px] sm:text-xs text-slate-300 mt-1 max-w-2xl leading-relaxed mx-auto md:mx-0">
            {t('audit_trail_sub') || 'Real-time categorized security feed logging administrative activity, system configurations, stock adjustments, and order state updates.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center md:justify-end gap-2">
          <button
            type="button"
            disabled={!canExportCsv}
            title={!canExportCsv ? 'CSV export disabled by subscription feature settings' : undefined}
            onClick={handleExportCSV}
            className="bg-slate-800 hover:bg-slate-700 disabled:opacity-45 disabled:cursor-not-allowed text-slate-200 border border-slate-700 px-3 sm:px-3.5 py-1.5 sm:py-2 text-[11px] sm:text-xs font-bold rounded-xl transition flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-400" /> {t('export_csv') || 'Export CSV'}
          </button>

          {canPurgeAudit && (
            <>
              <button
                type="button"
                onClick={() => handlePurgeOlderThan(30)}
                className="bg-amber-600 hover:bg-amber-500 text-white px-3 sm:px-3.5 py-1.5 sm:py-2 text-[11px] sm:text-xs font-bold rounded-xl transition flex items-center gap-1.5 cursor-pointer shadow-2xs"
              >
                <Archive className="w-3.5 h-3.5 sm:w-4 sm:h-4" /> {t('purge_older_30') || 'Purge > 30 Days'}
              </button>

              <button
                type="button"
                onClick={() => handlePurgeOlderThan(45)}
                className="bg-rose-700 hover:bg-rose-600 text-white px-3 sm:px-3.5 py-1.5 sm:py-2 text-[11px] sm:text-xs font-bold rounded-xl transition flex items-center gap-1.5 cursor-pointer shadow-2xs"
              >
                <Trash2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" /> {t('purge_older_45') || 'Purge > 45 Days'}
              </button>
            </>
          )}
        </div>
      </div>

      {/* Category Pills Bar */}
      <div className="flex flex-wrap justify-center sm:justify-start gap-1.5 sm:gap-2 pb-1">
        {[
          { key: 'all', label: t('all_activities') || 'All Activities', count: logs.length },
          { key: 'security', label: `🛡️ ${t('category_security_access') || 'Security & Access'}`, count: logs.filter(l => getLogCategory(l).key === 'security').length },
          { key: 'system', label: `⚙️ ${t('category_system_config') || 'System Config'}`, count: logs.filter(l => getLogCategory(l).key === 'system').length },
          { key: 'catalog', label: `📦 ${t('category_catalog_inventory') || 'Catalog & Inventory'}`, count: logs.filter(l => getLogCategory(l).key === 'catalog').length },
          { key: 'orders', label: `🚚 ${t('category_orders_shipping') || 'Orders & Shipping'}`, count: logs.filter(l => getLogCategory(l).key === 'orders').length },
          { key: 'cms', label: `🎨 ${t('category_cms_design') || 'CMS & Design'}`, count: logs.filter(l => getLogCategory(l).key === 'cms').length }
        ].map(cat => (
          <button
            key={cat.key}
            type="button"
            onClick={() => setCategoryFilter(cat.key)}
            className={`px-2.5 sm:px-3.5 py-1.5 sm:py-2 rounded-xl text-[11px] sm:text-xs font-bold whitespace-normal sm:whitespace-nowrap text-left transition flex items-center gap-1.5 sm:gap-2 cursor-pointer ${
              categoryFilter === cat.key
                ? 'bg-emerald-800 text-white shadow-3xs'
                : 'bg-white text-slate-700 border border-slate-200/80 hover:bg-slate-50'
            }`}
          >
            <span>{cat.label}</span>
            <span className={`text-[9px] sm:text-[10px] px-1.5 py-0.2 rounded-md ${
              categoryFilter === cat.key ? 'bg-emerald-950 text-emerald-200' : 'bg-slate-100 text-slate-600'
            }`}>
              {cat.count}
            </span>
          </button>
        ))}
      </div>

      {/* Advanced Search & Filter Controls */}
      <div className="bg-white rounded-2xl p-4 border border-slate-200/85 shadow-xs grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={auditSearch}
            onChange={(e) => setAuditSearch(e.target.value)}
            placeholder={t('search_action_keyword') || "Search action keyword, details, user..."}
            className="w-full bg-slate-50 border border-slate-200/90 rounded-xl pl-9 pr-3 py-2 text-xs focus:outline-none focus:bg-white focus:border-emerald-600 font-medium"
          />
        </div>

        <div>
          <select
            value={userFilter}
            onChange={(e) => setUserFilter(e.target.value)}
            className="w-full bg-slate-50 border border-slate-200/90 rounded-xl px-3 py-2 text-xs font-medium focus:outline-none focus:bg-white cursor-pointer"
          >
            <option value="all">{t('filter_by_staff_all') || 'Filter By Staff User (All)'}</option>
            {uniqueUsers.map(u => (
              <option key={u} value={u}>{u}</option>
            ))}
          </select>
        </div>

        <div>
          <select
            value={timeframeFilter}
            onChange={(e) => setTimeframeFilter(e.target.value)}
            className="w-full bg-slate-50 border border-slate-200/90 rounded-xl px-3 py-2 text-xs font-medium focus:outline-none focus:bg-white cursor-pointer"
          >
            <option value="all">{t('timeframe_all_logs') || 'Timeframe: All Historic Logs'}</option>
            <option value="7d">{t('last_7_days_label') || 'Last 7 Days'}</option>
            <option value="30d">{t('last_30_days_label') || 'Last 30 Days'}</option>
            <option value="45d">{t('last_45_days') || 'Last 45 Days'}</option>
            <option value="older_30">{t('older_30_purge') || 'Older Than 30 Days (Ready for Purge)'}</option>
            <option value="older_45">{t('older_45_purge') || 'Older Than 45 Days (Ready for Purge)'}</option>
          </select>
        </div>
      </div>

      {/* Audit Logs Feed List */}
      <div className="bg-white rounded-2xl border border-slate-200/85 overflow-hidden shadow-xs">
        <div className="p-4 border-b border-slate-100 bg-slate-50/50 flex items-center justify-between text-xs text-slate-500 font-medium">
          <span>{t('showing_label') || 'Showing'} <strong>{filteredLogs.length}</strong> {t('of_label') || 'of'} {logs.length} {t('logged_activity_entries') || 'logged activity entries'}</span>
          {canPurgeAudit && (
            <button
              type="button"
              onClick={handleClearAll}
              className="text-rose-600 hover:text-rose-800 text-xs font-bold transition flex items-center gap-1 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" /> {t('clear_all_feed') || 'Clear All Feed'}
            </button>
          )}
        </div>

        <div className="divide-y divide-slate-100 max-h-[550px] overflow-y-auto">
          {filteredLogs.length === 0 ? (
            <div className="p-12 text-center text-slate-400 space-y-2">
              <Activity className="w-8 h-8 mx-auto text-slate-300" />
              <p className="text-xs font-medium">{t('no_audit_logs_match') || 'No audit logs matching current search & category filter.'}</p>
            </div>
          ) : (
            filteredLogs.map(log => {
              const cat = getLogCategory(log);
              return (
                <div key={log.id} className="p-4 hover:bg-slate-50/60 transition text-left">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className={`text-[9px] font-black uppercase px-2 py-0.5 rounded-md border ${cat.color}`}>
                          {cat.label}
                        </span>
                        <h4 className="text-xs font-bold text-slate-900">{log.action}</h4>
                        <span className="text-[10px] font-mono font-bold bg-slate-100 text-slate-700 px-2 py-0.5 rounded-md">
                          {t('by_user_prefix') || 'by'} {log.user}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 leading-relaxed pt-0.5">{log.details}</p>
                    </div>

                    <div className="text-right shrink-0">
                      <span className="text-[10px] text-slate-400 font-mono flex items-center gap-1 sm:justify-end">
                        <Clock className="w-3 h-3 text-slate-300" />
                        {log.timestamp ? new Date(log.timestamp).toLocaleString() : 'N/A'}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
