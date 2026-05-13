-- ============================================================
-- 008_technical_plan_queue.sql
-- Suporte a jobs com payload completo para o fluxo assíncrono
-- do plano técnico sem quebrar os jobs de diagnóstico legados.
-- ============================================================

ALTER TABLE public.diagnosis_jobs
  ADD COLUMN IF NOT EXISTS job_kind TEXT NOT NULL DEFAULT 'diagnosis';

ALTER TABLE public.diagnosis_jobs
  ADD COLUMN IF NOT EXISTS payload JSONB;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'diagnosis_jobs_job_kind_check'
  ) THEN
    ALTER TABLE public.diagnosis_jobs
      ADD CONSTRAINT diagnosis_jobs_job_kind_check
      CHECK (job_kind IN ('diagnosis', 'technical_plan', 'preview'));
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_diagnosis_jobs_job_kind
  ON public.diagnosis_jobs(job_kind);

COMMENT ON COLUMN public.diagnosis_jobs.job_kind IS
  'Tipo de job: diagnosis (legado), technical_plan (plano técnico assíncrono) ou preview.';

COMMENT ON COLUMN public.diagnosis_jobs.payload IS
  'Contexto completo do job em JSON (imagens, observações e metadados).';
