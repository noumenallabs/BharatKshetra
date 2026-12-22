import { sql, type RawBuilder } from "kysely";

/**
 * True when the temple whose id column is `idColumn` belongs to at least one
 * tradition whose slug is in `slugs`.
 *
 * Returns `FALSE` when `slugs` is empty so callers never emit invalid `IN ()` SQL.
 */
export function hasTradition(
  idColumn: string,
  slugs: readonly string[],
): RawBuilder<boolean> {
  if (slugs.length === 0) return sql<boolean>`FALSE`;
  return sql<boolean>`EXISTS (
    SELECT 1
    FROM temple_traditions tt
    INNER JOIN traditions tr ON tr.id = tt.tradition_id
    WHERE tt.temple_id = ${sql.ref(idColumn)}
      AND tr.slug IN (${sql.join(slugs.map((v) => sql`${v}`))})
  )`;
}

/**
 * True when the temple whose id column is `idColumn` belongs to at least one
 * setting whose slug is in `slugs`.
 *
 * Returns `FALSE` when `slugs` is empty so callers never emit invalid `IN ()` SQL.
 */
export function hasSetting(
  idColumn: string,
  slugs: readonly string[],
): RawBuilder<boolean> {
  if (slugs.length === 0) return sql<boolean>`FALSE`;
  return sql<boolean>`EXISTS (
    SELECT 1
    FROM temple_settings ts
    INNER JOIN settings s ON s.id = ts.setting_id
    WHERE ts.temple_id = ${sql.ref(idColumn)}
      AND s.slug IN (${sql.join(slugs.map((v) => sql`${v}`))})
  )`;
}

/**
 * True when the temple whose id column is `idColumn` has at least one facility
 * whose slug is in `slugs` with status `'available'` or `'limited'`.
 *
 * Returns `FALSE` when `slugs` is empty so callers never emit invalid `IN ()` SQL.
 */
export function hasFacility(
  idColumn: string,
  slugs: readonly string[],
): RawBuilder<boolean> {
  if (slugs.length === 0) return sql<boolean>`FALSE`;
  return sql<boolean>`EXISTS (
    SELECT 1
    FROM temple_facilities tf
    INNER JOIN facility_types ft ON ft.id = tf.facility_id
    WHERE tf.temple_id = ${sql.ref(idColumn)}
      AND ft.slug IN (${sql.join(slugs.map((v) => sql`${v}`))})
      AND tf.status IN ('available', 'limited')
  )`;
}
