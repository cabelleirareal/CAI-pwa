# 🚀 Configuração no Easy Panel

## Passo 1: Configurar Conexão GitHub

No formulário do Easy Panel (`http://72.61.131.160:3000/projects/cai/app/cai/init/source`):

| Campo | Valor |
|-------|-------|
| **Fonte** | `Github` |
| **Proprietário** | `cabelleirareal` |
| **Repositório** | `CAI-supabase-24` |
| **Ramo** | `main` |
| **Caminho de Build** | `/` (raiz do repositório) |

👉 **Clique em "Salvar"**

---

## Passo 2: Configurar Variáveis de Ambiente

Depois de salvar, o Easy Panel pedirá as variáveis. Adicione todas estas:

### Supabase
```
VITE_SUPABASE_URL=https://qxnkotcscilhnjdcqdbh.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InF4bmtvdGNzY2lsaG5qZGNxZGJoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzQzNzAxMDQsImV4cCI6MjA4OTk0NjEwNH0.UQ8-Sv5YTNOK8-cj1kkAh3hxLyh5nr6XC79SyVdl5p0
```

### Google AI
```
VITE_GEMINI_API_KEY=your_gemini_api_key_here
VITE_GOOGLE_API_KEY=your_google_api_key_here
```

### AbacatePay (Pagamentos)
```
VITE_ABACATEPAY_API_KEY=abc_dev_pRgsHFN3ZWFRQyQwDJqDWYyJ
VITE_ABACATEPAY_PLAN_PRO_ID=prod_GESbBu1s0sKbmBarCZB5G0fA
VITE_ABACATEPAY_PLAN_ENT_ID=prod_YnbK1sRQEG54zkcj42zAcJBQ
```

👉 **Salve as variáveis**

---

## Passo 3: Configurar Build e Start

O Easy Panel deve detectar automaticamente:
- **Build Command:** `npm install && npm run build`
- **Start Command:** `npm start`
- **Port:** `3000`

Se não detectar, configure manualmente:

1. Procure por "Build Settings" ou "Advanced Settings"
2. Defina os comandos acima
3. Salve

---

## Passo 4: Deploy

1. Clique em **"Deploy"** ou **"Build & Deploy"**
2. Aguarde o build completar (2-3 minutos)
3. Verifique os logs para erros

### Logs Esperados:
```
✓ npm install completed
✓ npm run build completed  
✓ npm start running on port 3000
```

---

## ✅ Verificação Final

Depois que o deploy estiver completo:

1. Acesse seu domínio: `http://seu-dominio.com` ou `http://72.61.131.160:3000`
2. Você deve ver a **Landing Page** do Cabelleira.IA
3. Teste:
   - Clique em **"Login"** → página de login funciona
   - Clique em **"Signup"** → página de cadastro funciona

---

## 🆘 Se Deu Erro `exit code: 127`

**Causa:** O `npm` não foi encontrado

**Solução:**
1. Verifique se o **Caminho de Build** está `/` (raiz)
2. Verifique se o **Ramo** existe (`main` ou `claude/setup-easy-panel-repo-WAwcR`)
3. Tente novamente com **"Rebuild"** ou **"Deploy"**

Se ainda não funcionar, entre em contato com suporte do Easy Panel.

---

## 📋 Troubleshooting

| Erro | Solução |
|------|---------|
| `npm not found` | Verifique Caminho de Build = `/` |
| `package.json not found` | Verifique Ramo está correto |
| `Porta 3000 em uso` | Mude para outra porta nas variáveis |
| `Auth verification failed` | Verifique VITE_SUPABASE_ANON_KEY |

---

**Próximo:** Uma vez em produção, você pode configurar:
- SSL/HTTPS para seu domínio
- Backend agents em container separado
- Monitoramento e logs centralizados
