# §15 — Out of scope for v1

*[Index](../README.md) · [why it is this way](../why/15-out-of-scope.md)*

Each of these was raised and deliberately declined. They are listed so they are not reintroduced by accident.

---

| Not building | What is there instead |
| --- | --- |
| Currency, in any form | Everything is EUR and nothing records a currency ([§1](01-premise-and-constraints.md)). |
| A second interface language | English only, no language selector. Strings stay separable so it remains possible. |
| Tax systems other than the Italian one | The rate per security is a parameter, not a constant ([§11.3](11-calculations.md#113-hypothetical-liquidation)). |
| **The *regime dichiarativo*** | Only the *amministrato* is modelled: a sale carries the tax the broker withheld. Under the *dichiarativo* `taxes` on the sale is 0 and the tax is an ordinary payment in *Income & other taxes* months later, with **nothing tying it to the sale**, so the realised gain reads as though no tax were due. |
| Deriving the pension fund's exit rate | A number typed into a field, not worked out from years of participation ([§11.3](11-calculations.md#113-hypothetical-liquidation)). |
| Accruing or checking wealth taxes | *Imposta di bollo* is counted when it is charged, as a transaction under *Wealth tax*, and never forecast or checked against the balance it was levied on. |
| Export in any format | The file is the data, and its format is documented well enough to read with a script ([§12](12-storage.md)). |
| **A password on the file, or encryption of any kind** | The file opens because it is on disk. Protection belongs to the machine: a user account, an encrypted volume, an encrypted vault folder. |
| Accessibility work and keyboard shortcuts | No screen has shortcuts of its own. Every control is reachable and operable from the keyboard. |
| Editing the category list at runtime | The application seeds the list and offers no editor. It changes with a new version, whose upgrade says what becomes of the rows and rules pointing at anything it retires ([§6.3](06-categories.md#63-category-list), [§12](12-storage.md)). |
| **Undoing one change out of the middle, or after the file has been closed** | Changes are undone in order, for as long as the file is open ([§12.3](12-storage.md#123-history)). What reaches further back is a backup. |
| **A generic column mapper, or a template the user can write** | The templates for accounts, payslips and brokers are code, and a new one arrives with a new version. An account export with no template is reshaped in a spreadsheet and pasted ([§5.7](05-transactions.md#57-bulk-import)); a payslip or a trade with none is typed onto its form. |
| Pasted account exports in any other shape | The box takes three columns in a fixed order with one signed amount, read by the three format controls ([§5.7](05-transactions.md#57-bulk-import)). Trailing-sign or parenthesised negatives, a debit/credit pair, a `D`/`C` marker, a header row, a non-breaking space as a separator, quoted fields, a byte-order mark, month names, weekdays, times and two-digit years are rows that cannot be read, never guessed at. A template may read a shape the box cannot, and writes the box's own. |
| **Fetching anything from an institution** — a bank connection, a scheduled download | Every export is downloaded by hand and uploaded, an update saying from which day ([§17.2](17-update.md#a-cash-account)). |
| **A reminder that an update is due, or one that survives closing the file** | An update is started by hand and ends with the session ([§17.1](17-update.md#171-starting-and-ending)). |
| Choosing the steps of an update, or their order | They follow from the open accounts and are otherwise fixed ([§17.2](17-update.md#172-the-steps)). One that does not apply is skipped. |
| Term-deposit maturity | Not tracked; the date goes in the account's notes if it is wanted. |
| **Editing a trade in the broker import's recap** | A row is ticked, and the one other thing it offers is creating the security it needs ([§7.7](07-investments.md#77-importing-from-a-broker)). A fee or a tax the export did not print is written as a zero and corrected afterwards. Also out: pointing a row at another security, several exports at once, a template per row. |
| **Editing a payslip in the import's recap** | The rows are ticked and nothing on them is typed into ([§8.1](08-salaries.md#81-payslips)). A figure the template did not find is written as a zero and corrected afterwards. Also out: a selection spanning two templates. |
| **Keeping the document a payslip was read from** | It is read and let go: no attachment, no copy, no path on the record. |
| A migration importer | History that predates the application is loaded by an external script that writes the file ([§12](12-storage.md)). |
| Category groups | The list is readable flat. |
| Monthly reports | Yearly only. |
| Voucher expiry | Not tracked. |
| Automatic transaction generation from trades, or paired transfer entry | Both sides are recorded independently ([§1](01-premise-and-constraints.md)). |
| A warning tier on checks | Pass or fail only ([§9](09-checks.md)). |
| **Turning a check off** | All seventeen run on every file, always. The preferences a check reads are its thresholds and its windows. A check with nothing to examine passes and states its reach. |
| **Narrowing a check to part of the file** | No **scope** (one institution, account or contract), no **suppression** of a single accepted failure, no **cut-off date**. The most likely of these rows to be built: each would be a stored field and a `schemaVersion`, not a preference, and the check would still run and state the reach it was left with. |
| Mobile or web deployment | Desktop on macOS, Windows and Linux, single machine. |
| **Telling the operating system what a `.spiccioli` file is** | Double-clicking a ledger does not open it. *Open with…* and a path on the command line do ([§12.2](12-storage.md#122-the-menu-bar-and-which-file-is-open)); what is missing is packaging work on each of the three platforms. |
| Percentage or tiered sell fees, and **fees charged per order** | Flat per institution, charged once per holding ([§11.3](11-calculations.md#what-this-estimate-does-not-model)). |
| Setting losses against gains in the liquidation estimate | The tax is worked out one holding at a time and is 0 on a loser ([§11.3](11-calculations.md#what-this-estimate-does-not-model)). |
| Carried-forward capital losses | The file tracks no such balance and cannot warn that one is about to expire. |
| The gross-of-expenses rule on ETF gains | Commissions are deducted from the taxable gain on every type ([§11.3](11-calculations.md#what-this-estimate-does-not-model)). |
| Splitting a pension fund's opening balance into contributions and revaluation | `openingBalance` counts wholly as contributions ([§11.3](11-calculations.md#what-this-estimate-does-not-model)). |
| **Debts of any kind** — a mortgage, a loan, a credit card balance | Assets only ([§1](01-premise-and-constraints.md)): there is no account type that holds a debt. |
| Inflation, and any figure in real terms | Every amount and every rate is nominal. No index is held and none is fetched. |
| A time-weighted return | The annualised return is money-weighted ([§11.8](11-calculations.md#118-annualised-return)). Chaining the years of Returns into one figure is not offered either. |
| **A benchmark** — an index, a reference rate, the opportunity cost of idle cash | Returns compares the kinds of money with each other and with nothing else ([§16](16-returns.md)). |
| **Returns per account** | Measured per kind of money, fixed by account type ([§11.9](11-calculations.md#the-four-kinds-of-money)). |
| **Annualising a partial year** | The first year and the current one state what they earned over the months they cover ([§16](16-returns.md)), and a position under a year old what it has earned since its first purchase ([§11.8](11-calculations.md#under-a-year-of-history)). |
| TFR left accruing with the employer | `severanceContribution` is the TFR that reached the **fund**. Severance left with the employer has no account, no field and no place in net worth, and nothing warns that it is missing. |
| **A net-to-gross ratio**, on a payslip or on a year | Nothing divides a net figure by a gross one ([§11.7](11-calculations.md#117-salary-figures)). |
| Recording what a payslip's gross line contains | `gross` is the *totale lordo* line copied as printed ([§11.7](11-calculations.md#what-gross-is)). |
| **A pension in place of a salary** | [§8](08-salaries.md) models employment only. A pension payment is an ordinary transaction under *Other income*, **not *Salary***, whose role makes check 4 demand a payslip. A pension fund being drawn is not modelled. |
| An opening position on a brokerage account | A holding is the sum of its trades, so a position whose history predates the file has to be entered as a purchase that never happened, which check 6 then reports for good. |
| Interest accrued but not yet credited | A term deposit paying at maturity is worth its balance and nothing more until the money lands. A `Value adjustment` transaction would express it, and nothing asks for one. |
| Non-EUR quotes from the price provider | Refused rather than converted ([§7.6](07-investments.md#76-prices)); such a security is priced by hand or not at all. |
| Marking a same-day round trip | A position sold and bought back in one day measures its gain against an average the later purchase is inside ([§11.1](11-calculations.md#111-weighted-average-cost)), and no row is marked. |
| A pension fund that credits its three contributions as one payment | Check 5 assumes three separate credits ([§11.6](11-calculations.md#116-derived-matching)). |
| **A contribution period or delay that differs between funds, or that changed over time** | Both are one number for the installation ([§10](10-settings.md)). A second fund on another cadence, or a fund that changed cadence, fails check 5 for whatever does not match the setting. |
| Sorting by several columns at once, and sorting the other tables | One column at a time, on six tables ([§5.2](05-transactions.md#52-ordering-and-paging)). |
| Bulk edit of transactions | Bulk *delete* exists ([§5.6](05-transactions.md#56-selecting-and-deleting-in-bulk)); changing many categories at once is what rules are for. |
| Transferring a position between brokers | Recorded as a sale and a purchase, which invents a realised gain and leaves checks 6 and 7 with no transaction to pair. |
| **Individual bonds** — a BTP, a corporate bond, a BOT | `Bond` is not one of the security types ([§2](02-domain-model.md)); a `Bond ETF` is how bond exposure is held. [*Why it is this way*](../why/15-out-of-scope.md) records what an individual bond would need. |
| Corporate actions — splits, mergers, ISIN changes | Not workable as an adjusting trade: **delete every trade in the affected (security, account) and record the position again as it stands after the event**, one purchase at the quantity now held and its average cost. [*Why it is this way*](../why/15-out-of-scope.md) records what was tried. |
| Dividends in a holding's gain | A dividend counts in the annualised return and not in the gain, which stays price only ([§7.8](07-investments.md#78-dividends)). |
| Coupons | A *Bond ETF*'s distribution is a dividend and is recorded as one. Interest on a deposit is an ordinary transaction under *Interest*. |
| **Directa's dividends in *Import from broker…*** | No Directa export with a dividend in it has been seen, and its label is not guessed: they are left out, counted, and recorded on the form ([§7.7](07-investments.md#77-importing-from-a-broker)). |
| Merging two securities | Correct one, move its trades by editing them, and delete the other ([§7.4](07-investments.md#74-securities)). |
| Showing an oversold position | It has no holding row and no derived figures, realised gains included ([§11.1](11-calculations.md#111-weighted-average-cost)). Checks 8 and 9 name the trade instead. |
| Re-validating a file on open | Validation is for the forms ([§13](13-validation.md)). |

---

[← §14 Empty and error states](14-empty-and-error-states.md) · [§16 Returns →](16-returns.md)
