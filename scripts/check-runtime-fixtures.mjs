import { readdirSync, readFileSync } from "node:fs";
import { join, resolve, relative } from "node:path";
import ts from "typescript";

function checkDirectory(directory) {
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) {
      checkDirectory(path);
      continue;
    }
    if (!/\.[cm]?[jt]sx?$/.test(path)) continue;
    const file = ts.createSourceFile(
      path,
      readFileSync(path, "utf8"),
      ts.ScriptTarget.Latest,
    );
    function check(node) {
      const specifier =
        ts.isImportDeclaration(node) || ts.isExportDeclaration(node)
          ? node.moduleSpecifier
          : ts.isCallExpression(node) &&
              (node.expression.kind === ts.SyntaxKind.ImportKeyword ||
                node.expression.getText(file) === "require")
            ? node.arguments[0]
            : undefined;
      if (specifier && ts.isStringLiteralLike(specifier)) {
        const name = specifier.text;
        const target = name.startsWith(".")
          ? relative(process.cwd(), resolve(directory, name))
          : name.replace(/^@\//, "src/");
        if (
          /^(src\/data|scripts\/fixtures)(\/|$)|(^|\/)mock-temples(\.|$)/.test(
            target,
          ) ||
          node.getText(file).includes("ALL_MOCK_TEMPLES")
        ) {
          console.error(`${path}: forbidden fixture import ${name}`);
          process.exitCode = 1;
        }
      }
      ts.forEachChild(node, check);
    }
    check(file);
  }
}
for (const directory of ["src/app", "src/components", "src/context"])
  checkDirectory(directory);
