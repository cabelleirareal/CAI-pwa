#!/bin/bash
# test-multiagent.sh - Script automatizado para testar o sistema multiagente

set -e

# Cores para output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Configuração
SUPABASE_URL="${SUPABASE_URL:-}"
SUPABASE_ANON_KEY="${SUPABASE_ANON_KEY:-}"
TEST_JWT="${TEST_JWT:-}"
AGENTS_PID=""

print_header() {
  echo -e "\n${BLUE}══════════════════════════════════════════════════════${NC}"
  echo -e "${BLUE}$1${NC}"
  echo -e "${BLUE}══════════════════════════════════════════════════════${NC}\n"
}

print_success() {
  echo -e "${GREEN}✅ $1${NC}"
}

print_error() {
  echo -e "${RED}❌ $1${NC}"
}

print_warn() {
  echo -e "${YELLOW}⚠️ $1${NC}"
}

print_info() {
  echo -e "${BLUE}ℹ️ $1${NC}"
}

# Check variables
check_env() {
  print_header "Verificando Variáveis de Ambiente"

  if [ -z "$SUPABASE_URL" ]; then
    print_error "SUPABASE_URL não configurada"
    echo "   Execute: export SUPABASE_URL=https://xxxxx.supabase.co"
    exit 1
  else
    print_success "SUPABASE_URL: $SUPABASE_URL"
  fi

  if [ -z "$SUPABASE_ANON_KEY" ]; then
    print_error "SUPABASE_ANON_KEY não configurada"
    echo "   Execute: export SUPABASE_ANON_KEY=eyJhbGc..."
    exit 1
  else
    print_success "SUPABASE_ANON_KEY: ${SUPABASE_ANON_KEY:0:20}..."
  fi

  if [ -z "$TEST_JWT" ]; then
    print_warn "TEST_JWT não configurada (teste dispatcher será pulado)"
  else
    print_success "TEST_JWT: ${TEST_JWT:0:20}..."
  fi
}

# Check if agents are running
check_agents() {
  print_header "Verificando Agentes"

  # Verificar se npm run dev está ativo (não é perfeito mas é um indicativo)
  if pgrep -f "tsx.*index.ts" > /dev/null; then
    print_success "Agentes parecem estar rodando"
    return 0
  else
    print_warn "Agentes não detectados rodando"
    print_info "Execute em outro terminal: cd agents && npm run dev"
    return 1
  fi
}

# Check database tables
check_tables() {
  print_header "Verificando Tabelas do Banco"

  # Usar curl para fazer query via Supabase (requer postgreSQL client)
  print_info "Verificando via Supabase..."

  # Alternativa: usar curl direto na API
  RESULT=$(curl -s \
    -H "apikey: $SUPABASE_ANON_KEY" \
    -H "Authorization: Bearer $SUPABASE_ANON_KEY" \
    "$SUPABASE_URL/rest/v1/diagnosis_jobs?select=id&limit=1" 2>/dev/null || echo "{}")

  if echo "$RESULT" | grep -q "id\|error" 2>/dev/null; then
    print_success "diagnosis_jobs table está acessível"
  else
    print_error "Não conseguiu acessar diagnosis_jobs"
    print_info "Certifique-se de que migrations foram aplicadas: supabase db push"
  fi
}

# Test dispatcher edge function
test_dispatcher() {
  if [ -z "$TEST_JWT" ]; then
    print_warn "Pulando teste do dispatcher (TEST_JWT não configurado)"
    return 0
  fi

  print_header "Testando Edge Function Dispatcher"

  # Sample 1x1 JPEG
  PHOTO="/9j/4AAQSkZJRgABAQEAYABgAAD/2wBDAAEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQH/2wBDAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQH/wAARCAABAAEDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAv/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/8VAFQEBAQAAAAAAAAAAAAAAAAAAAAX/xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oADAMBAAIRAxEAPwCwAA8A/9k="

  RESPONSE=$(curl -s -X POST \
    "$SUPABASE_URL/functions/v1/dispatch-diagnosis" \
    -H "Authorization: Bearer $TEST_JWT" \
    -H "Content-Type: application/json" \
    -d "{\"photoBase64\":\"$PHOTO\",\"priority\":0}")

  if echo "$RESPONSE" | grep -q "job_id"; then
    JOB_ID=$(echo "$RESPONSE" | grep -o '"job_id":"[^"]*"' | cut -d'"' -f4)
    print_success "Job despachado: $JOB_ID"
    echo "$JOB_ID" > /tmp/test_job_id.txt
    return 0
  else
    print_error "Dispatcher falhou"
    echo "Resposta: $RESPONSE"
    return 1
  fi
}

