#!/usr/bin/env node
/**
 * Lint, format, typecheck, doc snippet check, and test for @metric.xyz/metric-omm-sdk-v1.
 */

import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const pkgRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const nodeModules = path.join(pkgRoot, "node_modules");

const lintGlobs = ["src/**/*.ts", "examples/**/*.ts", "scripts/**/*.{ts,mjs}", "test/**/*.ts"];
const formatGlobs = [
  "src/**/*.{ts,mjs}",
  "examples/**/*.ts",
  "scripts/**/*.{ts,mjs}",
  "test/**/*.ts",
];

function run(command, args) {
  const result = spawnSync(command, args, { stdio: "inherit", cwd: pkgRoot, env: process.env });
  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}

console.log("\n=== verify ===\n");

if (process.env.VERIFY_FRESH_INSTALL === "1" || !existsSync(nodeModules)) {
  run("npm", ["ci", "--ignore-scripts"]);
}

run("node", ["./scripts/init-submodules.mjs"]);
run("npx", ["eslint", ...lintGlobs]);
run("npx", ["prettier", "--check", ...formatGlobs]);
run("npm", ["run", "typecheck"]);
run("npm", ["run", "docs:check"]);
run("npm", ["test"]);

console.log("\n=== verify passed ===\n");
