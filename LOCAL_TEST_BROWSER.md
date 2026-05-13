# 🌐 Testar no Navegador - Guia Completo

Teste o sistema multiagente totalmente no navegador localmente.

---

## 🚀 Setup em 3 Passos

### Step 1: Preparar Variáveis

```bash
# Arquivo .env na raiz do projeto
# Já deve ter essas variáveis de um projeto Supabase existente:

VITE_SUPABASE_URL=https://xxxxx.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGc...
VITE_GEMINI_API_KEY=AIzaSyD...
VITE_OPENAI_API_KEY=sk-...
```

### Step 2: Aplicar Migrations & Deploy Edge Function

```bash
# Terminal 1: Setup Supabase
supabase db push
supabase functions deploy dispatch-diagnosis --no-verify-jwt

# Aguardar até ver "✓ Function deployed successfully"
```

### Step 3: Rodar Tudo Localmente

```bash
# Terminal 2: Agentes em background
cd agents
npm install
npm run dev

# Deve ver:
# [INFO] Starting CAI Multiagent System
# [INFO] Starting Diagnosis Agent
# [INFO] Starting Cache Agent
# [INFO] Starting Notifier Agent
# [INFO] Starting Scheduler Agent
```

```bash
# Terminal 3: Frontend
npm install
npm run dev

# Deve ver:
# VITE v5.x.x  ready in 250 ms
# Local: http://localhost:3000/
```

---

## 🌐 Acessar Página de Teste no Navegador

1. Abra: **http://localhost:3000**
2. Faça login (se não tiver conta, crie uma)
3. Vá para: **http://localhost:3000/test-multiagent**

---

## 📸 Testar Upload → Resultado

### 1. Selecionar Foto

- Clique em "Clique ou arraste uma foto de cabelo"
- Escolha uma imagem JPG/PNG (pode ser qualquer foto)
- Vê preview da imagem

### 2. Enviar para Diagnóstico

- Clique em "📤 Enviar para Diagnóstico"
- Aguarde ~200ms (função dispatcher aceita)
- Job ID aparece (ex: `550e8400-...`)

### 3. Monitorar Processamento

Você vai ver a transição de status:

```
📋 enqueued    (enfileirado)
    ↓ (1-2s)
⚙️ processing   (agentes processando)
    ↓ (2-4s)
✅ completed   (pronto!)
```

### 4. Ver Resultado

Quando completar, aparece:
- 📊 **Análise:** Diagnóstico detalhado do cabelo
- 💡 **Recomendações:** Lista de tratamentos sugeridos
- ⏱️ **Performance:** Tempo que levou (ex: 3.5s)
- 🤖 **AI Provider:** Qual IA foi usada (Gemini/OpenAI/Cache)

---

## 🔄 Testar Cache Hit

1. **Faça upload da mesma foto novamente**
2. Desta vez vai aparecer muito mais rápido (<1s)
3. Status: `completed` com `AI Provider: cache`
4. Resultado é **reutilizado** da primeira análise

---

## 📊 Monitor em Tempo Real

Na página de teste você vê:

```
📈 Total (24h): 5 jobs
✅ Completados: 4
⚙️ Em Processamento: 0
❌ Falhados: 0
```

Se enviou 5 fotos, deve ver isso aumentar em tempo real!

---

## 🐛 Troubleshooting

### "Erro: Não autenticado"
- [ ] Certifique-se de estar logado (vá para `/` antes)
- [ ] Email e senha devem estar cadastrados no Supabase

### "Job fica em 'enqueued'"
- [ ] Agentes não estão rodando: Vá ao Terminal 2 e veja logs
- [ ] Se ver erro "SUPABASE_SERVICE_ROLE_KEY missing", editar `agents/.env`

### "Dispatcher retorna erro 401"
- [ ] JWT token expirou: Faça logout e login novamente
- [ ] Ou atualize a página (F5)

### "Gemini/OpenAI error"
- [ ] API keys inválidas em `.env`
- [ ] Quota atingida (verifique Google Cloud / OpenAI dashboard)
- [ ] Fallback automático para OpenAI (pode tentar 2x)

