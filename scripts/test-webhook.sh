#!/bin/bash

# ============================================================
# Script: Teste do Webhook do AbacatePay
# ============================================================
# Uso:
#   bash scripts/test-webhook.sh billing.paid
#   bash scripts/test-webhook.sh billing.cancelled
#   bash scripts/test-webhook.sh billing.expired
# ============================================================

set -e

# Cores para output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Configurações
WEBHOOK_URL="https://qxnkotcscilhnjdcqdbh.supabase.co/functions/v1/billing-webhook"

# Evento (padrão: billing.paid)
EVENT="${1:-billing.paid}"

echo -e "${BLUE}════════════════════════════════════════════════════════════${NC}"
echo -e "${BLUE}  🧪 Teste do Webhook - AbacatePay${NC}"
echo -e "${BLUE}════════════════════════════════════════════════════════════${NC}"
echo ""

# Validar variáveis de ambiente
if [ -z "$WEBHOOK_SECRET" ]; then
  echo -e "${RED}❌ Erro: WEBHOOK_SECRET não definido${NC}"
  echo ""
  echo "Defina com:"
  echo "  export WEBHOOK_SECRET='seu_secret_aqui'"
  exit 1
fi

if [ -z "$PLAN_PRO_ID" ]; then
  echo -e "${RED}❌ Erro: PLAN_PRO_ID não definido${NC}"
  echo ""
  echo "Defina com:"
  echo "  export PLAN_PRO_ID='seu_plan_id_aqui'"
  exit 1
fi

if [ -z "$USER_ID" ]; then
  echo -e "${RED}❌ Erro: USER_ID não definido${NC}"
  echo ""
  echo "Defina com:"
  echo "  export USER_ID='uuid_do_usuario'"
  exit 1
fi

echo -e "${GREEN}✓ Variáveis configuradas${NC}"
echo "  WEBHOOK_URL: $WEBHOOK_URL"
echo "  WEBHOOK_SECRET: ${WEBHOOK_SECRET:0:10}..."
echo "  PLAN_PRO_ID: $PLAN_PRO_ID"
echo "  USER_ID: $USER_ID"
echo "  EVENT: $EVENT"
echo ""

# Criar payload
TIMESTAMP=$(date +%s)
PAYMENT_ID="test_${EVENT}_${TIMESTAMP}"

PAYLOAD=$(cat <<EOF
{
  "event": "$EVENT",
  "id": "$PAYMENT_ID",
  "customerId": "cust_test",
  "planId": "$PLAN_PRO_ID",
  "metadata": {
    "userId": "$USER_ID"
  }
}
EOF
)

echo -e "${BLUE}📋 Payload:${NC}"
echo "$PAYLOAD" | jq '.' 2>/dev/null || echo "$PAYLOAD"
echo ""

# Gerar assinatura HMAC-SHA256
echo -e "${YELLOW}🔐 Gerando assinatura HMAC-SHA256...${NC}"
SIGNATURE=$(echo -n "$PAYLOAD" | openssl dgst -sha256 -hmac "$WEBHOOK_SECRET" | sed 's/^.* //' | sed 's/^/sha256=/')
echo "Assinatura: ${SIGNATURE:0:20}..."
echo ""

# Enviar para webhook
echo -e "${YELLOW}📤 Enviando para webhook...${NC}"
RESPONSE=$(curl -s -w "\n%{http_code}" -X POST \
  -H "Content-Type: application/json" \
  -H "x-abacatepay-signature: $SIGNATURE" \
  -d "$PAYLOAD" \
  "$WEBHOOK_URL")

# Separar resposta e status code
STATUS_CODE=$(echo "$RESPONSE" | tail -n 1)
BODY=$(echo "$RESPONSE" | head -n -1)

echo ""
echo -e "${BLUE}════════════════════════════════════════════════════════════${NC}"
echo -e "${BLUE}  📊 Resposta${NC}"
echo -e "${BLUE}════════════════════════════════════════════════════════════${NC}"
echo "Status HTTP: $STATUS_CODE"
echo ""

# Interpretar resposta
if [ "$STATUS_CODE" == "200" ]; then
  echo -e "${GREEN}✅ Webhook processado com sucesso!${NC}"
  echo "Resposta:"
  echo "$BODY" | jq '.' 2>/dev/null || echo "$BODY"
  echo ""

  # Informar próximos passos
  echo -e "${BLUE}📝 Próximas etapas:${NC}"
  echo "1. Aguarde 2 segundos"
  echo "2. Verifique logs no Supabase Dashboard:"
  echo "   → Functions → billing-webhook → Logs"
  echo ""
  echo "3. Verifique banco de dados com:"
  echo "   SELECT * FROM user_plans WHERE user_id = '$USER_ID' ORDER BY updated_at DESC LIMIT 1;"
  echo ""

  case "$EVENT" in
    billing.paid)
      echo -e "${YELLOW}Para billing.paid, esperado no banco:${NC}"
      echo "  - plan: 'pro'"
      echo "  - status: 'active'"
      echo "  - abacatepay_payment_id: preenchido"
      ;;
    billing.cancelled)
      echo -e "${YELLOW}Para billing.cancelled, esperado no banco:${NC}"
      echo "  - plan: 'free'"
      echo "  - status: 'cancelled'"
      ;;
    billing.expired)
      echo -e "${YELLOW}Para billing.expired, esperado no banco:${NC}"
      echo "  - plan: 'free'"
      echo "  - status: 'expired'"
      ;;
  esac

  exit 0

elif [ "$STATUS_CODE" == "401" ]; then
  echo -e "${RED}❌ Erro 401 Unauthorized${NC}"
  echo "Causa: Assinatura HMAC inválida"
  echo "Verifique:"
  echo "  1. WEBHOOK_SECRET está correto?"
  echo "  2. Payload não foi modificado?"
  echo ""
  echo "Resposta:"
  echo "$BODY" | jq '.' 2>/dev/null || echo "$BODY"
  exit 1

elif [ "$STATUS_CODE" == "400" ]; then
  echo -e "${RED}❌ Erro 400 Bad Request${NC}"
  echo "Causa: Payload inválido"
  echo "Verifique:"
  echo "  1. metadata.userId está definido?"
  echo "  2. USER_ID é um UUID válido?"
  echo ""
  echo "Resposta:"
  echo "$BODY" | jq '.' 2>/dev/null || echo "$BODY"
  exit 1

elif [ "$STATUS_CODE" == "500" ]; then
  echo -e "${RED}❌ Erro 500 Internal Server Error${NC}"
  echo "Causa: Erro no servidor (banco de dados?)"
  echo ""
  echo "Verifique:"
  echo "  1. Tabela user_plans existe?"
  echo "  2. RLS policies permitem service_role write?"
  echo "  3. Logs no Supabase Dashboard"
  echo ""
  echo "Resposta:"
  echo "$BODY" | jq '.' 2>/dev/null || echo "$BODY"
  exit 1

else
  echo -e "${RED}❌ Erro desconhecido (Status: $STATUS_CODE)${NC}"
  echo "Resposta:"
  echo "$BODY"
  exit 1
fi
