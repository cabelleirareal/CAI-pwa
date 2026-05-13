/**
 * Supabase Edge Function — AbacatePay Billing Webhook
 *
 * URL: POST https://<project>.supabase.co/functions/v1/billing-webhook
 *
 * Configure no painel AbacatePay (app.abacatepay.com):
 *   Integração → Webhooks → Adicionar Webhook
 *   URL: https://SEU_PROJECT.supabase.co/functions/v1/billing-webhook
 *   Events: billing.paid, billing.cancelled, billing.expired
 *
 * Configurar segredos:
 *   supabase secrets set ABACATEPAY_WEBHOOK_SECRET=seu_secret
 *   supabase secrets set ABACATEPAY_PLAN_PRO_ID=plan_pro_id
 *   supabase secrets set ABACATEPAY_PLAN_ENT_ID=plan_enterprise_id
 *
 * Deploy:
 *   supabase functions deploy billing-webhook
 */

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

interface AbacatepayEvent {
  event: 'billing.paid' | 'billing.cancelled' | 'billing.expired';
  id: string;           // paymentId
  customerId: string;
  planId: string;
  metadata?: { userId?: string };
  customer?: { metadata?: { userId?: string } };
}

Deno.serve(async (req: Request) => {
  // ── CORS preflight ───────────────────────────────────────
  if (req.method === 'OPTIONS') {
    return new Response(null, {
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'POST',
        'Access-Control-Allow-Headers': 'Content-Type, x-abacatepay-signature',
      },
    });
  }

  if (req.method !== 'POST') {
    return new Response('Method Not Allowed', { status: 405 });
  }

  const rawBody = await req.text();

  // ── Verificar assinatura HMAC (obrigatório) ──────────────
  const webhookSecret = Deno.env.get('ABACATEPAY_WEBHOOK_SECRET');
  if (!webhookSecret) {
    console.error('[billing-webhook] ABACATEPAY_WEBHOOK_SECRET não configurado');
    return new Response('Webhook secret not configured', { status: 500 });
  }

  const signature = req.headers.get('x-abacatepay-signature') ?? '';
  if (!signature) {
    console.error('[billing-webhook] Header x-abacatepay-signature ausente');
    return new Response('Unauthorized', { status: 401 });
  }

  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(webhookSecret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const mac = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(rawBody));
  const expected = 'sha256=' + Array.from(new Uint8Array(mac))
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');

  // Use constant-time comparison to prevent timing attacks
  const sigBytes = new TextEncoder().encode(signature);
  const expBytes = new TextEncoder().encode(expected);
  let mismatch = sigBytes.length !== expBytes.length ? 1 : 0;
  const len = Math.min(sigBytes.length, expBytes.length);
  for (let i = 0; i < len; i++) mismatch |= sigBytes[i] ^ expBytes[i];
  if (mismatch !== 0) {
    console.error('[billing-webhook] Assinatura inválida');
    return new Response('Unauthorized', { status: 401 });
  }

  // ── Processar evento ─────────────────────────────────────
  let payload: AbacatepayEvent;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return new Response('Invalid JSON', { status: 400 });
  }

  console.log('[billing-webhook] Evento recebido:', payload.event, payload.id);

  // Extrair userId de metadata (AbacatePay passa em customer.metadata)
  const userId =
    payload.metadata?.userId ||
    payload.customer?.metadata?.userId;

  if (!userId) {
    console.error('[billing-webhook] userId não encontrado no metadata');
    return new Response('Missing userId in metadata', { status: 400 });
  }

  // Mapear planId para nome do plano
  const PLAN_MAP: Record<string, string> = {
    [Deno.env.get('ABACATEPAY_PLAN_PRO_ID') ?? '']: 'pro',
    [Deno.env.get('ABACATEPAY_PLAN_ENT_ID') ?? '']: 'enterprise',
  };
  const planName = PLAN_MAP[payload.planId] ?? 'free';

  const supabase = createClient(
    Deno.env.get('SUPABASE_URL') ?? '',
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
  );

  if (payload.event === 'billing.paid') {
    const { error } = await supabase
      .from('user_plans')
      .upsert(
        {
          user_id:              userId,
          plan:                 planName,
          status:               'active',
          abacatepay_payment_id: payload.id,
          activated_at:         new Date().toISOString(),
          updated_at:           new Date().toISOString(),
        },
        { onConflict: 'user_id' },
      );

    if (error) {
      console.error('[billing-webhook] Erro ao ativar plano:', error);
      return new Response('DB error', { status: 500 });
    }
    console.log(`[billing-webhook] Plano ${planName} ativado para userId=${userId}`);
  }

  if (payload.event === 'billing.cancelled' || payload.event === 'billing.expired') {
    const newStatus = payload.event === 'billing.cancelled' ? 'cancelled' : 'expired';
    const { error } = await supabase
      .from('user_plans')
      .upsert(
        {
          user_id:    userId,
          plan:       'free',
          status:     newStatus,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'user_id' },
      );

    if (error) {
      console.error('[billing-webhook] Erro ao revogar plano:', error);
      return new Response('DB error', { status: 500 });
    }
    console.log(`[billing-webhook] Plano rebaixado para free (status=${newStatus}) userId=${userId}`);
  }

  return new Response(JSON.stringify({ ok: true }), {
    headers: { 'Content-Type': 'application/json' },
  });
});
