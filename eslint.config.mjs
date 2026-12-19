import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import { teluguLangGuardPlugin } from "./eslint/telugu-lang-guard.mjs";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    ".agents/**",
    "docs/**",
    "scripts/**",
  ]),
  {
    files: ["src/**/*.tsx"],
    ignores: ["src/context/LanguageContext.tsx"],
    plugins: {
      bharatkshetra: teluguLangGuardPlugin,
    },
    rules: {
      "bharatkshetra/require-telugu-lang": "error",
    },
  },
  {
    files: ["src/lib/ingest/connectors/**"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          paths: [
            {
              name: "kysely",
              message:
                "Connectors must not import kysely — delegate to repositories via normalize().",
            },
            {
              name: "@/lib/db",
              message:
                "Connectors must not import @/lib/db directly — use repositories.",
            },
          ],
        },
      ],
    },
  },
  {
    files: ["tests/visual/**", "scripts/visual-capture.ts"],
    rules: {
      "@typescript-eslint/ban-ts-comment": "off",
    },
  },
  {
    files: ["instrumentation.ts", "src/app/api/**", "src/lib/observability/**"],
    rules: {
      "@typescript-eslint/no-require-imports": "off",
    },
  },
  {
    rules: {
      "@typescript-eslint/no-unused-vars": [
        "warn",
        {
          argsIgnorePattern: "^_",
          varsIgnorePattern: "^_",
          caughtErrorsIgnorePattern: "^_",
        },
      ],
      "@typescript-eslint/no-explicit-any": "warn",
      "react-hooks/exhaustive-deps": "warn",
      "react-hooks/set-state-in-effect": "warn",
      "react/no-unescaped-entities": "off",
      "@next/next/no-img-element": "warn",
    },
  },
]);

export default eslintConfig;
