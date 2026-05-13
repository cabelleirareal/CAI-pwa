# Build stage
FROM node:20-slim AS builder

WORKDIR /app

# Accept build arguments for VITE environment variables
ARG VITE_SUPABASE_URL
ARG VITE_SUPABASE_ANON_KEY
ARG VITE_GEMINI_API_KEY
ARG VITE_OPENAI_API_KEY
ARG VITE_ABACATEPAY_API_KEY
ARG VITE_ABACATEPAY_PLAN_PRO_ID
ARG VITE_ABACATEPAY_PLAN_ENT_ID

# Copy package.json and package-lock.json first to leverage Docker cache
COPY package*.json ./

# Install dependencies
RUN npm install

# Copy the rest of the application code
COPY . .

# Build the application (VITE_ args are available during build)
RUN npm run build

# Production stage - serve only the built dist folder
FROM node:20-slim

WORKDIR /app

# Install serve globally for serving static files
RUN npm install -g serve

# Copy only the built dist folder from builder stage
COPY --from=builder /app/dist ./dist

# Expose the port the app runs on
EXPOSE 3000

# Start serve with the dist folder
CMD ["serve", "-s", "dist", "-l", "tcp://0.0.0.0:3000"]
