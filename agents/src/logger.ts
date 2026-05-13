// logger.ts - Logger centralizado com Pino

import pino from "pino";
import { config } from "./config.ts";

export const logger = pino({
  level: config.logging.level,
  transport: {
    target: "pino-pretty",
    options: {
      colorize: true,
      translateTime: "HH:MM:ss Z",
      ignore: "pid,hostname",
    },
  },
});

export function createAgentLogger(agentName: string) {
  return logger.child({ agent: agentName });
}
