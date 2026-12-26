# §10 — Settings

*[Index](../README.md) · [why it is this way](../why/10-settings.md)*

Preferences, and nothing else. Reference data lives on the screen that consumes it.

---

**Every preference is a closed set or a bounded number**; there is no free-text setting and no currency ([§1](01-premise-and-constraints.md)).

| Setting | Values | Default | Used by |
| --- | --- | --- | --- |
| dateFormat | `DD/MM/YYYY` · `MM/DD/YYYY` · `YYYY-MM-DD` | `DD/MM/YYYY` | Display, the date picker included; the opening value of the import's date control ([§5.7](05-transactions.md#57-bulk-import)) |
| decimalSeparator | `,` · `.` | `,` | Display; **the one decimal character the amount field accepts** ([§13](13-validation.md)); the opening value of the import's decimal control |
| thousandsSeparator | `.` · `,` · space · **none** | `.` | Display; the opening value of the import's thousands control. Never typeable in a form. |
| defaultTaxRate | 0 – 100%, one decimal | 26% | Initial value of `Security.taxRate` ([§2](02-domain-model.md)). Entered as a percentage, **stored as the fraction it names** — 26% is `0,26` ([§11](11-calculations.md)). Changing it does not touch securities that already exist. |
| priceStalenessDays | integer ≥ 1 | 30 | Check 3; the mark on an old price in the Holdings panel and on Securities ([§7.1](07-investments.md#71-holdings), [§7.4](07-investments.md#74-securities)); the *Stale* selector of *Update prices* ([§7.6](07-investments.md#76-prices)); the mark on a year of the Returns screen whose start or end value rests on an old price ([§11.9](11-calculations.md#a-year-average-capital-and-the-rate)) |
| pensionRevaluationMonths | integer ≥ 1 | 3 | Check 10 |
| receiptPendingMonths | integer ≥ 1 | 3 | Check 14 |
| transferMatchWindowDays | integer 0 – 31 | 5 | [§11.6](11-calculations.md#116-derived-matching), check 1. How far **after** the sending leg the receiving one may be dated |
| transferMatchBackwardDays | integer 0 – 31 | 3 | [§11.6](11-calculations.md#116-derived-matching), check 1. How far **before** it the receiving leg may be dated, two banks dating one movement differently; **0 is the forward-only rule** |
| tradeMatchWindowDays | integer 0 – 31 | 5 | [§11.6](11-calculations.md#116-derived-matching), checks 6, 7, 15 and 17. How far after the trade or dividend the transaction may be dated |
| pensionContributionMonths | 1 · 2 · 3 · 4 · 6 · 12 | 1 | [§11.6](11-calculations.md#116-derived-matching), check 5. **How many months of payslips one credit into the fund covers.** 1 is a fund crediting every month, 3 one crediting every quarter — against January + February + March added together. The values are the divisors of 12, so a period never straddles a year end |
| pensionContributionDelayMonths | integer 1 – 12 | 1 | [§11.6](11-calculations.md#116-derived-matching), check 5. **How many months after a contribution period ends its credit may still be dated.** 1 is the month after the period and no later, so a quarter of July to September is expected by 31 October; 2 gives it until 30 November |
| backupCount | integer 1 – 100 | 10 | [§12](12-storage.md) |
| logLevel | `error` · `warn` · `info` · `debug` | `info` | How much the operational log is allowed to say. **A level admits itself and everything more severe**, so `info` writes info, warnings and errors and drops the tracing; `debug` adds it, every price request and response included, a response cut at 20.000 characters; `error` writes nothing else at all. Nothing below the level in force reaches the file |

**The thousands separator may be none**, which prints `21900,00`; the decimal separator may not be. The two must differ ([§13](13-validation.md)).

Formats are a **user preference, not a system locale**. Changing one re-renders every figure in the application immediately.

**The three format preferences are also where the import's own controls start** ([§5.7](05-transactions.md#57-bulk-import)). Changing a control there writes nothing here, and nothing here is ever applied to a paste except through a control on screen.

**Nothing the user types is parsed.** Dates are entered through a date picker and amounts through a field that accepts one shape and refuses the rest as it is typed; `decimalSeparator` names the one decimal character that field accepts ([§13](13-validation.md)). The only text the application interprets is a pasted account export.

- **Preferences are global, and are not stored in the data file.** They live with the application, in the platform's own application-data location, together with the list of recently opened files ([§12](12-storage.md)). **The screen says so in a line at the top.**
- **No save button.** A preference applies as it is changed and is written to that store immediately; a value that cannot be applied is refused in place and the previous one stays in force ([§13](13-validation.md)). **Nothing here ever marks the data file as modified.**
- **Three read-only path rows**: the open file, its backup folder, and the folder the operational log is kept in.

---

[← §9 Checks](09-checks.md) · [§11 Calculations →](11-calculations.md)
