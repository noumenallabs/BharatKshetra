/**
 * Structured JSON logging with request correlation.
 * - Redacts passwords, tokens, authorization, cookies, emails, etc.
 * - `createModuleLogger(module)` returns a child logger that always includes
 *   the module name and propagates `x-request-id` when supplied via context.
 *
 * Usage:
 *   import { logger, createModuleLogger } from '@/lib/logger';
 *   logger.info({ requestId, userId }, 'User logged in');
 *   const log = createModuleLogger('ingest/osm');
 *   log.warn({ durationMs: 1200 }, 'OSM fetch slow');
 */

export type LogLevel = "debug" | "info" | "warn" | "error" | "fatal";

export interface LogContext {
  requestId?: string;
  userId?: string;
  module?: string;
  action?: string;
  durationMs?: number;
  route?: string;
  statusCode?: number;
  // allow arbitrary safe context
  [key: string]: unknown;
}

const REDACTED = "[REDACTED]";

// Keys / patterns that must never be logged in plain text
const SENSITIVE_KEY_RE =
  /password|passwd|secret|token|authorization|cookie|auth|sentry|dsn|api[-_]?key|private|credential|ssn|credit/i;

const SENSITIVE_VALUE_RE_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Exact key denylist (lowercased) — supplements the pattern above
const SENSITIVE_EXACT = new Set([
  "password",
  "passwd",
  "secret",
  "token",
  "access_token",
  "refresh_token",
  "id_token",
  "authorization",
  "cookie",
  "cookies",
  "set-cookie",
  "email",
  "phone",
  "phone_number",
  "ssn",
  "credit_card",
  "creditcard",
]);

function isSensitiveKey(key: string): boolean {
  const lower = key.toLowerCase();
  if (SENSITIVE_EXACT.has(lower)) return true;
  return SENSITIVE_KEY_RE.test(key);
}

function redactValue(key: string, value: unknown): unknown {
  if (isSensitiveKey(key)) return REDACTED;
  if (typeof value === "string") {
    if (SENSITIVE_VALUE_RE_EMAIL.test(value)) return REDACTED;
    if (/^Bearer\s+/i.test(value)) return REDACTED;
  }
  return value;
}

/** Deep-redact an arbitrary payload; preserves structure. */
export function redactDeep<T>(input: T): T {
  if (input == null) return input;
  if (typeof input === "string" || typeof input === "number" || typeof input === "boolean") {
    // Top-level string may be an email/bearer; redact at call sites via key-aware path instead.
    return input;
  }
  if (Array.isArray(input)) {
    return input.map((v) => redactDeep(v)) as unknown as T;
  }
  if (typeof input === "object") {
    const src = input as Record<string, unknown>;
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(src)) {
      const redactedKeyValue = redactValue(k, v);
      if (redactedKeyValue === REDACTED) {
        out[k] = REDACTED;
      } else if (v !== null && typeof v === "object") {
        out[k] = redactDeep(v);
      } else if (typeof v === "string" && SENSITIVE_VALUE_RE_EMAIL.test(v)) {
        out[k] = REDACTED;
      } else if (typeof v === "string" && /^Bearer\s+/i.test(v)) {
        out[k] = REDACTED;
      } else {
        out[k] = v;
      }
    }
    return out as T;
  }
  return input;
}

function safeContext(ctx: LogContext = {}): Record<string, unknown> {
  // Shallow redact at the top level via key-aware check, then deep for nested objects
  const redacted = redactDeep(ctx) as Record<string, unknown>;
  return redacted;
}

// ---------------------------------------------------------------------------
// Structured logger interface
// ---------------------------------------------------------------------------

type StructuredLogger = {
  debug: (obj: unknown, msg?: string) => void;
  info: (obj: unknown, msg?: string) => void;
  warn: (obj: unknown, msg?: string) => void;
  error: (obj: unknown, msg?: string) => void;
  fatal: (obj: unknown, msg?: string) => void;
  child: (bindings: Record<string, unknown>) => StructuredLogger;
  level: string;
};

