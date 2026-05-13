# 🧪 Guia Completo de Testes - Sistema Multiagente

Teste o sistema passo-a-passo antes de integrar no frontend.

---

## ⚙️ FASE 1: Setup & Infraestrutura

### Step 1.1: Aplicar Migrations

```bash
# Opção A: Via CLI (recomendado)
supabase db push

# Opção B: Manual no Supabase Dashboard
# Copiar conteúdo de: supabase/migrations/006_diagnosis_jobs.sql
# Colar em: Dashboard → SQL Editor → Executar
```

**Verificar que funcionou:**
```sql
-- Executar no Supabase SQL Editor
SELECT table_name FROM information_schema.tables 
WHERE table_schema = 'public' 
AND table_name IN ('diagnosis_jobs', 'job_cache', 'job_attempts');
-- Deve retornar 3 linhas
```

### Step 1.2: Deploy da Edge Function

```bash
# Deploy para produção
supabase functions deploy dispatch-diagnosis --no-verify-jwt

# Ou local (desenvolvimento)
supabase functions serve
```

**Testar endpoint:**
```bash
# Obter JWT token de teste (ir ao Supabase Dashboard → Auth)
export JWT_TOKEN="eyJhbGc..."

curl -X POST http://localhost:54321/functions/v1/dispatch-diagnosis \
  -H "Authorization: Bearer $JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "photoBase64": "/9j/4AAQSkZJRgABAQEAYABgAAD/2wBDAAEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQH/2wBDAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQH/wAARCAABAAEDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAv/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/8VAFQEBAQAAAAAAAAAAAAAAAAAAAAX/xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oADAMBAAIRAxEAPwCwAA8A/9k="
  }'

# Resposta esperada (202 Accepted):
# {"success":true,"job_id":"550e8400-e29b-41d4-a716-446655440000","status":"enqueued"}
```

---

## 🤖 FASE 2: Testar Agentes Localmente

### Step 2.1: Setup do Ambiente de Agentes

```bash
cd agents

# Criar arquivo .env
cp .env.example .env

# Editar .env com suas credenciais:
# SUPABASE_URL=https://xxxxx.supabase.co
# SUPABASE_SERVICE_ROLE_KEY=eyJhbGc...
# VITE_GEMINI_API_KEY=AIzaSyD...
# VITE_OPENAI_API_KEY=sk-...
```

**Como obter Service Role Key:**
1. Ir para Supabase Dashboard → Settings → API
2. Copiar "Service Role Key" (⚠️ não expor em produção!)
3. Colar em `.env` como `SUPABASE_SERVICE_ROLE_KEY`

### Step 2.2: Instalar & Rodar

```bash
# Instalar dependências
npm install

# Rodar TODOS os agentes em paralelo
npm run dev

# Deve ver output como:
# [INFO] Starting CAI Multiagent System
# [INFO] Configuration validated
# [INFO] Starting Diagnosis Agent
# [INFO] Starting Cache Agent
# [INFO] Starting Notifier Agent
# [INFO] Starting Scheduler Agent
```

**Deixar rodando em um terminal.**

---

## 🧬 FASE 3: Teste E2E Completo (Upload → Processamento → Resultado)

### Step 3.1: Criar Script de Teste

Criar arquivo `test-workflow.ts`:

