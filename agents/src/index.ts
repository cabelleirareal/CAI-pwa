// index.ts - Orchestrator principal dos agentes

import { validateConfig } from "./config.ts";
import { config } from "./config.ts";
import { logger } from "./logger.ts";
import { runAgent as runDiagnosisAgent } from "./agents/diagnosis-agent.ts";
import { runAgent as runCacheAgent } from "./agents/cache-agent.ts";
import { runAgent as runNotifierAgent } from "./agents/notifier-agent.ts";
import { runAgent as runSchedulerAgent } from "./agents/scheduler-agent.ts";

const log = logger.child({ service: "orchestrator" });

async function startAllAgents(): Promise<void> {
  log.info("🚀 Starting CAI Multiagent System");

  // Validar configuração
  const errors = validateConfig();
  if (errors.length > 0) {
    log.fatal({ errors }, "Configuration validation failed");
    process.exit(1);
  }

  log.info("✅ Configuration validated");
  log.info(
    {
      diagnosisWorkers: config.workers.diagnosisCount,
      diagnosisBatchSize: config.workers.diagnosisBatchSize,
    },
    "Worker configuration loaded"
  );

  // Iniciar todos os agentes em paralelo
  const diagnosisAgents = Array.from({ length: config.workers.diagnosisCount }, (_, index) => ({
    name: `Diagnosis Agent #${index + 1}`,
    run: () => runDiagnosisAgent(`worker-${index + 1}`),
  }));

  const agents = [
    ...diagnosisAgents,
    {
      name: "Cache Agent",
      run: runCacheAgent,
    },
    {
      name: "Notifier Agent",
      run: runNotifierAgent,
    },
    {
      name: "Scheduler Agent",
      run: runSchedulerAgent,
    },
  ];

  const promises = agents.map(async (agent) => {
    try {
      log.info({ agent: agent.name }, `Starting ${agent.name}`);
      await agent.run();
    } catch (error) {
      log.fatal(
        { agent: agent.name, error: (error as Error).message },
        `${agent.name} crashed`
      );
      process.exit(1);
    }
  });

  // Aguardar (nunca resolve, agents rodam infinito)
  await Promise.all(promises);
}

// Handle graceful shutdown
process.on("SIGTERM", () => {
  log.info("Received SIGTERM, shutting down gracefully...");
  process.exit(0);
});

process.on("SIGINT", () => {
  log.info("Received SIGINT, shutting down gracefully...");
  process.exit(0);
});

// Start
startAllAgents().catch((error) => {
  log.fatal({ error }, "Failed to start agents");
  process.exit(1);
});
