// Privacy mode (lib/privacy.js, built on poolicy): starts mcp-server.js over stdio with CASHFLOOW_PRIVACY=on and
// checks that the sample company's private customer never reaches Claude, that her code still works for lookups,
// and that the local log holds counts only and verifies. Then the same server without privacy mode.  npm test
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { AuditLog } from "poolicy";
import { isPerson, createPrivacy } from "../lib/privacy.js";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const entry = process.env.SERVER || path.join(root, "mcp-server.js");
let failures = 0;
const ok = (cond, msg) => { console.log((cond ? "OK  " : "FAIL") + "  " + msg); if (!cond) failures++; };
const PERSON = "Mette Kragh";

// Who counts as a private person.
ok(isPerson({ name: "Mette Kragh" }), "Mette Kragh er en privatperson");
ok(isPerson({ name: "Tom Andersen Tømrer" }), "Tom Andersen Tømrer (enkeltmand opkaldt efter ejeren) behandles som en person");
ok(!isPerson({ name: "Tom Andersen", cvr: "12345678" }), "med CVR-nummer er det en virksomhed");
ok(!isPerson({ name: "Hansen VVS ApS" }) && !isPerson({ name: "Jensen & Søn A/S" }) && !isPerson({ name: "Mette Hansen Holding" }), "ApS, A/S og Holding er virksomheder");
ok(!isPerson({ name: "Konferencecenteret" }) && !isPerson({ name: "Café Hjørnet" }) && !isPerson({ name: "Hotel Fjordudsigt" }), "firmanavne uden personnavn er virksomheder");
ok(isPerson({ name: "Konferencecenteret", isPerson: true }) && !isPerson({ name: "Mette Kragh", isPerson: false }), "kildens egen markering vinder");
ok(!createPrivacy({ enabled: false, auditPath: null }).redact("010190-1234").includes("[["), "slået fra: intet skjules");

async function start(env) {
  const client = new Client({ name: "test", version: "1.0.0" });
  await client.connect(new StdioClientTransport({ command: process.execPath, args: [entry], cwd: path.dirname(entry),
    env: { ...process.env, ECONOMIC_APP_SECRET_TOKEN: "demo", ECONOMIC_AGREEMENT_GRANT_TOKEN: "demo", CASHFLOOW_SAMPLE_DATE: "2026-11-24", CASHFLOOW_LANG: "", ...env } }));
  const ask = async (name, args = {}) => {
    const r = await client.callTool({ name, arguments: args });
    const text = r.content?.[0]?.text || "";
    let data; try { data = JSON.parse(text); } catch { data = {}; }
    return { text, data, isError: !!r.isError };
  };
  return { client, ask };
}

// 1. Privacy mode on.
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "cashfloow-privacy-"));
const logFile = path.join(dir, "audit.jsonl");
{
  const { client, ask } = await start({ CASHFLOOW_PRIVACY: "on", CASHFLOOW_AUDIT_LOG: logFile });
  const { tools } = await client.listTools();
  ok(tools.some((t) => t.name === "privatliv"), "værktøjet privatliv findes");

  const seen = [];
  for (const name of ["virksomhedsoverblik", "kunder_der_binder_penge", "ubetalte_fakturaer", "afvigelser", "likviditetsprognose", "betalingstid_pr_maaned", "leverandoerer"]) {
    const r = await ask(name);
    seen.push(r.text);
    ok(!r.text.includes(PERSON) && !r.text.includes("Kragh"), `${name}: privatkunden når ikke Claude`);
  }
  const all = seen.join("\n");
  const list = await ask("kunde", { navn: "findes ikke" }); // no match: the answer lists every customer
  ok(list.data.kunder?.includes("[[PERSON_1]]") && !list.text.includes(PERSON), "i listen over alle kunder står privatkunden som [[PERSON_1]]");
  ok(all.includes("Konferencecenteret") && all.includes("Hotel Fjordudsigt"), "firmanavne står som normalt");

  const one = await ask("kunde", { navn: "[[PERSON_1]]" });
  ok(!one.isError && one.data.kunder?.length === 1 && one.data.kunder[0].navn === "[[PERSON_1]]" && !one.text.includes(PERSON),
    "kunde med koden finder privatkunden, og svaret viser stadig kun koden");
  const part = await ask("kunde", { navn: "Kragh" });
  ok(!part.text.includes(PERSON), "et opslag på en del af navnet afslører ikke navnet");
  const fake = await ask("kunde", { navn: "[[PERSON_9]]" });
  ok(fake.isError && /PERSON_9/.test(fake.text), "en opdigtet kode afvises");

  const st = await ask("privatliv");
  ok(st.data.privat_tilstand === "til" && st.data.personer_skjult === 1, `privatliv: til, ${st.data.personer_skjult} person skjult`);
  ok(st.data.log?.uændret === true && st.data.log?.poster >= 10, `privatliv: loggen har ${st.data.log?.poster} poster og er uændret`);
  ok(st.data.log?.seneste_kald?.some((c) => c.værktøj === "kunde" && c.skjult?.PERSON === 1), "loggen viser antal skjulte værdier pr. kald");
  await client.close();

  const raw = fs.readFileSync(logFile, "utf8");
  ok(!raw.includes("Mette") && !raw.includes("Kragh") && !raw.includes("[[PERSON"), "loggen indeholder hverken navne eller koder");
  ok(new AuditLog(logFile).verify(), "loggen verificerer med poolicy");
  if (process.platform !== "win32") ok((fs.statSync(logFile).mode & 0o777) === 0o600, "loggen kan kun læses af brugeren (0600)");
}

// 2. English, privacy mode on.
{
  const { client, ask } = await start({ CASHFLOOW_PRIVACY: "true", CASHFLOOW_AUDIT_LOG: "off", CASHFLOOW_LANG: "en" });
  const r = await ask("customers_tying_up_cash");
  ok(!r.text.includes(PERSON), "engelsk: privatkunden når ikke Claude");
  const st = await ask("privacy");
  ok(st.data.privacy_mode === "on" && typeof st.data.log === "string", "engelsk: privacy viser til og ingen log, når loggen er slået fra");
  await client.close();
}

// 3. Privacy mode off (the default): everything as before, and no log.
{
  const { client, ask } = await start({ CASHFLOOW_PRIVACY: "", CASHFLOOW_AUDIT_LOG: "" });
  const r = await ask("kunde", { navn: "Kragh" });
  ok(r.data.kunder?.[0]?.navn === PERSON, "slået fra: navnet vises som før");
  const st = await ask("privatliv");
  ok(st.data.privat_tilstand === "fra" && st.data.sådan_slås_til, "slået fra: privatliv forklarer, hvordan det slås til");
  await client.close();
}
fs.rmSync(dir, { recursive: true, force: true });

console.log(failures ? `\n${failures} test(s) fejlede.` : "\nAlle tests af privat-tilstand bestod.");
process.exit(failures ? 1 : 0);
