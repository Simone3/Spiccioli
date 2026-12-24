# §8 — Salaries

*[Index](../README.md) · [why it is this way](../why/08-salaries.md)*

Two tabs: Payslips, Contracts. Scoped to one contract, then to one year.

---

## 8.1 Payslips

- **Contract selector** scopes the whole screen. **No figure anywhere sums across contracts.**
- **Per-year table** is always visible and complete; selecting a row swaps the payslip table below it. Its columns are the year, its **payslip count**, annual contract gross, total gross, total net salary, working days and the two hourly figures ([§11.7](11-calculations.md#117-salary-figures)). `Working days` opens a form holding that single field, and that form **is** the ContractYear record: a number creates it and **saving the form empty deletes it**, unconfirmed ([§13](13-validation.md)).
- **One row per calendar year from the contract's start year to its end year**, or to the current year while the contract is running, ascending. A year with nothing recorded in it shows zeros.
- **A year with no ContractYear record shows an empty working-days cell**, and the two hourly columns read *undefined* ([§11.7](11-calculations.md#117-salary-figures)).
- **Working days is always the whole calendar year**, never the part worked. The hourly figures of a partial year are therefore understated, and that is accepted.
- **Payslip table** shows every payslip of the selected year, by the month the pay is for. A month may hold several, the *tredicesima* being a second December row with a label.
- **Ten columns**: month, label, contract gross, gross, net payment, refunds, car, **net salary** ([§11.7](11-calculations.md#117-salary-figures)), pension fund, notes. **The three pension figures share the `Pension fund` column**, written **employee + employer + TFR** where any of the three is more than zero and as a single **€ 0,00** where none is.
- **Ordered by month ascending, then by label alphabetically with the unlabelled row first.** Anything that walks payslips across years puts the year in front of these two.
- **`Gross` is the payslip's own *totale lordo* line, typed as printed**, and nothing on this screen divides a net figure by it ([§2](02-domain-model.md), [§15](15-out-of-scope.md)).
- **`Net payment` may be negative**, alone among the figures on this screen ([§13](13-validation.md)). Check 4 then looks for a debit of that amount, and reports the payslip when the employer carried the debt forward instead ([§9](09-checks.md)).
- **Two charts, side by side, covering every year of the contract.** *Average per month, per year* plots `yearAvgGross` and `yearAvgNet` ([§11.7](11-calculations.md#117-salary-figures)); *Totals per year* plots total gross, total net salary and the contract line, *contract × months*, drawn dashed.
- **Three windows over the pair: *Last 5*, *Last 10* and *All***, counted in years. **The window is the pair's**: each chart carries the switch, and moving either moves both. It opens on *Last 5* and is remembered while the file is open ([§12.2](12-storage.md#122-the-menu-bar-and-which-file-is-open)); the three are always offered, a contract shorter than the window showing every year it has. No table and no figure changes with it.
- **A payslip is corrected on the form it was recorded on**, opened by **Edit** in its row menu, which also holds **Duplicate** and **Delete**. Duplicate copies every field, `year`, `month` and `label` included.
- **Add payslip** sits in the screen's heading, and in the empty state of a year with none ([§14](14-empty-and-error-states.md)). The form carries **all twelve stored fields**, `year` first and **the three pension figures last, under a heading naming the fund**.
- **`Year` is the one field that arrives filled in.** It is a picker over the years the per-year table has rows for, opening on the selected row's; a row is always selected — the contract's last year on first arriving, and afterwards the row that was selected when the screen was left ([§12.2](12-storage.md#122-the-menu-bar-and-which-file-is-open)). **Saving into another year moves the selection to that year.** Every other field is empty, and no amount is ever proposed.

**Importing payslips**

- ***Import payslip…*** sits beside *Add payslip*; the Payslips step of an update arrives here with it already pressed ([§17.2](17-update.md#the-other-five)). **One document opens the ordinary form with the fields carrying what the document said**, and the payslip exists when *Save* is pressed. Every rule the form has still applies ([§13](13-validation.md)). **Two or more documents open a recap instead**, described below.
- **A template is chosen first and the documents second**, from the same narrowing list as the bulk import ([§5.7](05-transactions.md#57-bulk-import)). One ships, *Reply Italy PDF*. There is no generic mapper and no editor ([§15](15-out-of-scope.md)). A selection holds at most 65 documents of at most 20 MB each, and one template reads the whole of it.
- **A template says which line carries the period, and where each figure is printed.** The period gives the year and the month, a label is read only where the document prints one, and each of the eight amounts is read, under the separators the template declares, either from the box under its heading or from the lines of the document's table that carry its label. Nothing is detected from the document.
- **A figure printed on several lines of the table is their sum.** Where a template names the lines that take back what an earlier document paid, such as the reversal of advanced expenses, those are subtracted.
- **On the form, a figure the template did not find is an empty field, never a zero.** A notice above the first field names the document read and every figure that was not on it. A figure the template found and could not read is one of those too, and so is one its reversals would leave below zero.
- **A document is refused whole, leaving the screen as it was, when** it cannot be opened or is not a PDF; it carries no text at all, as a scan does; it has no period line, and so is not one this template describes; or its year is one the contract never covered. The message says which.
- **The recap is a list and not a form.** Every document gets a row stating the payslip it would write in full, net salary included, ordered by year, month and label as the payslip table is; a document with no period to order by sits at the end, in the order it was chosen.
- **Each row carries a tick, and one press writes the ticked rows in one go.** Every writable row arrives ticked, save for the duplicates below, and *All that can be written* and *None* set the ticks at once. The button is disabled while nothing is ticked; *Cancel* writes nothing.
- **In the recap, a figure the template did not find is written as a zero**, the one place in the application a figure nobody typed is. A notice above the table states the rule and the row's last column says how many of its figures were zeroed; one that should have been something else is corrected on the row's own *Edit* once it is written. **`Gross` and `Contract gross` are the exception**, a payslip never carrying a zero in either ([§13](13-validation.md)): a document missing one cannot be ticked.
- **A document that cannot be written is a marked row and never the end of the selection.** It says which refusal it was — the ones above, a month outside the contract's life, or a missing gross — and cannot be ticked.
- **A payslip the file already holds is flagged and arrives unticked**, matched on the contract, the year, the month and the label it would be written under; so is a second row of the same selection that would write the same one. The row can be ticked again.
- **Saving moves the per-year table to the year of the last payslip written**.
- **The document is read and not kept**: nothing of it is stored, and a payslip that arrived this way is indistinguishable from one typed by hand ([§15](15-out-of-scope.md)). Nothing about the import is remembered but the folder its chooser opens in, on the rule of [§5.7](05-transactions.md#57-bulk-import); each of the three imports keeps a folder of its own.

## 8.2 Contracts

- One row per employer, **ordered by `startDate`, then by name** to break the tie.
- **Months per year** and **hours per day** are the terms the figures on the other tab use. **A new contract opens on 12 and on 8,00.**
- **A contract is never retired, only ended.** Filling in `endDate` records when it finished; it stays in the selector, keeps its payslips and keeps its years.
- **The dates cannot be narrowed past the records that depend on them.** The form refuses it and names what is in the way ([§13](13-validation.md)). Widening is always fine.
- **Payslips** counts what points at the contract, and is what decides whether it can be deleted: at zero it can, otherwise it cannot ([§13](13-validation.md)). Its ContractYear records go with it.
- Changing `monthsPerYear` or `hoursPerDay` re-computes every derived figure on the Payslips tab for every year, **including years already closed**. There is no history of contract terms — the current values are applied to the whole contract.

---

[← §7 Investments](07-investments.md) · [§9 Checks →](09-checks.md)
