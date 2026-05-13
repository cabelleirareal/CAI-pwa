# 🤖 CAI Multiagent System

Sistema de agentes autônomos para processamento assíncrono de diagnósticos capilares com Supabase.

## 📋 Arquitetura

```
┌─────────────────────────────────────┐
│  Frontend (React)                   │
│  upload foto → Edge Function        │
└────────────────┬────────────────────┘
                 │ job_id (202ms)
                 ▼
        ┌────────────────┐
        │ diagnosis_jobs │ (enqueued)
        └────────┬───────┘
                 │
    ┌────────────┼────────────┬──────────────┐
    │            │            │              │
    ▼            ▼            ▼              ▼
┌────────┐  ┌──────┐  ┌──────────┐  ┌──────────────┐
│Diagnosis│  │Cache │  │Notifier  │  │Scheduler     │
│ Agent  │  │Agent │  │ Agent    │  │ Agent        │
└────┬───┘  └───┬──┘  └────┬─────┘  └──────┬───────┘
     │          │          │                │
     └──────────┼──────────┼────────────────┘
                │
                ▼
        ┌───────────────┐
        │ diagnosis_jobs│ (completed)
        │ job_cache     │ (cached)
        │ job_attempts  │ (logged)
        └───────────────┘
                │
                ▼
        Frontend (WebSocket/Polling)
        Resultado exibido ao usuário
```

## 🚀 Quick Start

### 1. Clonar/Configurar

```bash
cd agents
cp .env.example .env
# Editar .env com suas credenciais
```

### 2. Instalar Dependências

```bash
npm install
```

### 3. Rodar Localmente (Desenvolvimento)

```bash
# Todos os agentes
npm run dev

# Ou agentes individuais
npm run diagnosis-agent
npm run cache-agent
npm run notifier-agent
npm run scheduler-agent
```

Para subir multiplos workers de diagnostico no mesmo processo:

```bash
DIAGNOSIS_AGENT_COUNT=4 npm run dev
```

Ou configure no `agents/.env`:

```env
DIAGNOSIS_AGENT_COUNT=4
DIAGNOSIS_AGENT_BATCH_SIZE=5
```

### 4. Rodar em Produção (Docker)

```bash
docker build -t cai-agents:latest .
docker run -d \
  --name cai-agents \
  -e SUPABASE_URL=<url> \
  -e SUPABASE_SERVICE_ROLE_KEY=<key> \
  -e VITE_GEMINI_API_KEY=<key> \
  -e VITE_OPENAI_API_KEY=<key> \
  cai-agents:latest
```

## 📊 Agentes

### 1️⃣ Diagnosis Agent
**Responsável:** Processar diagnósticos com IA
- Primary: Gemini 2.5 Flash
- Fallback: OpenAI GPT-4o mini
- Retry: 3 tentativas com exponential backoff
- Cache: Verifica antes de chamar IA
- Escala horizontal: suporta multiplos workers no mesmo processo via `DIAGNOSIS_AGENT_COUNT`

**Log:**
```
diagnosis-agent: Processing job 550e8400-e29b-41d4-a716-446655440000
diagnosis-agent: Attempting Gemini diagnosis
diagnosis-agent: Gemini diagnosis successful
diagnosis-agent: Result cached
diagnosis-agent: Job completed successfully (processing_time_ms: 3500)
```

### 2️⃣ Cache Agent
**Responsável:** Otimizar cache de resultados
- Busca jobs completados recentemente
- Detecta fotos similares
- Reutiliza resultados se match > 95%
- Limpa cache expirado (90 dias)

**Log:**
```
cache-agent: Found recent completed jobs (job_count: 5)
cache-agent: Found similar completed job (similarity: 0.98)
cache-agent: Cached similar result
```

### 3️⃣ Notifier Agent
**Responsável:** Notificar usuários sobre jobs
- Envia WebSocket broadcast quando job completa
- Atualiza chat_sessions com resultados
- Notifica sobre falhas

**Log:**
```
notifier-agent: Found completed jobs to notify (job_count: 3)
notifier-agent: Job completion notification sent (job_id: 550e8400...)
notifier-agent: Added diagnosis result to chat
```

### 4️⃣ Scheduler Agent
**Responsável:** Reprocessar falhas e timeouts
- Detecta jobs travados (>30s)
- Requeue com exponential backoff
- Detecta anomalias (>10% failure rate)
- Cleanup de jobs permanentemente falhados

**Log:**
```
scheduler-agent: Found stale jobs (job_count: 2)
scheduler-agent: Requeued stale job (next_attempt: 2)
scheduler-agent: Hourly statistics (completed: 15, failed: 1, failure_rate: 6.25%)
```

## 📈 Monitoramento

### Logs em Tempo Real

```bash
# Terminal 1: Todos os agentes
npm run dev

# Terminal 2: Monitorar jobs no Supabase
watch 'supabase sql < query.sql'
```

### Query de Monitoramento (query.sql)

