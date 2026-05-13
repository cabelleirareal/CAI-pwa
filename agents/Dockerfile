# Dockerfile - Container para agentes multiagentes

FROM node:20-alpine

WORKDIR /app

# Instalar dependências do sistema
RUN apk add --no-cache python3 make g++

# Copiar arquivos de dependência
COPY package*.json ./

# Instalar dependências
RUN npm ci --only=production

# Copiar código-fonte
COPY src/ ./src/
COPY tsconfig.json ./

# Build TypeScript
RUN npm run build

# Verificar que o build funcionou
RUN test -d dist || exit 1

# Comando padrão: rodar todos os agentes
CMD ["node", "dist/index.js"]

# Healthcheck para monitoramento
HEALTHCHECK --interval=30s --timeout=10s --start-period=5s --retries=3 \
  CMD node -e "require('fs').accessSync('/proc/self/fd/0'); process.exit(0)" || exit 1
