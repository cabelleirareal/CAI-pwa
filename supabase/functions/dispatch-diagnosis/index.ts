// Supabase Edge Function: dispatch-diagnosis
// Accepts photo upload and enqueues async diagnosis job
// Deploy with: supabase functions deploy dispatch-diagnosis

import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.0";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL") ?? "";
const SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

interface DiagnosisJobRequest {
  photoBase64?: string;
  currentPhotoBase64?: string;
  referencePhotoBase64?: string;
  currentMimeType?: string;
  referenceMimeType?: string;
  observations?: string;
  job_kind?: "diagnosis" | "technical_plan";
  priority?: number;
}

interface DiagnosisJobResponse {
  success: boolean;
  job_id?: string;
  status?: string;
  error?: string;
}

function jsonResponse(
  body: DiagnosisJobResponse,
  status = 200
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      ...CORS_HEADERS,
    },
  });
}

async function verifyAuth(
  req: Request
): Promise<{ userId: string | null; error: string | null }> {
  const authHeader = req.headers.get("authorization");
  if (!authHeader) {
    return { userId: null, error: "Missing authorization header" };
  }

  const token = authHeader.replace("Bearer ", "");
  if (!token) {
    return { userId: null, error: "Invalid authorization format" };
  }

  // Verify JWT using Supabase client
  const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY);

  try {
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser(token);

    if (error || !user) {
      return { userId: null, error: "Invalid token" };
    }

    return { userId: user.id, error: null };
  } catch (err) {
    console.error("Auth verification error:", err);
    return { userId: null, error: "Auth verification failed" };
  }
}

async function checkUserPlanLimit(
  supabase: ReturnType<typeof createClient>,
  userId: string
): Promise<{ allowed: boolean; message: string }> {
  try {
    // Note: user existence is already guaranteed by verifyAuth() which validated the JWT.
    const { data: userPlan, error } = await supabase
      .from("user_plans")
      .select("plan")
      .eq("user_id", userId)
      .single();

    if (error) {
      // If no plan found, default to free tier
      if (error.code === "PGRST116") {
        console.warn("No plan found for user, defaulting to free:", userId);
      } else {
        console.warn("Could not fetch plan:", error);
        return { allowed: false, message: `Plan fetch error: ${error.message}` };
      }
    }

    const plan = userPlan?.plan ?? "free";

    // Check daily limits
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const { count: jobsToday, error: countError } = await supabase
      .from("diagnosis_jobs")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId)
      .in("status", ["enqueued", "processing", "completed"])
      .gte("created_at", today.toISOString());

    if (countError) {
      console.warn("Count error:", countError);
      return { allowed: false, message: `Count error: ${countError.message}` };
    }

    const dailyLimit =
      plan === "free" ? 1 : plan === "pro" ? 20 : 999;

    const jobCount = jobsToday ?? 0;
    if (jobCount >= dailyLimit) {
      return {
        allowed: false,
        message: `Daily limit reached (${jobCount}/${dailyLimit} diagnoses)`,
      };
    }

    console.log(`Plan check OK for user ${userId}: plan=${plan}, daily=${jobCount}/${dailyLimit}`);
    return { allowed: true, message: "Limit ok" };
  } catch (err) {
    console.error("Plan check error:", err);
    return { allowed: false, message: `Plan check error: ${err instanceof Error ? err.message : String(err)}` };
  }
}

async function computeRequestHash(payload: Record<string, unknown>): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(JSON.stringify(payload));
  const hashBuffer = await crypto.subtle.digest("SHA-256", data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, "0")).join("").substring(0, 32);
}

