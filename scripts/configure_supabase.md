# Configuração do Supabase (projeto qxnkotcscilhnjdcqdbh)

Use este checklist para configurar **tudo** no seu projeto Supabase.

## 1) Banco PostgreSQL

String de conexão (a que você pediu):

```bash
postgresql://postgres:[YOUR-PASSWORD]@db.qxnkotcscilhnjdcqdbh.supabase.co:5432/postgres
```

Teste:

```bash
psql "postgresql://postgres:<SENHA-REAL>@db.qxnkotcscilhnjdcqdbh.supabase.co:5432/postgres" -c "select now();"
```

## 2) Migrations (ordem obrigatória)

No SQL Editor do Supabase, rode:

1. `supabase/migrations/001_rls_policies.sql`
2. `supabase/migrations/002_chat_tables.sql`
3. `supabase/migrations/003_user_plans.sql`

## 2.1) Opção rápida (SQL único)

Se preferir, cole **um único script** no SQL Editor:

- `supabase/sql/setup_all_in_one.sql`

Esse arquivo já cria tabelas, índices, triggers, RLS policies e função `get_plan_limits`.

## 3) Secrets das Edge Functions

Defina no projeto:

- `ABACATEPAY_API_KEY`
- `ABACATEPAY_WEBHOOK_SECRET`
- `ABACATEPAY_PLAN_PRO_ID`
- `ABACATEPAY_PLAN_ENT_ID`

## 4) Deploy das Edge Functions

- `create-checkout`
- `billing-webhook`

## 5) Frontend (.env)

```env
VITE_SUPABASE_URL=https://qxnkotcscilhnjdcqdbh.supabase.co
VITE_SUPABASE_ANON_KEY=<ANON_KEY_DO_PROJETO>
VITE_GEMINI_API_KEY=<GEMINI_KEY>
```

## 6) Webhook no AbacatePay

Configure o endpoint:

`https://qxnkotcscilhnjdcqdbh.supabase.co/functions/v1/billing-webhook`

Eventos:
- `billing.paid`
- `billing.cancelled`
- `billing.expired`


## 7) Troubleshooting 404 (create-checkout)

1. No Dashboard, confirme o nome **exato**: `create-checkout`.
2. Faça deploy/redeploy:
   - `supabase functions deploy create-checkout`
3. URL correta:
   - `https://qxnkotcscilhnjdcqdbh.supabase.co/functions/v1/create-checkout`
4. Causas comuns:
   - Nome diferente (`createCheckout` vs `create-checkout`)
   - Ambiente errado (staging/prod)
   - Função não deployada
