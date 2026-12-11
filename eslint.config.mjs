import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
export default defineConfig([
  ...nextVitals,
  ...nextTs,
  { rules: { "@next/next/no-img-element": "off" } },
  {
    files: ["src/**/*.{ts,tsx}", "deploy/**/*.ts"],
    rules: { complexity: ["error", 20], "max-depth": ["error", 4] },
  },
  globalIgnores([".next/**", "next-env.d.ts", "**/.wrangler/**"]),
]);
