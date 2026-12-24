# §4 — Framework layer

*[Index](README.md) · [← §3 Build and run](03-build-and-run.md)*

---

## 4.1 What it is

`src/framework` is scaffolding that knows nothing about Spiccioli: logging, crash handling, window safety, translation machinery, a configuration store, storage and backup building blocks, and a few utilities. It is meant to be lifted into another desktop application as it is.

**It came from SPOT, the application it was first written in, and the two copies are meant to stay in step**, so that a fix can be carried from one to the other. A change that belongs in the framework is made in both, never as a local edit that quietly makes this copy Spiccioli's.

**What this copy adds, SPOT's does not have**: the three whole-file storage modules of [§4.2](#42-what-spiccioli-uses-today) and `utils/Paging.ts`. They sit beside SPOT's modules and edit none of them, so they are what there is to carry back.

**The rule that keeps it liftable** is an ESLint rule: nothing under `src/framework` may import from `src/components`, `src/contexts`, `src/logic`, `src/main`, `src/types`, `src/utils`, `src/config` or `src/index*`. Everything it needs about the application arrives through its options — configuration values, wording, clocks. It holds no module-level state either, so everything is created by a factory; the process-wide `appLogger` and the pure memoization caches of `i18n/Translator.ts` and `utils/DateUtils.ts` are the only exceptions.

## 4.2 What Spiccioli uses today

| Module | Used for |
| --- | --- |
| `i18n/Translator.ts` | The translator behind every user-facing string ([§5](05-text-and-languages.md)) |
| `i18n/LanguageResolution.ts` | Picking the language out of the ones a bundle exists for |
| `types/TranslationTypes.ts` | The bundle shape and the typed key |
| `renderer/TranslationContext.tsx` | The React binding of the translator |
| `renderer/ErrorBoundary.tsx` | The catch behind `AppErrorBoundary` |
| `main/config/JsonConfigStore.ts` | The preferences and the recent-file list, behind `src/main/config/SpiccioliConfigStore.ts`. **Written atomically**, because it reads a file it cannot parse as a first startup — so a truncated write would not be an error but every preference silently gone |
| `main/logging/AppLogger.ts` | The operational log, as rotated NDJSON |
| `main/storage/WholeFileStorage.ts` | Reading and writing a whole file, the atomic replace by temp-file-and-rename, and the SHA-256 that recognises one that changed underneath |
| `main/storage/RetryingFileWriter.ts` | The five spaced attempts, the write timeout, and offering the displaced bytes before overwriting them — once per write, however many attempts it takes |
| `main/storage/FileBackupRotation.ts` | A folder of copies kept to a count, oldest out first as they arrive |
| `preload/IpcBridge.ts` | `subscribeToChannel`, which carries the ledger's and the menu's main-to-renderer events ([§1.2](01-architecture.md#12-what-crosses-the-bridge)) |
| `main/logging/ProcessCrashHandlers.ts` | Uncaught exceptions and unhandled rejections in the main process |
| `main/window/WindowLoadTarget.ts` | Built file or development server |
| `main/window/WindowNavigationGuard.ts` | Keeping the window on the page the main process chose |
| `utils/DateUtils.ts` | Parsing and writing the stored `YYYY-MM-DD` day, and the day arithmetic: `addDays`, `addMonths` with its clamp, `dayDifference`. **Printing a day is not its job**: that is `src/logic/format/DateFormat.ts`, the format being a preference |
| `utils/ErrorUtils.ts` | Turning an unknown thrown value into a message |
| `utils/Paging.ts` | The arithmetic behind the two paginated tables, the page length passed in |

## 4.3 What is present and not used yet

The rest came along with the copy and mostly describes a persistence model Spiccioli does not have. **None of it is deleted** (D6, [§8.1](08-decisions.md#81-the-fourteen-decisions)): it stays compiled, linted and tested, so that the two copies stay in step.

| Module | Why it does not apply |
| --- | --- |
| `main/storage/AppDatabase.ts` | A wrapper over Electron's bundled `node:sqlite`. The ledger is one JSON document (D1) |
| `main/config/RuntimePaths.ts` | It resolves a database folder and a default backup folder inside the user-data folder, and Spiccioli has neither. `src/main/config/SpiccioliRuntimePaths.ts` is used instead |
| `main/config/BackupLocationManager.ts`, `main/storage/BackupDirectory.ts`, `main/ipc/BackupLocationIpc.ts`, `types/BackupTypes.ts` | They let the user choose a backup folder. Spiccioli derives it from the ledger's name and directory ([§12](../functional/specs/12-storage.md)) |
| `main/storage/DatabaseStorage.ts`, `main/storage/DatabaseBackup.ts`, `main/storage/BackupScheduler.ts`, `main/storage/InvalidChangeError.ts`, `main/ipc/StorageCommandIpc.ts`, `renderer/StorageQueue.ts`, `types/StorageTypes.ts` | They implement one write per user command against a database, with scheduled copies. Spiccioli autosaves a whole file, through the whole-file modules of [§4.2](#42-what-spiccioli-uses-today) that sit beside these (D5) |
| `utils/ManuallySortedList.ts` | The one list ordered by hand, the rules, is reordered by dnd kit (D10) |

## 4.4 The logger

`appLogger` is the one process-wide object in the framework, because a crash handler has to be able to reach it before anything has been constructed. `initializeAppLogger` points it at a directory, a file name, a maximum size, a number of archives to keep and **the level it opens at**; until then, an entry is dropped silently and `getStatus` says that logging is unavailable.

It writes NDJSON — one JSON object per line, with a timestamp, a level, a message and whatever fields the caller passed. That is a format a person can read with `tail` and a script can parse without a grammar.

**The level is filtered here and not on the backend's transport**, so the four names of `APP_LOG_LEVELS` are the only scale in play. A level admits itself and everything more severe, and an entry below it is never serialized, so a `debug` call is cheap to leave in the code. `setLevel` moves the level while the application runs. The default is `debug`; Spiccioli passes its `logLevel` preference.

Spiccioli logs into `logs/spiccioli-logs.ndjson` under the runtime root of [§1.6](01-architecture.md#16-where-the-installations-own-files-live).

What is written into it, entry by entry, is D14 ([§8.4](08-decisions.md#84-what-d14-logs)).

## 4.5 Adding to it

Put new code in `src/framework` only when it would be just as useful to a different application, and in Spiccioli otherwise. Moving something into the framework later is easy; untangling application knowledge out of it is not. What is added is also owed to SPOT's copy ([§4.1](#41-what-it-is)).

---

[← §3 Build and run](03-build-and-run.md) · [§5 Text and languages →](05-text-and-languages.md)
