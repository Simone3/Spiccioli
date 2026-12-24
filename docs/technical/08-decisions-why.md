# §8 — Decisions — why they went this way

*[Index](README.md) · [the decisions](08-decisions.md)*

[§8](08-decisions.md) says what each of the fourteen decisions was taken **to**; this page says what each was taken **on**. It is read when one is questioned, and only then.

---

## The grounds, decision by decision

| # | On what grounds |
| --- | --- |
| D1 | D2 puts the whole model in memory, so a database would carry all of its costs and deliver none of its benefits. [Argued and measured below](#why-d1-went-the-way-it-did) |
| D2 | Every figure in [§11](../functional/specs/11-calculations.md) is derived on read and none is expressible as a query: the weighted-average-cost walk ends early on its own running total, the annualised return is a bisection, and the matchers are one-to-one claims with tie-breaks and a displacement search. All of it wants the whole history as an ordered array, in the process the screens are in |
| D3 | [§13](../functional/specs/13-validation.md) already admits a fixed number of decimals in every field, so each figure already is an integer at its own scale. [Drawn out below](#why-d3-is-integer-minor-units) |
| D4 | A semantic version implies a compatibility rule this format does not have: [§12](../functional/specs/12-storage.md) gives a file three positions — current, older, not understood — and an integer expresses all three. Refusing what is unknown is the natural shape of a reader over a parsed document |
| D5 | Atomic autosave, spaced retries, rotation by count and external-modification detection can all be described without naming a ledger, which is [§4.5](04-framework.md#45-adding-to-it)'s test |
| D6 | The folder is kept in step with SPOT's copy ([§4.1](04-framework.md#41-what-it-is)). Deleting the idle modules would diverge the two and make the next carried fix cost more than the idle code does |
| D7 | A hand-over travels in the router's location state, and [§12.2](../functional/specs/12-storage.md#122-the-menu-bar-and-which-file-is-open) turns on the difference between arriving by a link and coming back from the sidebar. **`HashRouter`** because a packaged run loads `build/index.html` over `file://`, where a path-based history resolves to nothing; unlike `MemoryRouter`, it also survives a renderer reload |
| D8 | **SVG settles it**: a canvas library would need every color read out with `getComputedStyle` and passed in as a string. [§11.5](../functional/specs/11-calculations.md#115-net-worth-over-time) requires the two stretches of the net worth line to be nameable, so two series are the specified behaviour and not a workaround. **The cost is the transitive tree**, `@reduxjs/toolkit`, `react-redux` and `immer` included |
| D9 | A native picker renders in the browser's locale, and [§10](../functional/specs/10-settings.md) requires `dateFormat` to decide it. The library covers the popup, keyboard navigation and focus return; the wrapper keeps every screen from seeing it |
| D10 | A list of eleven to fifty rows does not need a library for the dragging but for what surrounds it: the keyboard path and the live region announcing a move, which HTML5 drag events do not supply. `@dnd-kit/react` was still pre-1.0, so the project's settled pair was taken; both have the two things that decided it |
| D11 | The only free source that answers with **a European listing, the day a quote belongs to and the currency it is in**, in one call. [Surveyed below](#why-the-provider-is-yahoos-chart-endpoint) |
| D12 | [§12](../functional/specs/12-storage.md) fixes only the five attempts, "a few seconds apart". **The debounce is about sync traffic, not speed**: a save costs 3 ms but rewrites the whole file, which a synced folder uploads every time. Two seconds loses nothing worth naming in a crash and does not queue an upload per keystroke |
| D13 | A modification time and a size are cheaper and wrong: a client that preserves timestamps, a restore of a same-sized file and a coarse filesystem clock each defeat them silently, and a missed external modification is the one failure in [§12](../functional/specs/12-storage.md) that destroys the other version without saying so. The hash costs 0,7 ms at real scale |
| D14 | An installed Spiccioli has no console, no crash reporter and no telemetry, so the log is the only account of a run that outlives it. It has to carry the events nothing else leaves a trace of, and the startup entry carries what a collected log cannot be asked about afterwards. Fixing the fields per entry is the price of logging in an application whose data is somebody's finances |

## Why D1 went the way it did

Every other decision about the file rests on this one, and the numbers are what keep it from being reopened on a hunch. Measured on Node 24, on a synthetic ledger of ten years of one person's finances: **17 656 records**, of which 4 000 transactions, 13 000 prices, 400 trades, 130 payslips and 15 accounts.

| | JSON | `node:sqlite` |
| --- | --- | --- |
| On disk | 2,10 MB | 1,46 MB, **plus `-wal` and `-shm` while open** |
| Full load | **3,6 ms** | 2,5 ms |
| Full save — stringify, write, rename | **3,0 ms** | 0,1 ms per single-row update |
| Every account's balance | **0,1 ms**, in JS over the loaded array | 0,5 ms, in SQL |
| Backup copy | **0,5 ms**, `copyFile` | 4,4 ms, `VACUUM INTO` |
| JS heap for the parsed model | **2 MB** | the same, once loaded |

At **ten times that scale**, further than anything this application will hold, JSON opens in 37 ms, saves in 25 ms and occupies 22 MB of heap. Aggregating is where a database would be expected to win and it does not: summing 40 000 transactions already in memory takes 0,7 ms against 9,4 ms for the SQL `GROUP BY`.

**Three things decided it, and speed was the least of them.**

- **The file may live in a synced folder** ([§12](../functional/specs/12-storage.md)). That rules out WAL: `-wal` and `-shm` must stay byte-consistent with the main file, and a sync client uploading them at different moments leaves a corrupt ledger on the other machine. A sidecar also ends **one file**.
- **External modification has no coherent recovery on a live connection.** When the file is replaced by a rename, as every sync client does, SQLite is left permanently read-only over an unlinked inode, with the session's work in a file that no longer has a name. When it is overwritten in place, the stale read is **not** noticed and the next write goes silently over the incoming version. [§12](../functional/specs/12-storage.md) says to copy the version found on disk and carry on with the session in memory, and a live connection has no session distinct from the file for that to refer to.
- **[§12](../functional/specs/12-storage.md) requires refusing a file carrying an unrecognised field.** That is the natural shape of a reader over a parsed document. Over SQLite every ordinary query succeeds whatever extra columns or tables the file holds, so it takes deliberate schema introspection, the kind of check that quietly stops covering what is added later.

**What SQLite would have bought**: foreign keys, which enforce one rule where [§13](../functional/specs/13-validation.md) needs forty; row-level writes, which save 3 ms against a debounce measured in seconds; and the framework's existing [`AppDatabase.ts`](../../src/framework/main/storage/AppDatabase.ts), which was built for a WAL database in the user-data folder.

**The one thing that would reopen this is the model not fitting in memory.** The largest table is bounded by securities × days.

## Why D3 is integer minor units

The scales, field by field, are in [§9.2](09-file-format.md#92-the-three-rules-that-run-through-every-record). [§13](../functional/specs/13-validation.md) admits a fixed number of decimals in each field, so nothing legal is lost by storing the integer. **A quantity goes to six places** because a broker selling fractional shares states up to that many, and fewer would put `qty × price` off the institution's figure and fail checks 6 and 7.

**Storing the integer makes the limit on decimals a property of the type** rather than a check on a float. Binary64 could not honour [§11](../functional/specs/11-calculations.md)'s three named mid-calculation roundings either, because under it every operation is one.

**Two things follow at once.** A file round-trips exactly, because no figure in it was ever the nearest binary64 to something else. And **rounding at display is a no-op on every figure that is a sum of stored amounts** — an account balance, a table footer, a yearly total — so the exact-total comparisons of [§11.6](../functional/specs/11-calculations.md#116-derived-matching) need no epsilon and therefore no tie-break rule the specification does not have.

**It is not a no-op on a figure a product went through**, and net worth has two such lines beside two exact ones. The lines add to the headline exactly at the working scale ([§11.4](../functional/specs/11-calculations.md#114-balances-and-net-worth)), but five figures rounded independently can print a column that does not add up. **So the display fits the parts to the total, never the total to the parts**, the headline being the figure two other places on the screen are checked against. By largest remainder, a part moves by at most a cent, and the one that moves is the one whose own rounding threw the most away.

**Half away from zero, and not the language's `Math.round`**, because it is symmetric on a negative figure where `Math.round` is not, and [§11.6](../functional/specs/11-calculations.md#116-derived-matching) compares signed totals.

**Nothing here needs a dependency.** A `number` holds an integer exactly to 2⁵³, which is just over 90 000 000 000 000 € in cents and just over 90 000 000 € at the working scale of eight decimal places. **The second is the one that binds**, being the ceiling on any single figure a product or a division touches — a holding's value, an account's balance, net worth itself — and it is orders of magnitude past what a personal ledger holds.

**[§11.8](../functional/specs/11-calculations.md#118-annualised-return) is the one exception and is specified as one**: the bisection is IEEE-754 binary64 throughout, because a fixed count of halvings is only a fixed answer if the halving is the same operation on every machine.

## Why spreadsheets are read here and PDFs are not

**A spreadsheet library would cost the boundary D3 depends on.** Every one of them hands back a JavaScript `number` for an amount cell, a binary double that has already been rounded, so a rounding would sit between the file and the parser that [§8.2](08-decisions.md#82-what-d3-fixes) names as the place the conversion happens. Reading the literal text lets a figure the file has no room for be refused rather than quietly shortened, which is what [§5.7](../functional/specs/05-transactions.md#57-bulk-import) promises about a paste. It is also cheap: an `.xlsx` is a zip of XML documents and the part a table uses is a few hundred lines, and the quoting rules of a delimited file are twenty.

**A PDF is a shape nothing sensible reads by hand**: objects in compressed streams behind a cross-reference table, text in operators that place pieces of a line at coordinates, characters behind whatever encoding each embedded font declares. A payroll provider's document uses all of it. The boundary argument does not apply either, a text extractor handing back the characters the page prints. The point each piece is printed at crosses beside it because on a payroll form the heading a figure belongs to is said by position and by nothing else.

**The library is imported when a document is read** because it is a megabyte of code that most sessions never use, and it announces on the console what it would need to draw a page with.

## Why the provider is Yahoo's chart endpoint

**[§7.6](../functional/specs/07-investments.md#76-prices) asks for a free provider that covers the listing, states the day a quote belongs to, and states its currency.** The last one does the work: [§13](../functional/specs/13-validation.md) records no currency anywhere, so a dollar quote written into a Price record is wrong by the exchange rate and invisible to every check in [§9](../functional/specs/09-checks.md). Surveyed in August 2026, each candidate tried against real EUR listings rather than read off its marketing:

| Candidate | Free tier | European listings | States the currency | |
| --- | --- | --- | --- | --- |
| **Yahoo Finance** `v8/finance/chart` | keyless | yes | **yes** | **taken** |
| Twelve Data | 800/day | **paid plans only** | yes | out on coverage |
| EODHD | 20/day | yes | **no** — response is `code, timestamp, open, high, low, close, volume, previousClose, change, change_p` | out |
| Financial Modeling Prep | 250/day | top plan only | — | out on coverage |
| Alpha Vantage | 25/day | partial | no | out |
| API Ninjas | free tier | yes | `price` is a paid field, and it will not take an ISIN | out |
| marketstack | 100/month | yes | no per-quote currency | out |
| Stooq | keyless | yes | no | out |
| Börse Frankfurt (undocumented) | keyless | Frankfurt only | no | out |
| portfolio-report.net | — | — | — | **API host no longer resolves** |
| OpenFIGI | keyless | ISIN → ticker, no prices | n/a | a resolver, not a provider |

**What disqualifies a provider is coverage or the missing currency, and an API key buys neither.** Nothing in the table is gated behind a key that would otherwise qualify, so none is configured.

**An ISIN does not identify a currency.** `IE00B4L5Y983` is quoted in EUR on Milan, XETRA and Amsterdam and in **USD** in London, and Yahoo's own ISIN search returns the London line first. Fetched by ISIN, the most widely held ETF in Europe would come back in dollars and be refused by the currency check. **So a listing is identified by `ticker` + `exchange`** ([§2](../functional/specs/02-domain-model.md)), and the ISIN never leaves the machine.

**The file stores neither Yahoo's symbols nor its suffixes.** `exchange` is our own enum and the suffix table (`Milan → .MI`, `XETRA → .DE`) lives in the adapter, so a change of provider brings a new mapping and every existing file still reads.

One keyless `GET` answers with `meta.currency`, `meta.regularMarketPrice` and `meta.regularMarketTime`. **The eighteen venues were verified one by one**, and two that might have been expected are absent because Yahoo does not carry them: **Berlin and Riga**.

**The endpoint is undocumented and unsanctioned.** Yahoo's terms do not permit it, `v7/finance/quote` already answers 401 without a crumb, and `v8` can go the same way without notice. [§8.5](08-decisions.md#85-the-risks-these-decisions-carry) says why that is tolerable. **`v8` going away is what reopens this decision**, and the table above is the shortlist to run again.

---

[the decisions →](08-decisions.md)
