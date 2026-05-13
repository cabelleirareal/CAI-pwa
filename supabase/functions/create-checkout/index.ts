// Supabase Edge Function: create-checkout
// Creates a recurring subscription checkout on AbacatePay.
// Deploy with: supabase functions deploy create-checkout
// JWT verification is enabled — client must send Authorization: Bearer <token>

import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.0";

const ABACATEPAY_API_KEY = Deno.env.get("ABACATEPAY_API_KEY");
const ABACATEPAY_PLAN_PRO_ID = Deno.env.get("ABACATEPAY_PLAN_PRO_ID");
const ABACATEPAY_PLAN_ENT_ID = Deno.env.get("ABACATEPAY_PLAN_ENT_ID");
const SUPABASE_URL = Deno.env.get("SUPABASE_URL") ?? "";
const SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      ...CORS_HEADERS,
    },
  });
}

function planToProductId(plan: string): string | null {
  if (plan === "pro") return ABACATEPAY_PLAN_PRO_ID ?? null;
  if (plan === "enterprise") return ABACATEPAY_PLAN_ENT_ID ?? null;
  return null;
}

async function verifyAuth(
  req: Request
): Promise<{ userId: string | null; error: string | null }> {
  const authHeader = req.headers.get("authorization");
  if (!authHeader) {
    return { userId: null, error: "Missing authorization header" };
  }

  const token = authHeader.replace("Bearer ", "").trim();
  if (!token) {
    return { userId: null, error: "Invalid authorization format" };
  }

  const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY);

  try {
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser(token);

    if (error || !user) {
      return { userId: null, error: "Invalid or expired token" };
    }

    return { userId: user.id, error: null };
  } catch (err) {
    console.error("Auth verification error:", err);
    return { userId: null, error: "Auth verification failed" };
  }
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: CORS_HEADERS });
  }

  if (req.method !== "POST") {
    return new Response("Method not allowed", { status: 405, headers: CORS_HEADERS });
  }

  // Verify JWT — userId is taken from the token, not the request body
  const { userId, error: authError } = await verifyAuth(req);
  if (authError || !userId) {
    return jsonResponse({ error: authError ?? "Unauthorized" }, 401);
  }

  if (!ABACATEPAY_API_KEY) {
    return jsonResponse({ error: "Missing ABACATEPAY_API_KEY secret" }, 500);
  }
  if (!ABACATEPAY_PLAN_PRO_ID || !ABACATEPAY_PLAN_ENT_ID) {
    return jsonResponse({ error: "Missing plan product id secrets" }, 500);
  }

  const payload = await req.json().catch(() => null);
  if (!payload) {
    return jsonResponse({ error: "Invalid JSON" }, 400);
  }

  const plan: string = payload.plan ?? payload.planId;
  const customerId: string = payload.customerId;

  if (!plan) {
    return jsonResponse({ error: "Missing required field: plan" }, 400);
  }

  const productId = planToProductId(plan);
  if (!productId) {
    return jsonResponse({ error: "Invalid plan. Use 'pro' or 'enterprise'" }, 400);
  }

  // userId always comes from verified JWT — never trust client-supplied value
  const externalId = `user_${userId}_plan_${plan}`;

  const abacatepayBody: Record<string, unknown> = {
    items: [{ id: productId, quantity: 1 }],
    methods: ["CARD"],
    returnUrl: payload.returnUrl ?? "https://www.cabelleira.cloud/plans?cancelled=true",
    completionUrl: payload.completionUrl ?? "https://www.cabelleira.cloud/plans?success=true",
    externalId,
    metadata: { userId, plan },
  };

  if (customerId) {
    abacatepayBody.customerId = customerId;
  }

  const r = await fetch("https://api.abacatepay.com/v2/subscriptions/create", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${ABACATEPAY_API_KEY}`,
    },
    body: JSON.stringify(abacatepayBody),
  });

  const text = await r.text();
  let data: Record<string, unknown>;
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    data = { raw: text };
  }

  if (!r.ok) {
    // Log details server-side only; never expose internal API responses to the client
    console.error('[create-checkout] AbacatePay error:', r.status, JSON.stringify(data));
    return jsonResponse({ error: "Falha ao criar assinatura. Tente novamente." }, 502);
  }

  const url =
    (data.checkoutUrl as string) ??
    (data.hostedUrl as string) ??
    (data.url as string) ??
    null;

  const paymentId =
    (data.id as string) ??
    (data.paymentId as string) ??
    externalId;

  return jsonResponse({ checkoutUrl: url, paymentId }, 200);
});
