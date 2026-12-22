import { afterEach, test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { loadEnvLocal } from "../../scripts/lib/load-env";

const TEST_KEYS = [
  "LOAD_ENV_TEST_PLAIN",
  "LOAD_ENV_TEST_DOUBLE",
  "LOAD_ENV_TEST_SINGLE",
  "LOAD_ENV_TEST_TRAILING",
  "LOAD_ENV_TEST_CRLF",
  "LOAD_ENV_TEST_EQUALS",
  "LOAD_ENV_TEST_EMPTY",
  "LOAD_ENV_TEST_MISMATCH",
  "LOAD_ENV_TEST_SINGLE_QUOTE_CHAR",
  "LOAD_ENV_TEST_OVERRIDE",
  "LOAD_ENV_TEST_EMPTY_OVERRIDE",
  "LOAD_ENV_TEST_COMMENTED",
  "LOAD_ENV_TEST_SIDE_EFFECT",
];

const tempDirs: string[] = [];

function makeTempDir(): string {
  const dir = mkdtempSync(join(tmpdir(), "bharatkshetra-load-env-"));
  tempDirs.push(dir);
  return dir;
}

afterEach(() => {
  for (const key of TEST_KEYS) {
    delete process.env[key];
  }
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir) rmSync(dir, { recursive: true, force: true });
  }
});

test("loadEnvLocal returns cleanly when the target file does not exist", () => {
  const dir = makeTempDir();
  assert.doesNotThrow(() => {
    loadEnvLocal(join(dir, "does-not-exist.env"));
  });
});

test("loadEnvLocal returns cleanly when the target path is unreadable (e.g. a directory)", () => {
  const dir = makeTempDir();
  assert.doesNotThrow(() => {
    loadEnvLocal(dir);
  });
});

test("loadEnvLocal parses unquoted, double-quoted, and single-quoted values", () => {
  const dir = makeTempDir();
  const envFile = join(dir, ".env.local");
  writeFileSync(
    envFile,
    [
      "LOAD_ENV_TEST_PLAIN=plain-value",
      'LOAD_ENV_TEST_DOUBLE="  double quoted  "',
      "LOAD_ENV_TEST_SINGLE='  single quoted  '",
      "LOAD_ENV_TEST_EQUALS=postgres://user:pass@localhost/db?sslmode=require",
      "LOAD_ENV_TEST_EMPTY=",
      "LOAD_ENV_TEST_MISMATCH=\"unclosed'",
      'LOAD_ENV_TEST_SINGLE_QUOTE_CHAR="',
    ].join("\n"),
    "utf8",
  );

  loadEnvLocal(envFile);

  assert.equal(process.env.LOAD_ENV_TEST_PLAIN, "plain-value");
  assert.equal(process.env.LOAD_ENV_TEST_DOUBLE, "  double quoted  ");
  assert.equal(process.env.LOAD_ENV_TEST_SINGLE, "  single quoted  ");
  assert.equal(
    process.env.LOAD_ENV_TEST_EQUALS,
    "postgres://user:pass@localhost/db?sslmode=require",
  );
  assert.equal(process.env.LOAD_ENV_TEST_EMPTY, "");
  assert.equal(process.env.LOAD_ENV_TEST_MISMATCH, "\"unclosed'");
  assert.equal(process.env.LOAD_ENV_TEST_SINGLE_QUOTE_CHAR, '"');
});

test("loadEnvLocal trims trailing spaces and carriage returns before stripping quotes", () => {
  const dir = makeTempDir();
  const envFile = join(dir, ".env.local");
  writeFileSync(
    envFile,
    [
      'LOAD_ENV_TEST_TRAILING = "trimmed-value"   \t  ',
      "LOAD_ENV_TEST_CRLF = 'crlf-value'  ",
    ].join("\r\n") + "\r\n",
    "utf8",
  );

  loadEnvLocal(envFile);

  assert.equal(process.env.LOAD_ENV_TEST_TRAILING, "trimmed-value");
  assert.equal(process.env.LOAD_ENV_TEST_CRLF, "crlf-value");
});

test("loadEnvLocal ignores comments and blank lines", () => {
  const dir = makeTempDir();
  const envFile = join(dir, ".env.local");
  writeFileSync(
    envFile,
    [
      "",
      "   ",
      "# LOAD_ENV_TEST_COMMENTED=from-comment",
      "   # LOAD_ENV_TEST_COMMENTED=from-indented-comment",
      "LOAD_ENV_TEST_PLAIN=active",
    ].join("\n"),
    "utf8",
  );

  loadEnvLocal(envFile);

  assert.equal(process.env.LOAD_ENV_TEST_COMMENTED, undefined);
  assert.equal(process.env.LOAD_ENV_TEST_PLAIN, "active");
});

test("loadEnvLocal preserves existing shell variables including explicit empty overrides", () => {
  const dir = makeTempDir();
  const envFile = join(dir, ".env.local");
  writeFileSync(
    envFile,
    [
      "LOAD_ENV_TEST_OVERRIDE=from-file",
      "LOAD_ENV_TEST_EMPTY_OVERRIDE=from-file",
      "LOAD_ENV_TEST_PLAIN=from-file",
    ].join("\n"),
    "utf8",
  );

  process.env.LOAD_ENV_TEST_OVERRIDE = "from-shell";
  process.env.LOAD_ENV_TEST_EMPTY_OVERRIDE = "";

  loadEnvLocal(envFile);

  assert.equal(process.env.LOAD_ENV_TEST_OVERRIDE, "from-shell");
  assert.equal(process.env.LOAD_ENV_TEST_EMPTY_OVERRIDE, "");
  assert.equal(process.env.LOAD_ENV_TEST_PLAIN, "from-file");
});

test("importing scripts/lib/load-env loads .env.local from cwd as a side effect", () => {
  const dir = makeTempDir();
  writeFileSync(
    join(dir, ".env.local"),
    'LOAD_ENV_TEST_SIDE_EFFECT="loaded-on-import"\r\n',
    "utf8",
  );

  const require = createRequire(import.meta.url);
  const tsxLoaderUrl = pathToFileURL(require.resolve("tsx")).href;
  const moduleUrl = pathToFileURL(
    join(process.cwd(), "scripts", "lib", "load-env.ts"),
  ).href;
  const output = execFileSync(
    process.execPath,
    [
      "--import",
      tsxLoaderUrl,
      "--input-type=module",
      "-e",
      `import ${JSON.stringify(moduleUrl)}; process.stdout.write(process.env.LOAD_ENV_TEST_SIDE_EFFECT ?? "");`,
    ],
    {
      cwd: dir,
      encoding: "utf8",
      env: { ...process.env, LOAD_ENV_TEST_SIDE_EFFECT: undefined },
    },
  );

  assert.equal(output, "loaded-on-import");
});
