import type { PoolConfig } from "pg";

/** node-postgres lets URL SSL options override the explicit TLS object. */
export function connectionOptions(connectionString: string): PoolConfig {
  const url = new URL(connectionString);
  const local = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
  const tls =
    (process.env.NODE_ENV === "production" && !local) ||
    process.env.DATABASE_SSL === "true" ||
    (url.searchParams.has("sslmode") &&
      url.searchParams.get("sslmode") !== "disable") ||
    ["true", "1"].includes(url.searchParams.get("ssl") ?? "");
  for (const name of [
    "ssl",
    "sslmode",
    "sslcert",
    "sslkey",
    "sslrootcert",
    "uselibpqcompat",
    "host",
    "hostaddr",
  ]) {
    url.searchParams.delete(name);
  }
  const ca = process.env.DATABASE_SSL_CA?.replace(/\\n/g, "\n");
  return {
    connectionString: url.toString(),
    ssl: tls ? { rejectUnauthorized: true, ...(ca ? { ca } : {}) } : false,
  };
}
