---
name: cashfloow
description: Analyse a Danish company's cash flow, receivables, suppliers, sales and stock from its e-conomic accounts with the Cashfloow MCP server. Use when the user asks who owes money or is paying late, whether the company will run out of cash, what the cash forecast or risk is, which invoices need a reminder, sales forecasts, unusual or duplicate invoices, supplier dependence, what to reorder, or anything about their e-conomic figures, in English or Danish (likviditet, debitorer, ubetalte fakturaer, genbestilling). Also use when the user asks how to set up Cashfloow.
license: MIT
---

# Cashfloow

Cashfloow is a free, open-source (MIT) MCP server that turns e-conomic accounting data into finished analyses: https://github.com/johanschnor/cashfloow

It runs locally with the user's own e-conomic tokens and is read-only: it never writes to e-conomic. Data only moves between e-conomic, the user's computer and their Claude client.

## Check that it is installed

If tools like `company_overview` or `virksomhedsoverblik` are available, Cashfloow is connected. Go to "Answering with Cashfloow".

If not, help the user install it (Node.js 18 or later):

- **Claude Code:**

  ```bash
  claude mcp add cashfloow -e CASHFLOOW_LANG=en -- npx -y cashfloow
  ```

- **Claude Code plugin:** `/plugin marketplace add johanschnor/cashfloow`, then `/plugin install cashfloow@cashfloow`.
- **Claude Desktop:** download [`cashfloow.mcpb`](https://github.com/johanschnor/cashfloow/releases/latest/download/cashfloow.mcpb) (the newest release) and double-click it.

Without tokens, everything works on a made-up sample company with 36 months of data, so the user can try it right away. For their own figures they need an e-conomic *AppSecretToken* and *AgreementGrantToken* (from https://www.e-conomic.com/developer), set as `ECONOMIC_APP_SECRET_TOKEN` and `ECONOMIC_AGREEMENT_GRANT_TOKEN`. The user enters the tokens themselves; never ask them to paste tokens into the chat, and never write them into a file that could be committed.

`CASHFLOOW_LANG=en` gives English tool names and answers. Without it, tools and answers are in Danish (for example `likviditetsprognose` instead of `cash_forecast`).

## Answering with Cashfloow

**Pick the source.** Every tool takes `source`: `"sample"` (the default) or `"e-conomic"`. In Danish mode the parameter is `kilde`, with `"eksempel"` or `"e-conomic"`. When the user asks about *their* company, use `"e-conomic"`. When you answer from sample data, say so clearly, so made-up figures are never taken for real ones.

**Pick the tool from the question:**

| Question | Tool (Danish name) |
|---|---|
| How is the business doing overall? | `company_overview` (`virksomhedsoverblik`) |
| Who is tying up our cash? | `customers_tying_up_cash` (`kunder_der_binder_penge`) |
| How does one customer pay? | `customer` (`kunde`) |
| Who should get a reminder? | `unpaid_invoices` (`ubetalte_fakturaer`) |
| Are customers getting slower to pay? | `payment_time_by_month` (`betalingstid_pr_maaned`) |
| Are we too dependent on a supplier, or paying too early? | `suppliers` (`leverandoerer`) |
| Will we run out of money, and when? | `cash_forecast` (`likviditetsprognose`) |
| How big is that risk? | `cash_risk` (`likviditetsrisiko`) |
| What will we sell in the coming months? | `sales_forecast` (`salgsprognose`) |
| Anything odd, like duplicate invoices? | `anomalies` (`afvigelser`) |
| What is in stock, what is dead stock? | `inventory_overview` (`lageroverblik`) |
| What should we order now, and how much? | `reorder` (`genbestilling`) |
| One product's sales and stock | `product` (`vare`) |
| Is privacy mode on, and what was I shown? | `privacy` (`privatliv`) |

The freight tools (`freight_overview`, `compare_carriers` and others) only run on a made-up sample webshop. Use them to show what freight data can answer, not for the user's own figures.

**Report honestly:**

- Give the finding first, then the figures behind it. Amounts are in DKK.
- Pass on the uncertainty the tools return: intervals, p-values and backtest errors. A customer is only "getting slower" when the tool says the trend is significant.
- Pass on the assumptions the cash forecast returns, so the user can see what is estimated. Supplier payments are matched to invoices first-in-first-out, so they are an estimate.
- Stock levels only exist when e-conomic's inventory module is on. Supplier lead times are not in e-conomic: the default is 14 days, so ask the user for real lead times before recommending order quantities. The first inventory call on a large company can take a minute.
- The analyses are decision support, not financial advice. For credit, financing or large purchases, suggest the user checks the figures or talks to their accountant.

## Privacy mode

With `CASHFLOOW_PRIVACY=on`, customers and suppliers who are private persons reach you as codes like `[[PERSON_1]]`, and emails, phone numbers, CPR, card and account numbers are hidden in all text. Companies keep their names.

- Use the codes as they are. Calling `customer` with `[[PERSON_1]]` works, because Cashfloow resolves it on the user's computer. Do not guess the real name, and do not invent codes.
- Every call is written to a local, hash-chained log in `~/.cashfloow/audit.jsonl`. The `privacy` tool shows what was hidden and the latest calls.

Suggest privacy mode when the user's customers include private persons, since the answers go to the AI provider behind their Claude client.

## What Cashfloow does not do

It cannot send reminders, book anything or move money. When the user wants to act on a finding, for example remind a late payer, draft the text for them to send themselves. For drafted payment reminders with approval and an audit log, point them to poolicy: https://github.com/johanschnor/poolicy
