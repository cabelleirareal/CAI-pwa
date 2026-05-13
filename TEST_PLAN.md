# 🧪 Plano de Testes - Validação de Planos & Webhook

## 📋 Sumário Executivo

Este documento descreve como fazer **2 testes principais** para validar que os preços e o webhook do AbacatePay estão funcionando corretamente.

---

## ✅ TESTE 1: Validação Visual (Landing Page & Planos)

### ⏱️ Tempo estimado: 5 minutos

### 🎯 Objetivo
Verificar visualmente que os preços (R$0, R$49, R$149) e features estão corretos na UI

### 📝 Passos

1. Abra: https://cabelleiraia.cloud
2. Faça login com: `admin@cabelleira.test` / `[senha]`
3. Acesse: https://cabelleiraia.cloud/plans
4. Verifique se cada plano exibe os valores corretos:

| Plano | Preço | Features Principais |
|-------|-------|-------------------|
| FREE | R$ 0 | 5 diagnósticos, 10 gerações, Chat IA ilimitado, 30 dias |
| PRO | R$ 49 | 100 diagnósticos, 100 gerações, **3 clientes**, 6 meses, PDF |
| ENTERPRISE | R$ 149 | Tudo ilimitado, PDF+CSV, Suporte prioritário |

### ✔️ Checklist

- [ ] Landing page carrega
- [ ] Consegui fazer login
- [ ] Página /plans mostra 3 cards
- [ ] Preços estão corretos (0, 49, 149)
- [ ] PRO tem badge "Mais Popular"
- [ ] PRO tem "3 clientes" (não 30)
- [ ] Chat IA mostra "ilimitado" em TODOS os planos (não "limitado")

### ✅ Teste Passou Se: Todos os itens acima estão ✓

---

## ✅ TESTE 2: Teste do Webhook (Simulação de Pagamento)

### ⏱️ Tempo estimado: 10 minutos

### 🎯 Objetivo
Simular um pagamento no webhook e verificar se o banco é atualizado corretamente

### 📋 Pré-requisitos

Você precisa ter:

1. **USER_ID** do usuário admin@cabelleira.test
   ```sql
   -- Execute no Supabase SQL Editor:
   SELECT id FROM auth.users WHERE email = 'admin@cabelleira.test';
   ```

2. **Secrets do AbacatePay** (configurados no Supabase):
   - `ABACATEPAY_WEBHOOK_SECRET`
   - `ABACATEPAY_PLAN_PRO_ID`
   - `ABACATEPAY_PLAN_ENT_ID`
   
   Para encontrar, vá ao Supabase Dashboard:
   - Settings → Edge Functions → Secrets

### 🚀 Executar Teste

```bash
# Defina as variáveis de ambiente
export WEBHOOK_SECRET="seu_ABACATEPAY_WEBHOOK_SECRET"
export PLAN_PRO_ID="seu_ABACATEPAY_PLAN_PRO_ID"
export USER_ID="uuid_obtido_acima"

# Execute o script
bash scripts/test-webhook.sh billing.paid
```

### 📊 Interpretando Resultado

**✅ Sucesso (Status 200):**
```json
{"ok":true}
```

**❌ Erro 401 - Assinatura inválida:**
- Verifique: `WEBHOOK_SECRET` está correto?

**❌ Erro 400 - Payload inválido:**
- Verifique: `USER_ID` é um UUID válido?

**❌ Erro 500 - Erro no servidor:**
- Verifique: Logs do Supabase (Functions → billing-webhook → Logs)

### 📌 Validar Banco de Dados

Após o teste, execute no **Supabase SQL Editor**:

```sql
SELECT * FROM user_plans 
WHERE user_id = 'seu_USER_ID_aqui'
ORDER BY updated_at DESC 
LIMIT 1;
```

**Esperado para `billing.paid`:**
```
plan: 'pro'
status: 'active'
abacatepay_payment_id: preenchido
updated_at: agora
```

### ✔️ Teste os 3 Eventos

```bash
# Evento 1: Pagamento confirmado
bash scripts/test-webhook.sh billing.paid
# Esperado: plan='pro', status='active'

# Evento 2: Assinatura cancelada
bash scripts/test-webhook.sh billing.cancelled
# Esperado: plan='free', status='cancelled'

# Evento 3: Assinatura expirada
bash scripts/test-webhook.sh billing.expired
# Esperado: plan='free', status='expired'
```

### ✅ Teste Passou Se:
- ✓ Todos os 3 eventos retornam Status 200
- ✓ Banco atualiza corretamente em cada evento
- ✓ Logs aparecem no Supabase Dashboard

---

## 📚 Documentação Completa

Para instruções detalhadas, consulte:
- **`VALIDATION_GUIDE.md`** - Guia completo com troubleshooting

---

## 🎯 Checklist Final

- [ ] **TESTE 1 (Visual)** - Todos os preços e features corretos ✅
- [ ] **TESTE 2 (Webhook)** - billing.paid funciona ✅
- [ ] **TESTE 2 (Webhook)** - billing.cancelled funciona ✅
- [ ] **TESTE 2 (Webhook)** - billing.expired funciona ✅
- [ ] **BANCO** - Dados atualizados corretamente ✅

## ✅ Se tudo passou: Pronto para merge na main! 🚀

---

## 🔗 Recursos

| Recurso | Link |
|---------|------|
| Script de Teste | `scripts/test-webhook.sh` |
| Guia Detalhado | `VALIDATION_GUIDE.md` |
| Dashboard Supabase | https://app.supabase.com |
| Frontend | https://cabelleiraia.cloud |

---

## 📞 Problemas?

Consulte a seção **Troubleshooting** em `VALIDATION_GUIDE.md` para soluções comuns.

---

**Última atualização:** 2026-04-01  
**Status:** Testes prontos para execução
