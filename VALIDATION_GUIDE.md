# 🧪 Guia de Validação: Planos de Assinatura & Webhook

Este guia descreve como validar que os preços e webhook do AbacatePay estão funcionando corretamente após as atualizações.

---

## ✅ TESTE 1: Validação Visual (Landing Page & Planos)

### 1.1 Acessar Landing Page Pública

1. Abra: **https://cabelleiraia.cloud**
2. Verifique que a página carrega sem erros
3. Procure por um botão/link para "Planos", "Assinar" ou "Preços"
4. **✓ Esperado:** Página carrega com conteúdo visível

### 1.2 Navegar para Página de Planos (Sem Login)

**Se houver link público para /plans:**
1. Clique no link de planos
2. Você deve ver 3 cards: FREE, PRO, ENTERPRISE
3. **✓ Esperado:** Página de planos carrega

**Se não houver link público:**
1. Acesse diretamente: **https://cabelleiraia.cloud/plans**
2. Você será redirecionado para login
3. Continue para próxima seção

### 1.3 Fazer Login com Usuário de Teste

1. Acesse: **https://cabelleiraia.cloud/login**
2. Email: `admin@cabelleira.test`
3. Senha: *(solicite ao administrador)*
4. Clique em "Entrar"
5. **✓ Esperado:** Login bem-sucedido, redirecionado para /dashboard

### 1.4 Acessar Página de Planos (Autenticado)

1. Acesse: **https://cabelleiraia.cloud/plans** (ou clique no botão de planos)
2. Você deve ver 3 cards de planos

### 1.5 Validar Valores dos Planos

Verifique que cada card exibe **exatamente** esses valores:

#### 📌 PLANO FREE (Card 1)
```
Preço: R$ 0/mês
Features:
  ✓ 5 diagnósticos por mês
  ✓ 10 gerações de conteúdo
  ✓ Chat com IA ilimitado
  ✓ Histórico por 30 dias
Botão: "Usar Grátis"
```

#### 📌 PLANO PRO (Card 2 - Deve ter badge "Mais Popular")
```
Preço: R$ 49/mês
Features:
  ✓ 100 diagnósticos por mês
  ✓ 100 gerações de conteúdo
  ✓ Chat com IA ilimitado
  ✓ 3 clientes no CRM
  ✓ Histórico por 6 meses
  ✓ Export PDF
Botão: "Assinar via PIX"
Badge: "Mais Popular"
```

#### 📌 PLANO ENTERPRISE (Card 3)
```
Preço: R$ 149/mês
Features:
  ✓ Diagnósticos ilimitados
  ✓ Conteúdo ilimitado
  ✓ Chat IA com prioridade
  ✓ Clientes ilimitados no CRM
  ✓ Histórico ilimitado
  ✓ Export PDF + CSV
  ✓ Suporte prioritário
Botão: "Assinar via PIX"
```

### ✔️ Checklist Visual

