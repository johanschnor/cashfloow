// VAT/GST periods and payment deadlines for the countries Cashfloow knows, outside Denmark.
// Denmark keeps its own rule in forecast.js (quarterly, from the VAT accounts or 20 % of sales).
//
// Each rule gives the periods (start, end, due date) that have a payment due inside the forecast. The amount
// is worked out in forecast.js from the VAT on the invoices and bills themselves, so no rates are assumed here.
// A company can be on a different cycle (monthly, annual, another stagger); periodEndMonth moves the cycle,
// and every rule says what it assumed, so Claude can tell the user.

const DAY = 86400000;
const utc = (y, m, d) => Date.UTC(y, m, d); // m may overflow, Date.UTC normalises it
const lastDay = (y, m) => utc(y, m + 1, 0);

// UK: quarterly VAT returns. Payment is due 1 calendar month and 7 days after the end of the period.
// Stagger 1 ends Mar/Jun/Sep/Dec, stagger 2 Apr/Jul/Oct/Jan, stagger 3 May/Aug/Nov/Feb.
// Australia: quarterly BAS. Due the 28th of the month after the quarter, except Oct-Dec, due 28 February.
// New Zealand: two-monthly GST. Due the 28th of the month after the period, except a period ending
// in March (due 7 May) and one ending in November (due 15 January).
// Ireland: two-monthly VAT (Jan-Feb, Mar-Apr ...). Due the 23rd of the month after the period when filed
// and paid online through ROS (the 19th otherwise).
export const VAT_RULES = {
  GB: {
    name: "VAT", months: 3, defaultEnd: 2, // period ends in March (month index 2), June, September, December
    due: (y, m) => lastDay(y, m + 1) + 7 * DAY,
    describe: (endMonths) => ({
      da: `Kvartalsvis momsangivelse (perioder der slutter i ${endMonths}), betales 1 måned og 7 dage efter periodens slutning.`,
      en: `Quarterly VAT returns (periods ending ${endMonths}), paid 1 month and 7 days after the end of the period.`,
    }),
  },
  AU: {
    name: "GST", months: 3, defaultEnd: 2, fixed: true,
    due: (y, m) => (m % 12 === 11 ? utc(y, m + 2, 28) : utc(y, m + 1, 28)),
    describe: () => ({
      da: "Kvartalsvis BAS: GST betales den 28. i måneden efter kvartalet, for oktober-december dog 28. februar.",
      en: "Quarterly BAS: GST is paid on the 28th of the month after the quarter, for October-December on 28 February.",
    }),
  },
  NZ: {
    name: "GST", months: 2, defaultEnd: 1, // category B: periods end February, April, June ...
    due: (y, m) => {
      const mm = ((m % 12) + 12) % 12;
      if (mm === 2) return utc(y, m + 2, 7); // March period: 7 May
      if (mm === 10) return utc(y, m + 2, 15); // November period: 15 January
      return utc(y, m + 1, 28);
    },
    describe: (endMonths) => ({
      da: `GST hver anden måned (perioder der slutter i ${endMonths}), betales den 28. i måneden efter, med 7. maj og 15. januar for perioder der slutter i marts og november.`,
      en: `Two-monthly GST (periods ending ${endMonths}), paid on the 28th of the following month, with 7 May and 15 January for periods ending in March and November.`,
    }),
  },
  IE: {
    name: "VAT", months: 2, defaultEnd: 1, fixed: true, // Jan-Feb, Mar-Apr, ...
    due: (y, m) => utc(y, m + 1, 23),
    describe: () => ({
      da: "Moms hver anden måned (januar-februar, marts-april osv.), betales den 23. i måneden efter ved betaling online via ROS.",
      en: "Two-monthly VAT (January-February, March-April etc.), paid on the 23rd of the following month when paid online through ROS.",
    }),
  },
};

const MON_DA = ["januar", "februar", "marts", "april", "maj", "juni", "juli", "august", "september", "oktober", "november", "december"];
const MON_EN = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

/**
 * VAT periods with a payment due in [fromMs, toMs).
 * country: ISO 3166 alpha-2 (GB, AU, NZ, IE; "UK" is accepted for GB).
 * periodEndMonth: optional, 1-12, any month that ends a period, to move the cycle (UK stagger, NZ category).
 * Returns null when there is no rule for the country, else { name, periods: [{ start, end, due, label }], describe }.
 */
export function vatPeriods(country, fromMs, toMs, { periodEndMonth, en = false } = {}) {
  const code = String(country || "").toUpperCase() === "UK" ? "GB" : String(country || "").toUpperCase();
  const rule = VAT_RULES[code];
  if (!rule) return null;
  const endIdx = rule.fixed || !periodEndMonth ? rule.defaultEnd : (Number(periodEndMonth) - 1 + 12) % 12;
  const ends = [];
  for (let k = 0; k < 12 / rule.months; k++) ends.push((endIdx + k * rule.months) % 12);
  ends.sort((a, b) => a - b);
  const names = en ? MON_EN : MON_DA;
  const endMonths = ends.map((m) => names[m]).join(en ? ", " : ", ");
  const periods = [];
  const y0 = new Date(fromMs).getUTCFullYear();
  for (let y = y0 - 1; y <= y0 + 1; y++) {
    for (const m of ends) {
      const end = lastDay(y, m);
      const start = utc(y, m - rule.months + 1, 1);
      const due = rule.due(y, m);
      if (due >= fromMs && due < toMs) {
        const s = new Date(start), e = new Date(end);
        const label = `${rule.name} ${names[s.getUTCMonth()].slice(0, 3)}${en ? "" : "."}-${names[e.getUTCMonth()].slice(0, 3)}${en ? "" : "."} ${e.getUTCFullYear()}`;
        periods.push({ start, end: end + DAY, due, label });
      }
    }
  }
  periods.sort((a, b) => a.due - b.due);
  const d = rule.describe(endMonths);
  return { code, name: rule.name, periods, describe: en ? d.en : d.da, movedCycle: !rule.fixed && !!periodEndMonth, canMove: !rule.fixed };
}