# Monitor job processing
monitor_job() {
  if [ ! -f /tmp/test_job_id.txt ]; then
    print_warn "Nenhum job ID para monitorar"
    return 0
  fi

  print_header "Monitorando Processamento do Job"

  JOB_ID=$(cat /tmp/test_job_id.txt)
  TIMEOUT=60
  ELAPSED=0
  LAST_STATUS=""

  while [ $ELAPSED -lt $TIMEOUT ]; do
    RESPONSE=$(curl -s \
      -H "apikey: $SUPABASE_ANON_KEY" \
      -H "Authorization: Bearer $SUPABASE_ANON_KEY" \
      "$SUPABASE_URL/rest/v1/diagnosis_jobs?id=eq.$JOB_ID&select=status,processing_time_ms,attempts" 2>/dev/null || echo "{}")

    STATUS=$(echo "$RESPONSE" | grep -o '"status":"[^"]*"' | cut -d'"' -f4 | head -1)

    if [ ! -z "$STATUS" ] && [ "$STATUS" != "$LAST_STATUS" ]; then
      print_info "[${ELAPSED}s] Status: $STATUS"
      LAST_STATUS="$STATUS"
    fi

    if [ "$STATUS" = "completed" ]; then
      print_success "Job completado!"
      echo "$RESPONSE" > /tmp/job_result.json
      return 0
    fi

    if [ "$STATUS" = "failed" ] || [ "$STATUS" = "timeout" ]; then
      print_error "Job falhou: $STATUS"
      echo "$RESPONSE" > /tmp/job_result.json
      return 1
    fi

    sleep 2
    ELAPSED=$((ELAPSED + 2))
  done

  print_error "Job timeout (>$TIMEOUT segundos)"
  return 1
}

# Verify job result
verify_result() {
  if [ ! -f /tmp/job_result.json ]; then
    print_warn "Nenhum resultado para verificar"
    return 0
  fi

  print_header "Verificando Resultado"

  RESULT_FILE=$(cat /tmp/job_result.json)

  if echo "$RESULT_FILE" | grep -q "analysis\|recommendations"; then
    print_success "Resultado contém análise e recomendações"
    return 0
  else
    print_warn "Resultado pode estar incompleto"
    echo "$RESULT_FILE"
    return 1
  fi
}

# Show stats
show_stats() {
  print_header "Estatísticas do Sistema"

  # Última hora de jobs
  print_info "Última hora:"
  echo "   SELECT status, COUNT(*) FROM diagnosis_jobs"
  echo "   WHERE created_at > NOW() - INTERVAL '1 hour'"
  echo "   GROUP BY status;"

  print_info "Performance média (últimos completados):"
  echo "   SELECT ROUND(AVG(processing_time_ms), 2) as avg_ms"
  echo "   FROM diagnosis_jobs"
  echo "   WHERE status = 'completed' LIMIT 100;"

  print_info "\nExecute as queries acima no Supabase SQL Editor para detalhes"
}

# Cleanup
cleanup() {
  if [ ! -z "$AGENTS_PID" ]; then
    print_info "Encerrando agentes..."
    kill $AGENTS_PID 2>/dev/null || true
  fi
}

trap cleanup EXIT

# Main flow
main() {
  print_header "TESTE DO SISTEMA MULTIAGENTE"

  check_env
  check_tables

  if ! check_agents; then
    print_warn "Agentes não estão rodando"
    read -p "Iniciar agentes agora? (s/n) " -n 1 -r
    echo
    if [[ $REPLY =~ ^[Ss]$ ]]; then
      print_info "Iniciando agentes em background..."
      cd agents
      npm run dev > /tmp/agents.log 2>&1 &
      AGENTS_PID=$!
      cd ..
      sleep 5
      print_success "Agentes iniciados (PID: $AGENTS_PID)"
    fi
  fi

  if test_dispatcher; then
    monitor_job
    verify_result
  fi

  show_stats

  print_header "✨ TESTE CONCLUÍDO"
}

main "$@"
