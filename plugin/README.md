# Cashfloow

Gives Claude finished analyses of a company's accounts in the Danish accounting system e-conomic instead of raw data: a 13-week cash forecast with Monte Carlo risk, which customers tie up cash and are becoming slower to pay, sales forecasts with tested error metrics, possible duplicate invoices and unusual amounts, and what to reorder with calibrated safety stock. Tools and answers in English or Danish.

Not affiliated with, endorsed by or developed by e-conomic or Visma.

## Setup

Leave both tokens empty to try everything on a made-up sample company and on e-conomic's public demo account. For your own company, create an app at [e-conomic.com/developer](https://www.e-conomic.com/developer) and enter its AppSecretToken, then approve the app in your e-conomic and enter the AgreementGrantToken. Turn on *English* for English tool names and answers; off is Danish.

Install in Claude Code or Cowork:

```
/plugin marketplace add johanschnor/cashfloow
/plugin install cashfloow@cashfloow
```

Requires Node.js 18 or newer.

## What this plugin runs, sends and fetches

- **Runs:** one local MCP server, started with `npx -y cashfloow@1.1.3`. npx downloads that exact version of the [cashfloow](https://www.npmjs.com/package/cashfloow) package from npm the first time. Its source is this repository, under `lib/` and `mcp-server.js`, unminified.
- **Fetches:** bookkeeping data (customers, suppliers, invoices, entries, products) from e-conomic's REST API at `https://restapi.e-conomic.com`, with your two tokens. Only GET requests: nothing is ever written to e-conomic.
- **Sends:** nothing anywhere else. The analyses are computed on your computer and returned to Claude as tool results. There is no Cashfloow server, account, telemetry or analytics.

## Privacy

Cashfloow is run by Johan Schnor and collects no data. Your e-conomic tokens are stored by Claude as sensitive settings on your computer and are only sent to e-conomic. Bookkeeping data is read from e-conomic into the local server's memory, is not saved to disk, and is only passed to the Claude client you use, under that client's own privacy terms. Questions: [github.com/johanschnor/cashfloow/issues](https://github.com/johanschnor/cashfloow/issues).

## Tools

Cash forecast and cash risk, company overview, customers who tie up cash, payment days per month, unpaid invoices, anomalies, sales forecast, stock overview, reorder suggestions, suppliers and single customer or product lookups. See the [main README](https://github.com/johanschnor/cashfloow#readme) for the full list.

## License

MIT