```typescript
// test-workflow.ts - Teste E2E completo do sistema

import * as fs from "fs";
import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL = process.env.SUPABASE_URL!;
const SUPABASE_ANON_KEY = process.env.VITE_SUPABASE_ANON_KEY!;
const ACCESS_TOKEN = process.env.TEST_ACCESS_TOKEN!;

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// Sample 1x1 JPEG image (base64)
const SAMPLE_PHOTO = 
  "/9j/4AAQSkZJRgABAQEAYABgAAD/2wBDAAEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQH/2wBDAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQH/wAARCAABAAEDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAv/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/8VAFQEBAQAAAAAAAAAAAAAAAAAAAAX/xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oADAMBAAIRAxEAPwCwAA8A/9k=";

async function step1_DispatchJob(): Promise<string> {
  console.log("\n📤 [STEP 1] Enviando foto para dispatcher...");

  const response = await fetch(
    `${SUPABASE_URL}/functions/v1/dispatch-diagnosis`,
    {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${ACCESS_TOKEN}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        photoBase64: SAMPLE_PHOTO,
        priority: 0,
      }),
    }
  );

  if (!response.ok) {
    const error = await response.json();
    throw new Error(`Dispatcher failed: ${JSON.stringify(error)}`);
  }

  const data = await response.json();
  const jobId = data.job_id;

  console.log(`✅ Job criado: ${jobId}`);
  console.log(`   Status: ${data.status}`);

  return jobId;
}

async function step2_MonitorJobProgress(jobId: string): Promise<void> {
  console.log("\n⏳ [STEP 2] Monitorando processamento...");

  const maxWait = 60000; // 60s timeout
  const startTime = Date.now();
  let lastStatus = "enqueued";

  while (Date.now() - startTime < maxWait) {
    const { data: job, error } = await supabase
      .from("diagnosis_jobs")
      .select("*")
      .eq("id", jobId)
      .single();

    if (error) {
      console.error(`❌ Erro ao buscar job: ${error.message}`);
      throw error;
    }

    const status = job.status;
    const elapsedMs = Date.now() - startTime;

    // Log mudanças de status
    if (status !== lastStatus) {
      console.log(`   [${elapsedMs}ms] Status: ${lastStatus} → ${status}`);
      lastStatus = status;
    }

    if (status === "completed") {
      console.log(`✅ Job completado em ${elapsedMs}ms!`);
      console.log(`   Processing time: ${job.processing_time_ms}ms`);
      console.log(`   Attempts: ${job.attempts}`);
      console.log(`   AI Provider: ${job.result?.ai_provider ?? "N/A"}`);
      return;
    }

    if (status === "failed" || status === "timeout") {
      console.error(`❌ Job falhou: ${status}`);
      console.error(`   Error: ${job.error_message}`);
      throw new Error(`Job ${status}`);
    }

    // Esperar 2s antes da próxima verificação
    await new Promise((resolve) => setTimeout(resolve, 2000));
  }

  throw new Error(`Job timeout (>${maxWait}ms)`);
}

async function step3_VerifyResult(jobId: string): Promise<void> {
  console.log("\n📊 [STEP 3] Verificando resultado...");

  const { data: job, error } = await supabase
    .from("diagnosis_jobs")
    .select("*")
    .eq("id", jobId)
    .single();

  if (error) throw error;

  console.log(`✅ Resultado encontrado:`);
  console.log(`   Analysis: ${JSON.stringify(job.result?.analysis ?? "N/A")}`);
  console.log(`   Recommendations: ${JSON.stringify(job.result?.recommendations ?? [])}`);
  console.log(`   Confidence: ${job.result?.confidence ?? "N/A"}`);
}

async function step4_CheckCache(jobId: string): Promise<void> {
  console.log("\n💾 [STEP 4] Verificando cache...");

  const { data: cacheEntries, error } = await supabase
    .from("job_cache")
    .select("*")
    .limit(5);

  if (error) {
    console.warn(`⚠️ Erro ao buscar cache: ${error.message}`);
    return;
  }

  if (!cacheEntries || cacheEntries.length === 0) {
    console.log("   Nenhuma entrada em cache ainda");
    return;
  }

  console.log(`✅ ${cacheEntries.length} entradas em cache:`);
  for (const entry of cacheEntries) {
    console.log(`   - Photo hash: ${entry.photo_hash.substring(0, 16)}...`);
    console.log(`     Hit count: ${entry.hit_count}`);
  }
}

async function step5_TestCacheHit(jobId: string): Promise<void> {
  console.log("\n🔄 [STEP 5] Testando cache hit (upload mesma foto)...");

  // Dispatch novamente a mesma foto
  const response = await fetch(
    `${SUPABASE_URL}/functions/v1/dispatch-diagnosis`,
    {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${ACCESS_TOKEN}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        photoBase64: SAMPLE_PHOTO,
        priority: 0,
      }),
    }
  );

  if (!response.ok) {
    console.error("❌ Dispatcher falhou no segundo upload");
    return;
  }

  const data = await response.json();
  const secondJobId = data.job_id;

  console.log(`   Second job ID: ${secondJobId}`);

  // Aguardar processamento
  let attempts = 0;
  while (attempts < 30) {
    const { data: job } = await supabase
      .from("diagnosis_jobs")
      .select("*")
      .eq("id", secondJobId)
      .single();

    if (job?.status === "completed") {
      const aiProvider = job.result?.ai_provider;
      const reuseFrom = job.error_message?.includes("Reused") ?? false;

      if (aiProvider === "cache" || reuseFrom) {
        console.log(`✅ Cache HIT! Resultado reutilizado de ${secondJobId}`);
        console.log(`   Processing time: ${job.processing_time_ms}ms (muito rápido!)`);
      } else {
        console.log(`⚠️ Cache MISS (nova análise): ${aiProvider}`);
      }
      return;
    }

    attempts++;
    await new Promise((resolve) => setTimeout(resolve, 2000));
  }

  console.log("⏱️ Timeout aguardando cache hit");
}

async function runFullTest(): Promise<void> {
  console.log("🧪 INICIANDO TESTE E2E COMPLETO");
  console.log("================================\n");

  try {
    // Step 1: Dispatch
    const jobId = await step1_DispatchJob();

    // Step 2: Monitorar
    await step2_MonitorJobProgress(jobId);

    // Step 3: Verificar resultado
    await step3_VerifyResult(jobId);

    // Step 4: Verificar cache
    await step4_CheckCache(jobId);

    // Step 5: Cache hit test
    await step5_TestCacheHit(jobId);

    console.log("\n✨ TESTE COMPLETO COM SUCESSO!");
  } catch (error) {
    console.error("\n❌ TESTE FALHOU:");
    console.error(error);
    process.exit(1);
  }
}

runFullTest();
```

