# §2 — Repository map

*[Index](README.md) · [← §1 Architecture](01-architecture.md)*

Where every file is and what it owns, in a line. **What a module does in detail, and why, is in the comment at the top of the module**; how the pieces fit together is [§1](01-architecture.md). Generated folders (`node_modules/`, `build/`, `dist/`, `out/`) are ignored and not listed.

---

## 2.1 Root

| File | Purpose |
| --- | --- |
| `package.json` | Scripts, exact dependency versions, `productName` and `version` |
| `tsconfig.json` | Strict TypeScript over `src` and `tests`, and the `src/*` path that makes `src/...` imports resolve |
| `eslint.config.js` | The flat ESLint config, with the rule that keeps `src/framework` from importing application code |
| `vite.config.mts` | The renderer bundle, the development server's policy and the Vitest configuration |
| `forge.config.js` | Electron Forge: the application identity, the makers, the fuses, and what is left out of the package ([§3.6](03-build-and-run.md#36-packaging)) |
| `index.html` | The renderer's HTML shell and its strict Content-Security-Policy |
| `CLAUDE.md` | The rules and commands for Claude Code |
| `README.md` | The landing page a user reads, with a concise list of the npm commands |

## 2.2 `src/main` — the Electron main process

| File | Purpose |
| --- | --- |
| `Main.ts` | The entry point: startup, the window, and the bounded shutdown ([§1.4](01-architecture.md#14-what-the-main-process-does-at-startup)) |
| `config/SpiccioliRuntimePaths.ts` | Where the preferences, the recent list and the log live |
| `config/SpiccioliConfigStore.ts` | Reading and writing the preferences and the recent list |
| `config/RecentFiles.ts` | The recent list with whether each file is there, checked in the background |
| `config/StartupConfigurationLog.ts` | The log entry that describes the run |
| `ipc/*Ipc.ts` | One handler module per channel group ([§1.2](01-architecture.md#12-what-crosses-the-bridge)). `ExternalLinkIpc.ts` is the one caller of `shell.openExternal` |
| `import/XlsxGrid.ts` `ZipArchive.ts` | A workbook's sheet as the literal text of its cells, over a minimal zip reader |
| `import/DelimitedGrid.ts` | A delimited export as a grid, under the delimiter and encoding its template states |
| `import/PdfText.ts` | A PDF as its printed lines, each piece with the point it starts at. The one importer of `pdfjs-dist` |
| `menu/AppMenu.ts` | The native menu, and the same menu as the description the renderer draws on Windows |
| `menu/MenuCommands.ts` | What a drawn entry does |
| `preload/Preload.ts` | The context bridge |
| `prices/PriceProvider.ts` | The interface everything above the adapter sees |
| `prices/YahooPriceProvider.ts` | The one place that knows Yahoo: the suffix table, the request, the parse, the `prices.http` entry |
| `prices/PriceQuoteReview.ts` | The refusals of [§7.6](../functional/specs/07-investments.md#76-prices), and the narrowing of a quote to a stored price |
| `prices/PricePass.ts` | One paced request per listing, its progress, its cancellation and its log entries |
| `startup/FileOpenRequests.ts` | The ledger a launch asked for, held until the renderer takes it |
| `startup/LedgerFileArguments.ts` | The ledger a command line names |
| `storage/LedgerSession.ts` | The one open ledger. **Every path that touches the file's bytes is serialized here**, and every storage entry is logged here |
| `storage/LedgerBackupNaming.ts` | Where a ledger's copies live, what one is called, and the temporary file's name |
| `window/WindowLoadTarget.ts` | The built page or the development server, the latter refused in a packaged run |

## 2.3 `src/framework` — the reusable layer

Modules that know nothing about Spiccioli, listed in [§4](04-framework.md) with which of them are in use.

## 2.4 `src` — the renderer and the shared code

| File | Purpose |
| --- | --- |
| `index.tsx` | Mounts React and the providers ([§1.3](01-architecture.md#13-layers-inside-the-renderer)) |
| `index.css` | The theme variables, the body, the focus ring ([§6](06-styling.md)) |
| `vite-env.d.ts` | What the preload puts on `window` |
| `config/AppConfig.ts` | Every tunable constant, shared by both processes, so free of Node and Electron imports |
| `contexts/` | One file per provider of [§1.3](01-architecture.md#13-layers-inside-the-renderer) |
| `i18n/` | `Translations.ts`, `TranslationContext.tsx` and `lang/en.ts` ([§5.2](05-text-and-languages.md#52-the-three-files)) |
| `types/LedgerTypes.ts` | The twelve stored entities and every closed set ([§9.3](09-file-format.md#93-the-entities)) |
| `types/PreferencesTypes.ts` | The fourteen preferences and the recent list |
| `types/*IpcChannels.ts` `*Types.ts` | The channel names and shapes of each group of [§1.2](01-architecture.md#12-what-crosses-the-bridge) |

### `src/components/common` — the kit every screen is made of

One `.tsx` per control, with its `.css`. Look here before writing a control.

| Control | What it is |
| --- | --- |
| `AppButton` | The button, and the link that looks like one |
| `TextField` `SelectField` `DateField` | The plain fields. `TextField` is `multiline` for a note, the one text that holds line breaks. `DateField` is the one importer of `react-datepicker` |
| `DecimalField` `NumericFields` | The numeric field, and the ones each kind of figure uses |
| `FormDialog` `ConfirmDialog` | A form in a dialog, with its `FormField` rows and `FormSection` headings; a confirmation |
| `DataTable` | The table, with totals under their own column and headings that sort where it is given a `sorting` |
| `Pager` `RowMenu` `FilterBar` | What goes around a table |
| `TabBar` `SegmentedControl` | Tabs over panels; a choice over a small closed set that is not a panel |
| `Chip` `EmptyState` `HintNote` `LinkedText` | A chip, an empty list, the note a figure carries, a user's text with its web addresses as links |
| `LineChart` `PieChart` `BarChart` | The only three importers of `recharts`, with `ChartAxisFormat.ts` beside them |
| `AppErrorBoundary` | The crash screen |

### `src/components` — the screens

| Folder | Holds |
| --- | --- |
| `SpiccioliApp.tsx` | Which of the two states the application is in |
| `shell/` | `AppShell` (the routes), `Sidebar`, `ScreenLayout` (the shape every screen has), `StorageNotices`, `UpdateBar`, `TitleBar` and `MenuBar` (drawn on Windows). **`AppRoutes.ts` is the one list of paths, and `ScreenHandoff.ts` the one way from a screen to another with something set** |
| `launch/` | The launch screen and the upgrade dialog ([§12.1](../functional/specs/12-storage.md#121-the-launch-screen)) |
| `session/` | What belongs to no screen: the write-failure panel, the unsaved-draft prompt, the unwritten-changes prompt |
| `portfolio/` | Portfolio ([§3](../functional/specs/03-portfolio.md)) |
| `returns/` | Returns ([§16](../functional/specs/16-returns.md)). `ReturnRate` states a rate or the *n/m* in its place, and `ReturnWindowSwitch` is the one switch that changes figures and not only what is drawn |
| `accounts/` | Accounts ([§4](../functional/specs/04-accounts.md)), and **`AccountPicker`, the one account picker** |
| `transactions/` | Transactions ([§5](../functional/specs/05-transactions.md)) |
| `import/` | Bulk import ([§5.7](../functional/specs/05-transactions.md#57-bulk-import)), and what every import shares: **`TemplateChooserDialog`**, and **`ImportRecap`**, the panel the payslip and trade recaps are built on |
| `categories/` | Categories ([§6](../functional/specs/06-categories.md)), and **`CategoryPicker`, the one category picker**. `RulesTable` is the one importer of dnd kit |
| `investments/` | Investments ([§7](../functional/specs/07-investments.md)), and **`SecurityPicker`, the one security picker**, with the `SecurityFields` shared by the forms that create one. Prices are handled from the securities tab. `TradeImportFlow` is *Import from broker…* from beginning to end |
| `salaries/` | Salaries ([§8](../functional/specs/08-salaries.md)). One payslip document opens `PayslipForm` filled in; several open `PayslipImportRecap` |
| `update/` | Update ([§17](../functional/specs/17-update.md)) |
| `checks/` | Checks ([§9](../functional/specs/09-checks.md)) |
| `settings/` | Settings ([§10](../functional/specs/10-settings.md)) |
| `history/` | History ([§12.3](../functional/specs/12-storage.md#123-history)) |

### `src/logic` — everything pure

No React, no Electron, no filesystem. `menu/DrawnMenu.ts` is the exception, reading the menu bridge.

| File | Purpose |
| --- | --- |
| `money/Money.ts` | The scales, the one division rule, the roundings ([§8.2](08-decisions.md#82-what-d3-fixes)) |
| `ledger/` | The document: its version, seed, reader, writer, refusals and upgrade ([§9.7](09-file-format.md#97-where-the-code-is)) |
| `history/LedgerHistory.ts` | The states the open file has been in, and moving between them |
| `history/LedgerChanges.ts` `ChangeWording.ts` | What a change did, found by comparing two documents, and what it is called |
| `storage/AutosaveScheduler.ts` | The debounce, and the rule that two writes never overlap |
| `preferences/Preferences.ts` | The defaults, the reading of a stored configuration, and the rule that the separators differ |
| `format/Formatter.ts` | `DateFormat.ts` and `NumberFormat.ts` bound to the preferences in force |
| `format/WebAddresses.ts` `FilePathDisplay.ts` | What counts as a web address in a text; a path taken apart for display |
| `sorting/TableSort.ts` | Sorting a table by the heading pressed. The screen sorts and `DataTable` only draws |
| `menu/DrawnMenu.ts` | The renderer's side of the menu bridge |
| `accounts/Accounts.ts` | Orderings, naming, counts and uniqueness of accounts and institutions |
| `transactions/Transactions.ts` `TransactionSort.ts` | The list: its ordering, filters, total and pages; what each column sorts by |
| `transactions/TransactionImport.ts` | A paste turned into rows. **Its date and figure readers are every import's** |
| `categories/Categories.ts` | The two category orderings, and the one definition of a missing receipt |
| `categories/Categorisation.ts` | The rule engine |
| `categories/RuleDraft.ts` `RuleFilters.ts` | The rule list as a draft, and its two filters |
| `categories/CategoryReport.ts` | The categories × years matrix |
| `checks/Matching.ts` | The seven pairings of [§11.6](../functional/specs/11-calculations.md#116-derived-matching) and the one walk they are made of |
| `checks/Checks.ts` `CheckDates.ts` | The seventeen checks with their wording and links; their day arithmetic |
| `portfolio/NetWorth.ts` `NetWorthSeries.ts` | Balances and the four lines of net worth ([§11.4](../functional/specs/11-calculations.md#114-balances-and-net-worth)); the same at every month end ([§11.5](../functional/specs/11-calculations.md#115-net-worth-over-time)) |
| `portfolio/GainsAndCosts.ts` `TypeBreakdown.ts` | The two other cards of Portfolio |
| `portfolio/Returns.ts` | Returns on the whole portfolio ([§11.9](../functional/specs/11-calculations.md#119-returns-on-the-whole-portfolio)) |
| `investments/Holdings.ts` | The weighted-average-cost walk, realised gains and hypothetical liquidation ([§11.1](../functional/specs/11-calculations.md#111-weighted-average-cost) to [§11.3](../functional/specs/11-calculations.md#113-hypothetical-liquidation)) |
| `investments/AnnualisedReturn.ts` | The money-weighted return, and the period rate it gives way to under a year of history ([§11.8](../functional/specs/11-calculations.md#118-annualised-return)); `portfolio/Returns.ts` measures its years and its windows with the same functions |
| `investments/Trades.ts` `Dividends.ts` `InvestmentSort.ts` | The trade and dividend tables, and what the five tables sort by |
| `investments/Securities.ts` `PriceUpdate.ts` | Securities and their price history; what a price pass asks for and would write |
| `investments/TradeImport.ts` | A broker's export turned into recap rows, securities matched or left to create |
| `salaries/Contracts.ts` `Payslips.ts` `SalaryFigures.ts` | Contracts; payslips and `netSalary`; the figures of [§11.7](../functional/specs/11-calculations.md#117-salary-figures) |
| `salaries/PayslipImportBatch.ts` | Several payslip documents turned into recap rows |
| `update/UpdateSteps.ts` `UpdateWording.ts` | The steps of an update and what makes each done; what each is called |
| `import/ImportTemplate.ts` `PrintedImportTemplate.ts` | What an account template is, over a grid and over a printed PDF. Both produce text for the paste box |
| `import/TradeImportTemplate.ts` | What a broker template is. It produces the text of a row's cells for `TradeImport.ts` |
| `import/PayslipTemplate.ts` | What a payslip template is: a figure is found under its box's heading. It produces the values `PayslipForm` opens on |
| `import/ImportTemplates.ts` `TradeImportTemplates.ts` `PayslipTemplates.ts` | The templates the application ships |
| `import/PrintedLines.ts` | What every template over a PDF shares |

**Adding an import template** is an entry in one of the three lists, its name in the translation bundle, and a fixture in the matching script of [§2.6](#26-scripts), whose test then runs it end to end ([§7.4](07-testing.md#74-conventions)).

## 2.5 `tests`

`framework/`, `main/`, `logic/` and `components/` mirror the sources, with `testUtils/` holding the shared factories. Covered in [§7](07-testing.md).

## 2.6 `scripts`

| File | Purpose |
| --- | --- |
| `electron-bundle.js` | The one description of the main and preload bundles, shared by the two below |
| `build-electron.js` | The one-shot esbuild build |
| `dev.js` | The development loop ([§3.4](03-build-and-run.md#34-the-development-loop)) |
| `build-icons.js` | The three icon formats, from `assets/icon.svg` ([§3.7](03-build-and-run.md#37-icons)) |
| `write-sample-ledger.js` | A `.spiccioli` file written from [§9](09-file-format.md) alone ([§9.8](09-file-format.md#98-writing-one-from-a-script)) |
| `write-sample-imports.js` | One sample export per account template; the Directa and Trade Republic ones feed the broker templates too |
| `write-sample-payslips.js` | The sample payslips the shipped template reads |
| `sample-pdf.js` | The PDF writer the last two share |

The three `write-sample-*` scripts import nothing from `src`.

## 2.7 Everything else

| Path | Purpose |
| --- | --- |
| `assets/icon.svg` | The master artwork every icon is generated from |
| `docs/functional/` | The specification and its reasoning |
| `docs/technical/` | These pages |
| `.github/workflows/release.yml` | Builds the installers of a release ([§3.8](03-build-and-run.md#38-releasing)) |
| `.vscode/` | Editor settings, and the launch configuration that attaches a debugger to both processes |
| `.claude/` | What Claude Code may run without asking, and the `check` and `sync-docs` commands |

---

[← §1 Architecture](01-architecture.md) · [§3 Build and run →](03-build-and-run.md)
