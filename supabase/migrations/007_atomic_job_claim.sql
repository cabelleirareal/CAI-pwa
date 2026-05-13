-- ============================================================
-- 007_atomic_job_claim.sql
-- Fase 1: Consistência e Concorrência
--
-- Adiciona funções SQL atômicas para:
--   1. claim_diagnosis_job   — claim exclusivo via FOR UPDATE SKIP LOCKED
--   2. complete_diagnosis_job — transição condicional processing → completed
--   3. fail_diagnosis_job     — transição condicional com lógica de retry
--   4. get_retryable_jobs     — busca failed/timeout elegíveis para retry
--
-- Não altera tabelas, políticas RLS, índices existentes nem lógica de negócio.
-- Rollback: DROP FUNCTION para cada função + DROP INDEX idx_diagnosis_jobs_stale.
-- ============================================================

-- ── ÍNDICE: stale job detection ──────────────────────────────
-- Suporte eficiente à detecção de jobs presos em 'processing'
CREATE INDEX IF NOT EXISTS idx_diagnosis_jobs_stale
  ON public.diagnosis_jobs(updated_at)
  WHERE status = 'processing';

-- ── FUNÇÃO: claim_diagnosis_job ──────────────────────────────
-- Atomic job claim usando CTE + FOR UPDATE SKIP LOCKED.
-- Garante que cada job é reivindicado por exatamente 1 agente,
-- mesmo com múltiplos agentes concorrentes.
--
-- Retorna: linhas de diagnosis_jobs já em status 'processing'.
-- Se não houver jobs elegíveis, retorna 0 linhas (sem erro).
CREATE OR REPLACE FUNCTION public.claim_diagnosis_job(
  p_agent_id TEXT,
  p_limit    INT DEFAULT 5
)
RETURNS SETOF public.diagnosis_jobs
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN QUERY
  WITH claimed AS (
    SELECT id
    FROM public.diagnosis_jobs
    WHERE status = 'enqueued'
    ORDER BY priority DESC, created_at ASC
    LIMIT p_limit
    FOR UPDATE SKIP LOCKED   -- exclui linhas já locadas por outro agente
  )
  UPDATE public.diagnosis_jobs j
  SET
    status     = 'processing',
    agent_id   = p_agent_id,
    attempts   = attempts + 1,
    updated_at = NOW()
  FROM claimed
  WHERE j.id = claimed.id
  RETURNING j.*;
END;
$$;

COMMENT ON FUNCTION public.claim_diagnosis_job(TEXT, INT) IS
  'Claim atômico de jobs enqueued. Usa FOR UPDATE SKIP LOCKED para evitar race conditions entre agentes paralelos.';

-- ── FUNÇÃO: complete_diagnosis_job ───────────────────────────
-- Transição condicional: processing → completed.
-- Só atualiza se o job ainda estiver em 'processing',
-- evitando sobrescrever estados terminais por agentes atrasados.
--
-- Retorna: a linha atualizada, ou 0 linhas se a transição não foi aplicada.
CREATE OR REPLACE FUNCTION public.complete_diagnosis_job(
  p_job_id            UUID,
  p_result            JSONB,
  p_processing_time_ms INT
)
RETURNS SETOF public.diagnosis_jobs
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN QUERY
  UPDATE public.diagnosis_jobs
  SET
    status             = 'completed',
    result             = p_result,
    processing_time_ms = p_processing_time_ms,
    error_message      = NULL,
    updated_at         = NOW()
  WHERE id     = p_job_id
    AND status = 'processing'   -- só transita de 'processing'
  RETURNING *;
END;
$$;

COMMENT ON FUNCTION public.complete_diagnosis_job(UUID, JSONB, INT) IS
  'Transição condicional processing → completed. Idempotente: sem efeito se job já não estiver em processing.';

-- ── FUNÇÃO: fail_diagnosis_job ────────────────────────────────
-- Transição condicional de falha a partir de 'processing'.
-- Encapsula a lógica de retry:
--   - attempts >= max_attempts → 'failed' (estado terminal)
--   - attempts < max_attempts  → 'enqueued' (reagendado para retry)
--
-- Retorna: a linha atualizada com o novo status, ou 0 linhas se
--          o job não estava em 'processing'.
CREATE OR REPLACE FUNCTION public.fail_diagnosis_job(
  p_job_id UUID,
  p_error  TEXT
)
RETURNS SETOF public.diagnosis_jobs
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN QUERY
  UPDATE public.diagnosis_jobs
  SET
    status        = CASE
                      WHEN attempts >= max_attempts THEN 'failed'
                      ELSE 'enqueued'
                    END,
    error_message = p_error,
    updated_at    = NOW()
  WHERE id     = p_job_id
    AND status = 'processing'   -- só transita de 'processing'
  RETURNING *;
END;
$$;

COMMENT ON FUNCTION public.fail_diagnosis_job(UUID, TEXT) IS
  'Transição condicional de falha. Decide automaticamente entre failed (terminal) e enqueued (retry) com base em attempts/max_attempts.';

-- ── FUNÇÃO: get_retryable_jobs ────────────────────────────────
-- Retorna jobs elegíveis para retry:
--   - status IN ('failed', 'timeout') — estados não-terminais ainda recuperáveis
--   - attempts < max_attempts          — ainda têm tentativas disponíveis
--
-- Corrige o bug do SDK JS onde .lt("attempts", "max_attempts") compara
-- a coluna 'attempts' com a string literal "max_attempts" em vez da coluna.
CREATE OR REPLACE FUNCTION public.get_retryable_jobs(
  p_limit INT DEFAULT 10
)
RETURNS SETOF public.diagnosis_jobs
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN QUERY
  SELECT *
  FROM public.diagnosis_jobs
  WHERE status IN ('failed', 'timeout')
    AND attempts < max_attempts        -- comparação correta coluna vs coluna
  ORDER BY created_at ASC
  LIMIT p_limit;
END;
$$;

COMMENT ON FUNCTION public.get_retryable_jobs(INT) IS
  'Retorna jobs failed/timeout com attempts < max_attempts. Corrige bug de comparação coluna-vs-string do SDK JS.';
