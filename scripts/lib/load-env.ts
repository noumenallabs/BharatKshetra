import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

/**
 * Load key-value pairs from a `.env.local` file into `process.env`.
 *
 * - Missing or unreadable files are ignored silently.
 * - Existing environment variables (including explicit empty strings) are never overwritten.
 * - Values are trimmed before stripping matching single or double quotes.
 */
export function loadEnvLocal(
  envPath: string = join(process.cwd(), ".env.local"),
): void {
  try {
    if (!existsSync(envPath)) return;
    for (const line of readFileSync(envPath, "utf8").split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/);
      if (!m || process.env[m[1]] !== undefined) continue;
      let v = m[2].trim();
      if (
        v.length >= 2 &&
        ((v.startsWith('"') && v.endsWith('"')) ||
          (v.startsWith("'") && v.endsWith("'")))
      ) {
        v = v.slice(1, -1);
      }
      process.env[m[1]] = v;
    }
  } catch {
    /* ignore */
  }
}

loadEnvLocal();
