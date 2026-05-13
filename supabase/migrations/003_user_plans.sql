-- ============================================================
-- 003_user_plans.sql
-- Tabela de planos do usuário (gerenciada pelo webhook AbacatePay)
-- ============================================================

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

-- Usuário lê apenas o próprio plano
CREATE POLICY "user_plans_select_own" ON public.user_plans
  FOR SELECT USING (auth.uid() = user_id);

-- Apenas service_role pode inserir/atualizar (via webhook)
CREATE POLICY "user_plans_service_role_write" ON public.user_plans
  FOR ALL USING (auth.role() = 'service_role');

-- Índice
CREATE INDEX IF NOT EXISTS idx_user_plans_plan ON public.user_plans(plan);

-- ── Função: limites por plano ──────────────────────────────
-- Use esta função no frontend para verificar se o usuário pode usar um recurso.
CREATE OR REPLACE FUNCTION public.get_plan_limits(p_user_id UUID)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER AS $$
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
