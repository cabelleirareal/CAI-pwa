# 🚀 Setup: Sistema Multiagente de Diagnósticos

## Fase 1: Aplicar Migrations ✅

### Opção A: Via Supabase CLI (Recomendado)
```bash
npm install -g supabase@latest  # Se não tiver

supabase db push  # Aplica todas as migrations em supabase/migrations/
```

### Opção B: Manual via Supabase Dashboard
1. Ir para: https://app.supabase.com → Seu projeto → SQL Editor
2. Copiar conteúdo de `supabase/migrations/006_diagnosis_jobs.sql`
3. Colar e executar
4. Verificar tabelas criadas: `diagnosis_jobs`, `job_cache`, `job_attempts`

### Verificação
```sql
-- Executar no SQL Editor para confirmar
SELECT table_name FROM information_schema.tables 
WHERE table_schema = 'public' 
AND table_name IN ('diagnosis_jobs', 'job_cache', 'job_attempts');
-- Deve retornar 3 linhas
```

---

## Tabelas Criadas

| Tabela | Propósito |
|--------|-----------|
| `diagnosis_jobs` | Jobs de diagnóstico (enqueued → processing → completed) |
| `job_cache` | Cache de resultados com hashes de imagens |
| `job_attempts` | Histórico de tentativas (para auditing/debugging) |
| `job_stats` (VIEW) | Estatísticas agregadas por usuário |

---

## Próximos Passos

1. **Fase 2:** Implementar Edge Function `dispatch-diagnosis`
2. **Fase 3:** Criar Agent Workers (Node.js background jobs)
3. **Fase 4:** Atualizar Frontend para nova UX

---

## Variáveis de Ambiente Necessárias

Adicionar ao `.env`:
```env
# Já existem:
VITE_SUPABASE_URL=...
VITE_SUPABASE_ANON_KEY=...
VITE_GEMINI_API_KEY=...
VITE_OPENAI_API_KEY=...

# Novo para workers:
SUPABASE_SERVICE_ROLE_KEY=<service role key>  # Use service_role para RLS bypass
REDIS_URL=redis://localhost:6379  # Se usar Redis (opcional)
```

### Como obter `SUPABASE_SERVICE_ROLE_KEY`:
1. Dashboard Supabase → Settings → API
2. Copiar "Service Role Key" (não expor em frontend!)
3. Armazenar apenas nos workers backend

---

## Arquitetura Resumo

```
Frontend React
    ↓ (upload foto)
Edge Function "dispatch-diagnosis"
    ├→ Valida JWT
    ├→ Verifica limite do plano
    ├→ Comprime imagem
    ├→ Enfileira job
    └→ Retorna job_id (200ms)
    
Background (Worker Agents)
    ├→ Diagnosis Agent (Gemini)
    ├→ Cache Agent (verifica similaridade)
    ├→ Notifier Agent (WebSocket)
    └→ Scheduler Agent (retries)
    
Database
    └→ diagnosis_jobs.status = "completed"
    
Frontend (WebSocket)
    └→ Recebe resultado em tempo real
```

---

## Monitoramento

Queries úteis para debug:

```sql
-- Jobs pendentes
SELECT id, user_id, status, created_at FROM diagnosis_jobs 
WHERE status IN ('enqueued', 'processing') 
ORDER BY created_at DESC;

-- Taxa de erro
SELECT status, COUNT(*) as total 
FROM diagnosis_jobs 
WHERE created_at > NOW() - INTERVAL '1 hour'
GROUP BY status;

-- Performance média
SELECT 
  ROUND(AVG(processing_time_ms), 2) as avg_time_ms,
  MAX(processing_time_ms) as max_time_ms,
  MIN(processing_time_ms) as min_time_ms
FROM diagnosis_jobs 
WHERE status = 'completed' AND processing_time_ms IS NOT NULL;

-- Cache hits vs misses
SELECT 
  COUNT(CASE WHEN status = 'completed' AND error_message ILIKE '%cache%' THEN 1 END) as cache_hits,
  COUNT(CASE WHEN status = 'completed' AND error_message IS NULL THEN 1 END) as fresh_results
FROM diagnosis_jobs;

-- Usuário com mais jobs
SELECT user_id, COUNT(*) as job_count 
FROM diagnosis_jobs 
GROUP BY user_id 
ORDER BY job_count DESC 
LIMIT 10;
```

---

## Troubleshooting

### "permission denied" ao inserir job
- [ ] Verificar se RLS está ativada em `diagnosis_jobs`
- [ ] Confirmar JWT válido está sendo enviado
- [ ] Checar política `diagnosis_jobs_insert_own`

### "Cache miss" mesmo depois de upload similar
- [ ] Função `get_cache_hit()` retornando NULL
- [ ] Hash perceptual pode não estar sendo salvo
- [ ] Verificar coluna `photo_hash` em `diagnosis_jobs`

### Workers não processam jobs
- [ ] Verificar se Redis está rodando (se aplicável)
- [ ] Confirmar `SUPABASE_SERVICE_ROLE_KEY` está correto
- [ ] Checar logs dos agents

---

## Stack Adicionado

```json
{
  "multiagent": {
    "message_queue": "Redis (Upstash) ou PG LISTEN/NOTIFY",
    "worker_runtime": "Node.js 20 + TypeScript",
    "dependencies": [
      "bull or graphile-worker",
      "node-cache (local cache)",
      "pino (logging)",
      "zod (validation)"
    ]
  }
}
```

---

## Próximo Passo: Dispatcher Edge Function

Veja `supabase/functions/dispatch-diagnosis/index.ts` para implementação completa.

Será criado endpoint:
```
POST /functions/v1/dispatch-diagnosis
Body: { photo_file: File }
Response: { job_id: UUID, status: "enqueued" }
```