### "Aguardando resultado mas não chega"
- [ ] Verificar se agentes estão rodando:
  ```bash
  # Terminal 2 com npm run dev
  # Deve ver "Processing job..." e "diagnosis successful"
  ```
- [ ] Banco de dados local vs cloud:
  - Se local (supabase start), cheque status do Postgres
  - Se cloud (Supabase real), check internet connection

---

## 📝 Fluxo Completo Visualmente

```
┌─────────────────────────────────────────────────────┐
│          Browser (localhost:3000)                    │
│                                                      │
│  1. Upload foto → dispatcher-diagnosis              │
└─────────────────┬──────────────────────────────────┘
                  │ POST /functions/v1/dispatch-diagnosis
                  │ (200ms)
┌─────────────────┼──────────────────────────────────┐
│  Edge Function  │                                  │
│  (Supabase)     ├─→ Valida JWT                     │
│                 ├─→ Comprime foto                  │
│                 ├─→ Hash de imagem                 │
│                 └─→ Insere em diagnosis_jobs       │
└─────────────────┬──────────────────────────────────┘
                  │ Retorna job_id
┌─────────────────┼──────────────────────────────────┐
│  Browser Polling│                                  │
│  (a cada 2s)    │                                  │
└─────────────────┬──────────────────────────────────┘
                  │ SELECT * FROM diagnosis_jobs WHERE id=?
                  │
┌─────────────────┼──────────────────────────────────┐
│  Database       ├─→ Status: enqueued (0-1s)        │
│                 ├─→ Status: processing (1-3s)      │
│                 ├─→ Status: completed (3-5s)       │
│                 └─→ Result: { analysis, ...}       │
└─────────────────┬──────────────────────────────────┘
                  │ Resultado aparece no browser
┌─────────────────▼──────────────────────────────────┐
│          Browser exibe:                            │
│          ✅ Diagnosis Complete                     │
│          📊 Analysis: "Cabelo tipo 2B..."          │
│          💡 Recommendations: [...]                 │
│          ⏱️ Processing time: 3.5s                  │
└────────────────────────────────────────────────────┘

(Background - Não vê mas acontece)
    ↓
┌────────────────────────────────────────────────────┐
│  Agentes (localhost, Terminal 2)                   │
│                                                    │
│  Diagnosis Agent: Processa com Gemini + OpenAI    │
│  Cache Agent: Verifica similaridade               │
│  Notifier Agent: Notifica resultado               │
│  Scheduler Agent: Monitora timeouts               │
└────────────────────────────────────────────────────┘
```

---

## ✅ Checklist de Sucesso

- [ ] Página de teste carrega (`/test-multiagent`)
- [ ] Consegue fazer login
- [ ] Upload de foto funciona (vê preview)
- [ ] Job ID retorna em <200ms
- [ ] Status muda de `enqueued` → `processing` → `completed`
- [ ] Resultado aparece com análise e recomendações
- [ ] Performance é <5s para primeira vez
- [ ] Segunda upload da mesma foto é <1s (cache hit)
- [ ] Logs dos agentes mostram sucesso
- [ ] Monitor exibe estatísticas corretamente

---

## 🎬 Antes de Criar PR

Antes de fazer um Pull Request, confirmar:

1. ✅ Testes no navegador funcionam completamente
2. ✅ Upload → Processamento → Resultado funciona
3. ✅ Cache hit funciona (2° upload rápido)
4. ✅ Sem erros nos logs dos agentes
5. ✅ Banco de dados tem dados dos jobs
6. ✅ Monitor mostra estatísticas

Se tudo isso funcionar → **Pronto para criar o PR! 🎉**

---

## 🚀 Próximos Passos (Fase 4)

Depois que os testes passarem no navegador:

1. Integrar melhor a página de teste no Dashboard
2. Adicionar WebSocket listener (mais rápido que polling)
3. Fazer deploy dos agentes em container (Docker)
4. Testes de carga (múltiplos usuários simultâneos)
5. Deploy em produção

---

**Pronto? Abra o navegador em http://localhost:3000/test-multiagent 🌐**

