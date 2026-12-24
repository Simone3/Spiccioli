# §2 — Repository map

*[Index](README.md) · [← §1 Architecture](01-architecture.md)*

Every non-generated file in the repository and what it is for. Generated folders — `node_modules/`, `build/`, `dist/`, `out/` — are ignored and not listed.

---

## 2.1 Root

| File | Purpose |
| --- | --- |
| `package.json` | Scripts, exact dependency versions, and the `productName` and `version` the packaged application carries |
| `tsconfig.json` | Strict TypeScript, a `paths` entry mapping `src/*` to the `src` folder, covering `src` and `tests` — which is what makes `src/...` imports resolve |
| `eslint.config.js` | The flat ESLint config: style, TypeScript, import, React, JSDoc and Vitest rules, plus the rule that keeps `src/framework` from importing application code |
| `vite.config.mts` | The renderer bundle and the Vitest configuration, in one file |
| `forge.config.js` | Electron Forge: the application identity, the four makers, the fuses applied at package time, and what is kept out of the package — which is the whole of `node_modules` but `electron-log`, everything else being inside the two bundles already ([§3.6](03-build-and-run.md#36-packaging)) |
| `index.html` | The renderer's HTML shell and the strict Content-Security-Policy the built page ships with |
| `CLAUDE.md` | The rules and commands for Claude Code |
| `README.md` | The landing page a user reads |
| `LICENSE` | Apache License 2.0 |
| `.gitignore` | Standard Node and build ignores, plus `.claude/settings.local.json` |

## 2.2 `src/main` — the Electron main process

| File | Purpose |
| --- | --- |
| `Main.ts` | The entry point: **the single-instance lock**, crash handlers, language, load target, logger, configuration, the ledger session, IPC handlers, the menu, the window, **the three ways a ledger arrives from outside**, and the bounded shutdown |
| `config/SpiccioliRuntimePaths.ts` | Where the preferences, the recent-file list and the log live ([§1.6](01-architecture.md#16-where-the-installations-own-files-live)) |
| `config/SpiccioliConfigStore.ts` | The preferences and the recent-file list, through the framework's configuration store |
| `config/RecentFiles.ts` | The recent list with whether each file is there: read at once on the last answer, looked for again in the background ([§1.6](01-architecture.md#16-where-the-installations-own-files-live)) |
| `config/StartupConfigurationLog.ts` | The one entry that describes the run the rest of the log belongs to |
| `ipc/AppInfoIpc.ts` | Answers what version and platform the running build is |
| `ipc/AppMenuIpc.ts` | What the menu bar Spiccioli draws itself says, and the closed set of commands that come back from it |
| `ipc/LedgerIpc.ts` | Everything the renderer asks of the file: the two dialogs, reading, creating, saving, the copies, the recent list, the preferences |
| `ipc/DiagnosticsIpc.ts` | The renderer's failures, written into the operational log with each text truncated |
| `ipc/PricesIpc.ts` | The one press that reaches the network, and the line the renderer sends back saying what the confirmation wrote |
| `ipc/ExternalLinkIpc.ts` | A web address handed to the user's own browser. **The one caller of `shell.openExternal`**, refusing everything but `http` and `https` |
| `ipc/ImportIpc.ts` | The channels a file an import reads cross — an account export ([§5.7](../functional/specs/05-transactions.md#57-bulk-import)) or a payslip ([§8.1](../functional/specs/08-salaries.md#81-payslips)): the chooser, the bytes, and a grid of cell text back. **Two of them, one document and several**, sharing the one read: the second opens a chooser that takes a selection and answers with **one outcome per document**, a document nothing could be opened out of being one marked row of the recap rather than the end of the selection. A selection larger than an import reads at a time is the one refusal the whole of it takes, and nothing is read for it. **The path never crosses**, and nothing but a path, a count and a reason reaches the log. It holds one thing between calls — the folder the last file came from, **one per import and not one between them**, which is where the next chooser opens and which lives no longer than the run |
| `import/ZipArchive.ts` | As much of the zip container as opening a workbook takes: the central directory, and one member's bytes by name. Written rather than installed, which is what keeps [§8.3](08-decisions.md#83-the-dependencies-the-application-adds) as short as it is |
| `import/XlsxGrid.ts` | A sheet read out as the text its cells hold — the sheet list, the shared strings, inline strings, and a cell's value. **A number comes back as the literal the file spells it with**, never as a `number`, so the conversion to cents stays where [§8.2](08-decisions.md#82-what-d3-fixes) puts it |
| `import/DelimitedGrid.ts` | A delimited export split on the character its template names, quoting and all, decoded under the encoding the template states — UTF-8 or the Windows code page, never sniffed |
| `import/PdfText.ts` | A document read out as the lines of text it prints, which is what a payslip and a printed account export are read from. **The one module that imports `pdfjs-dist`** ([§8.3](08-decisions.md#83-the-dependencies-the-application-adds)): the pieces of text on a page are grouped back into lines by the baseline they sit on, **each keeping the point it starts at across the page** — which is the whole of what tells a withholding from a credit on a payroll form. Nothing is ever rendered, and the library is told it may not reach the network |
| `menu/AppMenu.ts` | The File menu of four actions and the About item ([§12.2](../functional/specs/12-storage.md#122-the-menu-bar-and-which-file-is-open)), the Edit, View and Window menus the platform expects beside them, the three entries a development run adds — and the same menu again as the description the renderer draws on Windows |
| `menu/MenuCommands.ts` | What a drawn entry does, since it has no Electron role behind it: the closed set, and the refusal of a recent file the menu does not offer |
| `prices/PriceProvider.ts` | What everything above the adapter sees: a listing and a span in, and the days it carries or a reason out |
| `prices/YahooPriceProvider.ts` | **The one place that knows Yahoo** — the suffix table, the `v8/finance/chart` request in both its shapes, the parse of the live quote and of the daily bars, and **the `prices.http` entry** that writes the whole exchange with its elapsed milliseconds, this being the only place that has it |
| `prices/PriceQuoteReview.ts` | The four refusals of [§7.6](../functional/specs/07-investments.md#76-prices), applied before the user ever sees a figure — the currency to a whole response, the date and the value to each day of it |
| `prices/PricePass.ts` | One pass, end to end: one paced request per listing over the window it carries, each failing on its own, the answers it reports as it goes, the flag that abandons it, and the three log entries D14 fixes — the outcome of a listing, not the wire under it |
| `preload/Preload.ts` | The context bridge: what the renderer is allowed to call |
| `startup/FileOpenRequests.ts` | The ledger a launch asked for, held until the renderer takes it — and the rule that asking for the file already open only brings the window forward |
| `startup/LedgerFileArguments.ts` | The ledger a command line names, if it names one, on the launch that starts Spiccioli and on the one the lock refuses |
| `storage/LedgerSession.ts` | The one open ledger: which file, where its copies live, what its bytes hashed to, whether anything was written — and every storage entry in the log. **Every path that touches the file's bytes is serialized here**, so that two writes can never overlap |
| `storage/LedgerBackupNaming.ts` | Where a ledger's copies live, what one is called, and how to recognise one |
| `window/WindowLoadTarget.ts` | Whether the window loads the built file or the development server, and the refusal of the latter in a packaged run |

## 2.3 `src/framework` — the reusable layer

Thirty files that know nothing about Spiccioli. Listed and explained in [§4](04-framework.md), which also says which of them Spiccioli uses today.

## 2.4 `src` — the renderer and the shared code

| File | Purpose |
| --- | --- |
| `index.tsx` | Mounts React and the providers above the screen |
| `index.css` | The theme variables, the body, and the one focus ring ([§6](06-styling.md)) |
| `vite-env.d.ts` | Declares what the preload bridge puts on `window` |
| `config/AppConfig.ts` | Every tunable constant, shared by both processes — so it must stay free of Node and Electron imports |
| `components/SpiccioliApp.tsx` | Which of the two states the application is in: no file, or one open |
| `components/common/AppErrorBoundary.tsx` `.css` | The crash screen the renderer draws over itself, and the report it sends to the log |
| `components/common/` | The kit every screen is made of, one `.tsx` and one `.css` per control: `AppButton` (and the link that looks like one), `DecimalField` with the `NumericFields` it is used as, `TextField`, `DateField`, `SelectField`, `DataTable` — with the totals row a column opts into by carrying a `total`, so a total sits under the column it totals, and the headings that become buttons where a table is given a `sorting` — `RowMenu`, `TabBar`, `SegmentedControl` — the choice over a closed set of a few that is a group of buttons rather than a tab list, since nothing it chooses is a panel — `FormDialog` with the `FormField` rows it holds and the `FormSection` heading that names a run of them, `ConfirmDialog`, `FilterBar`, `EmptyState`, `Chip`, `Pager` — the five controls a paginated table is walked with, which the transactions list and a price history share — `HintNote` — the note a figure carries, which is a real control so the keyboard reaches it — `LinkedText` — a text the user wrote, its web addresses links — and `LineChart`, `PieChart` and `BarChart` — the stacked bars that go above and below the axis and whose selected bar is drawn in full — **the only three files that import the charting library**, with `ChartAxisFormat` beside them for the one thing a chart's value axis writes that the charts themselves know nothing about |
| `components/shell/AppRoutes.ts` | The twelve paths and the ten sidebar entries, written down once |
| `components/shell/AppShell.tsx` `.css` | The sidebar and the routed screen beside it, and the return to Portfolio — with every screen's memory emptied — when the open file changes |
| `components/shell/Sidebar.tsx` `.css` | The ten screens, the failing-check badge, how far a running update has got, and at its foot the link to History and the save state ([§12.2](../functional/specs/12-storage.md#122-the-menu-bar-and-which-file-is-open)) |
| `components/shell/ScreenLayout.tsx` `.css` | The shape every screen has — a heading, what the screen says about what it is showing, the controls beside it — and nothing of any screen's own |
| `components/shell/StorageNotices.tsx` `.css` | The three lines the file can put on whichever screen the user is on |
| `components/shell/UpdateBar.tsx` `.css` | The recap of a running update and the way back to it, above every screen but its own and outside what scrolls ([§17.4](../functional/specs/17-update.md#174-going-to-another-screen-and-back)) |
| `components/shell/TitleBar.tsx` `.css` | The row drawn where the window has no title bar of its own: the menu bar, and the open file's name |
| `components/shell/MenuBar.tsx` `.css` | That menu bar itself — the pointer, the keyboard, and the one submenu of a submenu the menu has |
| `components/shell/ScreenHandoff.ts` | Every hand-over there is, over the router's own location state: the filters one screen hands to Transactions, Investments or Salaries, the account chosen or the dialog open that a step of an update arrives with, and the follow of a check entry to the record it names ([§5.2](../functional/specs/05-transactions.md#52-ordering-and-paging), [§9](../functional/specs/09-checks.md)). **It is also the one place a screen is started over before it is arrived at** ([§12.2](../functional/specs/12-storage.md#122-the-menu-bar-and-which-file-is-open)) |
| `components/launch/LaunchScreen.tsx` `.css` | The screen the application always opens with ([§12.1](../functional/specs/12-storage.md#121-the-launch-screen)) |
| `components/launch/UpgradeDialog.tsx` | Its second panel: a file written by an older version |
| `components/session/WriteFailurePanel.tsx` `.css` | The blocking message after five failed attempts, which belongs to no screen |
| `components/session/UnsavedDraftPrompt.tsx` | The other thing that belongs to no screen: what is said when something unwritten is being walked away from, worded for the rule draft or the paste it is about, offering discard and stay and neither apply nor import |
| `components/session/UnwrittenChangesPrompt.tsx` `.css` | The third: what a close asks when the file never took the changes the session is ending with ([§12](../functional/specs/12-storage.md)) |
| `components/settings/SettingsScreen.tsx` `.css` | The fourteen preferences, the refusals, and the three read-only paths — the ledger's, its backups', and the log folder ([§10](../functional/specs/10-settings.md)) |
| `components/accounts/` | The Accounts screen ([§4](../functional/specs/04-accounts.md)): the two tabs and their tables, the two forms, and `AccountPicker` — **the one account picker in the application**, which every later screen takes for a transaction's, a trade's or a filter's |
| `components/transactions/` | The Transactions screen ([§5](../functional/specs/05-transactions.md)): the list, the seven filters, and the one form a row is both recorded on and corrected on |
| `components/import/` | Bulk import ([§5.7](../functional/specs/05-transactions.md#57-bulk-import)): the paste, the three format controls, the account, the outcome, and the preview table that marks every row — plus *Upload* and the template picker that fills the box from an account export and moves the three controls to what that template declares. **`TemplateChooserDialog` is that picker and is every import's** — a list of names narrowed by typing, knowing nothing about what a template reads, and taking the wording of the button that opens the file chooser as a parameter, one import choosing a file and another a selection of them; the trade import puts its account picker above the list, and the file chooser waits on it. **`ImportRecap` is the panel a recap is drawn in** — the payslips' and the trades' — with the ticks, the two selectors and the one save; the columns and the wording are the import's |
| `components/categories/` | The Categories screen ([§6](../functional/specs/06-categories.md)): the three tabs, the categories × years matrix, the rule list with its drag reorder, its two filters — which turn the reorder off — and its draft session, the rule form and the consequence summary — and `CategoryPicker`, **the one category picker in the application**, which a transaction, a filter and a rule all take |
| `components/investments/` | The Investments screen ([§7](../functional/specs/07-investments.md)): the five tabs, the read-only derived holdings with their detail panel, the two trade tables with their filters and the one form a trade is recorded and corrected on, **the dividends table and its form** — `DividendsTable` and `DividendForm`, which picks its security from the ones already recorded and never creates one ([§7.8](../functional/specs/07-investments.md#78-dividends)) — and the securities list — which is **where every price is handled**: the history beside it — paged at twenty, newest first ([§7.4](../functional/specs/07-investments.md#74-securities)) — the form that records and corrects one, the *Update prices* button and the modal it opens — the page that chooses which securities and how far back, and the one that fills in as the pass runs and becomes its review. Plus `SecurityPicker`, **the one security picker in the application**, and the `SecurityFields` both forms that create one are built from. **`TradeImportFlow` is *Import from broker…* from beginning to end** ([§7.7](../functional/specs/07-investments.md#77-importing-from-a-broker)) — the template chooser with the account above it, the file, `TradeImportRecap`, and the security form a row with no security opens — and it holds everything the recap has created until *Import* writes it, the trades, the dividends and those securities in one step |
| `components/salaries/` | The Salaries screen ([§8](../functional/specs/08-salaries.md)): the two tabs, the contract selector that scopes the first of them, the contracts table and its form, the per-year table whose working-days cell opens the one-field form that **is** the ContractYear record, the twelve-column payslip table and its form, and the two charts. *Import payslip* reads a document onto that same form and writes nothing itself: what a template found arrives in the fields, what it did not is empty and named in the notice above them, and the payslip exists once the form is saved. **Several documents open `PayslipImportRecap` instead**, which is a list and not a form — one row per document stating the payslip it would write, a marked row for each one that cannot be written, a tick on the rest, and one save for all of them. Its panel is `components/import/ImportRecap`, which the trade recap is built on too |
| `components/checks/ChecksScreen.tsx` `.css` | The Checks screen ([§9](../functional/specs/09-checks.md)): the sixteen in the order of the specification's table, each stating what it looks for and its reach, each failing one naming at most five records with the whole count and a link per record. A threshold inside a check's sentence is drawn as a control of its own, and following it lands on the preference that set it |
| `components/history/HistoryScreen.tsx` `.css` | The History screen ([§12.3](../functional/specs/12-storage.md#123-history)): the changes of the session newest first, *Undo* and *Redo*, and a button on each row that goes to it |
| `components/portfolio/` | The Portfolio screen ([§3](../functional/specs/03-portfolio.md)): the failing-check banner, the headline with the four lines that add to it and their notes, the *gains and costs* card, the breakdown by type with its pie, the net worth line with its two series, and the breakdown by account that states every account gross and net and totals back to the headline |
| `components/returns/` | The Returns screen ([§16](../functional/specs/16-returns.md)): the headline with the basis line and the positions left out, the four kinds over the life of the file, the gain by source as one bar per year, the years table whose year is the control that selects it, and the selected year in detail — with `ReturnsFormat` naming a partial year the same way on the chart and in the table and wording the note on a year valued without a recent price, and `ReturnRate` stating a rate or the *n/m* that stands in for one, with the note saying why |
| `components/update/` | The Update screen ([§17](../functional/specs/17-update.md)): the list of steps, the work each one opens onto, and what is said before an update and after one. **It does no screen's work a second time** — the one form it opens is the transaction form, and the one figure entered on it is a balance |
| `contexts/ChecksContext.tsx` | The one place the sixteen checks run and the six pairings are derived: undebounced on opening a file, debounced after every change, superseded by the next ([§9](../functional/specs/09-checks.md)) |
| `contexts/LedgerContext.tsx` | The ledger in memory, the history of the session, the autosave, the save state, the storage lines |
| `contexts/PreferencesContext.tsx` | The fourteen preferences, read once and written as they change, and the formatter they define |
| `contexts/ScreenMemoryContext.tsx` | What each screen is found showing when it is come back to, and the `useRemembered` a screen holds a field in ([§12.2](../functional/specs/12-storage.md#122-the-menu-bar-and-which-file-is-open)) |
| `contexts/UnsavedDraftContext.tsx` | The guard every departure goes through, and the draft a screen registers with it ([§1.3](01-architecture.md#13-layers-inside-the-renderer)) |
| `contexts/UpdateRunContext.tsx` | The update in progress, in memory and ended with the file, and the one place it is moved on ([§1.3](01-architecture.md#13-layers-inside-the-renderer)) |
| `i18n/Translations.ts` | Turns a language into a translator; the bundle registry |
| `i18n/TranslationContext.tsx` | The React binding of that translator |
| `i18n/lang/en.ts` | Every word the user can read |
| `logic/accounts/Accounts.ts` | Everything pure about accounts and institutions: the two orderings, *Institution · Account*, the two counts, the uniqueness rules and what an account picker offers |
| `logic/categories/Categories.ts` | The two category orderings — alphabetical, which every picker, filter and list reads, and the stored `order`, which only the report does — the index a chip reaches a name through, the live count the list tab shows, and the one definition of a missing receipt that check 13 and the receipt filter share |
| `logic/categories/Categorisation.ts` | The rule engine: what a rule compares, which rule claims a description, the pass that keeps an `automatic` category the one the rules produce, what each rule accounts for, and the four figures applying a list would produce |
| `logic/categories/RuleDraft.ts` | The draft the rule list is edited as, and what tells it apart from the list the file holds |
| `logic/categories/RuleFilters.ts` | The search and *Applies to* the rule list is narrowed by, each kept row carrying its position in the whole draft, and *None* reading the applied list rather than the draft |
| `logic/categories/CategoryReport.ts` | The categories × years matrix: the columns, the four groups, the three subtotals and Net |
| `logic/checks/Matching.ts` | The six pairings of [§11.6](../functional/specs/11-calculations.md#116-derived-matching) and the one bucketed walk all of them are made of, displacement included, plus what the four *Matched* columns name |
| `logic/checks/Checks.ts` | The sixteen checks of [§9](../functional/specs/09-checks.md), in that document's order: the sentence each one says it looks for — stating the thresholds the run actually used, in runs so that each threshold links to its preference — what each one examined, the records a failing one names, the way back to each of them, and how far the file's own transactions reach, which is what checks 4 and 5 set a not-yet-recorded expectation aside against |
| `logic/checks/CheckDates.ts` | The day arithmetic the windows, the ages and the net worth line's month ends are written in |
| `logic/portfolio/NetWorth.ts` | Every account's balance and the four lines net worth divides into, in one pass, plus the pension fund half of [§11.3](../functional/specs/11-calculations.md#113-hypothetical-liquidation) with its two clamps |
| `logic/portfolio/GainsAndCosts.ts` | The five lifetime figures of the *gains and costs* card, the sales the realised gain leaves out, and the total that carries the same omission |
| `logic/portfolio/TypeBreakdown.ts` | The breakdown by type: which of the eleven are present, what each is worth, the shares against the positive total, and the one ordering that is by amount |
| `logic/portfolio/NetWorthSeries.ts` | Net worth at every month end of the file and one final point at today, with the per-point fallback to cost of [§11.5](../functional/specs/11-calculations.md#115-net-worth-over-time) |
| `logic/portfolio/Returns.ts` | Returns on the whole portfolio ([§11.9](../functional/specs/11-calculations.md#119-returns-on-the-whole-portfolio)): which kind of money an account is, which record is a flow and which a gain and from what source — a pension fund's flows after its exit tax — the net value of each kind at each year end by the net worth line's arithmetic, with the tax and sell fees still to come accrued as sources, Modified Dietz for every calendar year with its rate withheld where the money was hardly there and the securities either end of it was valued without a recent price for, and the money-weighted rate over the whole file through the same search as [§11.8](../functional/specs/11-calculations.md#118-annualised-return), or a period's rate while the file is under a year old |
| `logic/investments/Holdings.ts` | The weighted-average-cost walk in its one order, the realised gain a sale leaves, the holdings that survive it, and what each one would leave you with if it were sold today |
| `logic/investments/AnnualisedReturn.ts` | The money-weighted return: the flows a position produces — its trades and the gross of every dividend it was paid — the bisection that solves them, and every case that has no figure |
| `logic/investments/Trades.ts` | Everything pure about the two trade tables: the one ordering and the two directions it is read in, the three filters, the derived total and what the footers sum |
| `logic/investments/Dividends.ts` | Everything pure about the dividends table ([§7.8](../functional/specs/07-investments.md#78-dividends)): the one ordering and its two directions, the trade tables' three filters, the derived net, what the footer sums and the holding panel states, and **which dividends had no purchase behind them** — what check 9 names and the annualised return leaves out |
| `logic/investments/Securities.ts` | The ticker ordering, what points at a security, what makes an ISIN a duplicate, and the price history — which day a record lands on, what a bulk clearing takes off one security, and when a price has gone stale |
| `logic/investments/InvestmentSort.ts` | What each column of the five Investments tables is sorted by, and the sort each opens on |
| `logic/investments/TradeImport.ts` | A broker's export turned into the rows the trade recap ticks and writes ([§7.7](../functional/specs/07-investments.md#77-importing-from-a-broker)): each row read by the trade rules of the form and nothing more, **a unit price divided out of a total where the export prints no other** — the one division, and a row that says so where the rounded price does not give the total back to the cent — a fee or a tax the export did not print written as a zero the row names, **the security matched the way the purchase form matches one** — ISIN first, ticker where there is none, a ticker naming two securities marked — or left for the recap to create, a trade already in the file flagged and unticked, and what the ticked rows are written as: in date order and in the export's order within a day, with the securities the recap created that they point at and no others. **A dividend row** is read for its gross and its taxes and nothing a trade has, flagged as a duplicate on the account, the security, the day and the gross, and written as a dividend on its own sequence |
| `logic/investments/PriceUpdate.ts` | Everything pure about a price pass: what the modal offers to ask for, the listings that go out, what came back read against the file, and the records confirming it would write |
| `logic/salaries/Contracts.ts` | Everything pure about a contract: the ordering, the years it covers, what falls inside its life, and what a narrowing or a deletion would run into |
| `logic/salaries/Payslips.ts` | Which contract and which year a payslip belongs to, the order the table shows it in, and `netSalary` — the one derived field on the record |
| `logic/salaries/PayslipImportBatch.ts` | A selection of payslip documents turned into the rows the recap ticks and writes ([§8.1](../functional/specs/08-salaries.md#81-payslips)): one row per document, ordered the way the payslip table orders its own, with the refusals stated per document and never for the selection. **The one place in the application a figure nobody typed is written** — what a template did not find becomes a zero, except in the two figures [§13](../functional/specs/13-validation.md) refuses a zero in, where the row cannot be ticked at all. A payslip the file already holds, or one an earlier row of the same selection would write, is flagged and arrives unticked: a flag and not a refusal, a month legitimately holding several |
| `logic/salaries/SalaryFigures.ts` | The salary figures of [§11.7](../functional/specs/11-calculations.md#117-salary-figures): one row per year, the years that read 0, and the hourly rates that read *undefined* |
| `logic/transactions/Transactions.ts` | Everything pure about the list: the one ordering and the two directions it is read in, the seven filters, the footer total, the pages, and what a duplicate carries over |
| `logic/transactions/TransactionSort.ts` | What each column of the list is sorted by, and the sort it opens on |
| `logic/transactions/TransactionImport.ts` | Everything pure about a paste: how a line becomes a row, what makes one unreadable, which rows the file already holds, and what the ticked ones are written as. **Its date and figure readers are every import's** — a figure is read at the scale it is stored at, so a quantity and a unit price in a broker's export go through the grammar an amount does |
| `logic/update/UpdateSteps.ts` | Everything pure about an update: which steps there are and in what order, what makes each one done, skipped or off, which opens next, and what was added since it started |
| `logic/update/UpdateWording.ts` | What a step is called and the one line saying where it stands, which the list and the bar both read |
| `logic/sorting/TableSort.ts` | Sorting a table by the heading that was pressed ([§5.2](../functional/specs/05-transactions.md#52-ordering-and-paging)): which direction a press starts in, the ties left in the order the table opens in, and the rows that state nothing last both ways. **The screen sorts and `DataTable` only draws**, a paged list having to be ordered before it is cut into pages |
| `logic/format/DateFormat.ts` `NumberFormat.ts` | Printing a day and printing a figure, the way the preferences say — including the compact amount a chart's value axis writes, which is the one place a figure is not printed in full |
| `logic/format/WebAddresses.ts` | What counts as a web address and where one written in a text ends, asked by the renderer that draws the link and again by the main process that opens it |
| `logic/format/Formatter.ts` | Both of those, bound once to the preferences in force |
| `logic/format/FilePathDisplay.ts` | Reading a path apart for display |
| `logic/menu/DrawnMenu.ts` | The only module that touches the menu bridge: what to draw, when it changed, and what a click asks for |
| `logic/ledger/` | The document: its version, its seed, its reader, its writer, its refusals and its upgrade ([§9](09-file-format.md)) |
| `logic/money/Money.ts` | The scales, the one division rule and the roundings |
| `logic/history/LedgerChanges.ts` | What one change did to the file, found by comparing the file before it with the file after |
| `logic/history/LedgerHistory.ts` | Every state the open file has been in and which one it is in now: recording a change, moving to another point, dropping the oldest past the limit |
| `logic/history/ChangeWording.ts` | What a change is called on the History screen — one record by name, several by how many |
| `logic/import/ImportTemplate.ts` | What a template is and what applying one to a grid produces: where the rows begin — under one heading row, or under each of many where an export repeats them — which column is which, a spreadsheet's day count turned into a date, a date taken out of a timestamp, a debit-and-credit pair turned into the one signed column, **what an export prints as withheld taken off the signed figure beside it**, and a count times a unit price where an export states no figure at all. **What it produces is text for the paste box** — every reading of it is still the parser's |
| `logic/import/PrintedImportTemplate.ts` | The other kind of account template, for an export that is a printed list rather than a grid: each day a heading with its movements under it, a description over several lines, the figure at the end of the last. **What is not a movement is told by where it is printed** — everything a movement says starts at its heading's margin, a page number and the total do not — and **a heading with no year is dated back from the one above it**, the list being newest first. It produces the same text for the paste box as the grid templates |
| `logic/import/PrintedLines.ts` | What every template over a PDF shares: the text of a line and the points it is printed at put back together, a line as one string, and the twelve Italian months |
| `logic/import/ImportTemplates.ts` | The six templates the application ships — Isybank, ING, Directa, Edenred and Trade Republic over a grid, Unicredit Buddy over a printed PDF — each written against a real export of that institution's. A template is code and not configuration ([§15](../functional/specs/15-out-of-scope.md)); what one is called lives in the translation bundle beside its id |
| `logic/import/TradeImportTemplate.ts` | What a broker template is and what applying one to a grid produces: the account templates' parts — where the rows begin, which column is which, a day count turned into a date — plus **the direction column that says whether a row is a trade, a dividend or neither**, and — for an export that prints a trade's commission and withholding on rows of their own — **the join of those rows to the trade by the order's reference**. A row it names as neither, or an attached row with no trade to join, is counted and handed over as nothing; every other row is handed over as **the text of its cells**, which `TradeImport.ts` reads, together with what the reader must be told about them — whether the price is a unit price or a total, and whether a fee is written as a debit |
| `logic/import/TradeImportTemplates.ts` | The broker templates the application ships — Directa and Trade Republic, each reading **the same file its account template reads**: Directa's trade on three rows joined by the order reference and its unit price divided out of the total, Trade Republic's on one row with the ISIN in `symbol` and the fee and the tax as debits, and its `DIVIDEND` rows read as dividends with `amount` the gross. Directa names no dividend, none having been seen in its export. Code and not configuration, like the account and payslip templates beside it |
| `logic/import/PayslipTemplate.ts` | What a payslip template is and what applying one to the lines of a document produces: the line the period is on, **the heading each figure's box is under**, and where a document says the payslip is one of a kind that carries a name — **which name that is comes in as a parameter**, a payroll's own shorthand for a *tredicesima* being no use to anybody reading the Payslips table and wording belonging in the bundle ([§5](05-text-and-languages.md)). **A payslip is a form of boxes, so a figure is found by its heading and not by its line**: the column a heading opens is measured off the heading line and the figure is the one printed inside it, which is the only thing that tells two identically printed figures apart. **What it produces is the values the payslip form opens on** — never a payslip, which exists once that form is saved. A figure it did not find is an empty field and is named, never a zero |
| `logic/import/PayslipTemplates.ts` | The payslip templates the application ships, which is Reply's Italian payslip — the `Mod. Cedolino TS` form TeamSystem's payroll prints. Three figures come out of boxes of their own and five out of the `DESCRIZIONE VOCE` table, each from the column that says what it is; the `MESE RETRIBUITO` box carries both the period and, on a *tredicesima*, the label — that being the one payslip the form names after the payment rather than after the month. Each side of the pension fund is printed under either of two labels and a month printing both has them summed, exactly as the two car lines are. **Expenses paid in advance take two payslips**: the advance is a refund on the first, and on the second its reversal is subtracted from the claim it was for. Code and not configuration, the same as the account templates above |
| `logic/preferences/Preferences.ts` | The defaults, the reading of whatever the configuration file holds, and the rule that the two separators must differ — which Settings and the import's own controls both apply |
| `logic/storage/AutosaveScheduler.ts` | The debounce, and the rule that two writes never overlap. **Every write of the open file goes through it**, the blocking failure message's own *Retry* included, and nothing that leaves its queue goes unreported — a save that rejects becomes a failed write rather than vanishing |
| `types/ExternalLinkTypes.ts` `ExternalLinkIpcChannels.ts` | The shape and the channel name of the request to open a web address |
| `types/AppInfoTypes.ts` `AppInfoIpcChannels.ts` | The shape and the channel names of the app-info request |
| `types/AppMenuTypes.ts` `AppMenuIpcChannels.ts` | The drawn menu's description, its closed set of commands, and the channel names |
| `types/LedgerTypes.ts` | The twelve stored entities and every closed set they take |
| `types/LedgerIpcTypes.ts` `LedgerIpcChannels.ts` | What crosses the bridge for storage, and the channel names |
| `types/PriceIpcTypes.ts` `PriceIpcChannels.ts` | What crosses the bridge for a price pass, and the four channel names |
| `types/PreferencesTypes.ts` | The fourteen preferences and the recent-file list |
| `types/ElectronSquirrelStartup.d.ts` | Types for a dependency that ships none |

## 2.5 `tests`

| Path | Purpose |
| --- | --- |
| `setupTests.ts` | Runs before every test file: the Testing Library timer shim and a deterministic `crypto.randomUUID` |
| `vitest-env.d.ts` | Declares the Vitest globals the config enables |
| `framework/` | The framework's own tests, which depend only on framework modules |
| `main/` | Tests for the Electron main process modules |
| `logic/` | Tests for the pure logic: the money arithmetic, the reader, the writer, the upgrade, the autosave, the preferences, the calculations of each screen — and `FileFormat.test.ts`, which checks [§9](09-file-format.md) itself against the reader |
| `components/` | Tests that render React components |
| `testUtils/` | Shared factories, re-exported through `testUtils/index.ts`: the ledger records, the translator, and the application with its bridge stubbed and its providers in place |

Covered in [§7](07-testing.md).

## 2.6 `scripts`

| File | Purpose |
| --- | --- |
| `electron-bundle.js` | The one description of how the main and preload sources are bundled, shared by the two scripts below so a development run never runs a different bundle than the built one |
| `build-electron.js` | The one-shot esbuild build |
| `dev.js` | The development loop: Vite dev server, watched esbuild, and an Electron process relaunched on every rebuild |
| `build-icons.js` | Rasterizes `assets/icon.svg` into the three icon formats the packagers want |
| `write-sample-ledger.js` | Writes a `.spiccioli` file from [§9](09-file-format.md) alone, importing nothing from `src` — the worked example a migration script starts from, and what `tests/logic/FileFormat.test.ts` holds §9 to |
| `sample-pdf.js` | The PDF writer the two scripts below share: pages of text placed at the points they are given, and nothing else |
| `write-sample-imports.js` | Writes one sample export per account template — each institution's real shape with invented figures, the Directa and Trade Republic ones carrying trades as well, since the broker templates read the same files — the workbooks packed by a zip writer of its own, and importing nothing from `src`. `tests/main/SampleImports.test.ts` runs it and takes every account file the whole way to rows the paste box accepts, and the Directa and Trade Republic files the rest of the way through their broker templates to the rows of the trade recap |
| `write-sample-payslips.js` | Writes the sample payslips the shipped payslip template reads — an invented employer's documents on the real form, with every piece placed at the point it would really be printed at, written by `sample-pdf.js` and importing nothing from `src`. `tests/main/SamplePayslips.test.ts` runs it and takes each one through the application's own reader and template |

## 2.7 Everything else

| Path | Purpose |
| --- | --- |
| `assets/icon.svg` | The master artwork every icon is generated from |
| `docs/functional/` | The functional analysis: the specification and its reasoning |
| `docs/technical/` | These pages |
| `.github/workflows/release.yml` | Builds the installers of a release on the three operating systems |
| `.vscode/` | The ESLint and TypeScript settings, and the launch configuration that attaches a debugger to both processes |
| `.claude/settings.json` | Which tools Claude Code may run without asking |
| `.claude/commands/` | `check` runs the three checks and fixes what fails; `sync-docs` reconciles these pages with the code |

---

[← §1 Architecture](01-architecture.md) · [§3 Build and run →](03-build-and-run.md)
