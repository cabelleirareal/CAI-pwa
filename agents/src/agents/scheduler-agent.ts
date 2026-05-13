// scheduler-agent.ts - Agent que gerencia retries e timeouts

import {
  getStaleJobs,
  getRetryableJobs,
  updateJobStatus,
  supabase,
  DiagnosisJob,
} from "../db.ts";
import { config } from "../config.ts";
import { createAgentLogger } from "../logger.ts";

const log = createAgentLogger("scheduler-agent");
const AGENT_ID = `scheduler-agent-${Date.now()}`;

async function handleStaleJob(job: DiagnosisJob): Promise<void> {
  try {
    const ageSeconds = Math.round(
      (Date.now() - new Date(job.updated_at).getTime()) / 1000
    );
    log.warn(
      { jobId: job.id, ageSeconds, attempts: job.attempts, maxAttempts: job.max_attempts },
      "Found stale job (processing > 30s)"
    );

    // fail_diagnosis_job() decide automaticamente:
    //   attempts >= max_attempts → 'failed' (terminal; antes era 'timeout' e ficava preso)
    //   attempts <  max_attempts → 'enqueued' (retry)
    const errorMsg = job.attempts >= job.max_attempts
      ? "Max attempts reached due to timeout"
      : `Timeout at attempt ${job.attempts}, requeuing for retry`;

    await updateJobStatus(
      job.id,
      job.attempts >= job.max_attempts ? "failed" : "enqueued",
      null,
      errorMsg
    );

    if (job.attempts >= job.max_attempts) {
      log.error({ jobId: job.id, attempts: job.attempts }, "Stale job reached max attempts, marked failed");
    } else {
      log.info({ jobId: job.id, nextAttempt: job.attempts + 1 }, "Requeued stale job for retry");
    }
  } catch (error) {
    log.error(
      { jobId: job.id, error: (error as Error).message },
      "Failed to handle stale job"
    );
  }
}

async function handleRetryableJob(job: DiagnosisJob): Promise<void> {
  try {
    const timeSinceUpdate = Date.now() - new Date(job.updated_at).getTime();
    const attemptNumber = job.attempts;

    // Calcular backoff exponencial com jitter
    const baseDelay = config.diagnosis.retryDelays[attemptNumber - 1] ?? 10000;
    const jitter = Math.random() * 1000;
    const requiredWaitMs = baseDelay + jitter;

    if (timeSinceUpdate < requiredWaitMs) {
      log.debug(
        {
          jobId: job.id,
          status: job.status,
          timeSinceUpdateMs: timeSinceUpdate,
          requiredWaitMs: Math.round(requiredWaitMs),
        },
        "Waiting before retry (backoff)"
      );
      return;
    }

    // Requeue para novo retry
    await updateJobStatus(
      job.id,
      "enqueued",
      null,
      `Retry attempt ${job.attempts + 1} scheduled (after ${Math.round(requiredWaitMs)}ms backoff)`
    );

    log.info(
      {
        jobId: job.id,
        previousStatus: job.status,
        currentAttempt: job.attempts,
        backoffMs: Math.round(requiredWaitMs),
      },
      "Retryable job requeued with exponential backoff"
    );
  } catch (error) {
    log.error(
      { jobId: job.id, error: (error as Error).message },
      "Failed to handle retryable job"
    );
  }
}

async function detectAnomalies(): Promise<void> {
  try {
    // Buscar estatísticas do último hora
    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString();

    const { data: recentJobs, error } = await supabase
      .from("diagnosis_jobs")
      .select("status")
      .gte("created_at", oneHourAgo);

    if (error) throw error;

    const stats = {
      total: recentJobs?.length ?? 0,
      completed: (recentJobs ?? []).filter((j) => j.status === "completed")
        .length,
      failed: (recentJobs ?? []).filter((j) => j.status === "failed").length,
      timeout: (recentJobs ?? []).filter((j) => j.status === "timeout").length,
      processing: (recentJobs ?? []).filter((j) => j.status === "processing")
        .length,
    };

    const failureRate =
      stats.total > 0
        ? (stats.failed + stats.timeout) / stats.total
        : 0;

    if (failureRate > 0.1) {
      // >10% failure rate
      log.error(
        { ...stats, failureRate: (failureRate * 100).toFixed(2) },
        "⚠️ HIGH FAILURE RATE DETECTED"
      );
    }

    if (stats.processing > 20) {
      // Muitos jobs travados
      log.warn(
        { processingCount: stats.processing },
        "⚠️ TOO MANY JOBS IN PROCESSING STATE"
      );
    }

    log.info(
      { ...stats, failureRate: (failureRate * 100).toFixed(2) },
      "Hourly statistics"
    );
  } catch (error) {
    log.warn({ error }, "Failed to detect anomalies");
  }
}

async function processStaleJobs(): Promise<void> {
  try {
    const jobs = await getStaleJobs(config.scheduler.maxAgeMs);

    if (jobs.length > 0) {
      log.info({ jobCount: jobs.length }, "Found stale jobs");

      for (const job of jobs) {
        await handleStaleJob(job);
      }
    }
  } catch (error) {
    log.error({ error }, "Failed to process stale jobs");
  }
}

async function processRetryableJobs(): Promise<void> {
  try {
    // getRetryableJobs() usa SQL RPC que corrige o bug de comparação coluna-vs-string
    // do legacy getFailedJobs() e inclui status 'timeout' além de 'failed'.
    const jobs = await getRetryableJobs();

    if (jobs.length > 0) {
      log.info({ jobCount: jobs.length }, "Found retryable jobs (failed/timeout)");

      for (const job of jobs) {
        await handleRetryableJob(job);
      }
    }
  } catch (error) {
    log.error({ error }, "Failed to process retryable jobs");
  }
}

async function runAgent(): Promise<void> {
  log.info({ agentId: AGENT_ID }, "Starting scheduler agent");

  // Loop rodando a cada 5 minutos (configurável)
  while (true) {
    try {
      log.debug("Scheduler cycle starting");

      await processStaleJobs();
      await processRetryableJobs();
      await detectAnomalies();

      log.debug("Scheduler cycle completed");

      // Esperar 5 minutos antes da próxima iteração
      await new Promise((resolve) =>
        setTimeout(resolve, config.scheduler.checkIntervalMs)
      );
    } catch (error) {
      log.error(
        { error: (error as Error).message },
        "Unexpected error in scheduler agent"
      );
      await new Promise((resolve) => setTimeout(resolve, 60000)); // Retry em 1 minuto
    }
  }
}

// Start agent
if (import.meta.main) {
  runAgent().catch((error) => {
    log.fatal({ error }, "Scheduler agent crashed");
    process.exit(1);
  });
}

export { runAgent };