```sql
-- Últimas 20 operações
SELECT 
  job.id,
  job.status,
  job.attempts,
  job.processing_time_ms,
  COUNT(att.id) as total_attempts,
  job.created_at,
  job.updated_at
FROM diagnosis_jobs job
LEFT JOIN job_attempts att ON job.id = att.job_id
GROUP BY job.id
ORDER BY job.updated_at DESC
LIMIT 20;

-- Taxa de sucesso última hora
SELECT 
  status,
  COUNT(*) as count,
  ROUND(100 * COUNT(*) / (SELECT COUNT(*) FROM diagnosis_jobs WHERE created_at > NOW() - INTERVAL '1 hour'), 2) as percentage
FROM diagnosis_jobs
WHERE created_at > NOW() - INTERVAL '1 hour'
GROUP BY status;

-- Performance média
SELECT 
  ROUND(AVG(processing_time_ms)::numeric, 2) as avg_time_ms,
  ROUND(MAX(processing_time_ms)::numeric, 2) as max_time_ms,
  ROUND(MIN(processing_time_ms)::numeric, 2) as min_time_ms
FROM diagnosis_jobs
WHERE status = 'completed' AND processing_time_ms IS NOT NULL;

-- Cache hits vs misses
SELECT 
  ai_provider,
  COUNT(*) as count,
  ROUND(100 * COUNT(*) / (SELECT COUNT(*) FROM job_attempts WHERE status = 'completed'), 2) as percentage
FROM job_attempts
WHERE status = 'completed'
GROUP BY ai_provider;
```

### Dashboard (Supabase)

1. Ir para: Supabase Dashboard → Seu Projeto → Database → Queries
2. Executar queries acima
3. Configurar alerts para anomalias

### Métricas Importantes

| Métrica | Target | Alerta |
|---------|--------|--------|
| Processing time médio | <5s | >10s |
| Failure rate | <1% | >5% |
| Cache hit rate | >30% | <10% |
| Max processing time | <30s | >60s |
| Jobs em processing | <5 | >20 |

## 🔧 Troubleshooting

### "Auth verification failed"

**Causa:** Service Role Key inválido

```bash
# Verificar no Supabase Dashboard → Settings → API
export SUPABASE_SERVICE_ROLE_KEY=<novo_key>
npm run dev
```

### "Could not verify plan"

**Causa:** Tabela `user_plans` não existe ou RLS está bloqueando

```sql
-- Verificar table
SELECT * FROM information_schema.tables WHERE table_name = 'user_plans';

-- Verificar RLS
SELECT * FROM pg_policies WHERE tablename = 'user_plans';
```

### "Max attempts reached"

**Normal.** Job foi requeued 3x e ainda falhou. Verificar:
1. API da IA está up?
2. Credenciais corretas?
3. Rate limits atingidos?

```sql
-- Ver tentativas do job
SELECT * FROM job_attempts WHERE job_id = '550e8400...' ORDER BY attempt_number;
```

### Agente crashou

**Logs de erro:**

```bash
# Ver últimas linhas
docker logs cai-agents | tail -50

# Ou localmente
npm run dev 2>&1 | grep "fatal\|ERROR"
```

## 🛠️ Desenvolvimento

### Estrutura

```
agents/
├── src/
│   ├── index.ts              (Orchestrator principal)
│   ├── config.ts             (Configuração centralizada)
│   ├── logger.ts             (Logger Pino)
│   ├── db.ts                 (Client Supabase + queries)
│   └── agents/
│       ├── diagnosis-agent.ts (Processa com IA)
│       ├── cache-agent.ts    (Otimiza cache)
│       ├── notifier-agent.ts (Notifica usuários)
│       └── scheduler-agent.ts (Retries + cleanup)
├── package.json
├── tsconfig.json
├── Dockerfile
├── .env.example
└── README.md
```

### Adicionar Novo Agente

1. Criar arquivo `src/agents/novo-agent.ts`
2. Implementar função `async runAgent(): Promise<void>`
3. Adicionar import em `src/index.ts`
4. Adicionar ao array `agents` no orchestrator

```typescript
// novo-agent.ts
async function runAgent(): Promise<void> {
  while (true) {
    // sua lógica
    await new Promise(r => setTimeout(r, 10000));
  }
}

if (import.meta.main) {
  runAgent().catch(e => { log.fatal(e); process.exit(1); });
}
export { runAgent };
```

## 📦 Deploy

### Railway/Render

1. Fork repo
2. Conectar Railway/Render
3. Selecionar branch `claude/multiagent-api-scaling-8gVJk`
4. Root: `agents`
5. Add env vars (vem de `.env`)
6. Deploy

### AWS ECS/Lambda

```bash
aws ecr get-login-password | docker login --username AWS --password-stdin <registry>
docker tag cai-agents:latest <registry>/cai-agents:latest
docker push <registry>/cai-agents:latest
```

Depois configurar ECS task com auto-scaling.

## 🚨 Production Checklist

- [ ] Todas env vars configuradas
- [ ] Supabase migrations aplicadas
- [ ] Edge Function dispatcher deployed
- [ ] Agentes rodando (docker logs OK)
- [ ] Alerts configurados
- [ ] Backups do DB ativados
- [ ] Logs centralizados (CloudWatch/ELK)
- [ ] Rate limiting testado

## 📞 Support

Problemas? Verificar:
1. Logs dos agentes (`docker logs cai-agents`)
2. Status do Supabase
3. Credenciais das APIs IA
4. Rate limits (Gemini, OpenAI)

---

**Próximo passo:** Integrar frontend com WebSocket + polling para atualizar UI em tempo real.
