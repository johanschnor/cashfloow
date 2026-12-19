// Registers a tool in the chosen language. Each tool has a Danish and an English name, title, description
// and parameter names; enum values can differ too. The handler always gets the Danish parameter names and
// values, and its result is localized (lib/i18n.js), so the analysis code only knows one language.
import { isEn, localize, tr } from "./i18n.mjs";
import { UnknownTokenError } from "./privacy.mjs";

// Privacy mode (lib/privacy.js): set once by createServer. Results are redacted before Claude sees them,
// codes in arguments are resolved before the handler runs, and every call is logged when there is a log.
let privacy = null;
export const setPrivacy = (p) => { privacy = p; };

export const json = (obj) => ({ content: [{ type: "text", text: JSON.stringify(privacy ? privacy.redact(localize(obj)) : localize(obj), null, 2) }] });

// params: { danishName: { en: "englishName", schema: zodSchema, values: { danishValue: "englishValue" } } }
// Names must be plain ASCII (letters, digits, _ . -): Claude rejects tools whose parameter names contain æ, ø or å.
// The schema must already be built in the chosen language (enum values, describe text).
export function reg(server, [nameDa, nameEn], { title, description, annotations }, params, handler) {
  const en = isEn();
  const pick = (x) => (Array.isArray(x) ? (en ? x[1] : x[0]) : x);
  const inputSchema = {};
  for (const [da, p] of Object.entries(params)) inputSchema[en ? p.en : da] = p.schema;
  server.registerTool(en ? nameEn : nameDa, { title: pick(title), description: pick(description), inputSchema, annotations }, async (args) => {
    const a = {};
    for (const [da, p] of Object.entries(params)) {
      let v = args[en ? p.en : da];
      if (en && p.values && typeof v === "string") v = Object.keys(p.values).find((k) => p.values[k] === v) ?? v;
      a[da] = v;
    }
    if (!privacy) return handler(a);
    let resolved;
    try {
      resolved = privacy.resolve(a);
    } catch (e) {
      if (!(e instanceof UnknownTokenError)) throw e;
      const result = json({ fejl: tr(`Koden ${e.token} findes ikke. Brug en kode præcis som den stod i et tidligere svar.`,
        `The code ${e.token} does not exist. Use a code exactly as it appeared in an earlier answer.`) });
      privacy.record(nameDa, a.kilde, result.content[0].text);
      return { ...result, isError: true };
    }
    let result;
    try {
      result = await handler(resolved);
    } catch (e) {
      // Error texts can carry names from the data source too.
      throw new Error(String(privacy.redact(e?.message ?? e)));
    }
    privacy.record(nameDa, a.kilde, (result?.content || []).map((c) => c.text || "").join("\n"));
    return result;
  });
}

// Enum values in the chosen language, from a { danish: english } map.
export const enumValues = (values) => (isEn() ? Object.values(values) : Object.keys(values));
