import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    files: ["electron/**/*.cjs"],
    rules: { "@typescript-eslint/no-require-imports": "off" },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    "worker-configuration.d.ts",
    "dist/**",
    "desktop-dist/**",
    ".vinext/**",
    ".wrangler/**",
    "work/**",
    "backups/**",
    "scratch/**",
    "outputs/**",
    "outputs-photo-board/**",
    // 第三方固定版本脚本，原样保留，不做 lint。
    "electron/vendor/**",
    // 水晶球的 3D 源码（自成一套，单独打包）和打包好的页面。
    "snowglobe/**",
    "public/snowglobe/**",
  ]),
]);

export default eslintConfig;
