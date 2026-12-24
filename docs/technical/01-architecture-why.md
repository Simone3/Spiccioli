# §1 — Architecture — why it is this way

*[Index](README.md) · [the architecture](01-architecture.md)*

The reasoning behind [§1](01-architecture.md), read only when something it states is being questioned.

---

## The order of the providers

- **`AppErrorBoundary` is outermost** so that a provider's own failure is caught too. Its recovery is a reload because rendering the same tree again would usually throw the same error, while a reload starts from what is on disk.
- **`TranslationProvider` is below `PreferencesProvider`** because a count inside a sentence is the same figure to the reader as an amount in the column beside it, so it has to follow the same separators.
- **`UnsavedDraftProvider` is above `LedgerProvider`** because closing the file and quitting are two of the three departures it guards. The sidebar routes its links through it because a declarative router has no blocker of its own.
- **`ChecksProvider` is below `LedgerProvider` and above the router** because it reads the open file and several screens read it. The first run of a file is not debounced: there are no earlier results to show while it waits.
- **`UpdateRunProvider` is above every screen** because an update is worked through on screens other than its own ([§17](../functional/specs/17-update.md)). It waits for `checkedDocument` because, just after an import, a count of nothing left over still describes the file before it, and would complete a step the import had just filled.
- **`ScreenMemoryProvider` uses a ref** because nothing renders from it. Every hand-over is in `ScreenHandoff.ts` because forgetting and navigating are one action, and a second module that navigated with location state would eventually forget to forget.

## Undo keeps whole documents

`updateDocument` keeps the document each change produced, and *Undo* puts an earlier one back, instead of each screen describing how to reverse what it did. What a change did not touch is shared between the two documents, which is what makes two hundred of them cheap to hold. A new screen is on the History list without doing anything.

## The network is reached from the main process

The renderer knows which securities exist, and the main process is the side that may open a socket. The renderer could not make the request in any case: the policy of [§1.5](01-architecture.md#15-what-the-window-is-allowed-to-load) is `default-src 'self'`. Progress is pushed because a pass asked for years of days is slow enough that the screen has to say how far it has got.

## The lock is not coordination between machines

[§1](../functional/specs/01-premise-and-constraints.md) refuses to attempt that, and the lock does not: it covers one machine and one login session. A folder synced between two machines still has two writers, and that is settled as an external modification ([§12](../functional/specs/12-storage.md)). **It is also why the atomic write's temporary file carries the writing process's id**: `LedgerSession`'s queue keeps one run's writes apart and can do nothing about another machine's. Two writers filling one temporary file would interleave their bytes, and the rename would put the splice on the ledger.

## A ledger handed over is held, not opened

Opening one ends the session that is open, and only the renderer can finish writing that one first. `open-file` can also fire before there is a window, or a logger.

## The menu bar drawn on Windows

Windows draws its own bar in its own grey above a dark window, and nothing in Electron can restyle it. macOS puts the menu on the desktop rather than the window. Linux is left alone because hiding the bar there means taking over the window buttons too, which its desktops draw in ways Spiccioli cannot reproduce. A development run keeps the native bar because that is where reload and the developer tools are.

## The two bounds on closing

- **The window's `close` is caught as well as `before-quit`** because a destroyed window takes the renderer with it: the model, the debounced write nobody has asked for yet, and the closing copy.
- **The short bound is on being idle rather than on the whole close.** A renderer that cannot answer must not stop the application from exiting, but one that is writing is answering, and five attempts with a timeout each take far longer than an unresponsive renderer is given.
- **The long bound is tested before progress is counted**, or a renderer writing without end would report some at every poll and never reach it.
- **A person is under neither.** Giving up on a question about unwritten changes would destroy the very thing it asked about. The pause counts only while the window that raised it exists, so that it cannot leave the application open with nobody left to answer.

## Recent files are never checked synchronously

A share that has stopped answering keeps whoever asks waiting for minutes, and in the main process that is the whole application. A check that never answers cannot be cancelled either, and it keeps one of the four threads every asynchronous file operation shares, saves included.

**The native menu is patched rather than replaced** because Electron raises `menu-will-show` on the whole menu and never on the submenu that is opening, macOS holds a replacement back until the open one closes, and a label cannot be rewritten. What can change is whether an item is visible. macOS reads that as a submenu unfolds and not after, so a slow answer shows the next time.

## Why the extension is not registered

It is three unrelated pieces of packaging work: a document type in the macOS bundle, per-user registry entries on Windows, which the Squirrel maker has no way to write, and a MIME type with a `.desktop` entry on Linux. None can be built or exercised on one machine.

---

[the architecture →](01-architecture.md)
