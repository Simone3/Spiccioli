# CLAUDE.md

Instructions for Claude Code when working in this repository.

## Project

Spiccioli is an Electron + React desktop ledger for macOS, Windows and Linux: one person's accounts, transactions, investments and salaries, kept in one file they choose. Standalone browser mode is not a supported runtime.

**The application is feature complete and released (v1.2)**, so there is no phase to be in: a change is an ordinary change to a finished application, made against [`docs/functional/specs`](docs/functional/README.md) and the section of `docs/technical/` that covers the area.

## Documentation

- **`docs/functional/`** is the specification: `specs/` says what Spiccioli does, screen by screen, and `why/` the reasoning.
- **`docs/technical/`** is the implementation reference: architecture, repository map, build, framework, conventions, the fourteen decisions of [§8](docs/technical/08-decisions.md) that may not be quietly reopened, and the ledger file format of [§9](docs/technical/09-file-format.md).

This file holds only the rules and the commands; the reasoning behind them lives in those two places.

Start from the `README.md` of either set and read ONLY the sections relevant to the current task. Always read the relevant `docs/technical/` section before changing an area you have not touched yet in this session. A `why/` or `-why.md` page is read only when what its section states is questioned or a change to it is being weighed.

The code MUST always adhere to `docs/functional/specs`. If a defect in a specification, or a reason to change one, comes up during development, raise it and stop there: the specification is amended only after the user has approved the change.

## Commands

```sh
npm run lint           # ESLint flat config (eslint.config.js)
npm run typecheck      # tsc --noEmit
npm test               # Vitest, tests/ only
npm start              # hot-reloading loop: Vite dev server for the renderer, watched Electron bundles that relaunch the app
npm run start-packaged # build React + Electron bundles once, then electron-forge start
npm run build          # build-react + build-electron
npm run build-icons    # regenerate assets/icon.{icns,ico,png} from assets/icon.svg
```

Prefer running a single test file while iterating:

```sh
npm test -- tests/main/SomeFile.test.ts
```

## Hard Rules

### Repository

- Work only in this repository and only on the current branch.
- Do NOT edit `docs/functional/` unless the change was discussed and approved first.
- Do NOT edit `TODO.md`.
- Leave ignored files and `.gitignore` patterns alone.
- `README.md` is the landing page a user reads: what Spiccioli is, how to install it, and a concise list of the npm commands. Every other technical detail belongs in `docs/technical/`, which it links to.
- Keep `CLAUDE.md` and `docs/technical/` from going stale: fix either one when it contradicts the state of the project. A decision is recorded in `docs/technical/`; add a rule here only when it would change what gets written *before* the relevant section would be read. Anything scoped to a single area belongs in that section alone.

### Dependencies

