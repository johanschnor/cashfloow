// poolicy: a deterministic barrier between an AI agent, sensitive data and production actions.
// The core in JavaScript: the same rules as the Python package, tested against the same cases
// (testdata/vectors.json in the repository). No dependencies.

export { Vault, UnknownTokenError, PATTERNS as REDACTION_PATTERNS, TOKEN_RE } from "./redaction.mjs";
export { detect as detectNames } from "./names.mjs";
export { detect as detectSensitive } from "./sensitive.mjs";
export { AuditLog, GENESIS, pythonJson, entryHash } from "./audit.mjs";
export { scan as scanTaint } from "./taint.mjs";
export { loadPolicy, formatDkk, DEFAULT_POLICY_PATH } from "./policy.mjs";
export { evaluateRefund } from "./guardrail.mjs";
export { falseClaims, claimsRefund, sentences } from "./claims.mjs";
