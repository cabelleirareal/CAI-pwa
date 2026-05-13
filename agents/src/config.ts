// config.ts - Configuração centralizada dos agentes

import 'dotenv/config';

export const config = {
  // Supabase
  supabase: {
    url: process.env.SUPABASE_URL ?? "",
    serviceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY ?? "",
  },

  // APIs de IA
  // Fase 1: usar GEMINI_API_KEY / OPENAI_API_KEY sem prefixo VITE_ (convenção frontend).
  // O prefixo VITE_ é embutido no bundle do browser pelo Vite — expõe as chaves publicamente.
  // Fallback para VITE_* mantido para compatibilidade com ambientes existentes.
  gemini: {
    apiKey: process.env.GEMINI_API_KEY ?? process.env.VITE_GEMINI_API_KEY ?? "",
  },
  openai: {
    apiKey: process.env.OPENAI_API_KEY ?? process.env.VITE_OPENAI_API_KEY ?? "",
  },

  // Limites e timeouts
  diagnosis: {
    timeoutMs: 30000,
    maxAttempts: 3,
    retryDelays: [1000, 4000, 10000], // exponential backoff
  },

  cache: {
    minSimilarityScore: 0.95, // 95% de similaridade para cache hit
    ttlDays: 90,
  },

  scheduler: {
    checkIntervalMs: 5 * 60 * 1000, // 5 minutos
    maxAgeMs: 30000, // 30s = timeout
  },

  workers: {
    diagnosisCount: Math.max(1, Number(process.env.DIAGNOSIS_AGENT_COUNT ?? "1")),
    diagnosisBatchSize: Math.max(1, Number(process.env.DIAGNOSIS_AGENT_BATCH_SIZE ?? "5")),
  },

  // Logging
  logging: {
    level: process.env.LOG_LEVEL ?? "info",
  },
};

export function validateConfig(): string[] {
  const errors: string[] = [];

  if (!config.supabase.url) errors.push("SUPABASE_URL missing");
  if (!config.supabase.serviceRoleKey) errors.push("SUPABASE_SERVICE_ROLE_KEY missing");
  if (!config.gemini.apiKey) errors.push("GEMINI_API_KEY missing (legacy: VITE_GEMINI_API_KEY)");
  if (!config.openai.apiKey) errors.push("OPENAI_API_KEY missing (legacy: VITE_OPENAI_API_KEY)");

  return errors;
}
