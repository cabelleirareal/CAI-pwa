<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://github.com/user-attachments/assets/0aa67016-6eaf-458a-adb2-6e31a0763ed6" />
</div>

# Cabelleira.IA — Setup local e conexão correta com Supabase

## 1) Rodar localmente

**Pré-requisitos:** Node.js 20+

1. Instale dependências:
   ```bash
   npm install
   ```
2. Crie o `.env` com base em `.env.example`.
3. Rode o app:
   ```bash
   npm run dev
   ```

## 2) Variáveis de ambiente

### Frontend (`.env`)
- `VITE_SUPABASE_URL=https://nityvpzdhuvrvjddcisc.supabase.co`
- `VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im5pdHl2cHpkaHV2cnZqZGRjaXNjIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzg2NTUyMjcsImV4cCI6MjA5NDIzMTIyN30.Y65sym9jCJwhUbTt8qd-EmGxQyKAGkWyU8XhaslqOCU`
- `VITE_GEMINI_API_KEY=...`

### Backend / scripts (não expor no browser)
- `DATABASE_URL=postgresql://postgres:[YOUR-PASSWORD]@db.nityvpzdhuvrvjddcisc.supabase.co:5432/postgres`

### Supabase Edge Functions (Secrets)
> Configure no projeto Supabase (não no frontend):
- `ABACATEPAY_API_KEY`
- `ABACATEPAY_WEBHOOK_SECRET`
- `ABACATEPAY_PLAN_PRO_ID`
- `ABACATEPAY_PLAN_ENT_ID`

## 3) Conectar corretamente ao banco Supabase (PostgreSQL)

Com a senha do banco em mãos, teste a conexão:

```bash
psql "postgresql://postgres:<SUA-SENHA>@db.nityvpzdhuvrvjddcisc.supabase.co:5432/postgres" -c "select now();"
```

> Se preferir, exporte antes:

```bash
export DATABASE_URL="postgresql://postgres:<SUA-SENHA>@db.nityvpzdhuvrvjddcisc.supabase.co:5432/postgres"
psql "$DATABASE_URL" -c "select current_database(), current_user;"
```

## 4) Migrations SQL

As migrations já foram aplicadas automaticamente! Mas se precisar reexecutar, use o SQL Editor do Supabase:
1. `supabase/migrations/001_rls_policies.sql`
2. `supabase/migrations/002_chat_tables.sql`
3. `supabase/migrations/003_user_plans.sql`
4. `supabase/migrations/004_clients_profiles.sql`
5. `supabase/migrations/005_free_generation_limit.sql`
6. `supabase/migrations/006_diagnosis_jobs.sql`
7. `supabase/migrations/007_atomic_job_claim.sql`
8. `supabase/migrations/008_technical_plan_queue.sql`

## 5) Deploy das Edge Functions

```bash
supabase functions deploy create-checkout
supabase functions deploy billing-webhook
supabase functions deploy dispatch-diagnosis
```

## 6) Segurança importante

- **Não exponha `DATABASE_URL` nem `ABACATEPAY_API_KEY` no frontend**.
- O checkout já está em `create-checkout` (Edge Function), mantendo a chave da AbacatePay no backend.

## 7) Checklist único de configuração

Para configurar rápido no projeto `nityvpzdhuvrvjddcisc`, siga: `scripts/configure_supabase.md`.
