# §14 — Empty and error states

*[Index](../README.md) · [why it is this way](../why/14-empty-and-error-states.md)*

A file starts empty and stays that way for a while. Every screen therefore has a state with no data behind it, and every one of them says what to do next rather than showing a blank card.

---

## 14.1 The rules

- **An empty screen names the action that fills it**, as a sentence and a button that goes there — never an empty table with headers, never the word “No data”.
- **Empty because of a filter is a different state** from empty because nothing exists. The first says which filter is hiding the rows and offers to clear it; the second is the state above.
- **A zero is not an empty state.** An account with a € 0,00 balance, a category with no transactions this year, a check that passed — all of these render normally.
- **Errors are shown where the thing failed** and never as a modal that has to be dismissed before the application can be used. **Exactly two things block, and both are about the file rather than about the work**: a file that cannot be read, which never gets past the launch screen ([§12.1](12-storage.md#121-the-launch-screen)), and a file that cannot be **written** after five attempts, which blocks with a *Retry* ([§12](12-storage.md)). Everything else — a refused value, a failed fetch, an unreadable pasted row — is reported in place and leaves the application working.

## 14.2 Per screen

The wording of each state is in `src/i18n/lang/en.ts` (`emptyState`); what is below is what each one has to say and offer.

| Screen | Empty state | Error state |
| --- | --- | --- |
| Portfolio | No accounts: says to add the accounts you want to track, with a button to Accounts. Accounts but no history: the figures render from the opening balances and the chart says it needs history. | — |
| Returns | No accounts: the same button as Portfolio, and a line saying returns build up as the money moves. A kind of money that held nothing in a year is an em dash in that year's row, and a rate that cannot be computed reads *n/m* ([§16](16-returns.md)): both are results, not empty states. | — |
| Accounts | Says to add the first account, with the button. | A delete refused because something depends on the record says what ([§13](13-validation.md)). |
| Accounts › Institutions | Says to add the first institution, and that only a `Cash` account needs none, with *Add institution*. | A delete refused because accounts point at the institution names them ([§13](13-validation.md)). |
| Transactions | No transactions: import an account export or add a row by hand, with both buttons. Filtered to nothing: *Clear filters*. | A form that cannot be saved states why beside the offending field and disables *Save*. |
| Bulk import | Empty paste: the screen explains the three expected columns and shows the account picker and the three format controls at their preference values ([§5.7](05-transactions.md#57-bulk-import)); *Import* stays disabled until an account is chosen and something is selected ([§13](13-validation.md)). | Rows that cannot be read are marked in the preview with the reason and cannot be ticked; the readable rows around them import normally ([§5.7](05-transactions.md#57-bulk-import)). No cash account to import into: the screen points at Accounts. |
| Categories › Report | No transactions: the matrix is replaced by a line saying it fills in as they arrive. | — |
| Categories › Rules | No rules: says nothing is categorised automatically yet, with the button to add one. A rule that accounts for nothing shows *0 transactions*, which is a result, not an empty state. | An apply summary in which nothing at all would change says so and offers to apply anyway ([§6.2](06-categories.md#62-rules)). |
| Categories › Category list | Never empty; the twenty-nine are seeded into every new file ([§6.3](06-categories.md#63-category-list)). | — |
| Investments › Holdings | No trades: a button to record a purchase. Everything sold: says nothing is held. Trades but no prices: holdings render at **what they cost**, and check 3 says why ([§11.3](11-calculations.md#113-hypothetical-liquidation)). | A fetch always ends in the same review, whether it went well or badly ([§7.6](07-investments.md#76-prices)). A provider that is unreachable altogether is that same page with nothing that can be ticked. The rest of the screen works throughout and every known price stays. |
| Investments › Purchases | No purchases: says to record the first, and that its security can be created on the same form, with the button and *Import from broker…* beside it ([§7.7](07-investments.md#77-importing-from-a-broker)). | **An export the template cannot read at all** is refused whole with a line saying what was expected, and nothing opens. **An import where nothing can be ticked still opens its recap**: every row says why, the rows that were not trades are counted, *Import* is dead and *Cancel* closes it ([§7.7](07-investments.md#77-importing-from-a-broker)). |
| Investments › Sales | No sales: says so, the tab keeping its count at zero, with *Import from broker…* offered ([§7.7](07-investments.md#77-importing-from-a-broker)). | The import's refusals are the ones Purchases states. |
| Investments › Dividends | No dividends: says so, with *Add dividend* and *Import from broker…* beside it ([§7.8](07-investments.md#78-dividends)). **With no security in the file, *Add dividend* is offered disabled** and the line says a dividend is recorded against a security already bought ([§13](13-validation.md)). | The import's refusals are the ones Purchases states. |
| Investments › Securities | No securities: add one here or let the purchase form create it, with *Add security* and a button to the Purchases tab ([§7.4](07-investments.md#74-securities)). A security with no prices: the history panel says so and offers the first one. | A delete refused because trades point at the security says how many. **Prices never refuse it** — they belong to the security and go with it, and the confirmation says how many records that is ([§7.4](07-investments.md#74-securities), [§13](13-validation.md)). |
| Salaries › Payslips | No contract: says to add the employer, with a button to the Contracts tab. Contract but no payslips: a prompt to add the first. A year with no payslips: says so and offers one. A year with no working days: an empty cell and two *n/m* hourly figures ([§11.7](11-calculations.md#117-salary-figures)). | **An import of several documents where nothing can be ticked still opens its recap**: every row states which of the four refusals it was, *Save selected* is dead, and *Cancel* is what closes it — the selection is accounted for rather than replaced by one message saying it failed ([§8.1](08-salaries.md#81-payslips)). The refusal of a single document is a line above the tables. |
| Salaries › Contracts | No contracts: says to add the employer, its months per year and its hours per day. | — |
| Update | No accounts: the same line and button as Portfolio. No update running: when the file's latest transaction is dated and *Start update*, or what the last update added ([§17.1](17-update.md#171-starting-and-ending)). A file with accounts and no transactions says that none has been recorded yet, and offers the same button. | — |
| Checks | Never empty. A check with nothing to examine **passes and says so** — “0 payslips” — which is why every passing check states its reach ([§9](09-checks.md)). A failing one names at most five records and says how many there are — *showing 5 of 212* ([§9](09-checks.md)). | — |
| Settings | Never empty; every preference has a default ([§10](10-settings.md)). | A value that cannot be applied is rejected in place, leaving the previous one in force. |
| History | Nothing changed yet: a line saying that nothing has been changed since the file was opened, and that what is changed from here on can be undone there ([§12.3](12-storage.md#123-history)). There is no button, any screen being what fills it. | — |
| Launch | No recent files: only *New file…* and *Open…*. | File missing, unreadable, written by a newer schema version, or carrying something unrecognised: stated on the launch screen, with the other files still openable. A file written by an *older* version is not an error — it asks for confirmation to upgrade, naming both versions and the backup taken first ([§12.1](12-storage.md#121-the-launch-screen)). |
| Every screen | — | **A write that failed**: a line while it is being retried, and after five failures a blocking message with *Retry*; the save state in the sidebar carries the same two states ([§12](12-storage.md)). A close that finds the last write failed asks. **A backup that failed never blocks**: a banner naming the file and the reason. |

---

[← §13 Validation](13-validation.md) · [§15 Out of scope →](15-out-of-scope.md)
