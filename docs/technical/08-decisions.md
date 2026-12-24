# §8 — Decisions

*[Index](README.md) · [← §7 Testing](07-testing.md) · [§9 The ledger file format →](09-file-format.md) · [why they went this way](08-decisions-why.md)*

The fourteen decisions the application is held to. **This page states outcomes** and is read before changing an area one of them governs; the grounds are in [`08-decisions-why.md`](08-decisions-why.md), read when one is questioned.

---

## 8.1 The fourteen decisions

| # | Decision | Taken |
| --- | --- | --- |
| D1 | **The ledger file format** ([§12](../functional/specs/12-storage.md)) | **JSON, one document, extension `.spiccioli`**, read whole and written whole ([§9](09-file-format.md)) |
| D2 | **Which process holds the ledger** | **The renderer holds the model**, as an array per entity. The main process owns the file and nothing else |
| D3 | **How money, quantities and rates are represented** | **Integer minor units**, set out in [§8.2](#82-what-d3-fixes) |
| D4 | **The schema version, and what "not understood" means** | **An integer `schemaVersion`**, raised by one per shape change ([§9.4](09-file-format.md#94-the-schema-version)). **The reader validates exhaustively** and refuses what it does not know rather than ignoring it ([§9.5](09-file-format.md#95-what-makes-a-file-not-understood)) |
| D5 | **Where the storage layer lives** | **`src/framework/main/storage/`** for what moves bytes, `src/main/storage/` for what is Spiccioli's, `src/logic/ledger/` for the document |
| D6 | **The framework's unused modules** | **Kept, none deleted** ([§4.3](04-framework.md#43-what-is-present-and-not-used-yet)) |
| D7 | **Routing** | **`react-router` in declarative mode, over a `HashRouter`.** Its framework mode is banned by [`CLAUDE.md`](../../CLAUDE.md) |
| D8 | **How the five charts are drawn** ([§3.1](../functional/specs/03-portfolio.md#31-behaviour), [§8.1](../functional/specs/08-salaries.md#81-payslips), [§16.1](../functional/specs/16-returns.md#161-behaviour)) | **`recharts`**, which is SVG, so a color stays `var(--…)`. The net worth line's dashed stretches ([§11.5](../functional/specs/11-calculations.md#115-net-worth-over-time)) are **two series over one array**, each `null` where the other holds, both carrying the boundary points |
| D9 | **The date picker** | **Our own control over `react-datepicker`**: typing and refusal are ours through `customInput`, and `maxDate` is today |
| D10 | **How rules are reordered** ([§6.2](../functional/specs/06-categories.md#62-rules)) | **dnd kit**, as `@dnd-kit/core` and `@dnd-kit/sortable`, for its keyboard sensor and accessibility layer. **The drag handle has to stay a real button**, which is what the keyboard reorders from |
| D11 | **The price provider** ([§7.6](../functional/specs/07-investments.md#76-prices)) | **Yahoo Finance's `v8/finance/chart`**, keyless, one request per listing, addressed by **`ticker` and `exchange`**, never by ISIN. The latest quote is `range=1d` read out of the `meta`; a history is `period1`/`period2` read out of the daily bars, **never `range=max`**, which comes back monthly. The closes taken are split-adjusted, **never `adjclose`**, dividends being held as records of their own. The file stores our own `exchange` enum of eighteen venues; Yahoo's suffixes stay in the adapter |
| D12 | **Autosave timing** | **Debounce 2 s · 5 attempts spaced 3 s · write timeout 10 s**, in `STORAGE_CONFIG` |
| D13 | **How external modification is detected** | **A SHA-256 of the whole file**, recorded at every read and write and checked before the next write |
| D14 | **What is written to the operational log** | **One startup entry, every storage operation, imports, price passes and the renderer's failures**, set out entry by entry in [§8.4](#84-what-d14-logs). **Never a figure or a text out of the ledger** |

## 8.2 What D3 fixes

**Every stored number is an integer in minor units**, at the scale [§9.2](09-file-format.md#92-the-three-rules-that-run-through-every-record) gives its field: cents, millionths for a quantity, ten-thousandths for a price or a rate, hundredths for `hoursPerDay`. The `defaultTaxRate` preference is a fraction like the others.

**The arithmetic is `src/logic/money/Money.ts`**, and every figure in [§11](../functional/specs/11-calculations.md) goes through it:

- **Figures are combined at a working scale of eight decimal places.** Every stored figure widens into it exactly, so sums and differences are exact and comparing two totals needs no epsilon.
- **Division is the only inexact operation.** It rounds half away from zero at the working scale, never with `Math.round`, which is not symmetric on a negative. A quantity times a unit price lands two places past the working scale and comes back by the same division.
- **The deliberate roundings to the cent are the three [§11](../functional/specs/11-calculations.md) names** — the hypothetical capital-gains tax, the pension exit tax, the totals the matchers compare — plus the display.
- **Parts shown beside their total go through `narrowPartsFromWorkingScale`.** Rounding each on its own can print a column that is a cent or two off; this fits the parts to the total, by largest remainder, and never the total to the parts.
- **[§11.8](../functional/specs/11-calculations.md#118-annualised-return) is the one exception**: its bisection is binary64 throughout, as specified.

**The conversion happens once at each of five boundaries**: the amount field ([§13.1](../functional/specs/13-validation.md#131-how-it-behaves)); the import parser, whose figure readers in `TransactionImport.ts` every import uses; the reader, which refuses a figure that is not an integer; the writer; and the price a provider returns, narrowed in `src/main/prices/PriceQuoteReview.ts`.

## 8.3 The dependencies the application adds

Versions are in `package.json`, pinned exactly. **Each library is imported by the modules named here and by no others**:

| Package | Wrapped by | Notes |
| --- | --- | --- |
| `react-router` | `index.tsx`, `components/shell/`, `AppButton.tsx` and the components that render a `Link` | The one library not behind a single module: anything beyond a `Link` goes through `components/shell/`. `react-router-dom` is a re-export of it and is not installed |
| `react-datepicker` | `components/common/DateField.tsx` | Its optional `date-fns-tz` stays uninstalled: nothing here has a time zone |
| `@dnd-kit/core` `@dnd-kit/sortable` | `components/categories/RulesTable.tsx` | |
| `recharts` | `components/common/LineChart.tsx`, `PieChart.tsx`, `BarChart.tsx` | Its Redux store is internal to it, and never a state library for the application |
| `pdfjs-dist` | `main/import/PdfText.ts` | Text layer only, nothing rendered, and told not to fetch character maps or fonts. Imported when a document is read, the one dynamic import there is. Its worker is copied by the build ([§3.3](03-build-and-run.md#33-two-bundles-two-bundlers)) |

Three more packages reach a packaged run and are not wrapped: `electron-log`, behind the framework's `AppLogger.ts`; `electron-squirrel-startup`, in `Main.ts`; and the font of [§6.2](06-styling.md#62-one-theme-and-it-is-dark).

**Workbooks and delimited files are read by our own code**, in `src/main/import/`, because every spreadsheet library hands an amount back as an already rounded `number`. A cell crosses as the literal text the file spells it with, and so does a figure on a PDF. [Why the line falls there](08-decisions-why.md#why-spreadsheets-are-read-here-and-pdfs-are-not).

## 8.4 What D14 logs

**One local NDJSON file, sent nowhere** ([§4.4](04-framework.md#44-the-logger)). It is the only account of a run that outlives it, so each entry has to be legible on its own.

- **`debug`** is what happens on a timer or a keystroke; **`info`** the moments of a session; **`warn`** something refused or recovered; **`error`** something lost.
- **The `logLevel` preference decides which are written**, `info` by default ([§10](../functional/specs/10-settings.md)). It applies to every entry, `config.startup` included, and a change applies to the next entry.
- **Every entry carries a `type`**, named `area.event`; the four without an area are older and keep their names.

**Never in the file**: an amount, a description, a name out of the ledger, an ISIN, a payslip figure, a rule's pattern, a web address from a note. **Paths are not redacted**, since no storage failure can be diagnosed without them. A price pass writes the `ticker`, the `exchange` and the quote, which is exactly what already left the machine.

| `type` | Level | Written from | Carries |
| --- | --- | --- | --- |
| `config.startup` | `info` | `config/StartupConfigurationLog.ts` | The versions, platform, locale and language; where the renderer came from and whether it draws the menu bar; the runtime paths; the figures of D12, `backupCount`, the log's own limits, and the level in force |
| `config.write` | `error` | `src/framework`, `JsonConfigStore.ts` | The path of the configuration file and what the system said when it could not be written |
| `startup-failed` | `error` | `Main.ts` | The message and the stack |
| `uncaught-exception`, `unhandled-rejection` | `error` | `src/framework`, `ProcessCrashHandlers.ts` | The message and the stack |
| `blocked-navigation` | `warn` | `Main.ts` | The address the window was kept from ([§1.5](01-architecture.md#15-what-the-window-is-allowed-to-load)). A link in a note never gets that far, `LinkedText` answering every press of one |
| `ledger.open-requested` | `info` | `startup/FileOpenRequests.ts` | The path a launch asked for, how it arrived, and whether it is waiting or already open |
| `ledger.open` | `info` | `storage/LedgerSession.ts` | The path, the `schemaVersion`, the record count per entity, and how long parsing took |
| `ledger.refused` | `warn` | `storage/LedgerSession.ts` | The path and either what the system said, or what was not understood and where. **The refusal arrives through `redactLedgerRefusal`, without the value** |
| `ledger.created` | `info` | `storage/LedgerSession.ts` | The path and the `schemaVersion` |
| `ledger.upgraded` | `info` | `storage/LedgerSession.ts` | The path, the two versions, and how many rows were recategorised, rules repointed or deleted, and categories retired |
| `ledger.closed` | `info` | `storage/LedgerSession.ts` | The path, the door it left by, whether anything changed, and whether a copy was taken |
| `ledger.closed` | `warn` | `Main.ts` | The door, and which bound ran out on a renderer that did not finish closing ([§1.4](01-architecture.md#14-what-the-main-process-does-at-startup)) |
| `storage.save` | `debug` | `storage/LedgerSession.ts` | The path, the bytes, and how long the write and the rename took. **`warn` for an attempt that will be retried, `error` for the fifth, `info` when a later attempt succeeds** |
| `storage.external` | `warn` | `storage/LedgerSession.ts` | The path, the hash recorded and the one found, and the copy the displaced version went to |
| `storage.backup` | `info` | `storage/LedgerSession.ts` | Which of the three kinds, its name, how many the folder holds and which were rotated out. **`error` when it could not be written** |
| `import.read` | `info` | `ipc/ImportIpc.ts` | The path, which kind of reader took it, and the number of rows |
| `import.refused` | `warn` | `ipc/ImportIpc.ts` | The path and the reason, or the number of files where a selection was too large |
| `prices.pass` | `info` | `prices/PricePass.ts` | At the start, the listings and how many want a span; at the end, or when cancelled, the count of each outcome and of days |
| `prices.listing` | `debug` | `prices/PricePass.ts` | The listing and its outcome once reviewed: the days, how many were dropped, the newest, or the refusal |
| `prices.http` | `debug` | `prices/YahooPriceProvider.ts` | The request and the response as they went over the wire, with the milliseconds. The body is cut at `PRICES_CONFIG.maximumLoggedBodyLength`, and cookies and authorization are redacted |
| `prices.written` | `info` | `prices/PricePass.ts` | How many Price records a confirmation wrote and the span they cover |
| `renderer.error` | `error` | `ipc/DiagnosticsIpc.ts` | The message, the stack and the component stack, each cut at the length `DIAGNOSTICS_CONFIG` fixes |
| `external-link.refused` | `warn` | `ipc/ExternalLinkIpc.ts` | Nothing further |
| `external-link.failed` | `error` | `ipc/ExternalLinkIpc.ts` | Nothing further |

## 8.5 The risks these decisions carry

- **The price provider is unsanctioned and can go away without notice** (D11). A failure is a line in the review panel and never a blocked screen, prices can all be typed by hand, and the adapter is one file behind one interface. What it costs is a new version; the candidates are in [the companion page](08-decisions-why.md#why-the-provider-is-yahoos-chart-endpoint).
- **D3 has to hold at each of its five boundaries**, and nothing downstream would notice a fraction of a cent getting through. Only the reader's refusal is a check rather than a convention.
- **The log is where the redaction rule can be broken quietly.** `AppLogFields` takes anything, so nothing in the types stops an amount from being logged. **A new entry is added to the table above with its fields**, and a review checks the code against it.

---

[← §7 Testing](07-testing.md) · [why they went this way →](08-decisions-why.md)
