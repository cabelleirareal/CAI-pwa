# 🚀 COMECE AQUI - Guia Simples

Teste o sistema multiagente no navegador em **3 comandos**.

---

## ⚡ Forma Mais Rápida (Recomendado)

### 1. Editar arquivo de configuração

Abra `agents/.env.example` e copie para `agents/.env`:

```bash
cp agents/.env.example agents/.env
```

Depois edite `agents/.env` e preencha com suas chaves:

```
SUPABASE_URL=https://xxxxx.supabase.co
SUPABASE_SERVICE_ROLE_KEY=eyJhbGc...     ← Copiar de Dashboard → Settings → API
VITE_GEMINI_API_KEY=AIzaSyD...           ← Sua chave Google
VITE_OPENAI_API_KEY=sk-...               ← Sua chave OpenAI
```

> **Onde encontrar:**
> - SUPABASE_URL: Dashboard → Settings → API (Project URL)
> - Service Role Key: Dashboard → Settings → API (Service Role Key)
> - Gemini Key: Google Cloud Console
> - OpenAI Key: OpenAI Platform

### 2. Rodar script único

```bash
bash start-dev.sh
```

Pronto! O script vai:
- ✅ Aplicar migrations
- ✅ Deploy edge function
- ✅ Instalar dependências
- ✅ Iniciar agentes em background
- ✅ Iniciar frontend

### 3. Abrir navegador

Quando terminar, ele exibe:

```
📖 Abra no navegador:
   http://localhost:3000

🧪 Página de testes:
   http://localhost:3000/test-multiagent
```

---

## 🌐 No Navegador

1. **Faça login** em http://localhost:3000
2. **Vá para** http://localhost:3000/test-multiagent
3. **Clique em "Selecionar foto"** e escolha uma imagem
4. **Clique em "Enviar para Diagnóstico"**
5. **Aguarde** o resultado aparecer (2-5 segundos)

Pronto! 🎉

---

## 🐛 Se der erro

### Erro: "Supabase CLI não encontrado"

```bash
npm install -g @supabase/cli
```

### Erro: "SUPABASE_SERVICE_ROLE_KEY missing"

Edite `agents/.env` e preencha corretamente:

```bash
nano agents/.env
# ou
code agents/.env
```

### Erro: "Agentes não estão rodando"

Veja logs:

```bash
tail -f /tmp/agents.log
```

### Erro: "Ainda não tenho as chaves de API"

1. **Criar conta Supabase** (grátis): https://supabase.com
2. **Criar projeto** e copiar URL + Service Role Key
3. **Ativar Gemini API** em Google Cloud Console (grátis)
4. **Criar OpenAI API key** em https://platform.openai.com

---

## 📁 O que vai rodar

```
Terminal 1 (Agentes)
  → npm run dev
  → Logs em /tmp/agents.log

Terminal 2 (Frontend)
  → npm run dev
  → Acesso em http://localhost:3000
```

---

## ✅ Teste Rápido de Funcionamento

Se tudo estiver certo, no navegador você vai ver:

```
🧪 Teste do Sistema Multiagente

┌─────────────────────────────────┐
│ 📸 Selecione uma foto de cabelo │
└─────────────────────────────────┘

[📤 Enviar para Diagnóstico]
```

---

## 🎯 Próximos Passos

✅ **Se funcionar:**
1. Teste upload 2-3 vezes
2. Veja resultado aparecer
3. Pronto para criar PR!

❌ **Se não funcionar:**
1. Verifique `agents/.env` está preenchido
2. Veja logs: `tail -f /tmp/agents.log`
3. Leia seção "Se der erro" acima

---

## 📞 Precisa de ajuda?

Veja arquivos de documentação completa:
- `LOCAL_TEST_BROWSER.md` - Guia detalhado
- `TESTING_GUIDE.md` - Testes passo-a-passo
- `agents/README.md` - Agentes explicados

---

**Pronto? Execute:**

```bash
bash start-dev.sh
```

Depois abra http://localhost:3000/test-multiagent 🌐

