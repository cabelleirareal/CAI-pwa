-- ============================================================
-- Cabelleira.IA - Setup completo (colar no Supabase SQL Editor)
-- Projeto: qxnkotcscilhnjdcqdbh
-- Idempotente: pode rodar mais de uma vez
-- ============================================================

-- Extensões úteis
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ------------------------------------------------------------
-- Função utilitária: updated_at automático
-- ------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- ------------------------------------------------------------
-- diagnoses
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.diagnoses (
  id              UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id         UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  analysis_result TEXT NOT NULL,
  hair_history    TEXT DEFAULT '',
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  updated_at      TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.diagnoses ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "diagnoses_select_own" ON public.diagnoses;
DROP POLICY IF EXISTS "diagnoses_insert_own" ON public.diagnoses;
DROP POLICY IF EXISTS "diagnoses_update_own" ON public.diagnoses;
DROP POLICY IF EXISTS "diagnoses_delete_own" ON public.diagnoses;

CREATE POLICY "diagnoses_select_own" ON public.diagnoses
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "diagnoses_insert_own" ON public.diagnoses
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "diagnoses_update_own" ON public.diagnoses
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "diagnoses_delete_own" ON public.diagnoses
  FOR DELETE USING (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS idx_diagnoses_user_id ON public.diagnoses(user_id);
CREATE INDEX IF NOT EXISTS idx_diagnoses_created_at ON public.diagnoses(created_at DESC);

DROP TRIGGER IF EXISTS trg_diagnoses_updated_at ON public.diagnoses;
CREATE TRIGGER trg_diagnoses_updated_at
  BEFORE UPDATE ON public.diagnoses
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ------------------------------------------------------------
-- formulas
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.formulas (
  id            UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id       UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  diagnosis_id  UUID REFERENCES public.diagnoses(id) ON DELETE SET NULL,
  formula_text  TEXT NOT NULL,
  created_at    TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.formulas ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "formulas_select_own" ON public.formulas;
DROP POLICY IF EXISTS "formulas_insert_own" ON public.formulas;
DROP POLICY IF EXISTS "formulas_delete_own" ON public.formulas;

CREATE POLICY "formulas_select_own" ON public.formulas
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "formulas_insert_own" ON public.formulas
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "formulas_delete_own" ON public.formulas
  FOR DELETE USING (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS idx_formulas_user_id ON public.formulas(user_id);
CREATE INDEX IF NOT EXISTS idx_formulas_diagnosis_id ON public.formulas(diagnosis_id);

-- ------------------------------------------------------------
-- chat_sessions
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.chat_sessions (
  id         UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id    UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.chat_sessions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "chat_sessions_select_own" ON public.chat_sessions;
DROP POLICY IF EXISTS "chat_sessions_insert_own" ON public.chat_sessions;
DROP POLICY IF EXISTS "chat_sessions_delete_own" ON public.chat_sessions;

CREATE POLICY "chat_sessions_select_own" ON public.chat_sessions
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "chat_sessions_insert_own" ON public.chat_sessions
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "chat_sessions_delete_own" ON public.chat_sessions
  FOR DELETE USING (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS idx_chat_sessions_user_id ON public.chat_sessions(user_id);

DROP TRIGGER IF EXISTS trg_chat_sessions_updated_at ON public.chat_sessions;
CREATE TRIGGER trg_chat_sessions_updated_at
  BEFORE UPDATE ON public.chat_sessions
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ------------------------------------------------------------
-- chat_messages
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.chat_messages (
  id         UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  session_id UUID NOT NULL REFERENCES public.chat_sessions(id) ON DELETE CASCADE,
  role       TEXT NOT NULL CHECK (role IN ('user', 'assistant')),
  content    TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.chat_messages ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "chat_messages_select_own" ON public.chat_messages;
DROP POLICY IF EXISTS "chat_messages_insert_own" ON public.chat_messages;
DROP POLICY IF EXISTS "chat_messages_delete_own" ON public.chat_messages;

CREATE POLICY "chat_messages_select_own" ON public.chat_messages
  FOR SELECT USING (
    session_id IN (
      SELECT id FROM public.chat_sessions WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "chat_messages_insert_own" ON public.chat_messages
  FOR INSERT WITH CHECK (
    session_id IN (
      SELECT id FROM public.chat_sessions WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "chat_messages_delete_own" ON public.chat_messages
  FOR DELETE USING (
    session_id IN (
      SELECT id FROM public.chat_sessions WHERE user_id = auth.uid()
    )
  );

CREATE INDEX IF NOT EXISTS idx_chat_messages_session_id ON public.chat_messages(session_id);
CREATE INDEX IF NOT EXISTS idx_chat_messages_created_at ON public.chat_messages(created_at);

-- ------------------------------------------------------------
-- user_plans
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.user_plans (
  user_id                UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  plan                   TEXT NOT NULL DEFAULT 'free' CHECK (plan IN ('free', 'pro', 'enterprise')),
  status                 TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'cancelled', 'expired')),
  abacatepay_payment_id  TEXT,
  activated_at           TIMESTAMPTZ,
  updated_at             TIMESTAMPTZ DEFAULT NOW(),
  created_at             TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.user_plans ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "user_plans_select_own" ON public.user_plans;
DROP POLICY IF EXISTS "user_plans_service_role_write" ON public.user_plans;

CREATE POLICY "user_plans_select_own" ON public.user_plans
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "user_plans_service_role_write" ON public.user_plans
  FOR ALL USING (auth.role() = 'service_role');

CREATE INDEX IF NOT EXISTS idx_user_plans_plan ON public.user_plans(plan);

-- ------------------------------------------------------------
-- Função: limites por plano
-- ------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.get_plan_limits(p_user_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_plan TEXT;
BEGIN
  SELECT plan INTO v_plan
  FROM public.user_plans
  WHERE user_id = p_user_id AND status = 'active'
  LIMIT 1;

  v_plan := COALESCE(v_plan, 'free');

  RETURN CASE v_plan
    WHEN 'free' THEN jsonb_build_object(
      'plan', 'free',
      'diagnoses_per_month', 5,
      'content_per_month', 10,
      'clients', 3,
      'history_days', 30
    )
    WHEN 'pro' THEN jsonb_build_object(
      'plan', 'pro',
      'diagnoses_per_month', 100,
      'content_per_month', 100,
      'clients', 3,
      'history_days', 180
    )
    WHEN 'enterprise' THEN jsonb_build_object(
      'plan', 'enterprise',
      'diagnoses_per_month', -1,
      'content_per_month', -1,
      'clients', -1,
      'history_days', -1
    )
    ELSE jsonb_build_object('plan', 'free', 'diagnoses_per_month', 5)
  END;
END;
$$;

-- Permissão para usuários autenticados consultarem limites do próprio ID
GRANT EXECUTE ON FUNCTION public.get_plan_limits(UUID) TO authenticated;

-- ------------------------------------------------------------
-- Sanity check rápido
-- ------------------------------------------------------------
SELECT 'setup_ok' AS status;
