import { createModuleLogger } from "../logger";
import { readFileSync, existsSync } from "fs";
import { join } from "path";

const log = createModuleLogger("contracts:openapi");

export async function checkOpenApi(): Promise<boolean> {
  log.info({}, "Validating OpenAPI 3.1 contract for Dvara REST v1");

  const specPath = join(process.cwd(), "openapi.yaml");
  if (!existsSync(specPath)) {
    log.error({}, `OpenAPI spec not found at ${specPath}. Run pnpm openapi:generate`);
    return false;
  }

  const raw = readFileSync(specPath, "utf8");
  // Minimal structural checks
  const required = [
    "openapi: 3.1",
    "/api/v1/temples",
    "/api/v1/temples/{templeSlug}",
    "/api/v1/routes",
    "/api/v1/search",
    "/api/v1/corrections",
    "/api/v1/admin",
    "x-request-id",
    "ETag",
  ];
  const missing = required.filter((s) => !raw.includes(s));
  if (missing.length > 0) {
    log.error({}, `OpenAPI spec missing sections: ${missing.join(", ")}`);
    return false;
  }

  // Check Zod schemas are referenced (heuristic)
  const hasSchemas = raw.includes("TempleSummary") || raw.includes("TempleFilter");
  if (!hasSchemas) {
    log.warn({}, "OpenAPI spec does not appear to reference Zod-generated schemas");
  }

  log.info({}, `OpenAPI 3.1 validation passed (${raw.length} bytes)`);
  return true;
}

if (require.main === module || process.argv[1]?.includes("check-openapi")) {
  checkOpenApi()
    .then((ok) => process.exit(ok ? 0 : 1))
    .catch((err) => {
      console.error(err);
      process.exit(1);
    });
}
