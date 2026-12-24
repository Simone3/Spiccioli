# Spiccioli — a private ledger for one person

What the application does: the domain model, every screen, the forms behind each action, the calculations, the consistency checks, and what is deliberately left out. The application is built and released, and the code adheres to this document. How it is built is in [`docs/technical/`](../technical/README.md).

Sections 3 to 10, 16 and 17 are the ten sidebar items: 3 to 10 in sidebar order, 16, *Returns*, second in the sidebar, right after Portfolio, and 17, *Update*, between Salaries and Checks. Where a screen has tabs, each tab is one of its subsections.

---

## Contents

| § | Specification | Why it is this way |
| --- | --- | --- |
| 1 | [Premise and constraints](specs/01-premise-and-constraints.md) | [why](why/01-premise-and-constraints.md) |
| 2 | [Domain model](specs/02-domain-model.md) | [why](why/02-domain-model.md) |
| 3 | [Portfolio](specs/03-portfolio.md) | [why](why/03-portfolio.md) |
| 4 | [Accounts](specs/04-accounts.md) | [why](why/04-accounts.md) |
| 5 | [Transactions](specs/05-transactions.md) | [why](why/05-transactions.md) |
| 6 | [Categories](specs/06-categories.md) | [why](why/06-categories.md) |
| 7 | [Investments](specs/07-investments.md) | [why](why/07-investments.md) |
| 8 | [Salaries](specs/08-salaries.md) | [why](why/08-salaries.md) |
| 9 | [Checks](specs/09-checks.md) | [why](why/09-checks.md) |
| 10 | [Settings](specs/10-settings.md) | [why](why/10-settings.md) |
| 11 | [Calculations](specs/11-calculations.md) | [why](why/11-calculations.md) |
| 12 | [Storage](specs/12-storage.md) | [why](why/12-storage.md) |
| 13 | [Validation](specs/13-validation.md) | [why](why/13-validation.md) |
| 14 | [Empty and error states](specs/14-empty-and-error-states.md) | [why](why/14-empty-and-error-states.md) |
| 15 | [Out of scope for v1](specs/15-out-of-scope.md) | [why](why/15-out-of-scope.md) |
| 16 | [Returns](specs/16-returns.md) | [why](why/16-returns.md) |
| 17 | [Update](specs/17-update.md) | [why](why/17-update.md) |

## How this is organised

```
docs/functional/
├── README.md          this file — the index and the shared conventions
├── specs/             one Markdown file per section, numbered as the section
└── why/               the reasoning behind each section, one file per spec, same name
```

- **The numbers are the specification's vocabulary and never change.** `§7.6` means section 7, subsection 6. Headings are linked from the code and the technical documentation, so they do not change either.
- **The specification and the reasoning are separate files.** `specs/NN-name.md` says what the application does, with no argument in it. `why/NN-name.md`, same number and name, says why each decision is the one taken, what was rejected and what it would have cost. The why file introduces no new fact; a disagreement between the two is a defect in this documentation.
- **To work on one screen, read its spec**, with [§2](specs/02-domain-model.md) for the fields and [§11](specs/11-calculations.md) for the formulas it links to. **Read its why file only when a decision is being questioned.**
- **A fact is stated once**, in the section that owns it, and linked from anywhere else.

## Conventions

- A cross-reference is written `§N` or `§N.M` and links to the file and heading it names.
- In [§2](specs/02-domain-model.md), *italic* marks a field that is derived and never stored.
