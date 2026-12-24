import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import prettier from "prettier";

// Keep the existing formatting backlog from growing. Once a file is formatted,
// the next branch base automatically makes it part of the strict gate.
const base = process.env.FORMAT_BASE || "origin/main";
const git = (...args) =>
  execFileSync("git", args, { encoding: "utf8", maxBuffer: 16 * 1024 * 1024 });
const paths = git("diff", "--name-only", "--diff-filter=ACMR", "-z", base, "--")
  .split("\0")
  .filter(Boolean);
const previous = new Set(
  git("ls-tree", "-r", "--name-only", "-z", base).split("\0"),
);
for (const path of paths) {
  if (path === "pnpm-lock.yaml" || path.startsWith("scripts/fixtures/"))
    continue;
  const info = await prettier.getFileInfo(path, {
    ignorePath: ".prettierignore",
  });
  if (info.ignored || !info.inferredParser) continue;
  const options = { filepath: path, ...(await prettier.resolveConfig(path)) };
  if (await prettier.check(readFileSync(path, "utf8"), options)) continue;
  if (
    previous.has(path) &&
    !(await prettier.check(git("show", base + ":" + path), options))
  )
    continue;
  console.error(`Format required: ${path}`);
  process.exitCode = 1;
}
