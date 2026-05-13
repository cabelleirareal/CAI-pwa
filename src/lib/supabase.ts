import { createClient } from '@supabase/supabase-js';

// Projeto padrão configurado pelo usuário: qxnkotcscilhnjdcqdbh
const defaultSupabaseUrl = 'https://qxnkotcscilhnjdcqdbh.supabase.co';
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || defaultSupabaseUrl;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseAnonKey) {
  throw new Error(
    'Variável ausente: VITE_SUPABASE_ANON_KEY é obrigatória. ' +
    'Copie o arquivo .env.example para .env e preencha com a ANON KEY do projeto Supabase qxnkotcscilhnjdcqdbh.'
  );
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
