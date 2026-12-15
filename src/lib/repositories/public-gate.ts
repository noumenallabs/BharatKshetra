import { sql } from "kysely";

/**
 * True when the temple whose id column is `idColumn` is in the public projection.
 *
 * `public_places` is filled by the v009/v014 triggers: a temple is projected
 * only while it is published and carries a source URL and license. Public reads
 * require this in addition to `status = 'published'`, so both must hold.
 */
export function inPublicProjection(idColumn: string) {
  return sql<boolean>`EXISTS (SELECT 1 FROM public_places pp WHERE pp.id = ${sql.ref(idColumn)})`;
}
