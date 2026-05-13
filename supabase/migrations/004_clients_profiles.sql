-- ============================================================
-- 004_clients_profiles.sql
-- Tabelas: profiles (dados do profissional) + clients (CRM)
-- Multi-user: cada registro é isolado por user_id via RLS
-- Execute no Supabase SQL Editor
-- ============================================================

-- ── TABELA: profiles ───────────────────────────────────────
-- Armazena dados do profissional que usa a plataforma
CREATE TABLE IF NOT EXISTS public.profiles (
  id           UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name    TEXT DEFAULT '',
  salon_name   TEXT DEFAULT '',
  phone        TEXT DEFAULT '',
  city         TEXT DEFAULT '',
  avatar_url   TEXT DEFAULT '',
  created_at   TIMESTAMPTZ DEFAULT NOW(),
  updated_at   TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "profiles_select_own" ON public.profiles
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY "profiles_insert_own" ON public.profiles
  FOR INSERT WITH CHECK (auth.uid() = id);

CREATE POLICY "profiles_update_own" ON public.profiles
  FOR UPDATE USING (auth.uid() = id);

-- Trigger: auto-criar perfil vazio ao criar usuário
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'full_name', ''))
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.user_plans (user_id, plan, status)
  VALUES (NEW.id, 'free', 'active')
  ON CONFLICT (user_id) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

DROP TRIGGER IF EXISTS trg_profiles_updated_at ON public.profiles;
CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();


-- ── TABELA: clients ────────────────────────────────────────
-- CRM simples: cada profissional cadastra seus clientes
CREATE TABLE IF NOT EXISTS public.clients (
  id           UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id      UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name         TEXT NOT NULL,
  phone        TEXT DEFAULT '',
  email        TEXT DEFAULT '',
  notes        TEXT DEFAULT '',
  hair_profile TEXT DEFAULT '',  -- descrição do cabelo natural
  created_at   TIMESTAMPTZ DEFAULT NOW(),
  updated_at   TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.clients ENABLE ROW LEVEL SECURITY;

CREATE POLICY "clients_select_own" ON public.clients
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "clients_insert_own" ON public.clients
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "clients_update_own" ON public.clients
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "clients_delete_own" ON public.clients
  FOR DELETE USING (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS idx_clients_user_id ON public.clients(user_id);
CREATE INDEX IF NOT EXISTS idx_clients_created_at ON public.clients(created_at DESC);

DROP TRIGGER IF EXISTS trg_clients_updated_at ON public.clients;
CREATE TRIGGER trg_clients_updated_at
  BEFORE UPDATE ON public.clients
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();


-- ── COLUNA client_id em diagnoses (opcional) ───────────────
-- Permite vincular diagnóstico a um cliente do CRM
ALTER TABLE public.diagnoses
  ADD COLUMN IF NOT EXISTS client_id UUID REFERENCES public.clients(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_diagnoses_client_id ON public.diagnoses(client_id);


-- ── FUNÇÃO: limite de clientes por plano ──────────────────
CREATE OR REPLACE FUNCTION public.can_add_client(p_user_id UUID)
RETURNS BOOLEAN LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
  v_plan     TEXT;
  v_limit    INT;
  v_count    INT;
BEGIN
  SELECT plan INTO v_plan FROM public.user_plans WHERE user_id = p_user_id;

  v_limit := CASE v_plan
    WHEN 'enterprise' THEN 2147483647  -- ilimitado
    WHEN 'pro'        THEN 30
    ELSE                   3            -- free
  END;

  SELECT COUNT(*) INTO v_count FROM public.clients WHERE user_id = p_user_id;

  RETURN v_count < v_limit;
END;
$$;
