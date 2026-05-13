# 🧪 Quick Start: Teste o Sistema em 5 Minutos

Teste rápido do sistema multiagente antes de integrar no frontend.

---

## 🚀 Quick Test (5 minutos)

### Terminal 1: Rodar Agentes

```bash
cd agents

# Criar .env
cp .env.example .env

# Editar .env com suas chaves
# SUPABASE_URL=https://xxxxx.supabase.co
# SUPABASE_SERVICE_ROLE_KEY=eyJhbGc...  (copiar de Dashboard → Settings → API)
# VITE_GEMINI_API_KEY=AIzaSyD...
# VITE_OPENAI_API_KEY=sk-...

# Instalar e rodar
npm install
npm run dev

# Aguardar até ver:
# [INFO] Starting CAI Multiagent System
# [INFO] Starting Diagnosis Agent
# [INFO] Starting Cache Agent
# [INFO] Starting Notifier Agent
# [INFO] Starting Scheduler Agent
```

**Deixar rodando.**

---

### Terminal 2: Testar Upload → Processamento

```bash
# Voltar ao diretório raiz
cd ..

# Obter JWT token de teste
# Ir para: Supabase Dashboard → Authentication
# Copiar "Session" token de um usuário de teste
export TEST_JWT="eyJhbGc..."
export SUPABASE_URL="https://xxxxx.supabase.co"
export SUPABASE_ANON_KEY="eyJhbGc..."

# Executar teste rápido
bash scripts/test-multiagent.sh
```

---

## 📊 O que Esperar

```
✅ Migrations aplicadas
✅ Tables diagnosis_jobs, job_cache, job_attempts criadas
✅ Edge Function dispatch-diagnosis respondendo
✅ Agentes processando jobs
✅ Job enfileirado → processado → completado em <5s
✅ Resultado salvo em database
✅ Cache criado para reutilização
```

---

## 🔍 Verificar Manualmente

Se preferir verificar passo-a-passo:

### 1. Aplicar Migrations

```bash
supabase db push

# Verificar no Supabase Dashboard → SQL Editor:
SELECT * FROM information_schema.tables 
WHERE table_name IN ('diagnosis_jobs', 'job_cache', 'job_attempts');
# Deve retornar 3 linhas
```

### 2. Deploy Edge Function

```bash
supabase functions deploy dispatch-diagnosis --no-verify-jwt
```

### 3. Rodar Agentes

```bash
cd agents
npm install
npm run dev
```

### 4. Testar Dispatcher (curl)

```bash
curl -X POST https://xxxxx.supabase.co/functions/v1/dispatch-diagnosis \
  -H "Authorization: Bearer $TEST_JWT" \
  -H "Content-Type: application/json" \
  -d '{
    "photoBase64": "/9j/4AAQSkZJRgABAQEAYABgAAD/2wBDAAEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQH/2wBDAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQH/wAARCAABAAEDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAv/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/8VAFQEBAQAAAAAAAAAAAAAAAAAAAAX/xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oADAMBAAIRAxEAPwCwAA8A/9k="
  }'

# Resposta:
# {"success":true,"job_id":"550e8400-e29b-41d4-a716-446655440000","status":"enqueued"}
```

### 5. Monitorar Job

```bash
# Executar no Supabase SQL Editor
SELECT id, status, processing_time_ms, created_at 
FROM diagnosis_jobs 
ORDER BY created_at DESC 
LIMIT 1;

# Aguardar status mudar:
# enqueued → processing → completed
```

---

## ✅ Indicadores de Sucesso

| Indicador | Esperado | Seu Sistema |
|-----------|----------|------------|
| Job processado em | <5s | ? |
| AI Provider usado | gemini ou openai | ? |
| Cache criado | sim | ? |
| Resultado válido | sim | ? |
| Tentativas | 1 (sem retry) | ? |
| Taxa de erro | 0% | ? |

---

## 🐛 Se Algo Falhar

### "Agents can't connect to Supabase"

```bash
# Verificar SUPABASE_SERVICE_ROLE_KEY em agents/.env
cat agents/.env | grep SUPABASE_SERVICE_ROLE_KEY

# Deve estar preenchido com valor de Dashboard → Settings → API
# Se vazio, copiar a "Service Role Key" lá
```

### "Dispatcher returns 401"

```bash
# JWT token inválido
# Ir para Supabase Dashboard → Authentication
# Copiar "Session" token de um usuário válido
```

### "Job fica em 'enqueued' infinito"

```bash
# Agentes não estão rodando ou não conseguem acessar DB
# Terminal com npm run dev deve mostrar logs como:
# "Processing job 550e8400..."
# "Attempting Gemini diagnosis"
# Se não ver, há erro nos agentes (verificar log)
```

### "Gemini API error"

```bash
# API key inválida ou quota atingida
# Verificar:
# 1. VITE_GEMINI_API_KEY em agents/.env está correto?
# 2. Você tem quota disponível em Google Cloud?
# 3. Fallback para OpenAI está ativado (sim, por padrão)
```

---

## 📝 Próximos Passos

✅ **Se testes passaram:** Pronto para Fase 4 (Integração Frontend)

❌ **Se algo falhou:** 
1. Ler `TESTING_GUIDE.md` para troubleshooting detalhado
2. Checar logs dos agentes (`npm run dev`)
3. Executar queries de monitoramento no Supabase

---

## 🎯 Fase 4: Integração Frontend (próximo)

Quando tudo estiver testado:

```bash
# 1. Criar hook para job polling
src/hooks/useJobPolling.ts

# 2. Integrar WebSocket listener
src/hooks/useJobWebSocket.ts

# 3. Atualizar Dashboard.tsx
# Com novo fluxo:
# Upload → Dispatcher → job_id retorna
# → Polling/WebSocket recebe atualização
# → Exibe resultado quando pronto

# 4. Deploy completo
# Migrations + Edge Function + Agentes + Frontend
```

---

## 📊 Performance Esperada

```
Upload (Dispatcher):      100-200ms ✅
Job Enqueued:            0-1s
Processing (Gemini):     2-5s
Cache Hit (reutilização): 50-100ms ⚡
Total (first time):      <10s
Total (cache hit):       <1s
```

**Se estiver lento, verificar:**
- Gemini/OpenAI latência (pode ser normal em picos)
- Database latência (Supabase local vs cloud)
- Agentes com erro (logs)

---

**Pronto para testar? 👉 Terminal 1: `cd agents && npm run dev`**

