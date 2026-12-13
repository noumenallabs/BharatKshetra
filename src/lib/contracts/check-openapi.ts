import { readFileSync, writeFileSync } from "node:fs";
import { isDeepStrictEqual } from "node:util";
import { parse, stringify } from "yaml";
import { z } from "zod";
import { correctionSubmissionSchema } from "../validations";
import {
  stateListSchema,
  correctionAcceptedSchema,
  catalogVersionSchema,
  placeResponseSchema,
  placeListSchema,
} from "../domain/place";

const operations = [
  ["/api/v1/states", "StateList", stateListSchema],
  ["/api/v1/places", "PlaceList", placeListSchema],
  ["/api/v1/places/{slug}", "PlaceResponse", placeResponseSchema],
  ["/api/v1/catalog-version", "CatalogVersion", catalogVersionSchema],
] as const;

function parameter(name: string, location: "path" | "query" = "query") {
  return {
    name,
    in: location,
    required: location === "path",
    schema: { type: "string" },
  };
}

function generateCatalog() {
  const schemas: Record<string, unknown> = {
    CorrectionSubmission: z.toJSONSchema(
      correctionSubmissionSchema.extend({
        captchaToken: z
          .string()
          .max(2048)
          .nullable()
          .optional()
          .describe("Required when Turnstile verification is configured."),
      }),
      { io: "input" },
    ),
    CorrectionAccepted: z.toJSONSchema(correctionAcceptedSchema),
    ErrorEnvelope: z.toJSONSchema(
      z.object({
        error: z.object({
          code: z.string(),
          message: z.string(),
          requestId: z.string(),
          fieldErrors: z.record(z.string(), z.string()).optional(),
        }),
      }),
    ),
  };
  const paths: Record<string, unknown> = {};
  for (const [path, name, schema] of operations) {
    const json = z.toJSONSchema(schema, { target: "draft-2020-12" });
    delete json.$schema;
    schemas[name] = json;
    const parameters = path.endsWith("{slug}")
      ? [parameter("slug", "path")]
      : name === "PlaceList"
        ? [
            "state",
            "district",
            "q",
            "cursor",
            "limit",
            "tradition",
            "setting",
            "has_dossier",
          ].map((key) => parameter(key))
        : [];
    paths[path] = {
      get: {
        parameters,
        responses: {
          200: {
            description: name,
            headers: {
              ETag: { schema: { type: "string" } },
              "x-request-id": { schema: { type: "string" } },
            },
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/" + name },
              },
            },
          },
          304: { description: "Not modified" },
          400: { $ref: "#/components/responses/ValidationError" },
          404: { $ref: "#/components/responses/NotFound" },
          503: { $ref: "#/components/responses/InternalError" },
        },
      },
    };
  }
  paths["/api/v1/tiles/{z}/{x}/{y}"] = {
    get: {
      parameters: [
        ...["z", "x", "y"].map((key) => parameter(key, "path")),
        ...[
          "v",
          "state",
          "district",
          "tradition",
          "setting",
          "has_dossier",
        ].map((key) => parameter(key)),
      ],
      responses: {
        200: {
          description: "PostGIS vector tile, layer places",
          content: {
            "application/vnd.mapbox-vector-tile": {
              schema: { type: "string", format: "binary" },
            },
          },
        },
        304: { description: "Not modified" },
        400: { $ref: "#/components/responses/ValidationError" },
        503: { $ref: "#/components/responses/InternalError" },
      },
    },
  };
  paths["/api/v1/corrections"] = {
    post: {
      summary: "Queue a place correction for editorial review",
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: { $ref: "#/components/schemas/CorrectionSubmission" },
          },
        },
      },
      responses: {
        202: {
          description: "Accepted",
          headers: { "x-request-id": { schema: { type: "string" } } },
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/CorrectionAccepted" },
            },
          },
        },
        400: { $ref: "#/components/responses/ValidationError" },
        429: { $ref: "#/components/responses/RateLimited" },
        500: { $ref: "#/components/responses/InternalError" },
        503: { $ref: "#/components/responses/InternalError" },
      },
    },
  };
  return { schemas, paths };
}

export async function checkOpenApi(write = false) {
  const file = "openapi.yaml";
  const spec = parse(readFileSync(file, "utf8"));
  const generated = generateCatalog();
  if (write) {
    Object.assign(spec.paths, generated.paths);
    Object.assign(spec.components.schemas, generated.schemas);
    writeFileSync(file, stringify(spec, { lineWidth: 100 }));
  }
  if (spec.openapi !== "3.1.0") throw new Error("Expected OpenAPI 3.1.0");
  for (const [section, target] of [
    [generated.paths, spec.paths],
    [generated.schemas, spec.components.schemas],
  ] as const) {
    for (const [name, expected] of Object.entries(section)) {
      if (!isDeepStrictEqual(target[name], expected))
        throw new Error(
          "Stale OpenAPI contract for " +
            name +
            ". Run pnpm openapi:check --write",
        );
    }
  }
  for (const [path, operations] of Object.entries(spec.paths)) {
    for (const [method, operation] of Object.entries(
      operations as Record<string, { responses?: unknown }>,
    )) {
      if (
        ["get", "post", "put", "patch", "delete"].includes(method) &&
        !operation.responses
      )
        throw new Error("Missing responses for " + path);
    }
  }
  function validateRefs(value: unknown) {
    if (!value || typeof value !== "object") return;
    for (const [key, item] of Object.entries(value)) {
      if (key === "$ref" && typeof item === "string" && item.startsWith("#/")) {
        const resolved = item
          .slice(2)
          .split("/")
          .reduce((current, part) => current?.[part], spec);
        if (!resolved) throw new Error("Unknown OpenAPI reference " + item);
      } else validateRefs(item);
    }
  }
  validateRefs(spec);
  return true;
}

if (process.argv[1]?.endsWith("check-openapi.ts")) {
  checkOpenApi(process.argv.includes("--write")).catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
}