- Do NOT introduce extra libraries unless you justify them briefly and they clearly reduce work or risk. The runtime set is settled: `react-router`, `react-datepicker`, dnd kit, `recharts` and `pdfjs-dist`. Each may be imported only by the modules [§8.3](docs/technical/08-decisions.md#83-the-dependencies-the-application-adds) names.
- `package.json` dependencies must use exact versions. No `^` or `~`.
- **Workbooks and delimited files are read by our own code in `src/main/import/`.** Do NOT install a spreadsheet or CSV library: they all hand an amount back as an already rounded `number`. A PDF is the one exception, read by `pdfjs-dist` behind `src/main/import/PdfText.ts`, for its text layer only: nothing is rendered and nothing is fetched. Either way a figure crosses to the renderer as **the literal text the file spells it with**.
- Import templates, the payslip and broker ones included, are code in `src/logic/import/`, never configuration, a template file or an editor ([§15](docs/functional/specs/15-out-of-scope.md)).
- Build and test tooling may own the build (Vite, Vitest), but nothing may own rendering, data loading or the component model. Do NOT add an application framework such as Next.js, Remix or Astro — **React Router's own framework mode included**: no `@react-router/dev`, no route modules, no loaders or actions, no SSR. The application code stays plain React + TypeScript + CSS.

### The ledger file

- The ledger is **one JSON document**, `.spiccioli`, read whole and written whole, with the model in memory in the renderer. Do not reach for a database, an ORM or a serialization library.
- **The file format is a contract, and [§9](docs/technical/09-file-format.md) is it.** Adding, removing or retyping a field of a stored entity raises `schemaVersion`, registers an upgrade step in `src/logic/ledger/LedgerUpgrade.ts`, and updates §9 and `scripts/write-sample-ledger.js` in the same commit. Every key is present in every record, and a value that is not there is `null`.
- **The reader refuses; it never repairs.** Nothing it does not understand is ignored, rounded or defaulted, and there is no read-only mode ([§9.5](docs/technical/09-file-format.md#95-what-makes-a-file-not-understood)). A refusal says where it was raised and the value it found, **which is shown to the user and never logged**: what crosses to the main process is `redactLedgerRefusal` of it.
- Money, quantities and rates are **integers in minor units** ([§8.2](docs/technical/08-decisions.md#82-what-d3-fixes)): amounts in cents, quantities in millionths, unit prices and rates in ten-thousandths. A stored figure is never a fractional `number`, conversion happens once at each boundary, and figures are combined through `src/logic/money/Money.ts`. **A division is the only inexact step**, and it rounds half away from zero. No `bigint` and no decimal library.
- Every save is **the whole file, atomically**, after re-checking the file's SHA-256 against the last read or write. A mismatch is an external modification and is handled as [§12](docs/functional/specs/12-storage.md) says: never ignored, and never resolved by asking the user to choose.
- Derived data is never stored ([§1](docs/functional/specs/01-premise-and-constraints.md)): balances, holdings, averages, totals and pairings are recomputed every time they are shown. The category a rule assigns to a transaction is the only exception, and it stays the only one.

### Privacy and security

- Nothing leaves the machine except a security's `ticker` and `exchange`, and the day to start from when a history is asked for, sent to the price provider when the user presses *Update prices* ([§7.6](docs/functional/specs/07-investments.md)). Not the ISIN, not an amount, not a quantity, not an account. No telemetry, no crash reporting service, no update check.
- The provider lives behind one adapter in `src/main/prices/` that nothing but `src/main/Main.ts` imports, and **its ticker suffixes never reach the file**.
- A web address the user wrote is **opened by their own browser and never by the application**, on a click: `src/main/ipc/ExternalLinkIpc.ts` is the only caller of `shell.openExternal`, and takes `http` and `https` alone.
- Log files must NEVER contain sensitive data such as amounts or transaction descriptions. Redact it before it is written, and add a new entry to the table of [§8.4](docs/technical/08-decisions.md#84-what-d14-logs).
- A packaged run always loads the renderer from the built `build/index.html`. The development server URL comes from the environment, so it must never be honoured when `app.isPackaged`. The strict Content-Security-Policy in `index.html` is relaxed for the development server's page only.
- Failures that reach the top of the main process must leave a trace and, once the language is resolved, reach the user. A render error must not empty the window. Neither path may be removed without replacing it.

### Framework and release

- `src/framework` is reusable scaffolding meant to be lifted into another application as it is. It must NEVER import from `src/components`, `src/contexts`, `src/logic`, `src/main`, `src/types`, `src/utils`, or `src/config`; ESLint reports it. Configuration values and user-facing wording are passed in as parameters. It holds no module-level state, so everything is created by a factory; the process-wide `appLogger` and the pure memoization caches are the only exceptions. Put new code there only when it would be just as useful to a different application.
- Do NOT change `productName` in `package.json` or `packagerConfig.appBundleId` in `forge.config.js`: the preferences, the recent files and the macOS permissions are kept under them. The makers must keep naming the same executable.
- A release is a `v<version>` tag, whose installers `.github/workflows/release.yml` builds into a draft published by hand. Raise `version` in `package.json` in the commit the tag is put on. No one machine can build all three platforms, so nothing may assume a local `npm run make` produces a whole release.

## Code Conventions

- Use absolute imports rooted at `src/...` for in-repository React sources and assets, including CSS. Never relative `./` or `../`.
- Define TypeScript types in the owning `.ts`/`.tsx` file whenever practical. Shared cross-owner types live under `src/types` in semantic files.
- Prefer existing project patterns over new abstractions, but do centralize behavior into shared components/utilities when convenient. The kit the screens are built from is `src/components/common/`.
- Tunable constants (sizes, delays, retry policies, file and directory names) belong in `src/config/AppConfig.ts`, not inline in modules.
- **What a screen is showing is held in `useRemembered` (`src/contexts/ScreenMemoryContext.tsx`) rather than in `useState`**: its tab, its filters, its sorting, the row selected. Adding a control a user sets means adding its field to `RememberedFields`. What a screen is *doing* stays ordinary state: an open form, a confirmation, an unwritten draft, a bulk selection.
- **Every hand-over between screens goes through `src/components/shell/ScreenHandoff.ts`**, which forgets the target screen's memory before it navigates. Nothing else may navigate with router location state.
- The checks and the pairings are run in one place, `src/contexts/ChecksContext.tsx`; everything pure about them is in `src/logic/checks/`.
- Anything the user can click is a real control and not a clickable `div`. Every focusable control shows the one focus ring of `src/index.css`: a control that has to draw its own must say why, and where something would clip the ring, give it room rather than dropping it ([§6.3](docs/technical/06-styling.md#63-the-focus-ring)).
- Every string the user can read belongs in the translation bundle at `src/i18n/lang/en.ts`, never inline in a component. Components reach it through `useTranslator()`; pure logic and the main process take a translator, or just the labels they need, as a parameter. Developer-facing strings (log messages, `console` output, errors only a bug can raise) stay in the module that owns them, in English.
- Use a plural translation entry rather than comparing a count against 1, and `{name}` placeholders rather than string concatenation.
- Spiccioli ships English only and offers no language selector ([§1](docs/functional/specs/01-premise-and-constraints.md)). The translation layer stays even though it resolves to one bundle today.
- Dates and separators come from the preferences of [§10](docs/functional/specs/10-settings.md), never from a system locale. A number interpolated by the renderer's translator already follows them, so do not pre-format it ([§5.4](docs/technical/05-text-and-languages.md#54-placeholders-plurals-and-numbers)).
- Every amount is EUR and is printed with `€`. There is no currency field, no currency preference and no conversion ([§1](docs/functional/specs/01-premise-and-constraints.md)).
- One dark theme and no theme switch. Colors and the three font families come from the variables in `src/index.css` and are never written inline. A chart names a series by its number and a pie names a slice by its rank, never either by a color ([§6.2](docs/technical/06-styling.md#62-one-theme-and-it-is-dark)).
- Match the existing code style exactly, including spacing and newline conventions. Read a neighboring file before writing a new one.

## Testing

Testing stays minimal but meaningful: focused unit tests for important logic plus 1-2 smoke tests for critical user flows. New logic in `src/logic`, `src/main` and `src/framework` should come with unit tests.

Tests for `src/framework` live in `tests/framework` and must depend only on framework modules, so they travel with the folder. Spiccioli tests live in `tests/main`, `tests/logic`, and `tests/components`.

All three checks must pass before a feature or fix is considered done:

```sh
npm run lint && npm run typecheck && npm test
```

Every ESLint rule is a warning, so `npm run lint` exits 0 whatever it finds: it passes when it reports no problem.

## Workflow

1. For a non-trivial change, read the `docs/functional/` section it implements, then the relevant `docs/technical/` section.
2. Implement, following the conventions above.
3. Run lint, typecheck, and tests. Fix what breaks.
4. Update `docs/technical/` if behavior, architecture, or repository structure changed.
5. Commit, with an imperative summary as the first line, e.g. `Drain storage commands on shutdown`.

Commit when a task is complete. Do not amend or rewrite existing commits, and do not push unless asked.
