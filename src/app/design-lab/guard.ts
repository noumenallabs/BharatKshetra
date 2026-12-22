/**
 * Determines whether the development-only `/design-lab` route should be served.
 * Production builds return 404 unless `ENABLE_DESIGN_LAB="true"` is explicitly set.
 */
export function isDesignLabEnabled(
  env: Record<string, string | undefined> = process.env,
): boolean {
  if (env.NODE_ENV !== "production") {
    return true;
  }
  return env.ENABLE_DESIGN_LAB === "true";
}