- [ ] Landing page carrega (https://cabelleiraia.cloud)
- [ ] Consegui fazer login com admin@cabelleira.test
- [ ] Página /plans carrega com 3 cards
- [ ] FREE mostra R$ 0 e 5 diagnósticos/mês
- [ ] PRO mostra R$ 49 e tem badge "Mais Popular"
- [ ] PRO tem "3 clientes no CRM"
- [ ] ENTERPRISE mostra R$ 149 e "ilimitados"
- [ ] Todos os 3 planos têm "Chat com IA ilimitado"
- [ ] Chat IA não mostra "limitado" em nenhum plano

**Se todos os itens acima estão ✓, a validação visual PASSOU! ✅**

---

## ✅ TESTE 2: Teste do Webhook (Pagamento Simulado)

### 2.1 Pré-requisitos

Para testar o webhook, você precisa de:

1. **USER_ID** do usuário admin@cabelleira.test
   - Você pode obter via Supabase Dashboard → Auth Users
   - Ou via SQL: `SELECT id FROM auth.users WHERE email = 'admin@cabelleira.test';`

2. **Secrets do AbacatePay** (setados no Supabase):
   ```
   ABACATEPAY_API_KEY
   ABACATEPAY_WEBHOOK_SECRET
   ABACATEPAY_PLAN_PRO_ID
   ABACATEPAY_PLAN_ENT_ID
   ```

3. **Ferramentas instaladas:**
   - `curl` (terminal)
   - `openssl` (para gerar HMAC)
   - `jq` (opcional, para formatar JSON)

### 2.2 Rodar Script de Teste

Use o script fornecido: **`scripts/test-webhook.sh`**

#### Opção A: Automático (com variáveis de ambiente)

```bash
export WEBHOOK_SECRET="seu_ABACATEPAY_WEBHOOK_SECRET"
export PLAN_PRO_ID="seu_ABACATEPAY_PLAN_PRO_ID"
export USER_ID="550e8400-e29b-41d4-a716-446655440000"

bash scripts/test-webhook.sh billing.paid
```

#### Opção B: Manual com curl

```bash
# 1. Definir variáveis
WEBHOOK_SECRET="seu_secret_aqui"
PLAN_PRO_ID="seu_plan_id_aqui"
USER_ID="uuid_do_usuario"

# 2. Criar payload
PAYLOAD=$(cat <<EOF
{
  "event": "billing.paid",
  "id": "test_payment_$(date +%s)",
  "customerId": "cust_test",
  "planId": "$PLAN_PRO_ID",
  "metadata": {
    "userId": "$USER_ID"
  }
}
EOF
)

# 3. Gerar assinatura HMAC-SHA256
SIGNATURE=$(echo -n "$PAYLOAD" | openssl dgst -sha256 -hmac "$WEBHOOK_SECRET" | sed 's/^.* //' | sed 's/^/sha256=/')

# 4. Enviar webhook
curl -X POST \
  -H "Content-Type: application/json" \
  -H "x-abacatepay-signature: $SIGNATURE" \
  -d "$PAYLOAD" \
  https://qxnkotcscilhnjdcqdbh.supabase.co/functions/v1/billing-webhook

echo ""
echo "✓ Webhook enviado!"
```

### 2.3 Validar Resposta do Webhook

**Esperado:**
- Status HTTP: **200 OK**
- Resposta: `{"ok":true}`

**Se receber:**
- `401 Unauthorized` → Assinatura HMAC inválida
- `400 Bad Request` → Falta userId no payload
- `500 Server Error` → Erro no banco de dados

### 2.4 Verificar se Banco de Dados foi Atualizado

#### Via Supabase Dashboard

1. Acesse: **https://app.supabase.com**
2. Projeto: **qxnkotcscilhnjdcqdbh**
3. Navegue para: **SQL Editor**
4. Execute:
   ```sql
   SELECT * FROM user_plans 
   WHERE user_id = 'seu_USER_ID_aqui'
   ORDER BY updated_at DESC 
   LIMIT 1;
   ```

**Esperado para `billing.paid`:**
- `plan`: `'pro'`
- `status`: `'active'`
- `abacatepay_payment_id`: preenchido com o ID do payment
- `activated_at`: timestamp recente

#### Via Logs do Supabase

1. Acesse: **https://app.supabase.com**
2. Projeto: **qxnkotcscilhnjdcqdbh**
3. Functions → **billing-webhook**
4. Aba: **Logs**
5. Procure por: `Plano pro ativado para userId=...`

**Esperado:** Log mostrando que plano foi ativado

### 2.5 Testar Outros Eventos

#### Teste: billing.cancelled

```bash
PAYLOAD=$(cat <<EOF
{
  "event": "billing.cancelled",
  "id": "test_cancelled_$(date +%s)",
  "customerId": "cust_test",
  "planId": "$PLAN_PRO_ID",
  "metadata": {
    "userId": "$USER_ID"
  }
}
EOF
)

SIGNATURE=$(echo -n "$PAYLOAD" | openssl dgst -sha256 -hmac "$WEBHOOK_SECRET" | sed 's/^.* //' | sed 's/^/sha256=/')

curl -X POST \
  -H "Content-Type: application/json" \
  -H "x-abacatepay-signature: $SIGNATURE" \
  -d "$PAYLOAD" \
  https://qxnkotcscilhnjdcqdbh.supabase.co/functions/v1/billing-webhook
```

**Esperado no banco:**
- `plan`: `'free'` (downgrade)
- `status`: `'cancelled'`

#### Teste: billing.expired

Mesmo que acima, mas com `"event": "billing.expired"`

**Esperado no banco:**
- `plan`: `'free'`
- `status`: `'expired'`

### ✔️ Checklist Webhook

- [ ] Obtive USER_ID do usuário admin@cabelleira.test
- [ ] Tenho os secrets do AbacatePay (WEBHOOK_SECRET, PLAN_PRO_ID, PLAN_ENT_ID)
- [ ] Webhook billing.paid retorna 200 OK
- [ ] Banco foi atualizado com plan='pro', status='active'
- [ ] Logs do Supabase mostram sucesso
- [ ] Webhook billing.cancelled retorna 200 OK
- [ ] Banco mostra plan='free' após cancelled
- [ ] Webhook billing.expired retorna 200 OK
- [ ] Banco mostra plan='free' após expired

**Se todos os itens acima estão ✓, o webhook PASSOU! ✅**

---

## ✅ TESTE 3: Validação de Limites no Banco

### 3.1 Verificar Função get_plan_limits()

No Supabase SQL Editor, execute:

```sql
-- Para usuário com plano PRO
SELECT public.get_plan_limits('USER_ID_AQUI')::jsonb;
```

**Esperado para PRO:**
```json
{
  "plan": "pro",
  "diagnoses_per_month": 100,
  "content_per_month": 100,
  "clients": 3,
  "history_days": 180
}
```

**Esperado para ENTERPRISE:**
```json
{
  "plan": "enterprise",
  "diagnoses_per_month": -1,
  "content_per_month": -1,
  "clients": -1,
  "history_days": -1
}
```

**Esperado para FREE:**
```json
{
  "plan": "free",
  "diagnoses_per_month": 5,
  "content_per_month": 10,
  "clients": 3,
  "history_days": 30
}
```

### 3.2 Testar Limite de 5 Diagnósticos para FREE

1. Crie um novo usuário de teste (ou use um sem plano ativo)
2. Tente criar 5 diagnósticos → deve funcionar
3. Tente criar o 6º diagnóstico → deve falhar com erro `FREE_LIMIT_REACHED`

**Verificar no banco:**
```sql
SELECT COUNT(*) as diagnosis_count
FROM diagnoses
WHERE user_id = 'USER_ID_AQUI'
AND created_at >= DATE_TRUNC('month', CURRENT_TIMESTAMP);
```

**Esperado:** 5 linhas

---

## 📋 Resumo dos Testes

| Teste | Status | Observações |
|-------|--------|------------|
| Landing page carrega | ✅/❌ | |
| Página de planos exibe 3 cards | ✅/❌ | |
| Preços corretos (0, 49, 149) | ✅/❌ | |
| Features corretas em cada plano | ✅/❌ | |
| Chat IA "ilimitado" em todos | ✅/❌ | |
| Webhook billing.paid funciona | ✅/❌ | Requer secrets |
| Banco atualizado após pagamento | ✅/❌ | |
| Função get_plan_limits() correta | ✅/❌ | |
| Limite de 5 diagnósticos/mês FREE | ✅/❌ | |

---

## 🆘 Troubleshooting

### Preços aparecem errados
- Verifique: `src/services/abacatepayService.ts` (PLANS array)
- Confirm build/deploy recente

### Webhook retorna 401 Unauthorized
- Verifique: `ABACATEPAY_WEBHOOK_SECRET` está correto
- Confirme: assinatura HMAC está sendo gerada corretamente
- Cheque: `x-abacatepay-signature` header está sendo enviado

### Webhook retorna 400 Bad Request
- Verifique: `metadata.userId` está no payload
- Confirm: USER_ID é um UUID válido

### Banco não atualiza
- Verifique: `user_plans` tabela existe
- Confirm: RLS policies permitem service_role write
- Check: função foi deployada com `supabase functions deploy billing-webhook`

### Nenhum log aparece
- Verifique: webhook foi deployada
- Confirm: função está em "Functions" → "billing-webhook" no dashboard
- Check: erros na aba "Logs"

---

## 📞 Próximos Passos

1. **Complete todos os testes acima**
2. **Compile checklist com resultados**
3. **Se tudo passar:** Pronto para merge na main
4. **Se houver falhas:** Abra issue com detalhes do erro

---

**Data de validação:** 2026-04-01  
**Versão:** 1.0  
**Últimas atualizações:** Planos FREE 5→5, PRO 30→3 clientes, Chat IA ilimitado
