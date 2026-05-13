// diagnosis-agent.ts - Agent que processa diagnósticos com IA
// Usa Gemini como primary, OpenAI como fallback

import { GoogleGenerativeAI } from "@google/generative-ai";
import { OpenAI } from "openai";
import {
  claimJobs,
  completeJob,
  failJob,
  insertJobAttempt,
  saveCacheResult,
  getCacheResult,
  supabase,
  DiagnosisJob,
} from "../db.ts";
import { config } from "../config.ts";
import { createAgentLogger } from "../logger.ts";
import {
  TECHNICAL_PLAN_SYSTEM,
  buildColorContext,
} from "../shared/technical-plan-prompt.ts";

const log = createAgentLogger("diagnosis-agent");

const gemini = new GoogleGenerativeAI(config.gemini.apiKey);
const openai = new OpenAI({ apiKey: config.openai.apiKey });

interface DiagnosisResult {
  type: "diagnosis";
  analysis: string;
  recommendations: string[];
  confidence: number;
  ai_provider: "gemini" | "openai";
  processed_at: string;
  [key: string]: unknown;
}

interface TechnicalPlanPayload {
  currentPhotoBase64?: string;
  referencePhotoBase64?: string | null;
  currentMimeType?: string;
  referenceMimeType?: string | null;
  observations?: string;
}

interface TechnicalPlanResult {
  type: "technical_plan";
  text: string;
  ai_provider: "gemini";
  processed_at: string;
  [key: string]: unknown;
}

function normalizeBase64(data: string | null | undefined): string {
  if (!data) return "";
  return data.includes(",") ? data.split(",")[1] ?? "" : data;
}

async function generateTechnicalPlan(
  payload: TechnicalPlanPayload,
): Promise<TechnicalPlanResult> {
  const model = gemini.getGenerativeModel({ model: "gemini-2.5-flash" });
  const colorContext = buildColorContext();
  const currentImage = normalizeBase64(payload.currentPhotoBase64);
  const referenceImage = normalizeBase64(payload.referencePhotoBase64);
  const currentMimeType = payload.currentMimeType ?? "image/jpeg";
  const referenceMimeType = payload.referenceMimeType ?? "image/jpeg";

  const parts: Array<{ text?: string; inlineData?: { mimeType: string; data: string } }> = [
    { text: colorContext },
    {
      text: `Gere um plano técnico capilar profissional em português, com 4 seções numeradas:
1. DIAGNÓSTICO
2. PLANO DE AÇÃO
3. FÓRMULAS SUGERIDAS
4. DICA DE CUIDADOS

Regras:
- Seja específico, claro e útil para salão.
- Preserve a naturalidade visual do cabelo.
- Se houver imagem de referência, use-a como objetivo visual.
- Use as observações da profissional como contexto.
- Não use preâmbulo. Entre direto no formato.

Observações da profissional: ${payload.observations || "Nenhuma."}`,
    },
  ];

  if (currentImage) {
    parts.splice(1, 0, { inlineData: { mimeType: currentMimeType, data: currentImage } });
  }
  if (referenceImage) {
    parts.splice(2, 0, { inlineData: { mimeType: referenceMimeType, data: referenceImage } });
  }

  const response = await model.generateContent({
    contents: { parts },
    config: { systemInstruction: TECHNICAL_PLAN_SYSTEM },
  });

  const text = response.response.text().trim();
  if (!text) {
    throw new Error("Empty technical plan response");
  }

  return {
    type: "technical_plan",
    text,
    ai_provider: "gemini",
    processed_at: new Date().toISOString(),
  };
}

async function diagnoseWithGemini(photoBase64: string): Promise<string> {
  const model = gemini.getGenerativeModel({ model: "gemini-2.5-flash" });

  const result = await model.generateContent([
    {
      inlineData: {
        mimeType: "image/jpeg",
        data: photoBase64,
      },
    },
    {
      text: `Você é um especialista em diagnóstico capilar profissional. Analise esta foto de cabelo e forneça:

1. **Diagnóstico**: Tipo de cabelo, porosidade, elasticidade, danos
2. **Recomendações**: Tratamentos específicos, produtos, rotina de cuidados
3. **Fórmula**: Sugestão de composição para tratamento personalizado

Formato de resposta em JSON:
{
  "analysis": "descrição detalhada do diagnóstico",
  "recommendations": ["recomendação 1", "recomendação 2", ...],
  "formula_suggestion": "composição de fórmula",
  "confidence": 0.95
}`,
    },
  ]);

  const text = result.response.text();
  return text;
}

