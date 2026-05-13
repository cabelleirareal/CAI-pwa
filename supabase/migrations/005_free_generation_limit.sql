-- ============================================================
-- 005_free_generation_limit.sql
-- Limite de 5 diagnósticos por mês para usuários free
-- ============================================================

-- RPC: frontend consulta se usuário pode gerar antes de chamar a IA
-- Verifica limites mensais baseado no plano
CREATE OR REPLACE FUNCTION public.can_generate(p_user_id UUID)
RETURNS BOOLEAN LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
  v_plan   TEXT;
  v_count  INTEGER;
  v_limit  INTEGER;
BEGIN
  SELECT plan INTO v_plan
  FROM public.user_plans
  WHERE user_id = p_user_id AND status = 'active'
  LIMIT 1;

  v_plan := COALESCE(v_plan, 'free');

  -- Assinantes sempre podem gerar
  IF v_plan != 'free' THEN
    RETURN TRUE;
  END IF;

  -- Para FREE: conta diagnósticos no mês atual
  SELECT COUNT(*) INTO v_count
  FROM public.diagnoses
  WHERE user_id = p_user_id
    AND created_at >= DATE_TRUNC('month', CURRENT_TIMESTAMP);

  -- FREE tem limite de 5 diagnósticos por mês
  v_limit := 5;

  RETURN v_count < v_limit;
END;
$$;

-- Permissão: usuário autenticado pode chamar a função
GRANT EXECUTE ON FUNCTION public.can_generate(UUID) TO authenticated;

-- ──────────────────────────────────────────────────────────────
-- Trigger: bloqueia INSERT na tabela diagnoses quando free user
-- já atingiu 5 diagnósticos no mês (enforcement no banco de dados)
-- ──────────────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION public.enforce_free_generation_limit()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
  v_plan   TEXT;
  v_count  INTEGER;
  v_limit  INTEGER;
BEGIN
  SELECT plan INTO v_plan
  FROM public.user_plans
  WHERE user_id = NEW.user_id AND status = 'active'
  LIMIT 1;

  v_plan := COALESCE(v_plan, 'free');

  -- Assinantes: permite sempre
  IF v_plan != 'free' THEN
    RETURN NEW;
  END IF;

  -- Conta diagnósticos no mês atual
  SELECT COUNT(*) INTO v_count
  FROM public.diagnoses
  WHERE user_id = NEW.user_id
    AND created_at >= DATE_TRUNC('month', CURRENT_TIMESTAMP);

  -- FREE tem limite de 5 diagnósticos por mês
  v_limit := 5;

  IF v_count >= v_limit THEN
    RAISE EXCEPTION 'FREE_LIMIT_REACHED: %', 'Limite de 5 diagnósticos por mês atingido. Upgrade para PRO ou ENTERPRISE.';
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER enforce_free_generation_limit
  BEFORE INSERT ON public.diagnoses
  FOR EACH ROW EXECUTE FUNCTION public.enforce_free_generation_limit();
