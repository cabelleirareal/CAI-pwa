# 🚀 Quick Start: Google API Integration

> **Tempo estimado**: 15-30 minutos para setup inicial

## ⚠️ PASSO 1: Segurança (5 min)

```bash
# REVOGUE A CHAVE EXPOSTA IMEDIATAMENTE
# https://console.cloud.google.com/apis/credentials
# 
# Procure por: AIzaSyCfiFopXXBxUnoFfFkSURqaw0ZiGE8N8NY
# Clique em Delete
# 
# ⚠️ Qualquer pessoa com acesso pode usar sua conta
```

---

## 🔐 PASSO 2: Criar Nova API Key (10 min)

### Opção A: Console Visual (Recomendado)

```
1. Acesse: https://console.cloud.google.com
2. Crie projeto: "cabelleira-ia-prod"
3. Ative APIs:
   - Generative Language API
   - Vertex AI API
4. Credenciais → Criar Credencial → Chave de API
5. Restrições:
   ✅ HTTP referrer: seu-dominio.com.br/*
   ✅ APIs: Generative Language + Vertex AI
6. Copie a chave
```

### Opção B: Linha de Comando (Rápido)

```bash
# Instale Google Cloud SDK
# https://cloud.google.com/sdk/docs/install

gcloud projects create cabelleira-ia-prod --name="Cabelleira.IA"
gcloud config set project cabelleira-ia-prod
gcloud services enable generativelanguage.googleapis.com aiplatform.googleapis.com

# Gere API key (será exibida no console)
gcloud alpha services api-keys create \
  --display-name="cabelleira-ia-frontend" \
  --api-target=generativelanguage.googleapis.com
```

---

## 📝 PASSO 3: Configurar Aplicação (5 min)

### Desenvolvimento Local

```bash
cd /home/user/CAI-supabase-24

# Crie arquivo de configuração local (não commitado)
cat > .env.local << 'EOF'
VITE_GOOGLE_API_KEY=cole_sua_chave_aqui
VITE_SUPABASE_URL=sua_url_supabase
VITE_SUPABASE_ANON_KEY=sua_chave_supabase
EOF

# Teste
npm install
npm run dev

# Deveria ver no console:
# ✅ 1 chave(s) API Google carregada(s)
```

### Múltiplas Chaves (Produção)

```bash
# Para failover automático:
export VITE_GOOGLE_API_KEY_1="chave_1"
export VITE_GOOGLE_API_KEY_2="chave_2"
export VITE_GOOGLE_API_KEY_3="chave_3"

# Sistema rotacionará automaticamente em rate limits
```

---

## ✅ PASSO 4: Verificar Funcionamento (5 min)

```bash
npm run dev

# No navegador, abra DevTools (F12)
# Console deveria mostrar:
# 
# ✅ 1 chave(s) API Google carregada(s)
#
# Se vir erro:
# ❌ Nenhuma VITE_GOOGLE_API_KEY configurada
#
# Solução:
# - Verifique .env.local
# - Reinicie servidor (npm run dev)
```

### Teste Funcionalidades

```typescript
// No DevTools Console, teste:

// ✅ Chat
await import('./services/googleAIService').then(m => m.streamChatResponse("Olá"));

// ✅ Imagem
await import('./services/googleAIService').then(m => 
  m.generateImage("uma mulher loira", "1:1")
);

// ✅ Health Check
await import('./services/googleAIService').then(m => m.healthCheck());
// Retorna: true = OK, false = Erro
```

---

## 🚀 PASSO 5: Deploy em Produção

### Opção 1: Vercel (Recomendado - 2 min)

```bash
# 1. Instale CLI
npm i -g vercel

# 2. Login
vercel login

# 3. Configure variável de ambiente
vercel env add VITE_GOOGLE_API_KEY
# Cole sua chave quando solicitado

# 4. Deploy
vercel --prod

# ✅ URL: https://seu-projeto.vercel.app
```

### Opção 2: Docker (Servidor Próprio)

```bash
# Build
docker build -t cabelleira-ia .

# Execute com variáveis
docker run -p 3000:3000 \
  -e VITE_GOOGLE_API_KEY=sua_chave \
  -e VITE_SUPABASE_URL=sua_url \
  -e VITE_SUPABASE_ANON_KEY=sua_chave_supabase \
  cabelleira-ia

# ✅ Acesse: http://localhost:3000
```

### Opção 3: GCP Cloud Run (Nativo)

```bash
gcloud run deploy cabelleira-ia \
  --source . \
  --set-env-vars VITE_GOOGLE_API_KEY=sua_chave,VITE_SUPABASE_URL=sua_url \
  --allow-unauthenticated \
  --region us-central1

# ✅ URL será exibida
```

---

## 🎯 Próximos Passos

- [ ] Revogar chave exposta (CRÍTICO)
- [ ] Gerar nova API key no Google Cloud
- [ ] Adicionar chave ao `.env.local`
- [ ] Testar localmente (`npm run dev`)
- [ ] Atualizar código que usa APIs antigas
  - Procure por: `geminiService`, `openaiImageService`
  - Substitua por: `googleAIService`
- [ ] Deploy em produção
- [ ] Monitorar quotas em https://console.cloud.google.com
- [ ] Configurar alertas de taxa de limite

---

## 🆘 Troubleshooting

### Erro: "Nenhuma VITE_GOOGLE_API_KEY configurada"

```bash
# Verifique:
grep VITE_GOOGLE_API_KEY .env.local

# Se vazio, adicione:
echo "VITE_GOOGLE_API_KEY=sua_chave_aqui" >> .env.local

# Reinicie:
npm run dev
```

### Erro: "Invalid API Key" (401)

```bash
# 1. Verifique se a chave está correta (sem espaços)
# 2. Acesse: https://console.cloud.google.com/apis/credentials
# 3. Verifique se Generative Language API está habilitada
# 4. Regenere a chave se suspeitar de inatividade
```

### Erro: "Rate limit exceeded" (429)

```
✅ Sistema AUTOMATICAMENTE rotaciona entre chaves!
   Se persistir, aumente quotas no Google Cloud Console
   ou compre pacote de uso "pay-as-you-go"
```

### Imagens não geram

```
Verifique:
1. Vertex AI API está habilitada?
2. Billing está ativo na conta Google?
3. Modelo: "imagen-3.0-generate-001" é válido?
```

---

## 📚 Documentação Completa

Para detalhes técnicos avançados, veja:
→ `GOOGLE_AI_INTEGRATION_GUIDE.md`

Contém:
- Setup completo do GCP
- Configuração de restrições de segurança
- Deploy em AWS, Vercel, Docker
- Otimizações para larga escala
- Monitoramento e logs
- Padrões de retry e caching

---

## 🎓 Recursos

- [Google AI Studio](https://aistudio.google.com) - Teste APIs gratuitamente
- [Generative Language API Docs](https://ai.google.dev)
- [Vertex AI Imagen Docs](https://cloud.google.com/vertex-ai/docs/generative-ai/image)
- [Quotas & Limits](https://ai.google.dev/docs/quotas_limits)

---

**Você está pronto! 🎉**

Qualquer dúvida, veja `GOOGLE_AI_INTEGRATION_GUIDE.md` ou abra uma issue no repositório.
