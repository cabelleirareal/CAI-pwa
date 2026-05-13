// db.ts - Cliente Supabase compartilhado

import { createClient } from "@supabase/supabase-js";
import { config } from "./config.ts";

// Fase 1 — Consistência e Concorrência:
// claimJobs, completeJob, failJob, getRetryableJobs usam funções SQL atômicas
// definidas em 007_atomic_job_claim.sql para eliminar race conditions.

export const supabase = createClient(
  config.supabase.url,
  config.supabase.serviceRoleKey
);

export interface DiagnosisJob {
  id: string;
  user_id: string;
  photo_url: string;
  photo_hash: string;
  job_kind: "diagnosis" | "technical_plan" | "preview" | string;
  payload: Record<string, unknown> | null;
  status: "enqueued" | "processing" | "completed" | "failed" | "timeout";
  attempts: number;
  max_attempts: number;
  priority: number;
  result: Record<string, unknown> | null;
  error_message: string | null;
  processing_time_ms: number | null;
  agent_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface JobAttempt {
  id: string;
  job_id: string;
  user_id: string;
  attempt_number: number;
  agent_id: string;
  ai_provider: "gemini" | "openai" | "cache";
  status: "started" | "completed" | "failed";
  error_message: string | null;
  response_time_ms: number | null;
  tokens_used: number | null;
  cost_estimate: number | null;
}

export interface JobCache {
  id: string;
  user_id: string;
  photo_hash: string;
  diagnosis_job_id: string;
  result: Record<string, unknown>;
  hit_count: number;
  last_accessed: string;
  created_at: string;
}

// Queries auxiliares

// ── FASE 1: Funções atômicas via SQL RPC ─────────────────────

/**
 * Claim atômico de jobs enqueued.
 * Usa claim_diagnosis_job() SQL (CTE + FOR UPDATE SKIP LOCKED):
 * garante que cada job é claimed por exatamente 1 agente.
 * Retorna jobs já com status='processing' e attempts incrementado.
 */
export async function claimJobs(
  agentId: string,
  limit = 5
): Promise<DiagnosisJob[]> {
  const { data, error } = await supabase.rpc("claim_diagnosis_job", {
    p_agent_id: agentId,
    p_limit: limit,
  });
  if (error) throw error;
  return (data ?? []) as DiagnosisJob[];
}

/**
 * Transição condicional processing → completed.
 * Sem efeito se o job já não estiver em 'processing'
 * (protege contra agentes atrasados sobrescreverem estados terminais).
 */
export async function completeJob(
  jobId: string,
  result: Record<string, unknown>,
  processingTimeMs: number
): Promise<void> {
  const { error } = await supabase.rpc("complete_diagnosis_job", {
    p_job_id: jobId,
    p_result: result,
    p_processing_time_ms: processingTimeMs,
  });
  if (error) throw error;
}

/**
 * Transição condicional de falha.
 * A função SQL decide automaticamente:
 *   attempts >= max_attempts → 'failed' (terminal)
 *   attempts <  max_attempts → 'enqueued' (retry)
 * Sem efeito se o job não estiver em 'processing'.
 */
export async function failJob(
  jobId: string,
  errorMessage: string
): Promise<void> {
  const { error } = await supabase.rpc("fail_diagnosis_job", {
    p_job_id: jobId,
    p_error: errorMessage,
  });
  if (error) throw error;
}

/**
 * Busca jobs elegíveis para retry: status IN ('failed','timeout')
 * com attempts < max_attempts.
 * Corrige o bug do SDK JS onde .lt("attempts","max_attempts") compara
 * coluna contra string literal em vez da coluna max_attempts.
 */
export async function getRetryableJobs(
  limit = 10
): Promise<DiagnosisJob[]> {
  const { data, error } = await supabase.rpc("get_retryable_jobs", {
    p_limit: limit,
  });
  if (error) throw error;
  return (data ?? []) as DiagnosisJob[];
}

// ── Funções legadas mantidas para compatibilidade ────────────

/** @deprecated Use claimJobs() para claim atômico sem race condition. */
export async function getEnqueuedJobs(
  limit = 10
): Promise<DiagnosisJob[]> {
  const { data, error } = await supabase
    .from("diagnosis_jobs")
    .select("*")
    .eq("status", "enqueued")
    .order("priority", { ascending: false })
    .order("created_at", { ascending: true })
    .limit(limit);

  if (error) throw error;
  return data as DiagnosisJob[];
}

/** @deprecated Use completeJob() ou failJob() para transições condicionais seguras. */
export async function updateJobStatus(
  jobId: string,
  status: DiagnosisJob["status"],
  result?: Record<string, unknown>,
  errorMessage?: string,
  processingTimeMs?: number
) {
  const { error } = await supabase
    .from("diagnosis_jobs")
    .update({
      status,
      result,
      error_message: errorMessage,
      processing_time_ms: processingTimeMs,
      updated_at: new Date().toISOString(),
    })
    .eq("id", jobId);

  if (error) throw error;
}

export async function incrementJobAttempt(
  jobId: string,
  agentId: string
) {
  const { data, error } = await supabase
    .from("diagnosis_jobs")
    .update({
      attempts: (await supabase
        .from("diagnosis_jobs")
        .select("attempts")
        .eq("id", jobId)
        .single()
        .then(r => (r.data?.attempts ?? 0) + 1)),
      agent_id: agentId,
      status: "processing",
      updated_at: new Date().toISOString(),
    })
    .eq("id", jobId)
    .select()
    .single();

  if (error) throw error;
  return data as DiagnosisJob;
}

export async function insertJobAttempt(
  attempt: Omit<JobAttempt, "id">
): Promise<JobAttempt> {
  const { data, error } = await supabase
    .from("job_attempts")
    .insert([attempt])
    .select()
    .single();

  if (error) throw error;
  return data as JobAttempt;
}

export async function getCacheResult(
  userId: string,
  photoHash: string
): Promise<JobCache | null> {
  const { data, error } = await supabase
    .rpc("get_cache_hit", {
      p_user_id: userId,
      p_photo_hash: photoHash,
    })
    .single();

  if (error) {
    if (error.code === "PGRST116") return null; // Not found
    throw error;
  }

  return data ? {
    id: (data as Record<string, unknown>).cache_id as string,
    user_id: userId,
    photo_hash: photoHash,
    diagnosis_job_id: "",
    result: (data as Record<string, unknown>).result as Record<string, unknown>,
    hit_count: (data as Record<string, unknown>).hit_count as number,
    last_accessed: new Date().toISOString(),
    created_at: new Date().toISOString(),
  } : null;
}

export async function saveCacheResult(
  userId: string,
  photoHash: string,
  jobId: string,
  result: Record<string, unknown>
): Promise<JobCache> {
  const { data, error } = await supabase
    .from("job_cache")
    .insert([{
      user_id: userId,
      photo_hash: photoHash,
      diagnosis_job_id: jobId,
      result,
    }])
    .select()
    .single();

  if (error) throw error;
  return data as JobCache;
}

export async function getStaleJobs(
  timeoutMs: number,
  limit = 10
): Promise<DiagnosisJob[]> {
  const staleTime = new Date(Date.now() - timeoutMs).toISOString();

  const { data, error } = await supabase
    .from("diagnosis_jobs")
    .select("*")
    .eq("status", "processing")
    .lt("updated_at", staleTime)
    .limit(limit);

  if (error) throw error;
  return data as DiagnosisJob[];
}

/** @deprecated Use getRetryableJobs() que corrige bug de comparação coluna-vs-string
 *  e inclui status 'timeout' além de 'failed'. */
export async function getFailedJobs(
  limit = 10
): Promise<DiagnosisJob[]> {
  // BUG ORIGINAL: .lt("attempts", "max_attempts") compara coluna contra string literal.
  // Mantido apenas para compatibilidade; novo código deve usar getRetryableJobs().
  const { data, error } = await supabase
    .from("diagnosis_jobs")
    .select("*")
    .eq("status", "failed")
    .lt("attempts", "max_attempts")
    .order("created_at", { ascending: true })
    .limit(limit);

  if (error) throw error;
  return data as DiagnosisJob[];
}
