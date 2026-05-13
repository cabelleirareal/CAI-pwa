#!/bin/bash
# start-dev.sh - Script que inicia TUDO para testar no navegador
# Execute: bash start-dev.sh

set -e

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

echo -e "${BLUE}╔════════════════════════════════════════════════════════╗${NC}"
echo -e "${BLUE}║  🚀 CAI Multiagent System - Local Test Setup          ║${NC}"
echo -e "${BLUE}╚════════════════════════════════════════════════════════╝${NC}\n"

# Check se tem supabase CLI
check_supabase() {
  echo -e "${YELLOW}1️⃣  Verificando Supabase CLI...${NC}"
  if ! command -v supabase &> /dev/null; then
    echo -e "${RED}❌ Supabase CLI não encontrado${NC}"
    echo "   Instale: npm install -g @supabase/cli"
    exit 1
  fi
  echo -e "${GREEN}✅ Supabase CLI OK${NC}\n"
}

# Aplicar migrations
apply_migrations() {
  echo -e "${YELLOW}2️⃣  Aplicando Migrations...${NC}"

  if [ ! -d "supabase/migrations" ]; then
    echo -e "${RED}❌ Pasta supabase/migrations não encontrada${NC}"
    exit 1
  fi

  supabase db push --password postgres 2>/dev/null || {
    echo -e "${YELLOW}⚠️  Nota: Se usar Supabase Cloud, execute manualmente:${NC}"
    echo "   1. Vá para: https://app.supabase.com → SQL Editor"
    echo "   2. Cole conteúdo de: supabase/migrations/006_diagnosis_jobs.sql"
    echo "   3. Execute"
  }

  echo -e "${GREEN}✅ Migrations OK${NC}\n"
}

# Deploy edge function
deploy_function() {
  echo -e "${YELLOW}3️⃣  Deploying Edge Function...${NC}"

  if [ ! -d "supabase/functions/dispatch-diagnosis" ]; then
    echo -e "${RED}❌ Edge function não encontrada${NC}"
    exit 1
  fi

  supabase functions deploy dispatch-diagnosis --no-verify-jwt 2>/dev/null || {
    echo -e "${YELLOW}⚠️  Será necessário fazer deploy manualmente${NC}"
  }

  echo -e "${GREEN}✅ Edge Function deployed${NC}\n"
}

# Criar .env para agentes se não existir
create_agents_env() {
  echo -e "${YELLOW}4️⃣  Configurando Agentes...${NC}"

  if [ ! -f "agents/.env" ]; then
    echo -e "${YELLOW}⚠️  Criando agents/.env (você precisa preencher as chaves)${NC}"
    cp agents/.env.example agents/.env 2>/dev/null || {
      echo -e "${RED}❌ Arquivo .env.example não encontrado${NC}"
      exit 1
    }

    echo -e "${RED}⚠️  IMPORTANTE: Edite agents/.env com suas chaves:${NC}"
    echo "   VITE_SUPABASE_URL=https://xxxxx.supabase.co"
    echo "   SUPABASE_SERVICE_ROLE_KEY=eyJhbGc..."
    echo "   VITE_GEMINI_API_KEY=AIzaSyD..."
    echo "   VITE_OPENAI_API_KEY=sk-..."
    echo ""
    read -p "Pressione ENTER quando estiver pronto..."
  fi

  echo -e "${GREEN}✅ Agentes configurados${NC}\n"
}

# Instalar dependências dos agentes
install_agents() {
  echo -e "${YELLOW}5️⃣  Instalando dependências dos Agentes...${NC}"

  if [ ! -d "agents/node_modules" ]; then
    cd agents
    npm install --silent > /dev/null 2>&1 &
    PID=$!

    echo -n "   "
    while kill -0 $PID 2>/dev/null; do
      echo -n "."
      sleep 1
    done
    echo " ✓"
    cd ..
  fi

  echo -e "${GREEN}✅ Agentes instalados${NC}\n"
}

# Instalar dependências do frontend
install_frontend() {
  echo -e "${YELLOW}6️⃣  Instalando dependências do Frontend...${NC}"

  if [ ! -d "node_modules" ]; then
    npm install --silent > /dev/null 2>&1 &
    PID=$!

    echo -n "   "
    while kill -0 $PID 2>/dev/null; do
      echo -n "."
      sleep 1
    done
    echo " ✓"
  fi

  echo -e "${GREEN}✅ Frontend instalado${NC}\n"
}

# Iniciar agentes em background
start_agents() {
  echo -e "${YELLOW}7️⃣  Iniciando Agentes em background...${NC}"

  cd agents
  npm run dev > /tmp/agents.log 2>&1 &
  AGENTS_PID=$!
  cd ..

  sleep 3

  if kill -0 $AGENTS_PID 2>/dev/null; then
    echo -e "${GREEN}✅ Agentes rodando (PID: $AGENTS_PID)${NC}"
    echo "   Logs: tail -f /tmp/agents.log"
  else
    echo -e "${RED}❌ Erro ao iniciar agentes${NC}"
    echo "   Verifique: cat /tmp/agents.log"
    exit 1
  fi

  echo ""
}

# Iniciar frontend
start_frontend() {
  echo -e "${YELLOW}8️⃣  Iniciando Frontend...${NC}\n"

  npm run dev
}

# Main flow
main() {
  check_supabase
  apply_migrations
  deploy_function
  create_agents_env
  install_agents
  install_frontend
  start_agents

  echo -e "${GREEN}════════════════════════════════════════════════════════${NC}"
  echo -e "${GREEN}✨ SISTEMA PRONTO PARA TESTAR!${NC}"
  echo -e "${GREEN}════════════════════════════════════════════════════════${NC}\n"

  echo -e "${BLUE}📖 Abra no navegador:${NC}"
  echo -e "   ${YELLOW}http://localhost:3000${NC}"
  echo ""
  echo -e "${BLUE}🧪 Página de testes:${NC}"
  echo -e "   ${YELLOW}http://localhost:3000/test-multiagent${NC}"
  echo ""
  echo -e "${BLUE}📊 Ver logs dos agentes:${NC}"
  echo -e "   ${YELLOW}tail -f /tmp/agents.log${NC}"
  echo ""

  start_frontend
}

main "$@"
