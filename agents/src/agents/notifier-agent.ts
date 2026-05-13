// notifier-agent.ts - Agent que notifica usuários sobre conclusão de jobs
// Implementa WebSocket broadcasting e atualização de dados relacionadas

import { supabase, DiagnosisJob } from "../db.ts";
import { createAgentLogger } from "../logger.ts";

const log = createAgentLogger("notifier-agent");
const AGENT_ID = `notifier-agent-${Date.now()}`;

// Simular registro de WebSocket connections
// Em produção, usar biblioteca como Socket.io ou Pusher
const activeConnections = new Map<
  string,
  { sessionId: string; sendMessage: (msg: unknown) => void }[]
>();

async function notifyCompletedjob(job: DiagnosisJob): Promise<void> {
  try {
    const message = {
      type: "diagnosis.completed",
      job_id: job.id,
      status: "completed",
      result: job.result,
      processing_time_ms: job.processing_time_ms,
      timestamp: new Date().toISOString(),
    };

    // Note: Realtime subscriptions are handled client-side via Supabase.channel()
    // This agent logs the completion for monitoring purposes
    log.debug({ message }, "Job completion ready for client notification");

    log.info(
      { jobId: job.id, userId: job.user_id },
      "Job completion notification sent"
    );

    // Se tiver WebSocket connections ativas para este usuário, notificar
    const userConnections = activeConnections.get(job.user_id) || [];
    for (const conn of userConnections) {
      try {
        conn.sendMessage(message);
      } catch (error) {
        log.warn({ connectionId: conn.sessionId }, "Failed to send message");
      }
    }

    // Atualizar tabela de chat_sessions se aplicável
    await updateRelatedChatSessions(job);
  } catch (error) {
    log.error(
      { jobId: job.id, error: (error as Error).message },
      "Failed to notify job completion"
    );
  }
}

async function notifyFailedJob(job: DiagnosisJob): Promise<void> {
  try {
    const message = {
      type: "diagnosis.failed",
      job_id: job.id,
      status: "failed",
      error: job.error_message,
      attempts: job.attempts,
      timestamp: new Date().toISOString(),
    };

    log.warn(
      { jobId: job.id, userId: job.user_id, error: job.error_message },
      "Job failure notification sent"
    );

    // Se tiver WebSocket connections ativas, notificar
    const userConnections = activeConnections.get(job.user_id) || [];
    for (const conn of userConnections) {
      try {
        conn.sendMessage(message);
      } catch (error) {
        log.warn({ connectionId: conn.sessionId }, "Failed to send error message");
      }
    }
  } catch (error) {
    log.error(
      { jobId: job.id, error: (error as Error).message },
      "Failed to notify job failure"
    );
  }
}

async function updateRelatedChatSessions(job: DiagnosisJob): Promise<void> {
  try {
    // Se o resultado foi usado em uma sessão de chat, atualizar
    const { data: chatSessions, error } = await supabase
      .from("chat_sessions")
      .select("id")
      .eq("user_id", job.user_id)
      .order("updated_at", { ascending: false })
      .limit(1);

    if (error) {
      log.warn({ error }, "Failed to fetch chat sessions");
      return;
    }

    if (chatSessions && chatSessions.length > 0) {
      const sessionId = chatSessions[0].id;

      // Inserir mensagem do assistente com resultado do diagnóstico
      if (job.status === "completed" && job.result) {
        const resultSummary = typeof job.result === "object"
          ? JSON.stringify(job.result, null, 2)
          : String(job.result);

        await supabase.from("chat_messages").insert([
          {
            session_id: sessionId,
            role: "assistant",
            content: `📊 Diagnóstico concluído:\n\n${resultSummary}`,
          },
        ]);

        log.info(
          { jobId: job.id, sessionId },
          "Added diagnosis result to chat"
        );
      }
    }
  } catch (error) {
    log.warn(
      { jobId: job.id, error: (error as Error).message },
      "Failed to update chat sessions"
    );
  }
}

async function processRecentCompletedJobs(): Promise<void> {
  try {
    // Buscar jobs completados nos últimos 5 minutos que ainda não foram notificados
    // (verificar se temos um campo "notified" na DB ou usar updated_at)
    const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000).toISOString();

    const { data: jobs, error } = await supabase
      .from("diagnosis_jobs")
      .select("*")
      .eq("status", "completed")
      .gte("updated_at", fiveMinutesAgo)
      .order("updated_at", { ascending: false })
      .limit(20);

    if (error) throw error;

    log.info({ jobCount: jobs?.length ?? 0 }, "Found completed jobs to notify");

    for (const job of jobs ?? []) {
      await notifyCompletedjob(job as DiagnosisJob);
    }
  } catch (error) {
    log.error({ error }, "Failed to process completed jobs");
  }
}

async function processRecentFailedJobs(): Promise<void> {
  try {
    // Buscar jobs falhados nos últimos 5 minutos
    const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000).toISOString();

    const { data: jobs, error } = await supabase
      .from("diagnosis_jobs")
      .select("*")
      .eq("status", "failed")
      .gte("updated_at", fiveMinutesAgo)
      .order("updated_at", { ascending: false })
      .limit(20);

    if (error) throw error;

    log.info({ jobCount: jobs?.length ?? 0 }, "Found failed jobs to notify");

    for (const job of jobs ?? []) {
      await notifyFailedJob(job as DiagnosisJob);
    }
  } catch (error) {
    log.error({ error }, "Failed to process failed jobs");
  }
}

async function runAgent(): Promise<void> {
  log.info({ agentId: AGENT_ID }, "Starting notifier agent");

  // Loop rodando a cada 10 segundos
  while (true) {
    try {
      log.debug("Notification cycle starting");

      await processRecentCompletedJobs();
      await processRecentFailedJobs();

      log.debug("Notification cycle completed");

      // Esperar 10s antes da próxima iteração
      await new Promise((resolve) => setTimeout(resolve, 10000));
    } catch (error) {
      log.error(
        { error: (error as Error).message },
        "Unexpected error in notifier agent"
      );
      await new Promise((resolve) => setTimeout(resolve, 30000));
    }
  }
}

// Funções auxiliares para gerenciar WebSocket connections (para uso em servidor HTTP)
export function registerConnection(
  userId: string,
  sessionId: string,
  sendMessage: (msg: unknown) => void
): void {
  if (!activeConnections.has(userId)) {
    activeConnections.set(userId, []);
  }

  activeConnections.get(userId)!.push({ sessionId, sendMessage });
  log.info({ userId, sessionId }, "WebSocket connection registered");
}

export function unregisterConnection(userId: string, sessionId: string): void {
  const connections = activeConnections.get(userId);
  if (connections) {
    const index = connections.findIndex((c) => c.sessionId === sessionId);
    if (index >= 0) {
      connections.splice(index, 1);
      log.info({ userId, sessionId }, "WebSocket connection unregistered");
    }
  }
}

// Start agent
if (import.meta.main) {
  runAgent().catch((error) => {
    log.fatal({ error }, "Notifier agent crashed");
    process.exit(1);
  });
}

export { runAgent };
