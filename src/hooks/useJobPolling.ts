// useJobPolling.ts - Hook para fazer polling do status de um job
// Atualiza a cada 2s até o job estar completo ou falhar

import { useEffect, useState, useCallback } from 'react';
import { supabase } from '../lib/supabase';

export interface DiagnosisJob {
  id: string;
  status: 'enqueued' | 'processing' | 'completed' | 'failed' | 'timeout';
  attempts: number;
  processing_time_ms: number | null;
  result: Record<string, unknown> | null;
  error_message: string | null;
  created_at: string;
  updated_at: string;
}

interface UseJobPollingOptions {
  jobId: string | null;
  enabled?: boolean;
  pollIntervalMs?: number;
  onComplete?: (job: DiagnosisJob) => void;
  onError?: (error: Error) => void;
}

export function useJobPolling({
  jobId,
  enabled = true,
  pollIntervalMs = 2000,
  onComplete,
  onError,
}: UseJobPollingOptions) {
  const [job, setJob] = useState<DiagnosisJob | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const fetchJob = useCallback(async () => {
    if (!jobId) return;

    try {
      setLoading(true);
      const { data, error: fetchError } = await supabase
        .from('diagnosis_jobs')
        .select('*')
        .eq('id', jobId)
        .single();

      if (fetchError) throw fetchError;

      setJob(data as DiagnosisJob);
      setError(null);

      // Callback quando completa
      if (data.status === 'completed' && onComplete) {
        Promise.resolve(onComplete(data as DiagnosisJob)).catch((callbackError) => {
          const error = callbackError instanceof Error
            ? callbackError
            : new Error('Failed to handle completed job');
          setError(error);
          if (onError) onError(error);
        });
      }

      // Callback quando falha
      if ((data.status === 'failed' || data.status === 'timeout') && onError) {
        onError(new Error(data.error_message || `Job ${data.status}`));
      }
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Unknown error');
      setError(error);
      if (onError) onError(error);
    } finally {
      setLoading(false);
    }
  }, [jobId, onComplete, onError]);

  // Polling effect
  useEffect(() => {
    if (!enabled || !jobId) return;

    // Fetch imediatamente
    fetchJob();

    // Se job já completou, não precisa continuar polling
    if (job?.status === 'completed' || job?.status === 'failed') {
      return;
    }

    // Polling a cada N segundos
    const interval = setInterval(fetchJob, pollIntervalMs);

    return () => clearInterval(interval);
  }, [jobId, enabled, pollIntervalMs, fetchJob, job?.status]);

  return {
    job,
    loading,
    error,
    isComplete: job?.status === 'completed',
    isFailed: job?.status === 'failed' || job?.status === 'timeout',
    refetch: fetchJob,
  };
}
