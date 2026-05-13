-- ============================================================
-- 001_rls_policies.sql
-- Row Level Security para diagnoses e formulas
-- Execute no Supabase SQL Editor ou via supabase db push
-- ============================================================

-- ── TABELA: diagnoses ──────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.diagnoses (
  id              UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id         UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  analysis_result TEXT NOT NULL,
  hair_history    TEXT DEFAULT '',
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  updated_at      TIMESTAMPTZ DEFAULT NOW()
);

-- Habilitar RLS
ALTER TABLE public.diagnoses ENABLE ROW LEVEL SECURITY;

-- Políticas
CREATE POLICY "diagnoses_select_own" ON public.diagnoses
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "diagnoses_insert_own" ON public.diagnoses
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "diagnoses_update_own" ON public.diagnoses
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "diagnoses_delete_own" ON public.diagnoses
  FOR DELETE USING (auth.uid() = user_id);

-- Índice para performance
CREATE INDEX IF NOT EXISTS idx_diagnoses_user_id ON public.diagnoses(user_id);
CREATE INDEX IF NOT EXISTS idx_diagnoses_created_at ON public.diagnoses(created_at DESC);


-- ── TABELA: formulas ───────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.formulas (
  id            UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id       UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  diagnosis_id  UUID REFERENCES public.diagnoses(id) ON DELETE SET NULL,
  formula_text  TEXT NOT NULL,
  created_at    TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.formulas ENABLE ROW LEVEL SECURITY;

CREATE POLICY "formulas_select_own" ON public.formulas
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "formulas_insert_own" ON public.formulas
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "formulas_delete_own" ON public.formulas
  FOR DELETE USING (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS idx_formulas_user_id     ON public.formulas(user_id);
CREATE INDEX IF NOT EXISTS idx_formulas_diagnosis_id ON public.formulas(diagnosis_id);


-- ── TRIGGER: updated_at automático ────────────────────────
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_diagnoses_updated_at ON public.diagnoses;
CREATE TRIGGER trg_diagnoses_updated_at
  BEFORE UPDATE ON public.diagnoses
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
