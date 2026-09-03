/**
 * @deprecated Use `createModuleLogger` / `logger` from `@/lib/logger` directly.
 * Thin wrapper around the canonical structured logger — preserves backward-compat
 * for callers importing `logStructured` while delegating PII-safe redaction,
 * module correlation, and pino handling to the single source of truth.
 */
import { logger } from "@/lib/logger";
import type { LogContext } from "@/lib/logger";

export type { LogContext };

export function logStructured(
  level: "INFO" | "WARN" | "ERROR",
  message: string,
  context: LogContext = {}
): void {
  const normalized = level.toLowerCase() as "info" | "warn" | "error";
  // logger handles redaction + pino fallback; preserve call-site context
  if (normalized === "error") logger.error(context, message);
  else if (normalized === "warn") logger.warn(context, message);
  else logger.info(context, message);
}