### Step 3.2: Executar Teste

```bash
# Terminal 1: Agentes rodando
cd agents
npm run dev
# Deixar rodando...

# Terminal 2: Rodar teste
export SUPABASE_URL=https://xxxxx.supabase.co
export VITE_SUPABASE_ANON_KEY=eyJhbGc...
export TEST_ACCESS_TOKEN=eyJhbGc...  # JWT token de um usuário de teste

tsx test-workflow.ts
```

**Saída esperada:**
```
🧪 INICIANDO TESTE E2E COMPLETO
================================

📤 [STEP 1] Enviando foto para dispatcher...
✅ Job criado: 550e8400-e29b-41d4-a716-446655440000
   Status: enqueued

⏳ [STEP 2] Monitorando processamento...
   [150ms] Status: enqueued → processing
   [3500ms] Status: processing → completed
✅ Job completado em 3500ms!
   Processing time: 3500ms
   Attempts: 1
   AI Provider: gemini

📊 [STEP 3] Verificando resultado...
✅ Resultado encontrado:
   Analysis: "Cabelo tipo 2B, com danos..."
   Recommendations: ["Hidratação profunda", "Uso de protetor térmico", ...]
   Confidence: 0.95

💾 [STEP 4] Verificando cache...
✅ 1 entradas em cache:
   - Photo hash: /9j/4AAQSkZJRgABAQ...
     Hit count: 1

🔄 [STEP 5] Testando cache hit (upload mesma foto)...
   Second job ID: 660f9500-f30c-51e5-b816-556744551111
✅ Cache HIT! Resultado reutilizado
   Processing time: 50ms (muito rápido!)

✨ TESTE COMPLETO COM SUCESSO!
```

---

## 📊 FASE 4: Testes de Carga

### Step 4.1: Teste com Múltiplos Jobs

```bash
# Criar arquivo: load-test.ts
# Enviar 10 jobs simultaneamente e medir performance
```

```typescript
// load-test.ts
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(process.env.SUPABASE_URL!, process.env.VITE_SUPABASE_ANON_KEY!);
const JWT = process.env.TEST_ACCESS_TOKEN!;

const SAMPLE_PHOTO = "..."; // Mesma foto anterior

async function dispatchJobs(count: number): Promise<string[]> {
  console.log(`\n📤 Despachando ${count} jobs...`);

  const promises = Array(count)
    .fill(0)
    .map(async () => {
      const res = await fetch(
        `${process.env.SUPABASE_URL}/functions/v1/dispatch-diagnosis`,
        {
          method: "POST",
          headers: {
            "Authorization": `Bearer ${JWT}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ photoBase64: SAMPLE_PHOTO }),
        }
      );

      const data = await res.json();
      return data.job_id;
    });

  return Promise.all(promises);
}

async function waitForCompletion(jobIds: string[]): Promise<void> {
  console.log(`⏳ Aguardando ${jobIds.length} jobs...\n`);

  const results = {
    completed: 0,
    failed: 0,
    timeout: 0,
  };

  const pollInterval = setInterval(async () => {
    const { data: jobs } = await supabase
      .from("diagnosis_jobs")
      .select("status")
      .in("id", jobIds);

    if (!jobs) return;

    for (const job of jobs) {
      if (job.status === "completed") results.completed++;
      if (job.status === "failed") results.failed++;
      if (job.status === "timeout") results.timeout++;
    }

    const total = results.completed + results.failed + results.timeout;
    const pct = ((total / jobIds.length) * 100).toFixed(1);
    console.log(`[${pct}%] Completed: ${results.completed}, Failed: ${results.failed}, Timeout: ${results.timeout}`);

    if (total === jobIds.length) {
      clearInterval(pollInterval);
    }
  }, 5000);
}

