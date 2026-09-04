import { logStructured } from "../observability/telemetry";
import { readFileSync, existsSync } from "fs";
import { join } from "path";

export async function checkOpenApi(): Promise<boolean> {
  logStructured("INFO", "Validating OpenAPI 3.1 contract for Dvara REST v1");

  const specPath = join(process.cwd(), "openapi.yaml");
  if (!existsSync(specPath)) {
    logStructured("ERROR", `OpenAPI spec not found at ${specPath}. Run pnpm openapi:generate`);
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
    logStructured("ERROR", `OpenAPI spec missing sections: ${missing.join(", ")}`);
    return false;
  }

  // Check Zod schemas are referenced (heuristic)
  const hasSchemas = raw.includes("TempleSummary") || raw.includes("TempleFilter");
  if (!hasSchemas) {
    logStructured("WARN", "OpenAPI spec does not appear to reference Zod-generated schemas");
  }

  logStructured("INFO", `OpenAPI 3.1 validation passed (${raw.length} bytes)`);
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
