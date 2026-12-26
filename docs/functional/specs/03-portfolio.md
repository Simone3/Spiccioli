# §3 — Portfolio

*[Index](../README.md) · [why it is this way](../why/03-portfolio.md)*

The home screen. No tabs. **It says what the money is, where it sits and how it has grown**; how well it was kept is the Returns screen's question, right after it in the sidebar ([§16](16-returns.md)).

---

## 3.1 Behaviour

- **Failing-check banner.** Shown above everything else whenever any check fails, with the count of failing checks and a link to [§9](09-checks.md). Absent when all pass.
- **Every figure on this screen counts closed accounts** and what is in them ([§11.4](11-calculations.md#114-balances-and-net-worth)).

**The net worth card**

- *Net worth* is the headline, and four figures under it add up to it ([§11.4](11-calculations.md#114-balances-and-net-worth)). The four cover every account exactly once, and this is the only decomposition offered. Each carries a note on hover (in italics below); the headline carries none.
  - **Cash** — Σ balances of every cash account that is not a pension fund. *Every cash account that is not a pension fund, at its opening balance plus every transaction on it.*
  - **Securities at cost** — Σ holdings at their cost basis, purchase fees and taxes included ([§11.1](11-calculations.md#111-weighted-average-cost)). *Every holding still open, valued at what was paid for it with the purchase fees and taxes included.*
  - **Unrealised net investment gain** — what selling every holding today would add to the portfolio or take out of it ([§11.3](11-calculations.md#113-hypothetical-liquidation)). *An estimate. What selling every holding today would add to the portfolio or take out of it, after the capital-gains tax and the sell fee. The tax is worked out one holding at a time, so a loss on one does not reduce the tax on another, and the fee is charged once per holding — both push this figure down. The gross picture is on Investments.*
  - **Pension funds, net** — Σ balances of the pension fund accounts after the exit tax ([§11.3](11-calculations.md#113-hypothetical-liquidation)), contributions and revaluation in one figure. *An estimate. Every pension fund at its balance less the exit tax, which falls on what was paid in rather than on what the fund earned, at a rate typed by hand. Netting a fund for tax does not make it liquid: this is still money that cannot be had before retirement.*
- **Neither of the first two may be labelled a sum of transactions**: cash includes opening balances, and securities at cost values holdings at a cost basis no single row holds.
- **A note says what a reader needs while looking at the figure and then stops.** What is true of a figure but not needed to read it stays in this document.

**The gains and costs card, all time**

- What the portfolio has gained and lost by being kept in banks and funds instead of as cash: **five lifetime figures and their total**, in this order.
  - **Bank fees, excluding trade commissions** — the lifetime sum of the transactions whose category carries the role `bank fees`, whatever account they are on, less the `fees` of every trade in the file: `Σ bank fees transactions + Σ trade fees`, the first being negative. It carries a note on hover: *Transfer fees, account charges and every other bank fee. The commissions on your trades are not here: they are already inside the gain, realised or unrealised, of what was traded.*
  - **Wealth tax**, **interest and dividends** and **value adjustments** — lifetime sums of the transactions whose category carries the roles `wealth tax`, `interest` *or* `dividends`, and `value adjustment` ([§6.3](06-categories.md#63-category-list)), whatever account they are on.
  - **Realised gain on sales** ([§11.2](11-calculations.md#112-realised-gain-on-a-sale)).
- **A commission is counted once, in the gain of what was traded.** It is both a `bank fees` transaction and part of its trade's cost or proceeds ([§11.6](11-calculations.md#116-derived-matching)), so the first line takes the trades' own `fees` back out. It takes out every trade's, whether or not a transaction was found for it: check 17 is what says that one is missing ([§9](09-checks.md)), and until it is recorded the line reads too small a cost by that much. **The commission on a purchase still held is therefore nowhere on this card**: it is in *Unrealised net investment gain*, and reaches *Realised gain on sales* as the position is sold.
- **Interest and dividends sums transactions, never Dividend records** ([§2](02-domain-model.md)): it is the cash actually credited, net of what was withheld.
- **Nothing on this card is an estimate.** The unrealised gain and the pension exit tax are therefore not on it, and neither are bonuses and cashback, which nothing earned by being kept ([§11.9](11-calculations.md#what-counts-as-a-flow)). The total is an amount and not a rate — the rate is the Returns screen's ([§16](16-returns.md)) — and it reconciles to nothing else on the screen.
- **Added to *Unrealised net investment gain*, the total is the *Gain* that Returns states over *All*** ([§16](16-returns.md)), on a file whose checks pass. Two things part them beyond the cents of rounding: a position Returns leaves out ([§11.9](11-calculations.md#119-returns-on-the-whole-portfolio)), and a pension fund worth less than was paid into it, whose exit tax falls with its value. No screen states the sum.
- **A sale with no average cost to be measured against is left out** ([§11.2](11-calculations.md#112-realised-gain-on-a-sale)), and the card says how many were and links to checks 8 and 9 ([§9](09-checks.md)). The total repeats the count.

**Breakdown by type**

- One row per type present, out of the seven cash types and the four security types ([§2](02-domain-model.md)): a cash account contributes under its own type, a pension fund at its net balance; a holding contributes its net value under its *security's* type. A brokerage account never has a row of its own.
- **The pie** carries one slice per type, sized by its share, with the slice count at its centre. **The list beside it** carries the colour, amount and percentage of each, in two columns that each read downwards; it keeps one column where there are few types or no room for two.
- **Both are ordered by share, largest first**, the list following the slices clockwise. Types with no share sort last, by amount descending.
- **Shares are computed against the total of the positive types**, not against net worth. A type totalling zero or less keeps its row and shows its amount and **0,0%**, and is given no slice. If no type is positive the pie is replaced by a line saying the portfolio has no positive value to divide up, and the list still shows every amount.
- **Pointing at a slice or at a row marks the same type in both.** The centre of the ring reads that type's share and name in place of the count, its row lights up, and every other slice dims; the marked slice is left as it is drawn at rest. A row with no slice is never marked. Nothing is readable only this way: every amount and share is in the list.

**Net worth over time**

- **Monthly points from the start of the file to today, plus one at today** ([§11.5](11-calculations.md#115-net-worth-over-time)). It plots the headline quantity, net of the hypothetical tax and fee at every date, so its last point is the headline to the cent.
- **Three windows: *1 year*, *5 years* and *All*** — the last thirteen points, the last sixty-one, or every point. A window only cuts what is drawn: nothing is recomputed or rebased, and today's point is the last under all three. The value axis fits the points drawn.
- **It opens on *5 years*** and is remembered while the file is open ([§12.2](12-storage.md#122-the-menu-bar-and-which-file-is-open)). The three are offered wherever there is a line, a file shorter than the window showing what it has; a file with nothing recorded has no line and no switch ([§14](14-empty-and-error-states.md)). There is no custom range, no brush and no zoom.
- **A month in which at least one holding is valued at cost is drawn dashed** — a month before its security's first price, or any month of a security with no price at all, today's included. Pointing at a month names the state its figure is in: *at least one holding at cost* against *holdings, if any, at their latest known price*. The two causes are not told apart here; check 3 names the security.
- **There is no key under the chart, and one note**, true of every point: the rates and fees applied across the whole line are today's, those being the only ones the file records.

**Breakdown by account**

- Every account in the order of [§4.1](04-accounts.md#41-accounts), closed ones dimmed and last. Read-only: accounts are edited on the Accounts screen, which carries no balance.
- **Five columns: institution, account, type, gross balance, net balance.** The account column names the account alone ([§4](04-accounts.md)), and a `Cash` account shows an em dash for its institution.
- **Net balance** is the figure every other total uses ([§11.4](11-calculations.md#114-balances-and-net-worth)). Its note: *Opening balance plus every transaction on standard accounts. A pension fund is shown after its exit tax. A brokerage account reads as the net value of its holdings, after the capital-gains tax and the sell fee.*
- **Gross balance** is the same figure before [§11.3](11-calculations.md#113-hypothetical-liquidation), and only a brokerage account and a pension fund have one; the other six types show an em dash. Its note: *Gross value before taxes and sell fees. A pension fund at its balance before the exit tax, and a brokerage account at what its holdings are worth at their latest known price. No value for standard accounts, which only have the net balance. They are in the gross total all the same, so the two totals differ by exactly the tax and the fees.*
- **The last row totals both columns.** The net total is the headline. **The gross total counts every account, the dashed ones included**, so the two differ by exactly the hypothetical tax and fees of [§11.3](11-calculations.md#113-hypothetical-liquidation). The gross total appears nowhere else.

---

[← §2 Domain model](02-domain-model.md) · [§4 Accounts →](04-accounts.md)
