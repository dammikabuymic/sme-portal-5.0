import React, { useState, useEffect } from 'react';
import { ShieldCheck } from 'lucide-react';
import { 
  EnvironmentIdentityCard, 
  EnvironmentIdentity 
} from './database/EnvironmentIdentityCard';
import { TargetPreflightCard } from './database/TargetPreflightCard';
import { ActiveMigrationJobCard } from './database/ActiveMigrationJobCard';
import { MigrationAuditHistoryCard } from './database/MigrationAuditHistoryCard';

interface DatabasePortabilityTabProps {
  triggerStatus: (msg: string, status: 'success' | 'error' | 'sync') => void;
}

export default function DatabasePortabilityTab({ triggerStatus }: DatabasePortabilityTabProps) {
  // Environment state
  const [identity, setIdentity] = useState<EnvironmentIdentity | null>(null);
  const [loadingIdentity, setLoadingIdentity] = useState(false);

  // Target config
  const [targetUrl, setTargetUrl] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Pre-flight state
  const [checkingPreflight, setCheckingPreflight] = useState(false);
  const [preflightResult, setPreflightResult] = useState<any | null>(null);

  // Migration Job state
  const [activeJob, setActiveJob] = useState<any | null>(null);
  const [startingMigration, setStartingMigration] = useState(false);
  const [pollingJobId, setPollingJobId] = useState<string | null>(null);

  // Cutover & Rollback state
  const [executingCutover, setExecutingCutover] = useState(false);
  const [executingRollback, setExecutingRollback] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [showCutoverConfirm, setShowCutoverConfirm] = useState(false);

  // Audit history
  const [auditHistory, setAuditHistory] = useState<any[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);

  const getAuthToken = () => {
    // Session authentication is strictly managed via HttpOnly cookies
    return '';
  };

  const fetchEnvironment = async () => {
    setLoadingIdentity(true);
    try {
      const token = getAuthToken();
      const headers: Record<string, string> = {};
      if (token) headers['Authorization'] = `Bearer ${token}`;
      const res = await fetch('/api/v1/db/environment', {
        headers,
        credentials: 'include'
      });
      const data = await res.json();
      if (data.success && data.identity) {
        setIdentity(data.identity);
      }
    } catch (err: any) {
      console.warn('Failed to load environment:', err.message);
    } finally {
      setLoadingIdentity(false);
    }
  };

  const fetchHistory = async () => {
    setLoadingHistory(true);
    try {
      const token = getAuthToken();
      const headers: Record<string, string> = {};
      if (token) headers['Authorization'] = `Bearer ${token}`;
      const res = await fetch('/api/v1/db/migration/history', {
        headers,
        credentials: 'include'
      });
      const data = await res.json();
      if (data.success) {
        setAuditHistory(data.history || []);
      }
    } catch (err: any) {
      console.warn('Failed to load audit history:', err.message);
    } finally {
      setLoadingHistory(false);
    }
  };

  useEffect(() => {
    fetchEnvironment();
    fetchHistory();
  }, []);

  // Poll active migration job until completion
  useEffect(() => {
    if (!pollingJobId) return;

    const interval = setInterval(async () => {
      try {
        const token = getAuthToken();
        const headers: Record<string, string> = {};
        if (token) headers['Authorization'] = `Bearer ${token}`;
        const res = await fetch(`/api/v1/db/migration/jobs/${pollingJobId}`, {
          headers,
          credentials: 'include'
        });
        const data = await res.json();
        if (data.success && data.job) {
          setActiveJob(data.job);
          if (['READY_FOR_CUTOVER', 'COMPLETED', 'FAILED', 'ROLLBACK_REQUIRED', 'CANCELLED'].includes(data.job.status)) {
            setPollingJobId(null);
            fetchHistory();
            fetchEnvironment();
          }
        }
      } catch (e) {
        console.warn('Job polling error:', e);
      }
    }, 2000);

    return () => clearInterval(interval);
  }, [pollingJobId]);

  const handleRunPreflight = async () => {
    if (!targetUrl.trim()) {
      triggerStatus('Please provide a target PostgreSQL database URL.', 'error');
      return;
    }

    setCheckingPreflight(true);
    setPreflightResult(null);
    try {
      const token = getAuthToken();
      const headers: Record<string, string> = {
        'Content-Type': 'application/json'
      };
      if (token) headers['Authorization'] = `Bearer ${token}`;
      const res = await fetch('/api/v1/db/migration/preflight', {
        method: 'POST',
        headers,
        credentials: 'include',
        body: JSON.stringify({ targetDatabaseUrl: targetUrl.trim() })
      });
      const data = await res.json();
      if (data.success) {
        setPreflightResult(data.preflight);
        if (data.preflight.canProceed) {
          triggerStatus('Pre-flight checks passed! Target database is ready.', 'success');
        } else {
          triggerStatus(`Pre-flight checks identified issues: ${data.preflight.errors.join('; ')}`, 'error');
        }
      } else {
        throw new Error(data.error || 'Pre-flight check failed');
      }
    } catch (err: any) {
      triggerStatus(err.message, 'error');
    } finally {
      setCheckingPreflight(false);
    }
  };

  const handleStartMigration = async () => {
    if (!preflightResult?.canProceed) {
      triggerStatus('Run pre-flight checks and ensure all checks pass before migrating.', 'error');
      return;
    }

    setStartingMigration(true);
    try {
      const token = getAuthToken();
      const headers: Record<string, string> = {
        'Content-Type': 'application/json'
      };
      if (token) headers['Authorization'] = `Bearer ${token}`;
      const res = await fetch('/api/v1/db/migration/start', {
        method: 'POST',
        headers,
        credentials: 'include',
        body: JSON.stringify({ targetDatabaseUrl: targetUrl.trim() })
      });
      const data = await res.json();
      if (data.success && data.job) {
        setActiveJob(data.job);
        setPollingJobId(data.job.id);
        triggerStatus(`Migration job ${data.job.id} started successfully!`, 'success');
      } else {
        throw new Error(data.error || 'Failed to start migration');
      }
    } catch (err: any) {
      triggerStatus(err.message, 'error');
    } finally {
      setStartingMigration(false);
    }
  };

  const handleExecuteCutover = async () => {
    if (!activeJob?.id) return;

    setExecutingCutover(true);
    setShowCutoverConfirm(false);
    try {
      const token = getAuthToken();
      const headers: Record<string, string> = {};
      if (token) headers['Authorization'] = `Bearer ${token}`;
      const res = await fetch(`/api/v1/db/migration/jobs/${activeJob.id}/cutover`, {
        method: 'POST',
        headers,
        credentials: 'include'
      });
      const data = await res.json();
      if (data.success) {
        setActiveJob(data.job);
        triggerStatus('Controlled cutover completed successfully! Target database is now active.', 'success');
        fetchEnvironment();
        fetchHistory();
      } else {
        throw new Error(data.error || 'Cutover failed');
      }
    } catch (err: any) {
      triggerStatus(`Cutover failed: ${err.message}`, 'error');
    } finally {
      setExecutingCutover(false);
    }
  };

  const handleRollback = async () => {
    if (!activeJob?.id) return;
    if (!confirm('Are you sure you want to rollback to the Source database? The application will immediately point back to the source.')) {
      return;
    }

    setExecutingRollback(true);
    try {
      const token = getAuthToken();
      const headers: Record<string, string> = {
        'Content-Type': 'application/json'
      };
      if (token) headers['Authorization'] = `Bearer ${token}`;
      const res = await fetch(`/api/v1/db/migration/jobs/${activeJob.id}/rollback`, {
        method: 'POST',
        headers,
        credentials: 'include',
        body: JSON.stringify({ reason: 'Super Admin manual rollback' })
      });
      const data = await res.json();
      if (data.success) {
        setActiveJob(data.job);
        triggerStatus('Rollback executed. Source database is active.', 'success');
        fetchEnvironment();
        fetchHistory();
      } else {
        throw new Error(data.error || 'Rollback failed');
      }
    } catch (err: any) {
      triggerStatus(`Rollback failed: ${err.message}`, 'error');
    } finally {
      setExecutingRollback(false);
    }
  };

  const handleCancelJob = async () => {
    if (!activeJob?.id) return;

    setCancelling(true);
    try {
      const token = getAuthToken();
      const headers: Record<string, string> = {};
      if (token) headers['Authorization'] = `Bearer ${token}`;
      const res = await fetch(`/api/v1/db/migration/jobs/${activeJob.id}/cancel`, {
        method: 'POST',
        headers,
        credentials: 'include'
      });
      const data = await res.json();
      if (data.success) {
        setActiveJob(data.job);
        setPollingJobId(null);
        triggerStatus('Migration job cancelled.', 'success');
        fetchHistory();
      } else {
        throw new Error(data.error || 'Cancellation failed');
      }
    } catch (err: any) {
      triggerStatus(`Cancel failed: ${err.message}`, 'error');
    } finally {
      setCancelling(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* 1. Environment & Installation Identity Card */}
      <EnvironmentIdentityCard
        identity={identity}
        loadingIdentity={loadingIdentity}
        onRefresh={fetchEnvironment}
      />

      {/* 2. Target Database Setup & Pre-Flight Console */}
      <TargetPreflightCard
        targetUrl={targetUrl}
        setTargetUrl={setTargetUrl}
        showPassword={showPassword}
        setShowPassword={setShowPassword}
        checkingPreflight={checkingPreflight}
        preflightResult={preflightResult}
        startingMigration={startingMigration}
        activeJob={activeJob}
        onRunPreflight={handleRunPreflight}
        onStartMigration={handleStartMigration}
      />

      {/* 3. Active Migration Job & Pipeline Status */}
      <ActiveMigrationJobCard
        activeJob={activeJob}
        executingCutover={executingCutover}
        executingRollback={executingRollback}
        cancelling={cancelling}
        onOpenCutoverConfirm={() => setShowCutoverConfirm(true)}
        onRollback={handleRollback}
        onCancelJob={handleCancelJob}
      />

      {/* 4. Cutover Confirmation Modal */}
      {showCutoverConfirm && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl p-6 max-w-md w-full border border-slate-200 shadow-xl space-y-4 text-left">
            <div className="flex items-center gap-2 text-indigo-600">
              <ShieldCheck className="w-5 h-5" />
              <h4 className="text-base font-bold text-slate-900">Confirm Production Cutover</h4>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              This operation switches the application's runtime connection from the Source database to the Target database. 
              The system will briefly enter maintenance mode to ensure zero write divergence. 
              Source database data is completely preserved and untouched.
            </p>
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs font-mono text-slate-700">
              Target: {activeJob?.targetHostMasked || 'New PostgreSQL Instance'}
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowCutoverConfirm(false)}
                className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl transition cursor-pointer border-0 bg-transparent"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleExecuteCutover}
                className="px-4 py-2 text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl transition cursor-pointer border-0"
              >
                Confirm & Switch Database
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 5. Migration Audit History Table */}
      <MigrationAuditHistoryCard
        auditHistory={auditHistory}
        loadingHistory={loadingHistory}
        onRefresh={fetchHistory}
      />
    </div>
  );
}
