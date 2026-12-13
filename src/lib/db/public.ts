import { Kysely, PostgresDialect, CompiledQuery } from "kysely";
import pg from "pg";
import { connectionOptions } from "./connection";

let reader: Kysely<never> | undefined;

export function getPublicDb() {
  if (reader) return reader;
  const url =
    process.env.PUBLIC_DATABASE_URL ||
    (process.env.NODE_ENV !== "production" && process.env.DATABASE_URL);
  if (!url) throw new Error("Missing PUBLIC_DATABASE_URL");
  const pool = new pg.Pool({
    ...connectionOptions(url),
    allowExitOnIdle: true,
  });
  reader = new Kysely<never>({
    dialect: new PostgresDialect({
      pool,
      async onCreateConnection(connection) {
        await connection.executeQuery(CompiledQuery.raw("SET ROLE bk_public"));
      },
    }),
  });
  return reader;
}

export async function closePublicDb() {
  await reader?.destroy();
  reader = undefined;
}
