# Spiccioli — technical reference

**Implementation documentation**

How Spiccioli is built: the processes it runs in, where every file lives, how it is built and released, what the framework layer is, and the conventions that only make sense next to the code.

This is the counterpart to [`docs/functional/`](../functional/README.md). The functional analysis says **what** the application does and **why** it does it that way; these pages say **how** it is put together. Where the two touch, the functional analysis wins: a disagreement between them is a defect in these pages.

---

## Contents

| § | Section | What it answers |
| --- | --- | --- |
| 1 | [Architecture](01-architecture.md) | Which process runs what, how the two talk, and what a change to the open file goes through |
| | [ — why it is this way](01-architecture-why.md) | The reasoning behind §1, read only when it is questioned |
| 2 | [Repository map](02-repository-map.md) | Where every file is and what it is for |
| 3 | [Build and run](03-build-and-run.md) | The commands, the development loop, packaging and releasing |
| 4 | [Framework layer](04-framework.md) | What `src/framework` is, what is in it, and what Spiccioli uses of it |
| 5 | [Text and languages](05-text-and-languages.md) | How wording reaches the screen |
| 6 | [Styling](06-styling.md) | The theme, the variables, and the focus ring |
| 7 | [Testing](07-testing.md) | What is tested, where the tests live, and what they may depend on |
| 8 | [Decisions](08-decisions.md) | The fourteen decisions the application is built to, the log's inventory, and the risks they carry |
| | [ — why they went this way](08-decisions-why.md) | What each of §8's decisions was taken on, read only when one is questioned |
| 9 | [The ledger file format](09-file-format.md) | What a `.spiccioli` file holds, key by key, and what makes one *not understood* |

## How this is organised

```
docs/technical/
├── README.md          this file — the index and the conventions
├── NN-name.md         one Markdown file per section, numbered as the section
└── NN-name-why.md     the reasoning behind a section, where there is enough of it to
                       be worth not reading on every pass — §1 and §8
```

- **The numbers are stable.** `§4` means section 4, and file names carry the same number so a directory listing reads in document order. A new section takes the next number rather than renumbering the ones already written.
- **Each file is self-contained enough to act on.** Reading one section should be enough to change the area it covers, with cross-references for what it deliberately does not repeat.
- **Rules do not live here.** What Claude Code must and must not do is in [`CLAUDE.md`](../../CLAUDE.md); these pages explain the code, and the two are kept non-overlapping.
- **The page states, and its why page argues.** A section says what the code does and what a change to it must respect, with a reason only where a clause of it stops a mistake. What was rejected, what was measured and what a choice cost go in `NN-name-why.md`, which introduces no new fact.
- **A fact is stated once**, in the section that owns it, and linked from anywhere else. What a single module does in detail belongs in the comment at the top of that module, and not here.

## Conventions

- A cross-reference within these pages is written `§N` and links to the file it names. A reference into the functional analysis is written the way that document writes it, `§N` or `§N.M`, and links there.
- File paths are written relative to the repository root, in backticks: `src/main/Main.ts`.
- **These pages describe the code as it is**, never as it is planned to be or as it used to be. A statement about behaviour that is not implemented says so.
