# §9 — Checks

*[Index](../README.md) · [why it is this way](../why/09-checks.md)*

Seventeen checks. Each passes or names the exact records that made it fail. No tabs.

---

| # | Check | Definition | Failure output |
| --- | --- | --- | --- |
| 1 | Internal transfers balance out | Every transaction in a category with role `internal transfer` pairs with a leg of the **exactly opposite amount** — `a.amount = − b.amount` — on another account ([§11.6](11-calculations.md#116-derived-matching)). | Each unpaired leg, with date, account, description, amount. |
| 2 | Every transaction has a category | `categoryId` is set. | Each uncategorised transaction. |
| 3 | Prices are recent | Every security with an open holding has at least one Price record, and its latest one is dated within `priceStalenessDays`. **No price at all fails too**: that holding is carried at cost ([§11.3](11-calculations.md#113-hypothetical-liquidation)) and left out of the returns. | Security, price, date, age — or “no price recorded”. |
| 4 | Payslips match salary transactions | Every payslip pairs one-to-one with a transaction in a role `salary` category whose amount **equals `netPayment` as it stands**, sign included, dated in the payslip's month or the one after; and every such transaction pairs with a payslip ([§11.6](11-calculations.md#116-derived-matching)). | Unmatched payslips and unmatched transactions, listed separately, with amounts. |
| 5 | Payslip pension contributions match transactions | Every **non-zero** pension figure of a **contribution period** — employee share, employer share, TFR, each summed over the payslips one contract has in that period — pairs one-to-one with a transaction in a role `pension contribution` category of the **same amount**, dated from the period's first day to the end of the `pensionContributionDelayMonths`-th month after it ends; and every such transaction pairs with one of those sums. The period is `pensionContributionMonths` long ([§10](10-settings.md), [§11.6](11-calculations.md#116-derived-matching)). | Unmatched contribution sums — the period, the contract, which of the three, and the amount — and unmatched transactions, listed separately, with amounts. |
| 6 | Purchase transactions match purchases | Every transaction in a role `securities purchase` category pairs with a purchase trade, and vice versa. **`transaction.amount = − (qty × price + taxes)`**, the commission being a `bank fees` transaction of its own ([§11.6](11-calculations.md#116-derived-matching)). | Unmatched transactions and unmatched trades, listed separately. |
| 7 | Sale transactions match sales | As above for role `securities sale` and sale trades. **`transaction.amount = qty × price − taxes`**, the commission again being separate. | As above. |
| 8 | No holding has gone negative | For every (security, account), the running quantity never drops below 0 **in the walk order of [§11.1](11-calculations.md#111-weighted-average-cost)** — by date, purchases before sales on a date they share. | Security, account, the trade that took it negative. |
| 9 | No sale or dividend precedes its purchase | Every sale **and every dividend** has at least one purchase of that security in that account dated **on or before it**. A dividend it names is left out of the annualised return ([§11.8](11-calculations.md#118-annualised-return)). | The offending sale or dividend. |
| 10 | Pension fund revalued recently | Latest transaction in a role `value adjustment` category, in each **open** pension fund account, within `pensionRevaluationMonths`. An account that has never had one fails too. | Account and date of the last adjustment, or “never revalued”. |
| 11 | Closed accounts are empty | Every account with a `closingDate` has a balance of exactly 0 and **no derived holding** with quantity > 0. | Account, closing date, the balance or holdings left in it. |
| 12 | Records fall within their account's life | No transaction, trade or dividend is dated before its account's `openingDate` or after its `closingDate`. Both ends, not just the near one. | The record, its date, and the account's opening or closing date. |
| 13 | Receipt-tracked transactions carry a state | No transaction in a category with `receiptTracked` has `receiptState = na`. | Each such transaction. |
| 14 | No receipt has been pending too long | Every transaction with `receiptState = pending` is dated **within `receiptPendingMonths` of today** — the transaction's own date, not the moment the state was set. | Each overdue transaction, with its age. |
| 15 | Dividend transactions match dividends | Every transaction in a role `dividends` category pairs with a Dividend record, and vice versa. **`transaction.amount = amount − taxes`** ([§11.6](11-calculations.md#116-derived-matching)). | Unmatched transactions and unmatched dividends, listed separately. |
| 16 | Actual balances match transactions | For every account but the `Brokerage` ones, **`openingBalance + Σ transaction amounts = actualBalance`** ([§2](02-domain-model.md)), to the cent. **A pension fund is compared before its exit tax**, which is an estimate of [§11.3](11-calculations.md#113-hypothetical-liquidation) that no fund's statement carries. | Account, the actual balance, the balance the transactions give, and the difference between them. |
| 17 | Trade commissions match bank fees | Every trade, purchase or sale, whose `fees` are **not zero** pairs one-to-one with a transaction in a role `bank fees` category. **`transaction.amount = − fees`** ([§11.6](11-calculations.md#116-derived-matching)). The reverse is not asked. | Each unmatched trade, with date, security and fees. |

- **Two states only**, pass or fail. There is no warning tier.
- **Check 8 fails wherever 9 names a sale**, a sale with no purchase before it driving the running quantity below zero. A dividend moves no quantity, so 9 names it alone. No other pair of checks implies one another.
- **A check never prevents anything.** No save, close, delete or edit is blocked because a check would fail afterwards: the record is written and the check names it on the next run. A rule that has to be enforced is enforced by the form that collects it ([§13](13-validation.md)).
- **A failing check suspends the promise that the figures are right.** While one fails, figures that depend on what it names **may be undefined, may be wrong, and may disagree with each other**. Nothing is recomputed defensively around it, and this document does not enumerate what each failure does to each figure.
- **Each entry names the exact record and links to it.** Check 5's claim-side entries name a period and which of the three figures it is, and link to the payslips of that year.
- **A threshold quoted in a check's description is a link to the Settings screen**, where the preference behind it is set ([§10](10-settings.md)).
- **A failing check lists at most five entries and states the whole count** — *showing 5 of 212* — and the five are the first five **in the ascending ordering of the records themselves**, oldest first: `date ASC, insertionSeq ASC, id ASC` for transactions, trades and dividends ([§5.2](05-transactions.md#52-ordering-and-paging), [§7.2](07-investments.md#72-purchases), [§7.8](07-investments.md#78-dividends)), year, then month, then label for payslips, ticker for securities ([§7.4](07-investments.md#74-securities)), and the order of [§4.1](04-accounts.md#41-accounts) for accounts. **There is no “show all”** and no paging inside a check. **A check with two sides shows five of each**, with its own count on each: checks 4, 5, 6, 7 and 15.
- **The seventeen are always in the order of the table above**, failing and passing alike.
- A passing check **states its reach** (“117 payslips”, “41 purchases”).
- Checks run **when a file is opened and after every change**, the latter **debounced**: a change schedules a run, and a run in flight is superseded by the next. **There is no manual re-run.** Each pairing buckets one side by amount, so a run stays linear in the size of the file.
- **The sidebar badge counts failing checks**, never records, and is absent when every check passes. Portfolio carries the banner ([§3.1](03-portfolio.md#31-behaviour)).
- **Check 13 fails immediately after an import, by design**: an imported row arrives `na` ([§6.3](06-categories.md#63-category-list)). Check 14 reads only rows already moved to `pending`.
- **Check 14 ages the transaction, not the flag, and there is no “pending since” field.** A row from 2019 marked `pending` this morning is overdue this morning.
- Checks key off category **roles** ([§2](02-domain-model.md)), never off category names.
- **Every check reads the whole file, closed accounts included**, except check 10, which reads open pension fund accounts only.
- **Checks 4 and 5 set aside an expectation the file could not hold yet.** The file reaches as far as its latest transaction, never past today; a payslip or a contribution period whose window closes after that day is not reported, **unless an unmatched transaction of the other side sits inside the window**, which is a mismatch and is named on both sides. The next import moves the file's reach and the expectation falls due again. Both checks state how many they set aside beside their reach: *18 contributions · 3 not yet recorded*.
- **Check 11 states that nothing derivable is left in the account.** An oversold position yields no holding ([§2](02-domain-model.md)), so check 11 passes on it while 8 and 9 name the trade.
- **Check 16 compares the balance as it stands now**, the actual balance carrying no date: any transaction recorded after it was typed fails the check until it is typed again, and one nobody has typed yet is compared as the zero it is ([§4.3](04-accounts.md#43-creating-and-editing)). **The difference it states is the actual balance less the derived one**: a positive one is money the transactions are missing, a negative one money they have too much of. The entry links to the account, nothing in the file saying which record is wrong.
- **Check 17 asks one way only.** A `bank fees` transaction no trade claims is never named: a transfer fee, an account charge or a card fee is one too, and nothing in the file says which it is. **A trade whose `fees` are zero is not a claim**: it expects no transaction and is not counted in the check's reach.

### Deliberately not implemented

- **Duplicate transactions across the dataset** — genuine same-day, same-amount duplicates occur.
- **Sign vs. category type** — a refund legitimately zeroes out a purchase in an expense category.
- **Missing salary month** — gaps between jobs are legitimate.

---

[← §8 Salaries](08-salaries.md) · [§10 Settings →](10-settings.md)
