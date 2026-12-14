import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import prettier from "eslint-config-prettier";

/** Enforces docs/ARCHITECTURE.md: app -> features -> shared -> core (never reverse). */
const NO_AWS = {
  group: ["aws-sdk", "aws-sdk/*", "@aws-sdk/*"],
  message: "No AWS SDK in the UI. Use uploadApi (backend presigned URL).",
};
const ban = (patterns = []) => ({
  "no-restricted-imports": ["error", { patterns: [...patterns, NO_AWS] }],
});

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  prettier,
  {
    rules: {
      "@typescript-eslint/no-explicit-any": "error",
      ...ban(),
    },
  },
  {
    files: ["src/core/**/*.{ts,tsx}"],
    rules: ban([
      {
        group: ["@/shared/*", "@/features/*", "@/app/*"],
        message: "core must not depend on shared, features or app.",
      },
    ]),
  },
  {
    files: ["src/shared/**/*.{ts,tsx}"],
    rules: ban([
      { group: ["@/features/*", "@/app/*"], message: "shared must not depend on features or app." },
    ]),
  },
  {
    files: ["src/features/**/*.{ts,tsx}"],
    rules: ban([{ group: ["@/app/*"], message: "features must not depend on app." }]),
  },
  globalIgnores([".next/**", "out/**", "build/**", "next-env.d.ts"]),
]);

export default eslintConfig;
