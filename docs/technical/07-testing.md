# §7 — Testing

*[Index](README.md) · [← §6 Styling](06-styling.md)*

---

## 7.1 How much

Testing stays minimal but meaningful: focused unit tests for logic that is worth being sure about, plus one or two smoke tests for a critical user flow. Not a coverage target — a suite that stays fast enough to run on every change, and that fails for a reason.

New logic in `src/logic`, `src/main` and `src/framework` should come with unit tests.

## 7.2 Where they live

| Folder | Holds | May depend on |
| --- | --- | --- |
| `tests/framework/` | The framework's own tests | Framework modules only, so they travel with `src/framework` |
| `tests/main/` | Electron main process modules | Anything, with Electron's own API stubbed |
| `tests/logic/` | The pure logic of `src/logic` | Anything, and it needs nothing: none of it touches React or Electron. **`FileFormat.test.ts` is the one that reads from disk**, the two things it checks being files |
| `tests/components/` | Rendered React components | Anything, with the preload bridge stubbed on `window` |
| `tests/testUtils/` | Shared factories, re-exported through `index.ts` | Anything |

**The framework rule is the strict one.** A test under `tests/framework` that imports a Spiccioli module has broken the property the folder exists for: the framework and its tests are meant to be copied into another application together.

A test imports application code through the absolute `src/...` prefix and its own siblings relatively — `import { renderWithTranslations } from '../testUtils'`.

## 7.3 The setup file

`tests/setupTests.ts` runs before every test file and does three things:

- Registers `@testing-library/jest-dom`, for the DOM matchers.
- **Exposes a minimal `jest` global.** Testing Library decides whether fake timers are installed by probing for one, and without it `findBy` queries poll on timers Vitest has already frozen — so those queries hang until the test times out. Only the single helper Testing Library calls is exposed; the suite itself uses `vi` everywhere.
- **Replaces `crypto.randomUUID` with a counter**, so identifiers are deterministic and a snapshot or an assertion can name one.

## 7.4 Conventions

- **Assert on English wording**, not on translation keys. The bundle is what defines the keys, so a key that stops existing has to fail somewhere, and this is where.
- **Render through the factories in `tests/testUtils`**, which supply what a component needs as a wrapper rather than wrapping the element — that way `rerender` keeps the providers in place. `renderWithTranslations` is the translator alone; `renderWithProviders` is every provider a screen needs; `renderApp` is the whole application; and `renderOpenLedger` opens a file through the launch screen, which is the only way into the shell.
- **A chart needs `stubChartLayout` before it draws anything.** The charting library measures the box it is put in, and jsdom lays nothing out and has no `ResizeObserver`; the factory stands both in, and every test that asserts on a drawn chart calls it from `beforeAll`.
- **A test's router is a memory one**, where the application installs a hash one. It is the single difference between the tree a test renders and the real one, and it is what lets a test start on a screen without a URL.
- **`stubLedgerBridge` stands in for the preload.** Every channel it publishes is answered, and a test overrides only the ones it cares about — so a channel added to the bridge is a compile error here rather than an undefined function at run time. It also puts the price bridge up, through `stubPricesBridge`, so that **no test can reach the network by forgetting to**: the default pass asks for nothing and comes back with nothing, and a test that wants a pass overrides it *after* opening the ledger.
- **Stub Electron at the seam.** The main process modules take the parts of Electron they use as options — `Pick<App, 'getPath' | 'isPackaged'>`, `Pick<IpcMain, 'handle'>` — so a test passes an object rather than mocking the `electron` module.
- **Test the refusal, not only the happy path.** The cases worth writing down are usually the ones that say no: a packaged run ignoring the development server variable, a bridge that does not answer.
- **A path is made by the host and never written out.** `.github/workflows/release.yml` runs these on Windows as well as on macOS and Linux, and there `path.resolve` answers `/Documents/finances.spiccioli` with the current drive in front of it. So a test that expects a path builds it through `node:path` rather than spelling it: what is under test is which path was picked and how the platform compares two of them, and the shape of an absolute one is the host's own business. **A path standing in for one the application already holds is resolved too** — a session holds what a dialog gave it, so comparing that against a resolved path is only honest if both sides are. The same care covers a document read off disk, a Windows checkout writing it with CRLF endings.
- **`FileFormat.test.ts` is a test of the documentation.** [§9](09-file-format.md) exists so that a one-off migration script can write a file the application opens, which is worth nothing if the page is not exact. So `scripts/write-sample-ledger.js` writes one from §9's tables alone — importing nothing from `src` — and this test runs it, hands the bytes to the real reader, and puts §9's own worked example through the same reader. A field the page leaves out or a scale it states wrongly fails here.
- **`SamplePayslips.test.ts` is the same thing for a payslip**, and like `SampleImports.test.ts` it runs under Node rather than under a browser — a PDF is never opened in the window, so the reader the two exercise is the main process's. `scripts/write-sample-payslips.js` writes the documents, `PdfText` takes the lines of text and the points they sit at out of the bytes, and the shipped template finds each figure in the box its heading opens. Three documents are written and the second and third are why: one prints neither the expenses nor the car, so the half of the template that reports a figure the document never carried is exercised too, and one is a *tredicesima*, whose period box names the payment instead of the month and which has to land in December carrying a label. A `// @vitest-environment node` comment at the top of the file is what puts it there.
- **`SampleImports.test.ts` is the one place the import's four steps meet.** `scripts/write-sample-imports.js` writes one sample account export per template, the workbook, delimited or PDF reader takes a grid or the printed lines out of the bytes, that template turns them into text for the paste box, and the paste parser reads that text. A template exists to produce rows the box accepts, so a template whose rows the box marks is a template that does not work — and nothing below this test would have said so. **Each fixture is that institution's real shape with invented figures**, which is what lets the awkward parts — preamble rows, repeated headings, a date written as text, a timestamp where a date belongs — be tested without a real export, which is somebody's spending, going into the repository. The Directa and Trade Republic files carry trades too, and are taken a second way, through the broker template of the same name to the rows of the trade recap: a commission and a withholding joined to their order and one whose order the export does not reach left out, a unit price divided out of a total and one that no longer gives its total back, a fee not printed written as a zero, a fraction of a share written to ten places, and a security the file does not hold offered for creation.

## 7.5 Running them

```sh
npm test                                   # all of them
npm test -- tests/main/AppInfoIpc.test.ts  # one file, while iterating
```

Vitest is configured inside `vite.config.mts`, so the tests resolve `src/...` through the same alias the renderer build uses. The environment is `jsdom` and globals are enabled, which is why `describe`, `test`, `expect` and `vi` need no import — `tests/vitest-env.d.ts` is what tells TypeScript so.

---

[← §6 Styling](06-styling.md) · [§8 Decisions →](08-decisions.md)