async function diagnoseWithOpenAI(photoBase64: string): Promise<string> {
  const response = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [
      {
        role: "user",
        content: [
          {
            type: "image_url",
            image_url: {
              url: `data:image/jpeg;base64,${photoBase64}`,
            },
          },
          {
            type: "text",
            text: `Você é um especialista em diagnóstico capilar profissional. Analise esta foto de cabelo e forneça:

1. **Diagnóstico**: Tipo de cabelo, porosidade, elasticidade, danos
2. **Recomendações**: Tratamentos específicos, produtos, rotina de cuidados
3. **Fórmula**: Sugestão de composição para tratamento personalizado

Formato de resposta em JSON:
{
  "analysis": "descrição detalhada do diagnóstico",
  "recommendations": ["recomendação 1", "recomendação 2", ...],
  "formula_suggestion": "composição de fórmula",
  "confidence": 0.95
}`,
          },
        ],
      },
    ],
  });

  return response.choices[0]?.message?.content ?? "";
}

async function parseAndValidateResult(
  rawResult: string,
  aiProvider: "gemini" | "openai"
): Promise<DiagnosisResult> {
  try {
    // Extrair JSON da resposta
    const jsonMatch = rawResult.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      throw new Error("No JSON found in response");
    }

    const parsed = JSON.parse(jsonMatch[0]);

    return {
      type: "diagnosis",
      analysis: parsed.analysis ?? "N/A",
      recommendations: Array.isArray(parsed.recommendations)
        ? parsed.recommendations
        : [],
      confidence: parsed.confidence ?? 0.8,
      ai_provider: aiProvider,
      processed_at: new Date().toISOString(),
    };
  } catch (error) {
    log.error(
      { error, rawResult },
      "Failed to parse diagnosis result"
    );
    throw error;
  }
}

async function processDiagnosisJob(
  job: DiagnosisJob,
  agentId: string
): Promise<Record<string, unknown> | null> {
  const startTime = Date.now();
  let result: Record<string, unknown> | null = null;
  let lastError: Error | null = null;

  // 1. Tentar extrair base64 da photo_url
  let photoBase64 = job.photo_url;
  if (photoBase64.startsWith("data:image")) {
    photoBase64 = photoBase64.split(",")[1] ?? "";
  }

  if (!photoBase64) {
    throw new Error("Invalid photo format");
  }

  const payload = (job.payload ?? {}) as TechnicalPlanPayload;
  const isTechnicalPlanJob = job.job_kind === "technical_plan" || Boolean(payload.currentPhotoBase64 || payload.referencePhotoBase64);

  if (isTechnicalPlanJob) {
    const cacheHit = await getCacheResult(job.user_id, job.photo_hash);
    if (cacheHit) {
      log.info(
        { jobId: job.id, cacheHitCount: cacheHit.hit_count },
        "Cache hit for technical plan"
      );

      await supabase.rpc("increment_cache_hits", { p_cache_id: cacheHit.id });

      await insertJobAttempt({
        job_id: job.id,
        user_id: job.user_id,
        attempt_number: job.attempts + 1,
        agent_id: agentId,
        ai_provider: "cache",
        status: "completed",
        error_message: null,
        response_time_ms: Date.now() - startTime,
        tokens_used: 0,
        cost_estimate: 0,
      });

      return cacheHit.result as Record<string, unknown>;
    }

    const technicalPlan = await generateTechnicalPlan({
      currentPhotoBase64: payload.currentPhotoBase64 ?? job.photo_url,
      referencePhotoBase64: payload.referencePhotoBase64 ?? null,
      currentMimeType: payload.currentMimeType ?? "image/jpeg",
      referenceMimeType: payload.referenceMimeType ?? "image/jpeg",
      observations: payload.observations ?? "",
    });

    await insertJobAttempt({
      job_id: job.id,
      user_id: job.user_id,
      attempt_number: job.attempts + 1,
      agent_id: agentId,
      ai_provider: "gemini",
      status: "completed",
      error_message: null,
      response_time_ms: Date.now() - startTime,
      tokens_used: 0,
      cost_estimate: 0.001,
    });

    return technicalPlan as Record<string, unknown>;
  }

  // 2. Verificar cache primeiro
  const cacheHit = await getCacheResult(job.user_id, job.photo_hash);
  if (cacheHit) {
    log.info(
      { jobId: job.id, cacheHitCount: cacheHit.hit_count },
      "Cache hit!"
    );

    // Incrementar cache hits
    await supabase.rpc("increment_cache_hits", { p_cache_id: cacheHit.id });

    // Log attempt
    await insertJobAttempt({
      job_id: job.id,
      user_id: job.user_id,
      attempt_number: job.attempts + 1,
      agent_id: agentId,
      ai_provider: "cache",
      status: "completed",
      error_message: null,
      response_time_ms: Date.now() - startTime,
      tokens_used: 0,
      cost_estimate: 0,
    });

    return cacheHit.result as Record<string, unknown>;
  }

  // 3. Tentar Gemini
  try {
    log.info({ jobId: job.id }, "Attempting Gemini diagnosis");

    const rawResult = await diagnoseWithGemini(photoBase64);
    result = await parseAndValidateResult(rawResult, "gemini");

    await insertJobAttempt({
      job_id: job.id,
      user_id: job.user_id,
      attempt_number: job.attempts + 1,
      agent_id: agentId,
      ai_provider: "gemini",
      status: "completed",
      error_message: null,
      response_time_ms: Date.now() - startTime,
      tokens_used: 0,
      cost_estimate: 0.001,
    });

    log.info({ jobId: job.id }, "Gemini diagnosis successful");
    return result;
  } catch (error) {
    lastError = error as Error;
    log.warn(
      { jobId: job.id, error: lastError.message },
      "Gemini failed, trying OpenAI"
    );
  }

  // 4. Fallback para OpenAI
  try {
    log.info({ jobId: job.id }, "Attempting OpenAI diagnosis");

    const rawResult = await diagnoseWithOpenAI(photoBase64);
    result = await parseAndValidateResult(rawResult, "openai");

    await insertJobAttempt({
      job_id: job.id,
      user_id: job.user_id,
      attempt_number: job.attempts + 1,
      agent_id: agentId,
      ai_provider: "openai",
      status: "completed",
      error_message: null,
      response_time_ms: Date.now() - startTime,
      tokens_used: 0,
      cost_estimate: 0.0005,
    });

    log.info({ jobId: job.id }, "OpenAI diagnosis successful");
    return result;
  } catch (error) {
    lastError = error as Error;
    log.error(
      { jobId: job.id, error: lastError.message },
      "Both Gemini and OpenAI failed"
    );

    await insertJobAttempt({
      job_id: job.id,
      user_id: job.user_id,
      attempt_number: job.attempts + 1,
      agent_id: agentId,
      ai_provider: "gemini",
      status: "failed",
      error_message: lastError.message,
      response_time_ms: Date.now() - startTime,
      tokens_used: 0,
      cost_estimate: 0,
    });

    throw lastError;
  }
}