function writeLog(level: LogLevel, message: string, ctx: LogContext): void {
  const payload = {
    timestamp: new Date().toISOString(),
    service: "dvara-web",
    env: process.env.NODE_ENV ?? "development",
    level,
    message,
    ...safeContext(ctx),
  };
  const line = JSON.stringify(payload);
  if (level === "error" || level === "fatal") console.error(line);
  else if (level === "warn") console.warn(line);
  else if (level === "debug") console.debug(line);
  else console.log(line);
}

export const logger: {
  debug: (ctx: LogContext | string, msg?: string) => void;
  info: (ctx: LogContext | string, msg?: string) => void;
  warn: (ctx: LogContext | string, msg?: string) => void;
  error: (ctx: LogContext | string, msg?: string) => void;
  fatal: (ctx: LogContext | string, msg?: string) => void;
  child: (bindings: Record<string, unknown>) => StructuredLogger;
  level: string;
} = {
  get level() {
    return process.env.LOG_LEVEL ?? "info";
  },
  set level(_v: string) {
    // no-op for fallback
  },
  debug(ctx: LogContext | string, msg?: string) {
    if (typeof ctx === "string") return writeLog("debug", ctx, {});
    writeLog("debug", msg ?? "", ctx as LogContext);
  },
  info(ctx: LogContext | string, msg?: string) {
    if (typeof ctx === "string") return writeLog("info", ctx, {});
    writeLog("info", msg ?? "", ctx as LogContext);
  },
  warn(ctx: LogContext | string, msg?: string) {
    if (typeof ctx === "string") return writeLog("warn", ctx, {});
    writeLog("warn", msg ?? "", ctx as LogContext);
  },
  error(ctx: LogContext | string, msg?: string) {
    if (typeof ctx === "string") return writeLog("error", ctx, {});
    writeLog("error", msg ?? "", ctx as LogContext);
  },
  fatal(ctx: LogContext | string, msg?: string) {
    if (typeof ctx === "string") return writeLog("fatal", ctx, {});
    writeLog("fatal", msg ?? "", ctx as LogContext);
  },
  child(bindings: Record<string, unknown>): StructuredLogger {
    const safeBindings = safeContext(bindings as LogContext);
    // Fallback child: closes over bindings
    const childBindings = safeBindings;
    return {
      debug: (obj: unknown, msg?: string) =>
        writeLog("debug", (msg as string) ?? String(obj), {
          ...(childBindings as LogContext),
          ...((obj as LogContext) ?? {}),
        }),
      info: (obj: unknown, msg?: string) =>
        writeLog("info", (msg as string) ?? String(obj), {
          ...(childBindings as LogContext),
          ...((obj as LogContext) ?? {}),
        }),
      warn: (obj: unknown, msg?: string) =>
        writeLog("warn", (msg as string) ?? String(obj), {
          ...(childBindings as LogContext),
          ...((obj as LogContext) ?? {}),
        }),
      error: (obj: unknown, msg?: string) =>
        writeLog("error", (msg as string) ?? String(obj), {
          ...(childBindings as LogContext),
          ...((obj as LogContext) ?? {}),
        }),
      fatal: (obj: unknown, msg?: string) =>
        writeLog("fatal", (msg as string) ?? String(obj), {
          ...(childBindings as LogContext),
          ...((obj as LogContext) ?? {}),
        }),
      child: (more: Record<string, unknown>) =>
        logger.child({ ...childBindings, ...safeContext(more as LogContext) }),
      level: "info",
    };
  },
};

/**
 * Create a module-scoped child logger. Always includes `module` in every line,
 * and merges any `baseContext` (e.g. requestId) supplied by the caller.
 */
export function createModuleLogger(
  moduleName: string,
  baseContext: LogContext = {}
): StructuredLogger {
  const bindings: LogContext = { module: moduleName, ...safeContext(baseContext) };
  return logger.child(bindings);
}

// Convenience re-export for callers that already have a requestId
export function withRequestId(requestId: string, moduleName?: string): StructuredLogger {
  if (moduleName) return createModuleLogger(moduleName, { requestId });
  return logger.child({ requestId });
}
