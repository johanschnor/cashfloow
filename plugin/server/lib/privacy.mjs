// Privacy mode, built on poolicy (https://github.com/johanschnor/poolicy): private persons' names, and any
// email, phone, CPR, card, IBAN or account number in the answers, are replaced with codes such as
// [[PERSON_1]] before Claude sees them. The codes are turned back into the real values locally when Claude
// uses them in a tool call (e.g. kunde with navn "[[PERSON_1]]"), so lookups still work.
//
// Companies keep their names: a company name is not personal data, and Claude's answers stay readable.
// Who is a private person: the source's own flag when it has one (isPerson), otherwise no CVR number and
// no company word in the name, and poolicy's name detection finds a person's name in it.
//
// With privacy mode on, every tool call is also written to a local log with a hash chain (poolicy's
// AuditLog): when, which tool, which data source and how many values were hidden. Never the values.
// Nothing is sent anywhere.
//
//   CASHFLOOW_PRIVACY=on                 turn privacy mode on (the extension's "Privacy mode" box)
//   CASHFLOOW_AUDIT_LOG=/path/file.jsonl where the log goes (default ~/.cashfloow/audit.jsonl), or "off"
import os from "node:os";
import path from "node:path";
import { Vault, AuditLog, UnknownTokenError, detectNames } from "../vendor/poolicy/src/index.mjs";

export const TOKEN_RE = /\[\[([A-Z]+)_\d+\]\]/g;
const ON = /^(on|true|1|ja|yes)$/i;
// Legal forms and words that only companies, institutions and associations use, Danish and international.
const COMPANY = /(^|[\s,.(])(ApS|A\/S|IVS|I\/S|K\/S|P\/S|AMBA|A\.m\.b\.a\.?|SMBA|F\.M\.B\.A\.?|Holding|Group|Gruppen|GmbH|AG|AB|AS|Oy|BV|NV|SA|SAS|SRL|Ltd\.?|Limited|Inc\.?|LLC|Corp\.?|Co\.|Kommune|Region|Forening|Foreningen|Fond|Fonden|Selskab|Selskabet)(?=$|[\s,.)])/iu;

/** True if a customer or supplier is a private person, so the name is personal data. */
export function isPerson(party) {
  if (!party?.name) return false;
  if (typeof party.isPerson === "boolean") return party.isPerson;
  if (party.cvr) return false;
  if (COMPANY.test(party.name)) return false;
  // A person's name, e.g. "Mette Kragh" or "Tom Andersen Tømrer" (a sole trader named after the owner).
  return detectNames(party.name).some((n) => n.includes(" ") || n === party.name.trim());
}

function envAuditPath(enabled) {
  const v = (process.env.CASHFLOOW_AUDIT_LOG || "").trim();
  if (/^off$/i.test(v)) return null;
  if (v && !v.startsWith("${")) return v; // "${user_config...}" is an unfilled extension field
  return enabled ? path.join(os.homedir(), ".cashfloow", "audit.jsonl") : null;
}

/**
 * enabled: hide private persons and sensitive values (default: CASHFLOOW_PRIVACY).
 * auditPath: the log file, or null for none (default: CASHFLOW_AUDIT_LOG, else ~/.cashfloow/audit.jsonl when enabled).
 */
export function createPrivacy({ enabled = ON.test((process.env.CASHFLOOW_PRIVACY || "").trim()), auditPath } = {}) {
  const vault = new Vault("cashfloow");
  const logFile = auditPath === undefined ? envAuditPath(enabled) : auditPath;
  const log = logFile ? new AuditLog(logFile) : null;
  const persons = new Set();

  return {
    enabled,
    logFile,

    /** Register the private persons among an analysis' customers and suppliers, in a stable order. */
    registerParties(analysis) {
      if (!enabled || !analysis) return;
      const data = analysis._data || analysis;
      for (const list of [data.customers || [], data.suppliers || []]) {
        for (const p of [...list].sort((a, b) => String(a.number).localeCompare(String(b.number), "en", { numeric: true }))) {
          if (isPerson(p)) {
            vault.register(p.name, "PERSON");
            persons.add(p.name);
          }
        }
      }
    },

    /** The tool result as Claude may see it. Only strings change; keys, numbers and booleans stay. */
    redact(obj) {
      return enabled ? vault.redact(obj) : obj;
    },

    /** Codes in a tool call's arguments back to the real values. Throws UnknownTokenError for a made-up code. */
    resolve(args) {
      return enabled ? vault.resolve(args) : args;
    },

    /** Write one tool call to the log: counts of hidden values by kind, never the values. */
    record(tool, source, text) {
      if (!log) return;
      const hidden = {};
      for (const token of new Set(String(text).match(TOKEN_RE) || [])) {
        const kind = token.slice(2, token.lastIndexOf("_"));
        hidden[kind] = (hidden[kind] || 0) + 1;
      }
      try {
        log.append("tool_call", { tool, source: source ?? null, privacy: enabled, hidden, chars: String(text).length });
      } catch {
        // A log that cannot be written must not stop the analysis; status() shows the log as unreadable.
      }
    },

    /** What privacy mode has done in this session, and the log: for the privatliv tool. No raw values. */
    status(limit = 10) {
      const counts = {};
      for (const e of vault.entries()) counts[e.kind] = (counts[e.kind] || 0) + 1;
      let entries = [], intact = null;
      try {
        if (log) ({ entries, intact } = { entries: log.entries(), intact: log.verify() });
      } catch {
        intact = false;
      }
      return { counts, persons: persons.size, entries: entries.slice(-limit), total: entries.length, intact };
    },
  };
}

export { UnknownTokenError };
