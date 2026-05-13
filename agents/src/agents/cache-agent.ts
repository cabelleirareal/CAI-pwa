// cache-agent.ts - Agent que gerencia e otimiza cache de resultados

import {
  supabase,
  DiagnosisJob,
  getCacheResult,
  saveCacheResult,
} from "../db.ts";
import { config } from "../config.ts";
import { createAgentLogger } from "../logger.ts";

const log = createAgentLogger("cache-agent");
const AGENT_ID = `cache-agent-${Date.now()}`;

// Algoritmo simples de similaridade de hash
// Em produção, usar bibliotecas como: jimp, imagehash, node-phash
function calculateHashSimilarity(hash1: string, hash2: string): number {
  if (hash1 === hash2) return 1.0; // Perfeita match

  // Comparar primeiros 24 caracteres (64% do hash SHA-256)
  const prefix1 = hash1.substring(0, 24);
  const prefix2 = hash2.substring(0, 24);

  let matches = 0;
  for (let i = 0; i < prefix1.length; i++) {
    if (prefix1[i] === prefix2[i]) matches++;
  }

  return matches / prefix1.length;
}

async function findSimilarCompletedJobs(
  currentJob: DiagnosisJob,
  threshold: number = config.cache.minSimilarityScore
): Promise<DiagnosisJob | null> {
  try {
    // Buscar jobs completados do mesmo usuário com hash similar
    const { data: completedJobs, error } = await supabase
      .from("diagnosis_jobs")
      .select("*")
      .eq("user_id", currentJob.user_id)
      .eq("status", "completed")
      .neq("id", currentJob.id)
      .not("result", "is", null)
      .order("created_at", { ascending: false })
      .limit(20); // Verificar últimos 20 jobs completados

    if (error) throw error;

    // Encontrar o melhor match
    let bestMatch: DiagnosisJob | null = null;
    let bestScore = 0;

    for (const job of completedJobs) {
      const similarity = calculateHashSimilarity(
        currentJob.photo_hash,
        job.photo_hash
      );

      if (similarity > bestScore && similarity >= threshold) {
        bestScore = similarity;
        bestMatch = job as DiagnosisJob;
      }
    }

    if (bestMatch) {
      log.info(
        {
          currentJobId: currentJob.id,
          matchJobId: bestMatch.id,
          similarity: bestScore,
        },
        "Found similar completed job"
      );
    }

    return bestMatch;
  } catch (error) {
    log.error({ error }, "Failed to find similar jobs");
    return null;
  }
}

async function optimizeCompletedJob(job: DiagnosisJob): Promise<void> {
  try {
    // Se já tem cache, skip
    if (!job.photo_hash) {
      log.debug({ jobId: job.id }, "Job has no photo_hash, skipping");
      return;
    }

    const existingCache = await getCacheResult(job.user_id, job.photo_hash);
    if (existingCache) {
      log.debug({ jobId: job.id }, "Result already cached");
      return;
    }

    // Tentar reutilizar resultado similar
    const similarJob = await findSimilarCompletedJobs(job);

    if (similarJob && similarJob.result) {
      try {
        await saveCacheResult(
          job.user_id,
          job.photo_hash,
          job.id,
          similarJob.result
        );

        // Atualizar job para indicar reuso
        await supabase
          .from("diagnosis_jobs")
          .update({
            error_message: `Reused from similar job ${similarJob.id}`,
          })
          .eq("id", job.id);

        log.info(
          {
            jobId: job.id,
            reuseFromJobId: similarJob.id,
          },
          "Cached similar result"
        );
      } catch (cacheError) {
        log.warn(
          { jobId: job.id, error: cacheError },
          "Failed to cache similar result"
        );
      }
    } else {
      // Cachear resultado original
      if (job.result) {
        try {
          await saveCacheResult(
            job.user_id,
            job.photo_hash,
            job.id,
            job.result
          );

          log.info({ jobId: job.id }, "Cached original result");
        } catch (cacheError) {
          log.warn(
            { jobId: job.id, error: cacheError },
            "Failed to cache original result"
          );
        }
      }
    }
  } catch (error) {
    log.error({ jobId: job.id, error }, "Failed to optimize job");
  }
}

async function cleanExpiredCache(): Promise<void> {
  try {
    const expiryDate = new Date();
    expiryDate.setDate(expiryDate.getDate() - config.cache.ttlDays);

    const { error, count } = await supabase
      .from("job_cache")
      .delete()
      .lt("expires_at", expiryDate.toISOString());

    if (error) throw error;

    log.info({ deletedCount: count }, "Cleaned expired cache entries");
  } catch (error) {
    log.error({ error }, "Failed to clean cache");
  }
}

async function optimizeRecentJobs(): Promise<void> {
  try {
    // Buscar jobs completados nos últimos 10 minutos que não têm cache ainda
    const tenMinutesAgo = new Date(Date.now() - 10 * 60 * 1000).toISOString();

    const { data: jobs, error } = await supabase
      .from("diagnosis_jobs")
      .select("*")
      .eq("status", "completed")
      .gte("created_at", tenMinutesAgo)
      .order("created_at", { ascending: false })
      .limit(50);

    if (error) throw error;

    log.info({ jobCount: jobs?.length ?? 0 }, "Found recent completed jobs");

    for (const job of jobs ?? []) {
      await optimizeCompletedJob(job as DiagnosisJob);
    }
  } catch (error) {
    log.error({ error }, "Failed to optimize recent jobs");
  }
}

async function runAgent(): Promise<void> {
  log.info({ agentId: AGENT_ID }, "Starting cache agent");

  // Loop rodando a cada minuto
  while (true) {
    try {
      log.debug("Cache optimization cycle starting");

      await optimizeRecentJobs();
      await cleanExpiredCache();

      log.debug("Cache optimization cycle completed");

      // Esperar 1 minuto antes da próxima iteração
      await new Promise((resolve) => setTimeout(resolve, 60000));
    } catch (error) {
      log.error(
        { error: (error as Error).message },
        "Unexpected error in cache agent"
      );
      await new Promise((resolve) => setTimeout(resolve, 30000)); // Retry em 30s
    }
  }
}

// Start agent
if (import.meta.main) {
  runAgent().catch((error) => {
    log.fatal({ error }, "Cache agent crashed");
    process.exit(1);
  });
}

export { runAgent };
