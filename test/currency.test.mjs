// Currency formatting and the VAT rules outside Denmark (lib/i18n.js, lib/vat.js).  npm test
import { kr, setCurrency } from "../lib/i18n.js";
import { vatPeriods } from "../lib/vat.js";

let failures = 0;
const ok = (cond, msg) => { console.log((cond ? "OK  " : "FAIL") + "  " + msg); if (!cond) failures++; };
const ms = (d) => Date.parse(d + "T00:00:00Z");
const iso = (x) => new Date(x).toISOString().slice(0, 10);

process.env.CASHFLOOW_LANG = "";
setCurrency("DKK");
ok(kr(-12500) === "-12.500 kr.", `DKK på dansk: ${kr(-12500)}`);
process.env.CASHFLOOW_LANG = "en";
ok(kr(-12500) === "-DKK 12,500", `DKK in English: ${kr(-12500)}`);
setCurrency("gbp");
ok(kr(-12500) === "-£12,500" && kr(3) === "£3", `GBP in English: ${kr(-12500)}, ${kr(3)}`);
setCurrency("CHF");
ok(kr(10) === "CHF 10", `a currency without a symbol: ${kr(10)}`);
process.env.CASHFLOOW_LANG = "";
setCurrency("NZD");
ok(kr(1234) === "1.234 NZD", `NZD på dansk: ${kr(1234)}`);
setCurrency();
ok(kr(1) === "1 kr.", "setCurrency() without a value goes back to DKK");

const due = (c, from, to, o) => vatPeriods(c, ms(from), ms(to), o).periods.map((p) => iso(p.due)).join();
ok(due("GB", "2027-01-01", "2027-12-31") === "2027-02-07,2027-05-07,2027-08-07,2027-11-07", "UK: 1 month and 7 days after the quarter");
ok(due("GB", "2027-01-01", "2027-12-31", { periodEndMonth: 2 }) === "2027-01-07,2027-04-07,2027-07-07,2027-10-07", "UK stagger 3 (period ending February)");
ok(due("AU", "2027-01-01", "2027-12-31") === "2027-02-28,2027-04-28,2027-07-28,2027-10-28", "Australia: the 28th, October-December on 28 February");
ok(due("AU", "2027-01-01", "2027-12-31", { periodEndMonth: 1 }) === "2027-02-28,2027-04-28,2027-07-28,2027-10-28", "Australia: fixed quarters, periodEndMonth is ignored");
ok(due("NZ", "2027-01-01", "2027-12-31") === "2027-01-28,2027-03-28,2027-05-28,2027-07-28,2027-09-28,2027-11-28", "New Zealand category B: the 28th");
ok(due("NZ", "2027-01-01", "2027-12-31", { periodEndMonth: 3 }) === "2027-01-15,2027-02-28,2027-05-07,2027-06-28,2027-08-28,2027-10-28", "New Zealand category A: 15 January and 7 May");
ok(due("IE", "2027-01-01", "2027-12-31") === "2027-01-23,2027-03-23,2027-05-23,2027-07-23,2027-09-23,2027-11-23", "Ireland: two-monthly, the 23rd");
ok(vatPeriods("US", ms("2027-01-01"), ms("2027-12-31")) === null, "no rule: null");

console.log(failures ? `\n${failures} fejl.` : "\nAlle valuta- og momstests bestod.");
process.exit(failures ? 1 : 0);
