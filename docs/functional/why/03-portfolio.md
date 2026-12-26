# §3 — Portfolio — why it is this way

*[Index](../README.md) · [the specification](../specs/03-portfolio.md)*

---

**The net worth card**

- **The four lines separate money held from money put in, and both from the estimates laid on top of them.** Read down, the estimation accumulates: the first two are what the ledger recorded, the third is what the securities estimate, the fourth is what the pension fund estimates. A single line for cash and securities at cost would add a bank balance to a cost basis and answer two questions with one number.
- **It is not a split by kind of asset.** That is the breakdown further down the screen: by type rather than by nature. *Pension funds, net* appears in both because a pension fund is the only account that is a whole asset class on its own.
- **The pension fund has a line of its own** because on the cash side its revaluations would sit inside a figure that claims no estimate, while *unrealised gain* covered the brokerage alone and seemed to cover everything. Its contributions and revaluation stay in one figure because the exit tax falls on the first and not on the second, so no part of it belongs on a line called *gain*. It is also the one asset that is illiquid in a way none of the others is.
- **The headline is a liquidation figure throughout.** Netting the securities and not the pension would make it neither market value nor liquidation value, the exempted asset being precisely the one that cannot be sold.
- **Each line carries its own note, and the headline none.** What has to be said about the securities is not true of the pension, so one note on the headline would be a mixed list to sort. The headline is the sum of the four and holds no estimate that is not on two of them.

**The gains and costs card**

- **It is totalled because the total is the question**: how much better off is this than a decade of cash under a mattress? The five lines are its working, all of them money the banks, the funds and the market added or took while the portfolio sat with them.
- **Value adjustments are on it** because a pension fund's growth is recorded, real, and in most files larger than the other four lines together. It is stated as a lifetime figure nowhere else on the screen.
- **Neither estimate may join it.** The unrealised gain is what the securities *would* make and the exit tax what the fund *would* pay. A figure mixing those with what happened is neither a record nor a forecast, and would move every time a price was entered.
- **The realised-gain total states its omissions, and the card total repeats them**, since a figure built on an incomplete line is incomplete by exactly as much.
- **Interest and dividends share one line** because here they are one question, what the money was paid for being kept. They are two roles for check 15's sake and not for this card's.
- **Bonuses and cashback are not on it** because the Returns screen draws the same line between *earned by being kept* and *money that arrived* ([§16](../specs/16-returns.md)), and two screens drawing it in two places would give two answers to one question.
- **It reads roles and not category names**, although the category list is fixed, because every other part of the application that cares about a kind of money does ([§6.3](../specs/06-categories.md#63-category-list)).
- **The bank fees line leaves the commissions out because they are already in the gains.** It first summed every `bank fees` transaction, and a commission was then taken twice: once there, and once inside the realised gain of the sale, or inside the unrealised one above for as long as the position is held. The total came out too low by the commissions on everything ever sold, and adding the unrealised gain to it missed the gain on Returns by every commission ever paid. **Taking them out of the gains instead** would have made the realised gain here differ from the one on the Sales tab, and still have left the purchases not yet sold counted on both cards. The price is that the line is no longer the *Bank fees* row of the category report, which is why its name says what it leaves out.
- **It takes out what the trades say and not what the matching paired**, because a figure that depended on the pairing would change with `tradeMatchWindowDays`, and a commission booked a day too late would be counted twice again with nothing on the card saying so. The two are the same amount whenever check 17 passes.
- **No euro reaches two of its lines, and one recording habit could make that untrue**: a term deposit's accrued interest entered as a value adjustment and entered again as interest when it is paid, without the adjustment being reversed. No check reports it, and this card is where it would show, as a figure that is too large.

**Closed accounts**

- **They stay in every figure** because a closed account should be an empty one, and check 11 fails by name while it is not ([§9](../specs/09-checks.md)). In a file whose checks pass it adds nothing to net worth, and in one whose checks do not it adds the balance that is still there. The fees it was charged and the interest it was paid were real either way.

**The breakdown by type**

- **A negative or zero type keeps its amount and loses its slice** because a negative arc cannot be drawn. **Shares are computed against the positive types** so that the column still adds up to 100%.
- **The pie and the list share one order** so that finding a slice in the list is following a line rather than searching. The table is sorted by its own amounts because its few rows are a shape rather than a ledger.
- **The list runs in two columns** because eleven types down one would leave the card half empty, and keeps one where there are few because two beside one reads no better than three in a row.
- **Pointing dims the other slices rather than brightening the marked one** because the colours are fixed ([§6.2](../../technical/06-styling.md#62-one-theme-and-it-is-dark)) and none has a brighter version.

**Net worth over time**

- **The chart plots the headline quantity** because a chart sitting under a number and ending somewhere else would spend every reading being explained.
- **The window cuts the view and never the arithmetic.** Rebasing the line at the left edge would make it a chart of *change since*, a second quantity, and break the equality between its last point and the headline.
- **The switch stays on a file shorter than its window** because a control that came and went with the length of the file is harder to find than one that sometimes draws the same line three times.
- **It opens on five years** because *All* presses the years a reader is asking about flat against the top as the file grows, and one year is too short to tell a dip from a turn.
- **The two reasons for a dash are drawn alike** because both are answered by recording a price and named by check 3, and a second dash would need a precedence rule for the month in both states. **There is no key** because the two are one line in two states, which a key would present as two lines.

**The breakdown by account**

- **It borrows [§4.1](../specs/04-accounts.md#41-accounts)'s order** because it is the same list of accounts, and learning where one sits on one screen should be enough.
- **It carries no notes column** because a note is a property of the account and not of its balance, and belongs where it can be edited. Accounts holds every stored field and computes no balance; this table computes the balance and holds only the three fields that name the row.
- **The net balance is explained on its header** because it is computed three ways depending on the row, and a brokerage account's reads as a figure no statement carries. One rule with three branches is one note, not one per row.
- **The gross column is there so that the estimate can be sized.** The haircut of [§11.3](../specs/11-calculations.md#113-hypothetical-liquidation) is the largest unverifiable thing on the screen, and two columns side by side size it per account, where it can be argued with: this fund's exit tax, that broker's fee.
- **Six types show a dash in it** because money already money has no *before*. Repeating the balance would say that something had been considered and come to nothing.
- **The gross total counts the dashed rows all the same** because that is what makes the two totals subtract to something: the whole of the hypothetical tax and fees in the portfolio. A total of the printed rows alone would differ by every euro of cash as well, which has no reading.
- **The gross total is not a line on the net worth card**, where it would be a second headline saying what the portfolio is worth if the tax is ignored.

---

[← §2 Domain model](02-domain-model.md) · [§4 Accounts →](04-accounts.md)