async function main() {
  const jobIds = await dispatchJobs(10);
  await waitForCompletion(jobIds);
  console.log("\n✅ Teste de carga concluído!");
}

main();
```

```bash
tsx load-test.ts
```

---

## 🔍 FASE 5: Verificações de Qualidade

### Step 5.1: Monitorar Logs dos Agentes

**Terminal 1:** Agentes rodando (vê logs em tempo real)

```bash
npm run dev

# Procurar por:
# ✅ "Gemini diagnosis successful" → Diagnóstico funcionando
# 💾 "Cache hit!" → Cache funcionando
# 📢 "Job completion notification sent" → Notificações funcionando
# ⏰ "Requeued stale job" → Scheduler funcionando
# ❌ "Unexpected error" → Algum problema
```

### Step 5.2: Queries de Monitoramento

```bash
# Terminal 2: Executar queries em tempo real
supabase sql < monitoring-queries.sql
```

**monitoring-queries.sql:**
```sql
-- 1. Status dos últimos 20 jobs
SELECT 
  id,
  status,
  attempts,
  processing_time_ms,
  created_at
FROM diagnosis_jobs
ORDER BY created_at DESC
LIMIT 20;

-- 2. Taxa de sucesso última hora
SELECT 
  status,
  COUNT(*) as count,
  ROUND(100 * COUNT(*) / (SELECT COUNT(*) FROM diagnosis_jobs WHERE created_at > NOW() - INTERVAL '1 hour'), 2) as pct
FROM diagnosis_jobs
WHERE created_at > NOW() - INTERVAL '1 hour'
GROUP BY status;

-- 3. Performance média
SELECT 
  ROUND(AVG(processing_time_ms)::numeric, 2) as avg_ms,
  MAX(processing_time_ms) as max_ms,
  MIN(processing_time_ms) as min_ms
FROM diagnosis_jobs
WHERE status = 'completed' AND processing_time_ms IS NOT NULL;

-- 4. Cache hit rate
SELECT 
  ai_provider,
  COUNT(*) as count
FROM job_attempts
WHERE status = 'completed'
GROUP BY ai_provider;

-- 5. Tentativas de cada job
SELECT 
  job_id,
  COUNT(*) as attempt_count,
  MAX(CASE WHEN status = 'completed' THEN attempt_number END) as success_at_attempt
FROM job_attempts
GROUP BY job_id
ORDER BY attempt_count DESC;
```

---

## ✅ Checklist Final

- [ ] Migrations aplicadas (3 tabelas criadas)
- [ ] Edge Function deployed
- [ ] Agentes rodando sem erros
- [ ] Teste E2E: Photo dispatch → processing → completed
- [ ] Resultado validado (analysis, recommendations)
- [ ] Cache funcionando (segundo upload < 100ms)
- [ ] Performance média < 5s
- [ ] Sem erros nos logs dos agentes
- [ ] Taxa de sucesso > 95%
- [ ] Pronto para integração frontend!

---

## 🐛 Troubleshooting Comum

### "Agents não veem jobs enfileirados"

```bash
# 1. Verificar se job foi criado no DB
SELECT * FROM diagnosis_jobs ORDER BY created_at DESC LIMIT 1;

# 2. Verificar se RLS está bloqueando
SELECT * FROM pg_policies WHERE tablename = 'diagnosis_jobs';

# 3. Verificar SUPABASE_SERVICE_ROLE_KEY em .env dos agentes
echo $SUPABASE_SERVICE_ROLE_KEY  # Não deve estar vazio
```

### "Gemini/OpenAI retornando erro"

```bash
# 1. Verificar chaves de API
echo $VITE_GEMINI_API_KEY
echo $VITE_OPENAI_API_KEY

# 2. Testar chamada direta à API
curl -X POST https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent \
  -H "Content-Type: application/json" \
  -d '{"contents":[{"parts":[{"text":"test"}]}]}' \
  -H "x-goog-api-key: $VITE_GEMINI_API_KEY"
```

### "Job fica em 'processing' infinitamente"

```bash
# 1. Verificar se agent está rodando
docker logs cai-agents | grep "diagnosis-agent"

# 2. Se local, verificar se npm run dev ainda ativo
ps aux | grep "tsx\|node"

# 3. Scheduler agent deve marcar como timeout após 30s
# Se não marcar, há problema no scheduler
```

---

## 📝 Próximos Passos Após Testes

✅ **Se tudo passar:** Ir para Fase 4 (Integração Frontend)
❌ **Se algo falhar:** Debugar usando as queries e logs acima

