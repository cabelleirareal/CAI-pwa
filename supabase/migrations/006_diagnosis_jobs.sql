-- ============================================================
-- 006_diagnosis_jobs.sql
-- Tabelas para sistema multiagente de processamento de diagnósticos
-- ============================================================

-- ── TABELA: diagnosis_jobs ──────────────────────────────────
-- Armazena jobs de processamento assíncrono de diagnósticos
CREATE TABLE IF NOT EXISTS public.diagnosis_jobs (
  id              UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id         UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  photo_url       TEXT NOT NULL,
  photo_hash      TEXT,
  status          TEXT NOT NULL DEFAULT 'enqueued' CHECK (status IN ('enqueued', 'processing', 'completed', 'failed', 'timeout')),
  attempts        INT DEFAULT 0,
  max_attempts    INT DEFAULT 3,
  priority        INT DEFAULT 0,
  result          JSONB,
  error_message   TEXT,
  processing_time_ms INT,
  agent_id        TEXT,
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  updated_at      TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.diagnosis_jobs ENABLE ROW LEVEL SECURITY;

-- Usuário só acessa seus próprios jobs
CREATE POLICY "diagnosis_jobs_select_own" ON public.diagnosis_jobs
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "diagnosis_jobs_insert_own" ON public.diagnosis_jobs
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "diagnosis_jobs_update_own" ON public.diagnosis_jobs
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "diagnosis_jobs_delete_own" ON public.diagnosis_jobs
  FOR DELETE USING (auth.uid() = user_id);

-- Service role pode atualizar (para workers)
CREATE POLICY "diagnosis_jobs_service_update" ON public.diagnosis_jobs
  FOR UPDATE USING (auth.role() = 'service_role');

-- Índices para queries comuns
CREATE INDEX IF NOT EXISTS idx_diagnosis_jobs_user_id ON public.diagnosis_jobs(user_id);
CREATE INDEX IF NOT EXISTS idx_diagnosis_jobs_status ON public.diagnosis_jobs(status);
CREATE INDEX IF NOT EXISTS idx_diagnosis_jobs_created_at ON public.diagnosis_jobs(created_at);
CREATE INDEX IF NOT EXISTS idx_diagnosis_jobs_photo_hash ON public.diagnosis_jobs(photo_hash);
CREATE INDEX IF NOT EXISTS idx_diagnosis_jobs_status_created ON public.diagnosis_jobs(status, created_at);

-- Índice para queries de reprocessamento
CREATE INDEX IF NOT EXISTS idx_diagnosis_jobs_retry ON public.diagnosis_jobs(status, attempts, created_at)
  WHERE status IN ('enqueued', 'processing');

-- ── TABELA: job_cache ──────────────────────────────────
-- Armazena resultados em cache com hashes perceptuais
CREATE TABLE IF NOT EXISTS public.job_cache (
  id              UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id         UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  photo_hash      TEXT NOT NULL,
  hash_algorithm  TEXT DEFAULT 'phash',
  diagnosis_job_id UUID REFERENCES public.diagnosis_jobs(id) ON DELETE CASCADE,
  result          JSONB NOT NULL,
  hit_count       INT DEFAULT 1,
  last_accessed   TIMESTAMPTZ DEFAULT NOW(),
  expires_at      TIMESTAMPTZ DEFAULT NOW() + INTERVAL '90 days',
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  updated_at      TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.job_cache ENABLE ROW LEVEL SECURITY;

-- Usuário só acessa seu cache
CREATE POLICY "job_cache_select_own" ON public.job_cache
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "job_cache_insert_own" ON public.job_cache
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "job_cache_update_own" ON public.job_cache
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "job_cache_delete_own" ON public.job_cache
  FOR DELETE USING (auth.uid() = user_id);

-- Service role pode atualizar
-- INSERT policies require WITH CHECK, not USING (USING is silently ignored for INSERT)
CREATE POLICY "job_cache_service_insert" ON public.job_cache
  FOR INSERT WITH CHECK (auth.role() = 'service_role');

CREATE POLICY "job_cache_service_update" ON public.job_cache
  FOR UPDATE USING (auth.role() = 'service_role');

-- Índices para performance
CREATE INDEX IF NOT EXISTS idx_job_cache_user_photo_hash ON public.job_cache(user_id, photo_hash);
CREATE INDEX IF NOT EXISTS idx_job_cache_photo_hash ON public.job_cache(photo_hash);
CREATE INDEX IF NOT EXISTS idx_job_cache_expires_at ON public.job_cache(expires_at);
CREATE INDEX IF NOT EXISTS idx_job_cache_last_accessed ON public.job_cache(last_accessed);

-- ── TABELA: job_attempts (auditing/logging) ──────────────────────────────────
-- Histórico de todas as tentativas de processamento
CREATE TABLE IF NOT EXISTS public.job_attempts (
  id              UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  job_id          UUID NOT NULL REFERENCES public.diagnosis_jobs(id) ON DELETE CASCADE,
  user_id         UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  attempt_number  INT NOT NULL,
  agent_id        TEXT,
  ai_provider     TEXT CHECK (ai_provider IN ('gemini', 'openai', 'cache')),
  status          TEXT NOT NULL CHECK (status IN ('started', 'completed', 'failed')),
  error_message   TEXT,
  response_time_ms INT,
  tokens_used     INT,
  cost_estimate   NUMERIC(10, 6),
  created_at      TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.job_attempts ENABLE ROW LEVEL SECURITY;

-- Usuário só vê seus attempts (via job_id)
CREATE POLICY "job_attempts_select_own" ON public.job_attempts
  FOR SELECT USING (auth.uid() = user_id);

-- Service role pode inserir
CREATE POLICY "job_attempts_service_insert" ON public.job_attempts
  FOR INSERT WITH CHECK (auth.role() = 'service_role');

CREATE INDEX IF NOT EXISTS idx_job_attempts_job_id ON public.job_attempts(job_id);
CREATE INDEX IF NOT EXISTS idx_job_attempts_user_id ON public.job_attempts(user_id);
CREATE INDEX IF NOT EXISTS idx_job_attempts_ai_provider ON public.job_attempts(ai_provider);
CREATE INDEX IF NOT EXISTS idx_job_attempts_created_at ON public.job_attempts(created_at);

-- ── TRIGGERS: updated_at ──────────────────────────────────
DROP TRIGGER IF EXISTS trg_diagnosis_jobs_updated_at ON public.diagnosis_jobs;
CREATE TRIGGER trg_diagnosis_jobs_updated_at
  BEFORE UPDATE ON public.diagnosis_jobs
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_job_cache_updated_at ON public.job_cache;
CREATE TRIGGER trg_job_cache_updated_at
  BEFORE UPDATE ON public.job_cache
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ── FUNÇÃO: get_cache_hit ──────────────────────────────────
-- Busca resultado em cache se exists
CREATE OR REPLACE FUNCTION public.get_cache_hit(p_user_id UUID, p_photo_hash TEXT)
RETURNS TABLE (cache_id UUID, result JSONB, hit_count INT) AS $$
BEGIN
  RETURN QUERY
  SELECT
    id,
    result,
    hit_count
  FROM public.job_cache
  WHERE user_id = p_user_id
    AND photo_hash = p_photo_hash
    AND expires_at > NOW()
    AND hit_count > 0
  ORDER BY last_accessed DESC
  LIMIT 1;
END;
$$ LANGUAGE plpgsql STABLE;

-- ── FUNÇÃO: increment_cache_hits ──────────────────────────────────
-- Incrementa hits do cache quando reutilizado
CREATE OR REPLACE FUNCTION public.increment_cache_hits(p_cache_id UUID)
RETURNS void AS $$
BEGIN
  UPDATE public.job_cache
  SET
    hit_count = hit_count + 1,
    last_accessed = NOW(),
    updated_at = NOW()
  WHERE id = p_cache_id;
END;
$$ LANGUAGE plpgsql;

-- ── VIEW: job_stats ──────────────────────────────────────
-- Estatísticas de jobs por usuário
CREATE OR REPLACE VIEW public.job_stats AS
SELECT
  user_id,
  COUNT(*) as total_jobs,
  COUNT(CASE WHEN status = 'completed' THEN 1 END) as completed_jobs,
  COUNT(CASE WHEN status = 'failed' THEN 1 END) as failed_jobs,
  COUNT(CASE WHEN status IN ('enqueued', 'processing') THEN 1 END) as pending_jobs,
  ROUND(AVG(CASE WHEN status = 'completed' THEN processing_time_ms END)::numeric, 2) as avg_processing_time_ms,
  COUNT(DISTINCT DATE(created_at)) as days_active
FROM public.diagnosis_jobs
GROUP BY user_id;

ALTER TABLE public.job_stats OWNER TO postgres;
-- Only authenticated users may query job_stats; anon access would expose all user_ids and usage metrics
GRANT SELECT ON public.job_stats TO authenticated;

-- ── COMENTÁRIOS ──────────────────────────────────────────
COMMENT ON TABLE public.diagnosis_jobs IS 'Jobs de diagnóstico assíncrono para processamento por agentes';
COMMENT ON TABLE public.job_cache IS 'Cache de resultados com hashes perceptuais para reutilização';
COMMENT ON TABLE public.job_attempts IS 'Histórico de tentativas de processamento para auditing';
COMMENT ON COLUMN public.diagnosis_jobs.photo_hash IS 'Hash perceptual da foto (phash) para matching similaridade';
COMMENT ON COLUMN public.diagnosis_jobs.status IS 'enqueued=aguardando, processing=agente trabalhando, completed=pronto, failed=erro permanente, timeout=timeout';
COMMENT ON COLUMN public.job_cache.hit_count IS 'Número de vezes que este cache foi reutilizado';
COMMENT ON COLUMN public.job_cache.expires_at IS 'Data de expiração do cache (default 90 dias)';
