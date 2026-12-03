import { useState } from 'react';
import { StoreDatabase } from '../../../../types';

interface UseConfigurationIntegrityProps {
  onSaveDb: (newDb: StoreDatabase) => void;
  triggerStatus: (text: string, type: 'success' | 'error') => void;
}

export function useConfigurationIntegrity({
  onSaveDb,
  triggerStatus
}: UseConfigurationIntegrityProps) {
  const [integrityData, setIntegrityData] = useState<any>(null);
  const [integrityLoading, setIntegrityLoading] = useState(false);
  const [isSweeping, setIsSweeping] = useState(false);
  const [isSeeding, setIsSeeding] = useState(false);

  const getHeaders = () => {
    const token = sessionStorage.getItem('csrlmpToken') || sessionStorage.getItem('adminToken') || '';
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (token) headers['Authorization'] = `Bearer ${token}`;
    return headers;
  };

  const fetchIntegrityData = async () => {
    setIntegrityLoading(true);
    try {
      const res = await fetch('/api/db/integrity', {
        headers: getHeaders(),
        credentials: 'include'
      });
      if (res.ok) {
        const data = await res.json();
        setIntegrityData(data);
      }
    } catch (err) {
      console.error('Failed to load database integrity details:', err);
    } finally {
      setIntegrityLoading(false);
    }
  };

  const handleIntegritySweep = async () => {
    setIsSweeping(true);
    try {
      const res = await fetch('/api/db/integrity/sweep', {
        method: 'POST',
        headers: getHeaders(),
        credentials: 'include'
      });
      if (res.ok) {
        const result = await res.json();
        triggerStatus(result.message || 'Database integrity sweep completed safely! Real business data preserved.', 'success');
        
        // Reload fresh authoritative database state
        const dbRes = await fetch(`/api/db?_t=${Date.now()}`, {
          headers: getHeaders(),
          credentials: 'include',
          cache: 'no-store'
        });
        if (dbRes.ok) {
          const fresh = await dbRes.json();
          onSaveDb(fresh);
        }
        await fetchIntegrityData();
      } else {
        triggerStatus('Failed to execute database integrity sweep.', 'error');
      }
    } catch (err: any) {
      triggerStatus(`Error sweeping database: ${err.message}`, 'error');
    } finally {
      setIsSweeping(false);
    }
  };

  const handleIntegritySeed = async () => {
    if (!window.confirm('Generate or restore sample catalog seed data for testing? This will safely add test sample items for the active industry while strictly preserving all real merchant products, orders, and customer accounts.')) {
      return;
    }
    setIsSeeding(true);
    try {
      const res = await fetch('/api/db/integrity/seed', {
        method: 'POST',
        headers: getHeaders(),
        credentials: 'include'
      });
      if (res.ok) {
        const result = await res.json();
        triggerStatus(result.message || 'Test sample catalog successfully generated! Live merchant data preserved.', 'success');
        const dbRes = await fetch(`/api/db?_t=${Date.now()}`, {
          headers: getHeaders(),
          credentials: 'include',
          cache: 'no-store'
        });
        if (dbRes.ok) {
          const fresh = await dbRes.json();
          onSaveDb(fresh);
        }
        await fetchIntegrityData();
      } else {
        triggerStatus('Failed to generate test sample seed data.', 'error');
      }
    } catch (err: any) {
      triggerStatus(`Error generating test seed data: ${err.message}`, 'error');
    } finally {
      setIsSeeding(false);
    }
  };

  return {
    integrityData,
    integrityLoading,
    isSweeping,
    isSeeding,
    fetchIntegrityData,
    handleIntegritySweep,
    handleIntegritySeed
  };
}
