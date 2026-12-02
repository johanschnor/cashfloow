// Builds plugin/server: the MCP server and the dependency files it uses, so the Claude plugin runs
// `node ${CLAUDE_PLUGIN_ROOT}/server/mcp-server.mjs` with nothing to install (no npx, no package.json).
// The plugin directory accepts readable files under 256 KiB, at most 512 files, and no package.json.
//
// Every import is followed from mcp-server.js. Each file is copied as it is, ES modules as .mjs and
// CommonJS as .cjs, and only its import paths are changed to point at the copies. Dependencies go to
// server/vendor/<package>/ with their LICENSE. Nothing is minified or bundled into one file.
//   npm run build:plugin            (writes plugin/server)
//   npm run build:plugin -- <dir>   (writes <dir>/server, used by the test)
import fs from "node:fs";
import path from "node:path";
import { createRequire, builtinModules } from "node:module";
import { pathToFileURL, fileURLToPath } from "node:url";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const out = path.join(path.resolve(process.argv[2] || path.join(root, "plugin")), "server");

try { import.meta.resolve("./x.js", import.meta.url); } catch {
  console.error("Run with node --experimental-import-meta-resolve (npm run build:plugin does)."); process.exit(1);
}

// import … from "x", export … from "x", import("x"), require("x"), import "x"
const IMPORT = /(\bfrom\s*|\bimport\s*\(\s*|\brequire\s*\(\s*|^\s*import\s+)(["'])([^"'\n]+)\2/gm;
const looksEsm = (src) => /^\s*(import|export)\s/m.test(src);

const kind = new Map();  // source file -> "esm" | "cjs"
const edges = new Map(); // source file -> Map(specifier -> resolved file)
const jsons = new Set();

function resolve(spec, parent, esm) {
  if (spec.startsWith("node:") || builtinModules.includes(spec)) return null;
  try {
    return esm ? fileURLToPath(import.meta.resolve(spec, pathToFileURL(parent).href)) : createRequire(parent).resolve(spec);
  } catch { return undefined; } // type-only paths in comments, e.g. "./types/index"
}

const queue = [path.join(root, "mcp-server.js")];
while (queue.length) {
  const file = queue.pop();
  if (kind.has(file)) continue;
  const src = fs.readFileSync(file, "utf8");
  const esm = file.endsWith(".mjs") || (!file.endsWith(".cjs") && looksEsm(src));
  kind.set(file, esm ? "esm" : "cjs");
  const map = new Map();
  edges.set(file, map);
  for (const [, before, , spec] of src.matchAll(IMPORT)) {
    const target = resolve(spec, file, esm && !before.startsWith("require"));
    if (!target) continue;
    if (target.endsWith(".json")) { map.set(spec, target); jsons.add(target); continue; }
    if (!/\.(m|c)?js$/.test(target)) continue;
    map.set(spec, target);
    queue.push(target);
  }
}

const inPlugin = (file) => (file.includes("/node_modules/") ? path.join("vendor", file.split("/node_modules/").pop()) : path.relative(root, file));
const target = (file) => path.join(out, file.endsWith(".json") ? inPlugin(file)
  : inPlugin(file).replace(/\.(m|c)?js$/, "") + (kind.get(file) === "cjs" ? ".cjs" : ".mjs"));

fs.rmSync(out, { recursive: true, force: true });
for (const [file, map] of edges) {
  const src = fs.readFileSync(file, "utf8").replace(IMPORT, (all, before, q, spec) => {
    const to = map.get(spec);
    if (!to) return all;
    let rel = path.relative(path.dirname(target(file)), target(to)).split(path.sep).join("/");
    if (!rel.startsWith(".")) rel = "./" + rel;
    return before + q + rel + q;
  });
  fs.mkdirSync(path.dirname(target(file)), { recursive: true });
  fs.writeFileSync(target(file), src);
}
for (const file of jsons) {
  fs.mkdirSync(path.dirname(target(file)), { recursive: true });
  fs.copyFileSync(file, target(file));
}

// Each vendored package keeps its licence.
const packageDir = (file) => {
  const [base, rest] = [file.slice(0, file.lastIndexOf("/node_modules/") + 14), file.slice(file.lastIndexOf("/node_modules/") + 14)];
  const parts = rest.split("/");
  return base + parts.slice(0, parts[0].startsWith("@") ? 2 : 1).join("/");
};
const packages = new Set([...kind.keys()].filter((f) => f.includes("/node_modules/")).map(packageDir));
for (const dir of packages) {
  const licence = ["LICENSE", "LICENSE.md", "LICENSE.txt", "license"].map((l) => path.join(dir, l)).find((l) => fs.existsSync(l));
  if (!licence) throw new Error(`No LICENSE in ${dir}`);
  fs.copyFileSync(licence, path.join(out, "vendor", dir.split("/node_modules/").pop(), "LICENSE"));
}

const files = [...kind.keys()].map(target).concat([...jsons].map(target));
const biggest = Math.max(...files.map((f) => fs.statSync(f).size));
console.log(`${files.length} files from ${packages.size} packages, biggest ${Math.round(biggest / 1024)} KB, in ${path.relative(process.cwd(), out) || out}`);
