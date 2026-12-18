import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { formatIngestFeedback } from "../../src/lib/feedback/ingest-messages";

function collectSourceFiles(dir: string): string[] {
  const results: string[] = [];
  for (const entry of readdirSync(dir)) {
    const full = path.join(dir, entry);
    const stat = statSync(full);
    if (stat.isDirectory()) {
      results.push(...collectSourceFiles(full));
    } else if (/\.(ts|tsx|js|jsx)$/.test(entry)) {
      results.push(full);
    }
  }
  return results;
}

describe("Gazetteer feedback kit", () => {
  describe("formatIngestFeedback", () => {
    it("formats single-job success without exposing raw job IDs", () => {
      const result = formatIngestFeedback({
        ok: true,
        status: 200,
        connector: "osm",
        count: 1,
      });
      assert.equal(result.variant, "status");
      assert.match(result.message, /osm connector/i);
      assert.doesNotMatch(result.message, /\b200\b/);
    });

    it("formats multi-job success cleanly", () => {
      const result = formatIngestFeedback({
        ok: true,
        status: 200,
        connector: "wikidata",
        count: 28,
      });
      assert.equal(result.variant, "status");
      assert.match(result.message, /28 ingest jobs/i);
    });

    it("formats sweep success when connector is omitted", () => {
      const result = formatIngestFeedback({ ok: true, status: 200 });
      assert.equal(result.variant, "status");
      assert.match(result.message, /all active connectors/i);
    });

    it("maps 401, 403, 429, 400, 500, and network failures to plain language without raw HTTP status codes", () => {
      const cases = [
        { input: { ok: false, status: 401 }, expect: /session has expired/i },
        {
          input: { ok: false, status: 403 },
          expect: /do not have permission/i,
        },
        { input: { ok: false, status: 429 }, expect: /too many ingest runs/i },
        {
          input: { ok: false, status: 400 },
          expect: /could not be accepted/i,
        },
        {
          input: { ok: false, status: 503 },
          expect: /temporarily unavailable/i,
        },
        {
          input: { ok: false, networkError: true },
          expect: /could not reach the ingest service/i,
        },
      ];

      for (const { input, expect } of cases) {
        const result = formatIngestFeedback(input);
        assert.equal(result.variant, "error");
        assert.match(result.message, expect);
        assert.doesNotMatch(result.message, /\b(400|401|403|429|500|503)\b/);
      }
    });
  });

  describe("repository feedback invariants", () => {
    const repoRoot = path.resolve(process.cwd());

    it("has zero native alert(), confirm(), or prompt() calls in src/", () => {
      const files = collectSourceFiles(path.join(repoRoot, "src"));
      const offenders: string[] = [];
      for (const file of files) {
        const content = readFileSync(file, "utf8");
        if (/\b(?:window\.)?(?:alert|confirm|prompt)\s*\(/.test(content)) {
          offenders.push(path.relative(repoRoot, file));
        }
      }
      assert.deepEqual(offenders, []);
    });

    it("defines root/admin error boundaries and scoped loading boundaries without load animations", () => {
      const requiredBoundaries = [
        "src/app/error.tsx",
        "src/app/global-error.tsx",
        "src/app/admin/error.tsx",
        "src/app/admin/loading.tsx",
        "src/app/search/loading.tsx",
        "src/app/saved/loading.tsx",
      ];

      for (const rel of requiredBoundaries) {
        const full = path.join(repoRoot, rel);
        const content = readFileSync(full, "utf8");
        assert.ok(content.length > 0, `${rel} should exist and be non-empty`);
      }

      // A root src/app/loading.tsx wraps dynamic canonical SSR routes (e.g.
      // /[stateSlug]/temples/[slug]) in a Suspense streaming boundary whose
      // resolved HTML requires JS ($RC) to swap in, violating no-JS SSR.
      assert.equal(
        existsSync(path.join(repoRoot, "src/app/loading.tsx")),
        false,
        "src/app/loading.tsx must not exist at root because it breaks no-JS SSR on canonical routes",
      );

      const skeletonFiles = [
        "src/app/admin/loading.tsx",
        "src/app/search/loading.tsx",
        "src/app/saved/loading.tsx",
        "src/components/feedback/PageSkeleton.tsx",
      ];
      for (const rel of skeletonFiles) {
        const content = readFileSync(path.join(repoRoot, rel), "utf8");
        assert.doesNotMatch(
          content,
          /animate-(pulse|spin|bounce|ping)/,
          `${rel} must not use load animations`,
        );
      }
    });
  });
});
