# §1 — Architecture

*[Index](README.md) · [why it is this way](01-architecture-why.md)*

---

## 1.1 Two processes

- **The main process** is Node: the only side that can touch the filesystem, open dialogs, reach the network or write the operational log. It owns the window and decides what that window may load. Entry point: `src/main/Main.ts`.
- **The renderer** is a Chromium page running React, with no Node access: `contextIsolation` is on and `nodeIntegration` is off. **It holds the ledger**; the main process owns only the file (D2, [§8.1](08-decisions.md#81-the-fourteen-decisions)). Entry point: `src/index.tsx`.
- **The preload script**, `src/main/preload/Preload.ts`, runs between them and publishes functions on `window`, never handles. The renderer can reach nothing the preload does not expose.

The two are bundled separately and by different tools ([§3.3](03-build-and-run.md#33-two-bundles-two-bundlers)).

## 1.2 What crosses the bridge

Seven groups of channels, one pattern: channel names in `src/types/…IpcChannels.ts`, shapes in the matching `…Types.ts`, a handler in `src/main/ipc/`, one preload function per request, and the declaration of `window` in `src/vite-env.d.ts`. Diagnostics shares the ledger's two type files.

| Group | On `window` | Handler | What it carries |
| --- | --- | --- | --- |
| App info | `spiccioliAppInfo` | `AppInfoIpc.ts` | The version, the platform and the log folder |
| Menu bar | `spiccioliAppMenu` | `AppMenuIpc.ts` | What to draw where the window has no menu bar of its own, and the closed set of commands a drawn entry sends back |
| Ledger | `spiccioliLedger` | `LedgerIpc.ts` | Everything about the file: dialogs, reading, creating, saving, copies, the recent list, the preferences, a ledger a launch handed over, and calling off or pausing a shutdown |
| Prices | `spiccioliPrices` | `PricesIpc.ts` | A listing and a span per security out, the days it carries or a reason back |
| Imports | `spiccioliImport` | `ImportIpc.ts` | One document or a selection, read into the text of its cells, plus the point each piece of a printed line starts at |
| External links | `spiccioliExternalLinks` | `ExternalLinkIpc.ts` | A web address from an account's notes, for the user's own browser ([§17.2](../functional/specs/17-update.md#172-the-steps)) |
| Diagnostics | `spiccioliDiagnostics` | `DiagnosticsIpc.ts` | A render error, for the operational log |

**Seven events are pushed the other way.** Five are the ledger's — a write attempt that failed, an external modification, a File-menu command, the request to finish before closing, a ledger waiting to be opened — and one says the drawn menu changed; these six go through the framework's `subscribeToChannel`. The seventh is a price pass's progress, sent only to the window that asked, whose listener the preload wraps itself.

What each side may rely on:

- **No channel carries a parsed ledger.** What crosses is text and paths, plus the schema version and record counts the renderer sends back for the log.
- **The menu's commands are a closed set.** An unknown name is ignored, and a recent file the list does not hold is refused. Drawn File entries reach the same callbacks as the native items.
- **A price pass writes nothing.** The main process returns quotes; the renderer writes Price records once the user confirms ([§7.6](../functional/specs/07-investments.md#76-prices)). The identity a listing is sent with never goes past `src/main/prices`.
- **An import never hands back a path**, and remembers the last folder per kind of import, for the length of the run. In a selection every document answers for itself: an unreadable one is one refused entry, not the end of the selection.

## 1.3 Layers inside the renderer

```
src/index.tsx                    mounts React, in StrictMode
  └── AppErrorBoundary           catches a render failure so the window is never left empty
      └── PreferencesProvider    the fourteen preferences (§10 of the analysis), and useFormatter
          └── TranslationProvider  the translator every component reads wording from (§5)
              └── UnsavedDraftProvider  the guard every departure goes through
                  └── LedgerProvider   the open file: the document, its history, the save state
                      └── ChecksProvider  the seventeen checks and the seven pairings
                          └── UpdateRunProvider  the update in progress, where one is
                              └── HashRouter
                                  └── ScreenMemoryProvider  what each screen is found showing
                                      └── SpiccioliApp   the launch screen, or the shell around a screen
```

**The order is load-bearing**: each layer reads the ones above it. [Why each sits where it does](01-architecture-why.md#the-order-of-the-providers).

- **`SpiccioliApp`** has two states, no file or one open, so the launch screen is not a route. `TitleBar` sits above both and draws nothing unless the main process sent a menu ([§1.4](#14-what-the-main-process-does-at-startup)).
- **`AppErrorBoundary`** builds a translator of its own rather than reading the context, since a provider may be what failed. It recovers by reloading. The report goes over `spiccioliDiagnostics`; the main process fixes the entry's level and the length of each text.
- **`PreferencesProvider`** also gives `useFormatter`, the only way a screen prints a figure or a day. A screen never reads a separator or a date format itself. The translator is built with it, so changing a separator redraws every sentence too ([§5.4](05-text-and-languages.md#54-placeholders-plurals-and-numbers)).
- **`UnsavedDraftProvider`** guards the only two things on screen that are not in the file, the rule list ([§6.2](../functional/specs/06-categories.md#62-rules)) and the import paste ([§5.7](../functional/specs/05-transactions.md#57-bulk-import)). A screen holding one registers it by kind. Leaving the screen, closing the file and quitting all go through `requestDeparture`, which returns whether the departure went through.
- **`ChecksProvider`** runs the checks and the pairings as one computation, so a *Matched* cell and the check that reports it never disagree ([§11.6](../functional/specs/11-calculations.md#116-derived-matching)). The first run of a file is immediate; later ones are debounced, so **the results can describe a file older than the open one**: compare `checkedDocument` before acting on them.
- **`UpdateRunProvider`** holds the file as it was when the update started, the skipped steps, the balances saved and the open step. Everything a step shows is derived in `src/logic/update/UpdateSteps.ts`. It moves on only when `checkedDocument` is the open document, and ends with the file.
- **`ScreenMemoryProvider`** holds, in a ref, what each screen was showing, through `useRemembered`. It is emptied in two places: `AppShell` empties all of it when the open file changes and goes back to Portfolio, and `ScreenHandoff` empties one screen's before navigating to it ([§12.2](../functional/specs/12-storage.md#122-the-menu-bar-and-which-file-is-open)).

### Changing the open file

**Every change goes through `LedgerProvider`'s `updateDocument`**, which records it in the session's history and schedules a save ([§12.3](../functional/specs/12-storage.md#123-history)). For anything that writes:

- **An updater returns new arrays and new records and never mutates what it was given.** The history holds the old document itself, not a copy.
- **One action is one call.** Two calls are two entries, and undo would take back half of what the user did.
- **Nothing says what it wrote.** `src/logic/history/LedgerChanges.ts` compares the two documents. A new entity needs its name in `ChangeWording.ts`, which does not compile without it, and its wording in the bundle.
- **State kept outside the document is not undone with it.** An update's saved balance is why `UpdateSteps.ts` counts one only while the account still holds the figure that was saved.

**Every write of the open file goes through the one `AutosaveScheduler`**, the blocking message's *Retry* included (`saveNow`). A second writer on one file is what it exists to prevent.

**A close that cannot write is not a close.** `endSession` flushes, and if the last write failed it stops the departure and asks whether to discard the changes or stay.

## 1.4 What the main process does at startup

`app.requestSingleInstanceLock()` is asked for at module scope. A launch refused the lock quits, its command line having reached the running process as `second-instance`: one Spiccioli, one window, one open file ([§12.2](../functional/specs/12-storage.md#122-the-menu-bar-and-which-file-is-open)). A launch by the Squirrel installer quits before that.

`src/main/Main.ts` then, in order:

1. **Installs the crash handlers**, and listens for `open-file` and `second-instance`, before the application is ready.
2. **Resolves the language**, so that every later failure has wording ([§5.3](05-text-and-languages.md#53-reaching-the-translator)).
3. **Resolves the window load target**, the built `build/index.html` or the development server, and from it who draws the menu bar.
4. **Resolves the runtime paths, opens the configuration store, initializes the logger** and writes the startup entry. The store comes first because `logLevel` is a preference and the first entry is written under it.
5. **Creates the ledger session and registers the IPC handlers.**
6. **Installs the application menu**, rebuilt whenever the recent list changes, and starts the first check of the recent files.
7. **Creates the window** with its navigation guard and close guard, shown maximized once ready.
8. **Reads this launch's own command line**, then hands on whatever `open-file` delivered before startup.

A failure in that sequence is logged, reported to the user once there is a language to do it in, and quits the application.

**A ledger handed over by the system** arrives by `open-file` (macOS), by this launch's command line, or by a refused launch's (`src/main/startup/LedgerFileArguments.ts`). All three end in `src/main/startup/FileOpenRequests.ts`, which holds the path and tells the renderer; the renderer takes it on mount or when told, and taking clears it. Asking for the file already open only brings the window forward.

**The menu bar is drawn by the renderer on Windows only**, and only outside a development run. The window is then created without a title bar and the native menu stays installed but hidden, because its items answer the keyboard. A development run also gets *Reload*, *Force Reload* and *Toggle Developer Tools*, at the end of the View menu.

### Closing

Quitting and closing the window are each stopped once (`before-quit`, the window's `close`) while a file is open. The renderer is sent `prepareForClose` and `Main.ts` polls until **the session names no open file and nothing is being written** — both, because the closing copy is still being taken after the last write. Meanwhile, from `SHUTDOWN_CONFIG`:

- `idleTimeoutMs` bounds how long nothing may be moving. A write in flight counts as movement.
- `maximumWaitMs` bounds the whole close, and is derived from the retry budget so that it never cuts a write off.
- `pauseClose` suspends both while the user has a question to answer, for as long as the window that raised it exists. `cancelClose` calls the shutdown off.

Past either bound the application logs it and closes anyway.

## 1.5 What the window is allowed to load

- **The Content-Security-Policy in `index.html`** says what the page may load. It is strict; Vite relaxes it for the development server's page only ([§3.5](03-build-and-run.md#35-the-content-security-policy-and-why-there-are-two)).
- **The navigation guard**, the framework's `installWindowNavigationGuard`, refuses every navigation away from the chosen page and every new window. Hash routing stays on the same document and never reaches it.
- **A web address is opened by the user's browser**: `LinkedText` stops the page from following the link, and `ExternalLinkIpc.ts` checks again that it is `http` or `https` before `shell.openExternal`, which would as readily start a program.
- **The development server URL** comes from the environment, and `src/main/window/WindowLoadTarget.ts` refuses it when `app.isPackaged`.

## 1.6 Where the installation's own files live

`src/main/config/SpiccioliRuntimePaths.ts` resolves them from Electron's user-data folder, or from a `dev/` folder inside it in a development run, which therefore never touches the real ones:

| File | Holds |
| --- | --- |
| `spiccioli-config.json` | The fourteen preferences and the recent files, through `SpiccioliConfigStore.ts` |
| `logs/spiccioli-logs.ndjson` | The operational log ([§8.4](08-decisions.md#84-what-d14-logs)). Its folder is shown on Settings, read-only |

**The ledger is never in there.** It lives wherever the user put it, with its copies beside it in a folder `src/main/storage/LedgerBackupNaming.ts` names after it ([§12](../functional/specs/12-storage.md)).

**Two preferences are acted on by the main process**, both live: `backupCount` is read at each copy, and `logLevel` reaches `appLogger.setLevel` through `onPreferencesChanged`.

**Whether a recent file is there is found by `src/main/config/RecentFiles.ts`, never synchronously and never stored.** `read()` answers with the last result; `refresh()` looks again in the background, at startup, when a menu opens, and when the launch screen appears, regains focus or has *Refresh* pressed. A check that never answers holds one of Node's four file threads, so `RECENT_FILES_CONFIG` bounds how long one is waited for and how many are outstanding.

**The native menu cannot be replaced while it is open**, so each recent file is two items, one that opens it and one that says it was not found, and `showRecentFileAvailability` in `src/main/menu/AppMenu.ts` switches which is visible.

## 1.7 What is deliberately not here yet

**No operating system is told what a `.spiccioli` file is**, so a double-click does not reach Spiccioli; *Open with…* and a path on the command line do. It is out of scope for v1 ([§15](../functional/specs/15-out-of-scope.md), and [what it would take](01-architecture-why.md#why-the-extension-is-not-registered)).

---

[§2 Repository map →](02-repository-map.md)
