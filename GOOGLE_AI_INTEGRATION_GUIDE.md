# 🚀 Guia Completo: Integração Google AI para Produção em Larga Escala

> **Status**: Integração em progresso  
> **Última atualização**: 2026-04-13  
> **Compatibilidade**: React 19.2 + TypeScript 5.8 + Vite 6.2

---

## 📋 Índice

1. [Visão Geral da Migração](#visão-geral-da-migração)
2. [Segurança Crítica](#segurança-crítica)
3. [Setup Google Cloud](#setup-google-cloud)
4. [Configuração Local](#configuração-local)
5. [Atualizar Código](#atualizar-código)
6. [Deploy em Produção](#deploy-em-produção)
7. [Monitoramento e Troubleshooting](#monitoramento-e-troubleshooting)
8. [Otimizações para Larga Escala](#otimizações-para-larga-escala)

---

## 🎯 Visão Geral da Migração

### Arquitetura Atual
```
Frontend
├── Chat           → Gemini 2.5 Flash
├── Diagnóstico    → Gemini 2.5 Flash
├── Gen. Imagem    → OpenAI (gpt-image-1)
└── Preview Cabelo → OpenAI (gpt-image-1)
```

### Arquitetura Proposta (Unificada)
```
Frontend
├── Chat           → Gemini 2.5 Flash ✅
├── Diagnóstico    → Gemini 2.5 Flash ✅
├── Gen. Imagem    → Imagen 3 Beta (Google) ✨ NOVO
└── Preview Cabelo → Gemini 3.1 Flash ✨ NOVO
```

### Benefícios
- ✅ **Uma única API** → menos credenciais, menos riscos
- ✅ **Menor latência** → mesmo servidor, integração native
- ✅ **Quota compartilhada** → melhor aproveitamento
- ✅ **Suporte aprimorado** → um único ponto de contato
- ✅ **Escalabilidade** → Rate limits mais generosos

---

## ⚠️ Segurança Crítica

### Ação Imediata: Revogar API Key Exposta

Você compartilhou a chave `AIzaSyCfiFopXXBxUnoFfFkSURqaw0ZiGE8N8NY` em texto claro.

```bash
# 1. Acesse o console do Google Cloud
# https://console.cloud.google.com/apis/credentials

# 2. Localize a chave
# Procure por: AIzaSyCfiFopXXBxUnoFfFkSURqaw0ZiGE8N8NY

# 3. Delete ou desative imediatamente
# Clique em Delete ou em "..." → Disable

# 4. Gere uma nova chave com restrições
```

### Boas Práticas de Segurança

```bash
# ❌ NUNCA faça isto
VITE_GOOGLE_API_KEY=sua_chave_aqui  # Código
echo $VITE_GOOGLE_API_KEY            # Terminal
git commit .env                       # Git

# ✅ SEMPRE faça isto
# 1. Use .env local (não commitado)
echo "VITE_GOOGLE_API_KEY=..." > .env.local

# 2. Use variáveis de ambiente do sistema
export VITE_GOOGLE_API_KEY="seu_valor"

# 3. Para produção, use secrets gerenciados
# Supabase: supabase secrets set GOOGLE_API_KEY=...
# Docker: secret docker create google_api_key
# AWS: Secrets Manager, Systems Manager Parameter Store
# GCP: Secret Manager, Cloud Build Secrets

# 4. Adicione .env ao .gitignore
echo ".env.local" >> .gitignore
echo ".env" >> .gitignore
```

---

## 🔐 Setup Google Cloud

### Passo 1: Criar Projeto

```bash
# No console: https://console.cloud.google.com/welcome

# Clique em "Select a Project" → "New Project"
# Nome: cabelleira-ia-prod
# Organização: (deixe em branco se não tiver)
# Clique em "Create"

# Aguarde 1-2 minutos pela criação
```

### Passo 2: Habilitar APIs

```bash
# No console, na barra de busca procure por:
# "Generative Language API" → Enable
# "Vertex AI API" → Enable (para Imagen)
# "Cloud Vision API" → Enable (opcional, para análise)

# Via gcloud CLI (se preferir):
gcloud projects create cabelleira-ia-prod --name="Cabelleira.IA Production"
gcloud config set project cabelleira-ia-prod

gcloud services enable \
  generativelanguage.googleapis.com \
  aiplatform.googleapis.com \
  vision.googleapis.com
```

### Passo 3: Criar API Keys com Restrições

#### API Key 1: Frontend (HTTP Referrer)

```bash
# No console → Credenciais → + Criar Credencial → Chave de API

# Configure:
# Nome: cabelleira-ia-frontend
# Restrições de aplicação: HTTP referrer

# Sites autorizados (para produção):
https://seu-dominio.com.br/*
https://seu-dominio.com.br

# Para desenvolvimento local, adicione:
http://localhost:5173/*
http://localhost:3000/*
http://127.0.0.1:*

# APIs habilitadas:
# ✅ Generative Language API
# ✅ Vertex AI API

# Copie a chave gerada
# Guarde em local seguro
```

#### API Key 2: Backend/Edge Functions (IP Whitelist)

```bash
# + Criar Credencial → Chave de API

# Configure:
# Nome: cabelleira-ia-backend
# Restrições de aplicação: Endereço IP

# Endereços autorizados:
# (Este é o IP fixo do seu servidor de produção)
# Exemplo: 203.0.113.45/32
# 
# Ou deixe vazio para desenvolvimento

# APIs habilitadas:
# ✅ Generative Language API
# ✅ Vertex AI API
```

#### API Key 3: Failover/Rotação

```bash
# + Criar Credencial → Chave de API

# Configure:
# Nome: cabelleira-ia-failover
# Restrições: None (ou iguais ao Frontend)
# 
# Use como backup automático em rate limits
```

### Passo 4: Configurar Quotas e Alertas

```bash
# No console → APIs & Serviços → Quotas

# Procure por:
# "Generative Language API" → Requests per minute
# "Vertex AI API" → Requests per minute

# Clique em → "All quota metrics"
# Configure alertas em:
# - 80% de uso
# - 95% de uso

# Ação: Email para seus administradores
```

---

## 🛠️ Configuração Local

### Passo 1: Atualizar .env

```bash
cd /home/user/CAI-supabase-24

# Copie sua API key do console Google Cloud
export VITE_GOOGLE_API_KEY="AIzaSyA...seu...valor...aqui"

# Para desenvolvimento com múltiplas chaves
export VITE_GOOGLE_API_KEY_1="chave_1"
export VITE_GOOGLE_API_KEY_2="chave_2"
export VITE_GOOGLE_API_KEY_3="chave_3"
```

Ou crie `.env.local`:

```bash
# .env.local (não commitado)
VITE_GOOGLE_API_KEY=AIzaSyA...seu_valor_aqui
VITE_GOOGLE_API_KEY_1=chave_backup_1
VITE_GOOGLE_API_KEY_2=chave_backup_2

# Mantenha as outras configs
VITE_SUPABASE_URL=https://seu-projeto.supabase.co
VITE_SUPABASE_ANON_KEY=seu_anon_key
```

### Passo 2: Instalar Dependências

A dependência `@google/genai` já está em `package.json`. Apenas execute:

```bash
npm install
```

### Passo 3: Testar Localmente

```bash
# Inicie o servidor de desenvolvimento
npm run dev

# Acesse: http://localhost:5173
# Ou a porta que Vite indicar

# No DevTools → Console
# Procure por: "✅ N chave(s) API Google carregada(s)"
# Significa que a chave foi detectada
```

---

## 📝 Atualizar Código

### Passo 1: Importar Novo Serviço

Substitua imports do `geminiService` e `openaiImageService`:

```typescript
// ❌ ANTES
import { streamChatResponse } from '../../services/geminiService';
import { generateHairPreview } from '../../services/openaiImageService';

// ✅ DEPOIS
import {
  streamChatResponse,
  generateImage,
  generateHairPreview,
  getTechnicalPlanFromImages,
  getTextBasedDiagnosis,
  resetChat,
} from '../../services/googleAIService';
```

### Passo 2: Verificar Componentes Afetados

```bash
# Procure por imports de geminiService e openaiImageService
grep -r "geminiService\|openaiImageService" src/ components/

# Arquivos a atualizar:
# - components/ImageGenerationModal.tsx
# - components/ChatWidget.tsx
# - src/components/DiagnosisTestWidget.tsx
# - src/pages/DashboardPage.tsx
# (e qualquer outro que use as APIs)
```

### Passo 3: Exemplo de Atualização

#### Antes (OpenAI):
```typescript
import { generateHairPreview } from '../../services/openaiImageService';

const handlePreview = async () => {
  const preview = await generateHairPreview(baseImage, prompt);
};
```

#### Depois (Google):
```typescript
import { generateHairPreview } from '../../services/googleAIService';

const handlePreview = async () => {
  const preview = await generateHairPreview(baseImage, prompt);
  // Mesma assinatura, melhor performance!
};
```

---

## 🚀 Deploy em Produção

### Docker Setup (Recomendado)

```dockerfile
# Dockerfile (já existe, apenas verifique)
FROM node:20-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci --only=production

COPY . .

# Build
RUN npm run build

EXPOSE 3000

# Variáveis de ambiente OBRIGATÓRIAS
ENV VITE_GOOGLE_API_KEY=${VITE_GOOGLE_API_KEY}
ENV VITE_SUPABASE_URL=${VITE_SUPABASE_URL}
ENV VITE_SUPABASE_ANON_KEY=${VITE_SUPABASE_ANON_KEY}

CMD ["npm", "start"]
```

### Docker Compose

```yaml
version: '3.8'

services:
  app:
    build: .
    ports:
      - "3000:3000"
    environment:
      VITE_GOOGLE_API_KEY: ${VITE_GOOGLE_API_KEY}
      VITE_GOOGLE_API_KEY_1: ${VITE_GOOGLE_API_KEY_1}
      VITE_GOOGLE_API_KEY_2: ${VITE_GOOGLE_API_KEY_2}
      VITE_SUPABASE_URL: ${VITE_SUPABASE_URL}
      VITE_SUPABASE_ANON_KEY: ${VITE_SUPABASE_ANON_KEY}
    restart: unless-stopped
```

### Deployment em Produção (Vercel)

```bash
# 1. Instale Vercel CLI
npm i -g vercel

# 2. Faça login
vercel login

# 3. Defina variáveis de ambiente
vercel env add VITE_GOOGLE_API_KEY
# Cole sua API key quando solicitado

vercel env add VITE_GOOGLE_API_KEY_1
vercel env add VITE_GOOGLE_API_KEY_2

# 4. Deploy
vercel --prod

# 5. Verifique em https://seu-projeto.vercel.app
```

### Deployment em Produção (AWS)

```bash
# 1. Via ElasticBeanstalk
eb init cabelleira-ia --platform node.js

# 2. Defina variáveis de ambiente
eb setenv VITE_GOOGLE_API_KEY=sua_chave

# 3. Deploy
eb deploy

# 4. Abra
eb open
```

### Deployment em Produção (GCP Cloud Run)

```bash
# 1. Crie projeto e configure gcloud
gcloud config set project seu-projeto-gcp
gcloud builds submit --tag gcr.io/seu-projeto/cabelleira-ia

# 2. Deploy
gcloud run deploy cabelleira-ia \
  --image gcr.io/seu-projeto/cabelleira-ia \
  --platform managed \
  --region us-central1 \
  --set-env-vars VITE_GOOGLE_API_KEY=sua_chave

# 3. Resultado
# ✅ Service URL: https://seu-service.run.app
```

---

## 📊 Monitoramento e Troubleshooting

### Health Check

```typescript
import { healthCheck } from '../../services/googleAIService';

// No componente principal (App.tsx ou DashboardPage)
useEffect(() => {
  const check = async () => {
    const isHealthy = await healthCheck();
    if (!isHealthy) {
      console.error('❌ API Google indisponível');
      // Mostrar fallback ao usuário
    }
  };
  check();
}, []);
```

### Erros Comuns

#### 1. "Nenhuma VITE_GOOGLE_API_KEY configurada"

```bash
# Solução:
# 1. Verifique .env ou .env.local
grep VITE_GOOGLE_API_KEY .env .env.local 2>/dev/null

# 2. Se em produção, verifique variáveis de ambiente
# Vercel: Configurações do projeto → Variáveis de ambiente
# Docker: docker run -e VITE_GOOGLE_API_KEY=...
# GCP: gcloud run services update --set-env-vars

# 3. Reinicie a aplicação
npm run dev
```

#### 2. "Erro 401: Invalid API Key"

```bash
# Solução:
# 1. Copie a chave corretamente (sem espaços)
# 2. Verifique se a chave não expirou
#    Console → Credenciais → API Keys → Verifique data
# 3. Regenere se necessário
# 4. Adicione restrições corretas:
#    ✅ HTTP referrer: seu-dominio.com
#    ✅ APIs habilitadas: Generative Language API
```

#### 3. "Erro 429: Rate Limit Exceeded"

```
A rotação automática já trata isso. Se persistir:

1. Aumente cotas no Google Cloud Console
2. Implemente queue/fila para requisições
3. Compre pacote de uso conforme necessário
```

#### 4. Imagens não são geradas (Imagen)

```
Verifique:
1. Vertex AI API está habilitada?
2. Seu projeto tem billing habilitado?
3. Modelo "imagen-3.0-generate-001" é acessível?

Solução rápida:
- Modele: "imagen-3.0-generate-001" → "imagen-4.0-generate-001"
- Ou use: "models/imagen-3.0-generate-001"
```

### Logs e Debugging

```typescript
// Habilite logs detalhados (desenvolvimento)
localStorage.setItem('debug', '*');

// No navegador, DevTools → Console
// Procure por:
// "✅ N chave(s) API Google carregada(s)"
// "🔄 Rotação de chave: X → Y"
// "⏳ Tentativa 1/4..."
// "❌ Falha permanente"
```

---

## 🎯 Otimizações para Larga Escala

### 1. Caching de Respostas

```typescript
// googleAIService.ts (adicione)

const CACHE_DURATION_MS = 1000 * 60 * 5; // 5 minutos
const cache = new Map<string, { result: any; timestamp: number }>();

const withCache = async <T>(
  key: string,
  fn: () => Promise<T>
): Promise<T> => {
  const cached = cache.get(key);
  const now = Date.now();

  if (cached && now - cached.timestamp < CACHE_DURATION_MS) {
    console.log(`📦 Cache hit: ${key}`);
    return cached.result;
  }

  const result = await fn();
  cache.set(key, { result, timestamp: now });
  return result;
};

// Uso:
export const getCachedChat = (message: string) =>
  withCache(`chat_${message}`, () => streamChatResponse(message));
```

### 2. Request Batching

```typescript
// Para múltiplas requisições, agrupe-as
const batchRequests = async (prompts: string[]): Promise<string[]> => {
  return Promise.allSettled(
    prompts.map(p => streamChatResponse(p))
  ).then(results =>
    results.map(r => r.status === 'fulfilled' ? r.value : '')
  );
};
```

### 3. Load Balancing entre Chaves

```typescript
// Distribuir carga automaticamente
const getNextKey = (): string => {
  const leastUsedIndex = Math.floor(Math.random() * apiKeys.length);
  return apiKeys[leastUsedIndex];
};
```

### 4. Rate Limit Protection

```typescript
// TokenBucket pattern para controlar fluxo
class TokenBucket {
  private tokens: number;
  private lastRefill: number = Date.now();

  constructor(private capacity: number, private refillRate: number) {
    this.tokens = capacity;
  }

  async acquire(tokens: number = 1): Promise<void> {
    const now = Date.now();
    const timePassed = (now - this.lastRefill) / 1000;
    this.tokens = Math.min(
      this.capacity,
      this.tokens + timePassed * this.refillRate
    );
    this.lastRefill = now;

    if (this.tokens < tokens) {
      const waitTime = (tokens - this.tokens) / this.refillRate;
      await new Promise(r => setTimeout(r, waitTime * 1000));
      return this.acquire(tokens);
    }

    this.tokens -= tokens;
  }
}

const bucket = new TokenBucket(10, 5); // 10 requests, 5/segundo

// Uso:
await bucket.acquire(1);
const result = await streamChatResponse(message);
```

### 5. Telemetria e Monitoring

```typescript
// Rastreie erros e performance
interface RequestMetrics {
  duration: number;
  status: 'success' | 'error' | 'rate_limit';
  keyIndex: number;
  model: string;
}

const metrics: RequestMetrics[] = [];

export const trackMetric = (metric: RequestMetrics) => {
  metrics.push(metric);
  
  // Envie para seu sistema de analytics
  // (Sentry, LogRocket, DataDog, etc.)
  if (window.analytics) {
    window.analytics.track('API Request', metric);
  }
};
```

### 6. CDN para Imagens Geradas

```typescript
// Armazene imagens geradas em cloud storage
// (Supabase Storage, S3, GCS)

export const uploadGeneratedImage = async (
  base64: string,
  filename: string
) => {
  const { data, error } = await supabase.storage
    .from('generated-images')
    .upload(`${Date.now()}_${filename}`, base64, {
      cacheControl: '31536000', // 1 ano
      upsert: false,
    });

  if (error) throw error;
  return data.path;
};
```

---

## 📋 Checklist de Produção

- [ ] API key revogada e nova criada com restrições
- [ ] `.env` não commitado (verificar .gitignore)
- [ ] Código atualizado para usar `googleAIService`
- [ ] Health checks implementados
- [ ] Logging e monitoramento configurados
- [ ] Rate limits entendidos (ver quotas do GCP)
- [ ] Backup de API keys configurado (múltiplas chaves)
- [ ] Testes end-to-end passando
- [ ] Docker image buildada e testada
- [ ] Deploy em staging realizado e validado
- [ ] Alertas de quota configurados
- [ ] Plano de fallback/rollback pronto
- [ ] Time notificado sobre migração

---

## 🔗 Links Úteis

- [Google Cloud Console](https://console.cloud.google.com)
- [Generative Language API Docs](https://ai.google.dev)
- [Imagen Docs](https://cloud.google.com/vertex-ai/docs/generative-ai/image/overview)
- [Gemini Docs](https://ai.google.dev/gemini-api/docs)
- [Google API Key Best Practices](https://cloud.google.com/docs/authentication/api-keys)
- [Rate Limits e Quotas](https://ai.google.dev/docs/quotas_limits)

---

## ✨ Suporte

Para dúvidas:
1. Verifique [ai.google.dev](https://ai.google.dev)
2. Abra issue no repositório
3. Consulte logs de erro no DevTools
4. Monitore em time (ou equivalente no seu sistema)

---

**Versão**: 1.0.0  
**Atualizado**: 2026-04-13