async function handleJob(job: DiagnosisJob, agentId: string): Promise<void> {
  // job já chega com status='processing' e attempts incrementado via claimJobs()
  log.info({ agentId, jobId: job.id, userId: job.user_id, attempt: job.attempts }, "Processing job");

  try {
    const processingStartTime = Date.now();

    // Processar
    const result = await processDiagnosisJob(job, agentId);

    if (!result) {
      throw new Error("No result returned");
    }

    const processingTime = Date.now() - processingStartTime;

    // Salvar em cache (falha não bloqueia conclusão do job)
    try {
      await saveCacheResult(
        job.user_id,
        job.photo_hash,
        job.id,
        result
      );
      log.info({ jobId: job.id }, "Result cached");
    } catch (cacheError) {
      log.warn(
        { jobId: job.id, error: cacheError },
        "Failed to cache result"
      );
    }

    // Transição condicional processing → completed.
    // Sem efeito se o job não estiver mais em 'processing'
    // (protege contra agentes atrasados sobrescreverem o estado final).
    await completeJob(job.id, result, processingTime);

    log.info(
      { jobId: job.id, processingTimeMs: processingTime },
      "Job completed successfully"
    );
  } catch (error) {
    const errorMessage = (error as Error).message;
    log.error({ jobId: job.id, error: errorMessage }, "Job failed");

    // fail_diagnosis_job() decide automaticamente:
    //   attempts >= max_attempts → 'failed' (terminal)
    //   attempts <  max_attempts → 'enqueued' (retry)
    await failJob(job.id, errorMessage);

    log.info({ jobId: job.id, attempts: job.attempts, maxAttempts: job.max_attempts }, "Failure handled");
  }
}

function createDiagnosisAgentId(instanceName?: string): string {
  const randomSuffix = Math.random().toString(36).slice(2, 8);
  return `diagnosis-agent-${instanceName ?? "worker"}-${Date.now()}-${randomSuffix}`;
}

async function runAgent(instanceName?: string): Promise<void> {
  const agentId = createDiagnosisAgentId(instanceName);
  log.info({ agentId, instanceName }, "Starting diagnosis agent");

  // Loop infinito processando jobs
  while (true) {
    try {
      // Claim atômico: cada job é reivindicado por exatamente 1 agente.
      // Jobs retornados já estão em status='processing' com attempts incrementado.
      const jobs = await claimJobs(agentId, config.workers.diagnosisBatchSize);

      if (jobs.length === 0) {
        log.debug("No jobs to process, waiting...");
        await new Promise((resolve) =>
          setTimeout(resolve, 5000)
        );
        continue;
      }

      log.info({ agentId, jobCount: jobs.length }, "Claimed jobs to process");

      for (const job of jobs) {
        await handleJob(job, agentId);
      }
    } catch (error) {
      log.error(
        { error: (error as Error).message },
        "Unexpected error in agent loop"
      );
      await new Promise((resolve) => setTimeout(resolve, 10000));
    }
  }
}

// Start agent
if (import.meta.main) {
  runAgent().catch((error) => {
    log.fatal({ error }, "Agent crashed");
    process.exit(1);
  });
}

export { runAgent, processDiagnosisJob };
