#!/usr/bin/env node
/**
 * Copies the `// #region docs` … `// #endregion docs` blocks of examples/*.ts into README.md and
 * HOW_TO.md, between `<!-- snippet: examples/<file>.ts -->` and `<!-- /snippet -->` markers. A
 * named region `// #region docs:<name>` … `// #endregion docs:<name>` is referenced as
 * `examples/<file>.ts#<name>`. Local `../src/...` imports are rewritten to the published package
 * name and the result is formatted with the repo's prettier config. Malformed markers fail loudly
 * rather than rewriting prose. `--check` fails if a doc is stale.
 */

import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import prettier from "prettier";

const pkgRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const checkOnly = process.argv.includes("--check");
const DOCS = ["README.md", "HOW_TO.md"];
const SNIPPET_START = /^<!-- snippet: (\S+) -->$/;
const SNIPPET_END = "<!-- /snippet -->";
const REGION_START = /^\/\/ #region docs(?::(\S+))?$/;
const REGION_END = /^\/\/ #endregion docs(?::(\S+))?$/;
const PACKAGE_IMPORTS = [
  ['"../src/abis/index.js"', '"@metric.xyz/metric-omm-sdk-v1/abis"'],
  ['"../src/index.js"', '"@metric.xyz/metric-omm-sdk-v1"'],
];
const RELATIVE_IMPORT = /(from |import )"\.\.?\//;

function dedent(lines) {
  const indents = lines.filter((line) => line.trim()).map((line) => line.match(/^ */)[0].length);
  const minIndent = Math.min(...indents);
  return lines.map((line) => line.slice(minIndent)).join("\n");
}

function readDocsRegions(examplePath, regionName) {
  const lines = readFileSync(path.join(pkgRoot, examplePath), "utf8").split(/\r?\n/);
  const regions = [];
  let openRegion = null;
  lines.forEach((line, index) => {
    const location = `${examplePath}:${index + 1}`;
    const start = line.trim().match(REGION_START);
    const end = line.trim().match(REGION_END);
    if (start) {
      if (openRegion) throw new Error(`${location}: #region docs inside an open docs region`);
      openRegion = { name: start[1], lines: [] };
    } else if (end) {
      if (!openRegion || openRegion.name !== end[1]) {
        throw new Error(`${location}: #endregion docs does not close the open docs region`);
      }
      if (openRegion.lines.every((regionLine) => !regionLine.trim())) {
        throw new Error(`${location}: empty docs region`);
      }
      if (openRegion.name === regionName) regions.push(dedent(openRegion.lines));
      openRegion = null;
    } else if (openRegion) {
      openRegion.lines.push(line);
    }
  });
  if (openRegion) throw new Error(`${examplePath}: unclosed #region docs`);
  if (regions.length === 0) {
    const label = regionName ? `docs:${regionName}` : "docs";
    throw new Error(`${examplePath}: no #region ${label} block`);
  }
  return regions;
}

async function renderSnippet(snippetRef) {
  const [examplePath, regionName] = snippetRef.split("#");
  let code = readDocsRegions(examplePath, regionName).join("\n\n");
  for (const [local, published] of PACKAGE_IMPORTS) code = code.replaceAll(local, published);
  if (RELATIVE_IMPORT.test(code)) {
    throw new Error(`${snippetRef}: relative import would be published in the docs`);
  }
  const config = await prettier.resolveConfig(path.join(pkgRoot, examplePath));
  return (await prettier.format(code, { ...config, parser: "typescript" })).trimEnd();
}

/** Rebuilds every snippet block of a doc, keeping its line endings; throws on malformed markers. */
async function renderDoc(doc, content) {
  const eol = content.includes("\r\n") ? "\r\n" : "\n";
  const output = [];
  let openRef = null;
  const lines = content.split(/\r?\n/);
  for (const [index, line] of lines.entries()) {
    const location = `${doc}:${index + 1}`;
    const start = line.match(SNIPPET_START);
    if (start) {
      if (openRef) throw new Error(`${location}: snippet opened before ${openRef} was closed`);
      openRef = start[1];
      output.push(line, "```typescript", ...(await renderSnippet(openRef)).split("\n"), "```");
    } else if (line === SNIPPET_END) {
      if (!openRef) throw new Error(`${location}: ${SNIPPET_END} without an open snippet`);
      output.push(line);
      openRef = null;
    } else if (line.includes("<!-- snippet") || line.includes("<!-- /snippet")) {
      throw new Error(`${location}: malformed snippet marker: ${line.trim()}`);
    } else if (!openRef) {
      output.push(line);
    }
  }
  if (openRef) throw new Error(`${doc}: snippet ${openRef} is never closed`);
  return output.join(eol);
}

async function main() {
  const stale = [];
  for (const doc of DOCS) {
    const docPath = path.join(pkgRoot, doc);
    const existingContent = readFileSync(docPath, "utf8");
    const rendered = await renderDoc(doc, existingContent);
    if (rendered === existingContent) continue;
    if (checkOnly) stale.push(doc);
    else writeFileSync(docPath, rendered);
  }
  if (stale.length > 0) {
    console.error(`Doc snippets out of date in: ${stale.join(", ")}. Run: npm run docs:sync`);
    process.exit(1);
  }
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
