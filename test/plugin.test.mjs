// The Claude plugin in plugin/: its server is up to date with the source, it keeps to the plugin
// directory's limits, and it passes the same end-to-end test as mcp-server.js.  npm test
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const plugin = path.join(root, "plugin");
let failures = 0;
const ok = (cond, msg) => { console.log((cond ? "OK  " : "FAIL") + "  " + msg); if (!cond) failures++; };

const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true })
  .flatMap((e) => (e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]));

// 1. plugin/server matches a fresh build (run `npm run build:plugin` after changing lib/ or dependencies).
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "cashfloow-plugin-"));
execFileSync(process.execPath, ["--no-warnings", "--experimental-import-meta-resolve", path.join(root, "scripts", "build-plugin.mjs"), tmp], { stdio: "pipe" });
const fresh = walk(path.join(tmp, "server")).map((f) => path.relative(tmp, f)).sort();
const current = walk(path.join(plugin, "server")).map((f) => path.relative(plugin, f)).sort();
const stale = fresh.filter((f) => !current.includes(f) || !fs.readFileSync(path.join(tmp, f)).equals(fs.readFileSync(path.join(plugin, f))))
  .concat(current.filter((f) => !fresh.includes(f)));
ok(!stale.length, `plugin/server er bygget fra den nuværende kode${stale.length ? `; kør npm run build:plugin (${stale.slice(0, 3).join(", ")})` : ""}`);
fs.rmSync(tmp, { recursive: true, force: true });

// 2. The plugin directory's limits.
const files = walk(plugin);
ok(files.length <= 512, `plugin har ${files.length} filer (højst 512)`);
const big = files.filter((f) => fs.statSync(f).size >= 256 * 1024);
ok(!big.length, `alle filer er under 256 KiB${big.length ? ": " + big.join(", ") : ""}`);
ok(!files.some((f) => /(^|\/)(package(-lock)?\.json|\.DS_Store)$/.test(f)), "ingen package.json, lockfile eller .DS_Store");
const mcp = JSON.parse(fs.readFileSync(path.join(plugin, ".mcp.json"), "utf8")).cashfloow;
ok(mcp.command === "node" && mcp.args[0] === "${CLAUDE_PLUGIN_ROOT}/server/mcp-server.mjs" && !JSON.stringify(mcp).includes("npx"),
  "plugin starter sin egen server med node, ikke npx");

// 3. The same end-to-end test as for mcp-server.js, run against the plugin's server.
try {
  execFileSync(process.execPath, [path.join(root, "test", "mcp.test.mjs")], {
    env: { ...process.env, SERVER: path.join(plugin, "server", "mcp-server.mjs") }, stdio: "pipe" });
  ok(true, "plugin-serveren består hele mcp.test.mjs");
} catch (e) {
  console.log(String(e.stdout).split("\n").filter((l) => l.startsWith("FAIL")).join("\n"));
  ok(false, "plugin-serveren består hele mcp.test.mjs");
}

console.log(failures ? `\n${failures} fejl.` : "\nAlle plugin-tests bestod.");
process.exit(failures ? 1 : 0);