async function enqueueDiagnosisJob(
  supabase: ReturnType<typeof createClient>,
  userId: string,
  photoBase64: string,
  priority: number,
  jobKind: "diagnosis" | "technical_plan",
  payload: Record<string, unknown>
): Promise<{ job_id: string | null; error: string | null }> {
  try {
    const photoHash = await computeRequestHash(payload);
    console.log(`Enqueueing job for user ${userId}, photo size: ${photoBase64.length} bytes, hash: ${photoHash}`);

    const { data, error } = await supabase
      .from("diagnosis_jobs")
      .insert({
        user_id: userId,
        photo_url: `data:image/jpeg;base64,${photoBase64}`,
        photo_hash: photoHash,
        job_kind: jobKind,
        payload,
        status: "enqueued",
        priority,
        attempts: 0,
      })
      .select("id")
      .single();

    if (error) {
      console.error("Insert error:", error);
      return { job_id: null, error: `Database insert failed: ${error.message}` };
    }

    console.log(`Job created successfully with ID: ${data?.id}`);
    return { job_id: data?.id ?? null, error: null };
  } catch (err) {
    console.error("Enqueue error:", err);
    return { job_id: null, error: `Enqueue error: ${err instanceof Error ? err.message : String(err)}` };
  }
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: CORS_HEADERS });
  }

  if (req.method !== "POST") {
    return jsonResponse({ success: false, error: "Method not allowed" }, 405);
  }

  // Verify auth
  const { userId, error: authError } = await verifyAuth(req);
  if (authError || !userId) {
    return jsonResponse(
      { success: false, error: authError ?? "Unauthorized" },
      401
    );
  }

  // Parse request body
  let payload: DiagnosisJobRequest;
  try {
    payload = await req.json();
  } catch {
    return jsonResponse({ success: false, error: "Invalid JSON" }, 400);
  }

  if (!payload.photoBase64) {
    return jsonResponse(
      { success: false, error: "Missing photoBase64" },
      400
    );
  }

  const currentPhotoBase64 = payload.currentPhotoBase64 ?? payload.photoBase64;
  const referencePhotoBase64 = payload.referencePhotoBase64 ?? null;
  const jobKind = payload.job_kind ?? (referencePhotoBase64 ? "technical_plan" : "diagnosis");
  const requestPayload: Record<string, unknown> = {
    currentPhotoBase64,
    currentMimeType: payload.currentMimeType ?? "image/jpeg",
    referencePhotoBase64,
    referenceMimeType: payload.referenceMimeType ?? null,
    observations: payload.observations ?? "",
    jobKind,
  };

  // Validate image size (max 10MB in base64)
  // base64 encodes ~4/3 the original size, so a 10MB file ~= 13.3MB in base64
  const maxBase64Length = Math.ceil(10 * 1024 * 1024 * (4 / 3));
  if (currentPhotoBase64.length > maxBase64Length) {
    const approxMb = ((currentPhotoBase64.length * 3) / 4 / 1024 / 1024).toFixed(2);
    return jsonResponse(
      { success: false, error: `Image too large (~${approxMb}MB). Max 10MB allowed.` },
      400
    );
  }
  if (referencePhotoBase64 && referencePhotoBase64.length > maxBase64Length) {
    const approxMb = ((referencePhotoBase64.length * 3) / 4 / 1024 / 1024).toFixed(2);
    return jsonResponse(
      { success: false, error: `Reference image too large (~${approxMb}MB). Max 10MB allowed.` },
      400
    );
  }

  // Initialize Supabase client
  const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY);

  // Check plan limits
  const { allowed, message: limitMessage } = await checkUserPlanLimit(
    supabase,
    userId
  );
  if (!allowed) {
    return jsonResponse(
      { success: false, error: limitMessage },
      429
    );
  }

  // Enqueue job — clamp priority to 0..10; never trust client-supplied values directly
  const priority = Math.max(0, Math.min(10, Number(payload.priority ?? 0) || 0));
  const { job_id, error: enqueueError } = await enqueueDiagnosisJob(
    supabase,
    userId,
    currentPhotoBase64,
    priority,
    jobKind,
    requestPayload
  );

  if (enqueueError || !job_id) {
    return jsonResponse(
      { success: false, error: enqueueError ?? "Failed to enqueue" },
      500
    );
  }

  return jsonResponse(
    {
      success: true,
      job_id,
      status: "enqueued",
    },
    202
  );
});
