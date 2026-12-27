# §11 — Calculations

*[Index](../README.md) · [why it is this way](../why/11-calculations.md)*

Every formula in one place. **All amounts are EUR and printed with `€` before them** ([§1](01-premise-and-constraints.md)). Rounding is at display, never in intermediate steps. **Every monetary figure carries exactly two decimals** — totals, aggregates and hourly rates included: `€ 21.900,00`, never `€ 21.900`. Quantities carry up to six decimals, unit prices up to four, percentages one ([§2](02-domain-model.md)). Only the axis labels of a chart are written short, `100k`.

**A percentage is stored as a fraction and displayed as a percentage.** `taxRate`, `defaultTaxRate`, `exitTaxRate`, `gainPct` and `netGainPct` all hold a number where 26% is `0,26`; the × 100 happens once, at display, and every formula here applies a rate by multiplying.

**There are exactly three exceptions to the no-intermediate-rounding rule, and all three round to the cent:**

1. The amount comparisons of [§11.6](#116-derived-matching) are made on totals rounded to 2 decimals.
2. The hypothetical capital-gains tax on a holding, [§11.3](#113-hypothetical-liquidation), is rounded before it is subtracted.
3. The hypothetical exit tax on a pension fund, [§11.3](#113-hypothetical-liquidation), is rounded before it is subtracted.

Nothing else rounds until it is displayed.

**“Today” is the computer's own clock** — its current local date, read at the moment a figure is computed and never cached. **There is no timer and no midnight refresh**: a session left open goes on showing yesterday's ages until something changes.

**A formula that cannot be evaluated is *undefined*, not zero and not blank**: a division by zero, or an input that does not exist, such as the realised gain on a sale with no average cost ([§11.2](#112-realised-gain-on-a-sale)). **This document says *undefined* for the state, and every screen shows it as *n/m***, *not meaningful*, never as the word.

**A total made of figures that may be undefined sums the ones that exist and says how many it left out.** A row that is absent rather than undefined carries no count: an oversold position derives no holding, and checks 8 and 9 are the whole of its report ([§9](09-checks.md)).

**Every formula here assumes a file whose checks pass.** Where one does not, the figures downstream of it are suspended ([§9](09-checks.md)).

---

## 11.1 Weighted average cost

- Per (security, account), walking trades from `quantity = 0`, `costBasis = 0` and an `avgCost` that is undefined until the first purchase gives it one.
- **The walk order is `date ASC, purchases before sales, insertionSeq ASC, id ASC`**, a total order.
- **Purchases come first on a date they share with a sale**, so a same-day round trip never dips below zero. A position sold and bought back within one day therefore measures its realised gain against an average the later purchase is already inside; nothing marks the row.
- **Purchase:** `quantity += q`, `costBasis += q × price + taxes + fees`, `avgCost = costBasis ÷ quantity`.
- **Sale:** `quantity −= q`, `costBasis −= q × avgCost`. **`avgCost` is unchanged by a sale.**
- Fees and the tax charged on a purchase increase the cost basis; fees reduce the proceeds of a sale. **Taxes withheld on a sale never touch the cost basis.**
- **A sale that takes quantity to exactly 0 sets `costBasis` to 0 and clears `avgCost`.**
- `purchaseCharges = Σ (fees + taxes) of the position's purchases` — a sum over the position's history, not a component of `invested`: a sale carries off its amortised share with the rest of the basis, so the two agree only where nothing has been sold. Shown in the detail panel of [§7.1](07-investments.md#71-holdings) and nowhere else.
- **A sale that takes quantity below 0 ends the walk.** No holding is derived for that (security, account) and no average cost, invested total, gain or valuation is computed from it, **whatever the walk ends at** ([§2](02-domain-model.md)). Checks 8 and 9 name the trade ([§9](09-checks.md)).

## 11.2 Realised gain on a sale

- `netProceeds = q × price − taxes − fees` — the trade's `total`, and not the figure check 7 compares ([§11.6](#116-derived-matching)).
- `realisedGain = netProceeds − (q × avgCost at the time of the sale)`.
- **It is *undefined* when there is no `avgCost` to subtract**: every sale of a (security, account) whose quantity ever went below zero, the one that broke it and any after it. The totals that sum it — the Sales footer and the Portfolio *gains and costs* card — leave those out and say how many.

## 11.3 Hypothetical liquidation

**Two kinds of position are valued as if they had been realised**, and they are the only two: a holding in a `Brokerage` account, and a `Pension fund` account ([§2](02-domain-model.md)). The other six cash types are money already. Both halves apply **only to what is still held**; a sale that has happened carries the tax actually withheld.

### A holding

- `grossProceeds = quantity × price`, where `price` is the value of the security's latest Price record, **or `avgCost` when it has none** — the position carried at what it cost.
- **A holding with no price at all is carried at its cost.** Its gain is 0, its taxable gain is 0, its tax is 0 and **no sell fee is charged**, so `netProceeds` is exactly what the position cost. Check 3 names the security. **Cost is a fallback, not a valuation**, and the annualised return refuses it ([§11.8](#118-annualised-return)).
- `fee = institution.defaultSellFee` of the holding's account, zero included. **Charged once per holding**, whatever the position is worth.
- `taxableGain = grossProceeds − fee − (quantity × avgCost)`
- `tax = taxableGain > 0 ? round(taxableGain × security.taxRate) : 0` — **never negative**; a loss produces no rebate.
- `netProceeds = grossProceeds − fee − tax`
- `netGain = netProceeds − (quantity × avgCost)`
- `netGainPct = netGain ÷ (quantity × avgCost)`, *undefined* on a position that cost nothing.
- The fee comes out before the tax, and the tax is rounded to the cent before it is subtracted.
- **`netProceeds` can be negative, and that is correct**: a position worth less than the fee to sell it.
- The portfolio-level `netGain` is the sum across all holdings: the *unrealised net investment gain* line of [§3.1](03-portfolio.md#31-behaviour).

### A pension fund

- The account's transactions divide in two ([§2](02-domain-model.md)): `contributions` is its opening balance plus every transaction outside a `value adjustment` category, `revaluation` is the sum of the ones inside it, and `grossBalance = contributions + revaluation`.
- `taxableBase = max(0, min(contributions, grossBalance))`
- `exitTax = round(taxableBase × account.exitTaxRate)`
- `accountBalance = grossBalance − exitTax` — the figure every total in the application uses for the account ([§11.4](#114-balances-and-net-worth)).
- **The base is what was paid in, not what the fund is worth.** A fund's own returns are taxed inside the fund, year by year, so the revaluations are already net of that.
- **The two clamps keep the base a real amount**: `min` for a fund that has lost value, `max` for one paid out further than it was paid into. They also make `accountBalance` zero exactly when the gross balance is zero, so check 11 reads a closed fund like any other account.
- There is no fee, and `exitTax` is rounded to the cent before it is subtracted.
- **The rate is a single stored number and has no history.** The Italian rate falls from 15% towards 9% as years of participation accumulate; the field is corrected by hand when it moves.
- The portfolio-level figure is the sum across all pension fund accounts: the *pension funds, net* line of [§3.1](03-portfolio.md#31-behaviour).

### Both halves

- **Only the Italian regime is implemented** ([§15](15-out-of-scope.md)). Each rate is a field on the record it belongs to, and the base it applies to is computed separately. Anything another regime needs beyond a rate per record is a change to this section, and none is designed for.

> Both figures are estimates, and **the application must say so wherever either appears, on the line the estimate is in and not on a total that contains it** ([§3.1](03-portfolio.md#31-behaviour), [§7.1](07-investments.md#71-holdings)).

### What this estimate does not model

**Six simplifications are known and deliberate in v1** ([§15](15-out-of-scope.md)), five about a holding and one about a pension fund. What removing each would take is in [*Why it is this way*](../why/11-calculations.md).

- **A loss on one holding does not reduce the tax on another**, and losses carried forward from earlier years are not modelled. *Understates net worth.* It is exact for the two ETF types, whose gains cannot be reduced by a loss at all, and conservative for `Stock` and `ETC`.
- **Commissions are deducted from the taxable gain on every type**, and on the two ETF types they may not be deductible. The error is the tax rate applied to the fees: cents. *To be confirmed against a real trade confirmation before anyone acts on it.*
- **The tax charged on a purchase is deducted from the taxable gain too**, and may not be deductible either. The error is the tax rate applied to that tax, to be confirmed the same way.
- **The sell fee is charged once per holding, and a real one is charged per order**, usually with a minimum and often a percentage with a cap. *Understates net worth*, most on many small positions at one broker, where it can push a whole type negative in the breakdown.
- **A holding never priced is carried at its cost**, which may be nothing like what it is worth. *The one simplification that can overstate net worth.* Check 3, the Portfolio banner, the dashed chart and the *none* in the holding's panel all say so while it lasts, and one recorded price removes it.
- **A pension fund's `openingBalance` is counted as contributions in full**, though part of it is usually revaluation. *Understates net worth*, by the rate times what the fund had earned before its history in this file begins; a fund recorded from its first credit has no error.

## 11.4 Balances and net worth

- Cash account other than a pension fund: `accountBalance = openingBalance + Σ transaction amounts`
- Pension fund account: `accountBalance = openingBalance + Σ transaction amounts − exitTax` ([§11.3](#113-hypothetical-liquidation))
- Brokerage account: `accountBalance = Σ netProceeds of its holdings` ([§11.3](#113-hypothetical-liquidation))
- `netWorth = Σ accountBalance` over **every account**, closed ones included.
- **Net worth divides into four, and the four add back to it exactly** ([§3.1](03-portfolio.md#31-behaviour)):
  - `cash = Σ accountBalance of every cash account that is not a pension fund`.
  - `securitiesAtCost = Σ holding invested`.
  - `unrealisedNetGain = Σ (holding netProceeds − invested)`.
  - `pensionNet = Σ accountBalance of every pension fund account`.
- **The four cover every account exactly once**, a brokerage account being split between the second and the third.
- **An oversold position contributes nothing to any of them**, no holding being derived for it ([§11.1](#111-weighted-average-cost)), and no figure here says so: checks 8 and 9 do.
- **A pension fund is not decomposed into cost and gain**, the exit tax being levied on the contributions and not on the revaluation.
- **Closed accounts are included in every total, here and everywhere in the application.** Check 11 reports one that is not empty.

### The gross balance of an account

**Every account also has a gross balance**, read only by the breakdown by account of [§3.1](03-portfolio.md#31-behaviour).

- Cash account other than a pension fund: `accountGrossBalance = accountBalance`.
- Pension fund account: `accountGrossBalance = grossBalance` of [§11.3](#113-hypothetical-liquidation).
- Brokerage account: `accountGrossBalance = Σ grossProceeds of its holdings` ([§11.3](#113-hypothetical-liquidation)), a holding with no price being at its cost in both figures.
- `grossNetWorth = Σ accountGrossBalance` over **every account**.
- `grossNetWorth − netWorth = Σ sellFee + Σ tax + Σ exitTax` over the holdings and the pension funds, **by construction**.

## 11.5 Net worth over time

- Monthly points at each month end, from **the month the file starts in** up to the last month end before today — **plus one final point at today itself**, which is the only point not on a month end. **On a day that is itself a month end there is one point, not two.**
- **The file starts at the earliest of any account's `openingDate`, any transaction's date and any trade's date** — not at the earliest transaction.
- At date `d`, over every account whose `openingDate ≤ d` — **closed ones included, on the same rule as [§11.4](#114-balances-and-net-worth)**: `Σ (openingBalance + Σ transactions ≤ d)` plus, per holding in those accounts, that holding's **net proceeds at `d`** — `quantity(d) × price`, less the institution's sell fee and the tax on the gain over `avgCost(d)`, by the arithmetic of [§11.3](#113-hypothetical-liquidation) — where price is the **most recent Price record dated ≤ d**. An account contributes nothing before it existed.
- **A pension fund account is netted at `d` too**, on the same arithmetic: `contributions(d)` and `revaluation(d)` are taken over its transactions dated ≤ `d`, and the exit tax of [§11.3](#113-hypothetical-liquidation) comes off the balance at that date.
- **The line is net worth, the same quantity as the headline above it**, computed at each date instead of only at today's. The final point *is* the headline, to the cent: transactions, trades, dividends and prices are all barred from the future ([§13](13-validation.md)), and both sides carry an unpriced holding at cost.
- **The three rates and the fee applied at every point are today's** — a security's `taxRate`, a pension fund's `exitTaxRate` and an institution's `defaultSellFee` — the only ones the file records. A past point is what that portfolio would have been worth *on today's terms*.
- **A position that has ever gone oversold contributes nothing at any point on the line**, early ones included ([§11.1](#111-weighted-average-cost)).
- **A holding with no Price record dated ≤ `d` contributes its cost** — `quantity(d) × avgCost(d)`, with no sell fee and no tax — whether its security is priced later or never.
- **The dash is per point**: a month is dashed when *any* holding open in it fell back to cost, today's point included, and solid when every one of them had a price. There is one dashed state and not two.

## 11.6 Derived matching

Records that ought to correspond are paired heuristically, with **no linking effort from the user**. Matching is recomputed, never stored.

**No matcher here compares absolute values.** Every pairing states whether the two signed figures are **equal** or **exactly opposite**:

| Pairing | Relation | Notes |
| --- | --- | --- |
| Internal transfer legs, check 1 | `a.amount = − b.amount` | One account sends what the other receives. |
| Purchase transaction ↔ purchase trade, check 6 | `transaction.amount = − (qty × price + taxes)` | The commission is not in it. |
| Sale transaction ↔ sale trade, check 7 | `transaction.amount = qty × price − taxes` | The commission is not in it. |
| Commission transaction ↔ trade of either kind, check 17 | `transaction.amount = − fees` | A trade with no fees takes no part. |
| Dividend transaction ↔ dividend, check 15 | `transaction.amount = amount − taxes` | The dividend's net. |
| Payslip ↔ salary transaction, check 4 | `transaction.amount = payslip.netPayment` | Zero and negative included. |
| Pension figures of a period ↔ pension credit, check 5 | `transaction.amount = the sum of that heading over the period` | The period is one month by default ([§10](10-settings.md)). |

**Every matcher is one-to-one and states its order.** The side being matched *from* is walked in the ascending ordering of its own records — `date ASC, insertionSeq ASC, id ASC` for transactions, trades and dividends; year, then month, then label with the unlabelled first, for payslips — and each record claims the **nearest-dated** free counterpart that satisfies the conditions, ties broken by that counterpart's `insertionSeq` and then its `id`.

**A claim that finds every eligible counterpart already taken displaces one**, when the record holding it can itself pair with something else, found by the same rule; one displacement can run down a chain. The search is depth-first over the orders above. **What comes out is the greatest number of pairs the conditions admit**, and one specific pairing on every machine. The case it exists for is four legs of one amount on one day, two transfers through the same account.

**A pairing is a function of the file and of the preferences alone; nothing here reads the clock.** The matching reports what is left over, and checks 4 and 5 decide which of it is due ([§9](09-checks.md)).

- **Internal transfer legs:** exactly opposite amounts — `a.amount = − b.amount` — different accounts, both in a category with role `internal transfer`, and the receiving leg dated **within `transferMatchWindowDays` after the sending one, or within `transferMatchBackwardDays` before it**. The **negative** legs are walked, each claiming a positive one. A leg of `0,00` pairs with another leg of `0,00`.
- **Every window opens on the leading record's date, and all but the transfer's reach forwards only**: a trade is executed before it settles, a month's pay earned before it is paid. `transferMatchWindowDays` and `tradeMatchWindowDays` count the days a window stays open after it, zero meaning the same day only.
- **The transfer window also reaches backwards, by `transferMatchBackwardDays`**, because two banks may date one movement differently and put the credit before the debit; 0 restores the forward-only rule ([§10](10-settings.md)). What it costs is that within those days a mistyped date can be paired instead of reported.
- **Nearest is measured in days either way**; at an equal distance the later-dated counterpart is tried first, before the `insertionSeq` and `id` tie-breaks.
- **Two transfers of the same amount in the same window can have their links crossed.** Every leg still pairs and check 1 still passes; only the account named in *Matched* may be the other one's.
- **The two legs carry the same amount, and a transfer fee is never netted into either of them.** A fee is always **its own transaction**, in a category with role `bank fees`, and it lands on **whichever account actually paid it**.
  - **The sending bank debits the fee separately.** It takes € 500,00 and then € 1,00. Two rows on the sending account.
  - **The fee is taken out of the money in transit**, so € 500,00 leaves and € 496,50 arrives. The receiving leg is still recorded at **€ 500,00**, and the € 3,50 is a separate negative row **on the receiving account**. This means splitting one statement line into two rows by hand after the import, and check 1 is what says it has not been done yet.
- **Trades against transactions:** a transaction whose category role is `securities purchase` / `securities sale` pairs with a trade of the matching kind when the amount stands in the relation above to the trade's **settlement figure**, **the transaction is dated on or after the trade**, within `tradeMatchWindowDays` of it, and **the transaction's account and the trade's brokerage account belong to the same institution**. Trades are walked, each claiming a transaction. Unmatched records on either side are listed by checks 6 and 7.
- **A `Cash` account has no institution and therefore never pairs with a trade or a dividend.**
- **A purchase is funded from the broker's own cash account, and that is a rule about how to record.** Money wired straight from another bank into a trade has no leg at the trade's institution, and check 6 fails for as long as it stays that way: record an **internal transfer** into the broker's cash account, then the purchase out of that account. The pairing keys off the institution and not the account type, so a broker whose current account and cash leg are one account pairs as well.
- **The settlement figure is the trade without its commission** — `qty × price + taxes` on a purchase, `qty × price − taxes` on a sale — and not the trade's `total` of [§2](02-domain-model.md). The comparison is exact, on the cent-rounded figure.
- **A commission is always its own transaction, in a category with role `bank fees`**, exactly as a transfer fee is. A tax stays inside the figure on either side, the broker taking it in the same movement. The trade's `fees` still go into the cost basis or come off the proceeds ([§11.1](#111-weighted-average-cost), [§11.2](#112-realised-gain-on-a-sale)).
- **Commissions against transactions:** a trade whose `fees` are not zero pairs with a transaction in a role `bank fees` category whose amount is exactly opposite to them, on the trade pairing's own terms: dated on or after the trade, within `tradeMatchWindowDays` of it, the two accounts at the same institution. **Purchases and sales are walked together**, both looking among the same transactions. Check 17 lists the trades left over and never the transactions ([§9](09-checks.md)).
- **A broker that charges one commission for several trades means splitting that row into one per trade**, by hand, after the import.
- **A broker that debits a trade and its commission as one line means splitting that line into two rows**, by hand, after the import — unless its template writes the two rows itself, as *Trade Republic CSV* does ([§5.7](05-transactions.md#from-a-file)).
- **Dividends against transactions:** the trade pairing with a dividend in the trade's place. A transaction whose category role is `dividends` pairs with a Dividend record when its amount equals the dividend's net, it is dated on or after the dividend, within `tradeMatchWindowDays`, and the two accounts belong to the same institution. Dividends are walked. Unmatched records on either side are listed by check 15. A dividend with no purchase before it still pairs; that is check 9's question.
- **The institution's line must be the net.** An institution that prints the dividend and its withholding as two movements means joining them into one row by hand after the import.
- **Payslips against transactions:** a payslip pairs with a transaction in a role `salary` category whose amount equals its `netPayment` and whose date falls in the payslip's own month or the month after. Payslips are walked. Check 4 reports both sides.
- **A payslip has no date, so “nearest” is measured from the first day of its own month**, and a pension credit's from the first day of its period.
- **The payslips of every contract are walked together**, a transaction naming no employer, with the contract's name breaking any remaining tie; so are the contribution periods. Two employers paying an identical net in one month can have their links crossed, harmlessly.
- **A negative payslip whose debt the employer carried forward has no transaction**, and check 4 reports the payslip.
- **Pension credits against the figures of a contribution period:** the payslips of **one contract** are grouped into **periods of `pensionContributionMonths` months**, anchored to the start of the calendar year, whatever months the contract covers. Each of the three headings of [§2](02-domain-model.md), **summed over every payslip the period holds**, pairs with a transaction in a role `pension contribution` category whose amount equals that sum and whose date falls between the **first day of the period** and the **end of the `pensionContributionDelayMonths`-th month after its last month**. At 3 and 1, January to March pairs from 1 January to 30 April; at the defaults of 1 and 1, the window is the month itself or the one after. The periods are walked in the order of the earliest payslip each holds, and within one period employee, employer, severance. Check 5 reports both sides.
- **The period and the delay should be the shortest that are true of the fund.** Inside a longer period only the total is checked, so two errors that cancel pass; a longer delay overlaps the windows of adjacent periods, so a missing credit may be reported against the later of two equal ones.
- **A sum of 0 is not a claim**: it expects no credit, takes no part in the walk and cannot be reported as unmatched. A `netPayment` of zero, by contrast, pairs with a transaction of `0,00`.

**Check 5 assumes that the fund credits the employee share, the employer share and the TFR as three separate movements.** A fund that pays one amount covering all three leaves check 5 failing on every period, with none of the arithmetic wrong; the shape a fix would take is in [*Why it is this way*](../why/11-calculations.md), and it is out of scope for v1 ([§15](15-out-of-scope.md)).

## 11.7 Salary figures

- `netSalary = netPayment − refunds + carPayment`
- `yearContractGross = contractGross of the year's **last** payslip × contract.monthsPerYear`, in the ordering of [§8.1](08-salaries.md#81-payslips), and **0 for a year with no payslips**.
- `yearAvgGross = Σ gross in year ÷ count of payslips in year`, and the same over `netSalary` for `yearAvgNet`. **Both are 0 for a year with no payslips.** The divisor is the payslips there were, a tredicesima included, not twelve and not `monthsPerYear`.
- Both feed the averages chart of [§8.1](08-salaries.md#81-payslips) and appear nowhere else.
- `grossPerHour = Σ gross in year ÷ (workingDays × contract.hoursPerDay)`, and the same with `Σ netSalary`. Both are *undefined* where the working days are missing.
- **Nothing in the application divides a net figure by a gross one** ([§15](15-out-of-scope.md)).
- All of the above are computed within the selected contract only.

### What `gross` is

**`gross` is the payslip's own *totale lordo* line, copied as printed**, and what an employer's payroll puts in it is a convention the file does not record. Every figure built on it is a sum, a mean or a rate over that one field, so they agree with each other and across years, and are not comparable with anybody else's gross pay. `yearContractGross` is unaffected, being built from `contractGross`.

## 11.8 Annualised return

**How well a position has done rather than by how much**: the positions alone and before every tax, where [§11.9](#119-returns-on-the-whole-portfolio) measures all the money after every tax.

- **It is a money-weighted return**: the constant annual rate which, applied to every euro from the day it went in until it came out or until today, reproduces exactly what is held now.
- **It is not a time-weighted return**, the figure a factsheet quotes, which is out of scope ([§15](15-out-of-scope.md)).
- **It is a total return**: every dividend a position paid is a flow of it, and it is the one investment figure that counts them.
- **It is gross**: no tax on gains or on dividends, hypothetical or recorded. **Commissions are in it**, on both sides, and so is the tax charged on a purchase.

### The flows

Per (security, account), or pooled over any set of them:

- a purchase, on its date: `− (quantity × unitPrice + taxes + fees)`
- a sale, on its date: `+ (quantity × unitPrice − fees)` — **the taxes withheld are added back**
- a dividend, on its date: `+ amount`, the gross. **A dividend check 9 names is not a flow at all** ([§9](09-checks.md)), having no position to be the return of
- today: `+ marketValue` of what is still held, **at the latest price and only where there is one**. A position sold in full contributes no terminal flow.

### The rate

- `r` is the value satisfying `Σ flowᵢ × (1 + r) ^ (− dᵢ ÷ 365) = 0`, where `dᵢ` is the number of days from the earliest flow to flow `i`.
- Days are counted actual, with no leap-year rule.
- **It is found by bisection over `r ∈ [−0,999 , 10]`, halved 100 times, in IEEE-754 binary64 arithmetic throughout**, and the result is the midpoint the bracket has converged to. All three are the specified method, so that every machine produces the same figure.

### Under a year of history

**Where fewer than 365 days separate the earliest flow from today, the figure is not annualised.** It is what the money earned over those days: the rate of [§11.9](#a-year-average-capital-and-the-rate), gain over average capital, over one period.

- **The period runs from the end of the day of the earliest flow to today, and starts from nothing**: `gain = marketValue + Σ flowᵢ`, and `averageCapital = − Σ wᵢ × flowᵢ` with `wᵢ` the days from flow `i` to today over the days from the earliest flow to today. The flows are the ones above, today's value left out of them.
- **It is *undefined* where a year's rate is**: an average capital of zero or less, or of less than a tenth of `marketValue`. A position whose only purchase is dated today has no days to measure and reads *undefined*.
- **It is marked as not being a yearly rate wherever it is shown** ([§7.1](07-investments.md#71-holdings)).
- **The test is made for each figure on its own**: a holding bought last month is not annualised in a table whose total is.

### When it is *undefined*

For a figure with a year of history or more, in every one of these. **The two about the position itself — no Price record, and oversold — hold whatever its age.**

- **Fewer than two flows, or every flow of one sign** — there is nothing for a rate to reconcile.
- **The security has no Price record at all.** The cost fallback of [§11.3](#113-hypothetical-liquidation) is refused here, and only here: it would return a rate of about zero, a performance claim nobody measured. Check 3 says why ([§9](09-checks.md)).
- **Every flow on one day.**
- **No sign change across the bracket** — a return worse than −99,9% or better than +1000% a year.
- **The position is oversold** ([§11.1](#111-weighted-average-cost)).

**Where the flows change sign more than once, more than one rate can satisfy the equation.** The bisection returns one of them, the same on every machine, and the case is not detected.

### The three places it appears

- **Per holding, as a column of the Holdings table** ([§7.1](07-investments.md#71-holdings)).
- **Per holding, in its detail panel**, among the facts about the position's history, with a line saying what the figure is: the yearly rate the money actually earned, counting when each purchase was made and the dividends, before tax.
- **Portfolio-wide, in the totals row of that table**: the flows of **every trade and every dividend in the file**, those of positions since sold in full included, plus the terminal value of every open holding.
  - **Two kinds of (security, account) are left out whole — every flow, dividends included — and the note under the table says how many**: an **oversold** one, and one whose security **has no Price record at all**. Checks 3, 8 and 9 name them ([§9](09-checks.md)).
  - A holding whose price is merely stale is not left out.

## 11.9 Returns on the whole portfolio

**How well all of the money has done, and not only the part of it in securities.** This section divides the portfolio into **four kinds of money**, measures what each kind earned **year by year**, **over the life of the file** and **over its last three or five years**, and states every figure both as an amount and as a rate. It is read by the Returns screen ([§16](16-returns.md)) and by nothing else.

**The whole of it rests on one distinction: a flow against a gain.** Money that arrives from outside a kind of money or leaves it — pay landing on a current account, a card payment, a transfer to the broker — is a **flow**: it changes what the kind holds without saying anything about how well the kind did. Everything else that changes the kind's value is its **gain**: interest, dividends, a revaluation, a price that moved, and the fees and taxes charged for holding it. `gain = value at the end − value at the start − Σ flows`, over any period and for any kind, and **the rest of this section is what counts as a flow and what a kind is worth**.

### The four kinds of money

Every account belongs to exactly one kind, **by its type and by nothing else**:

| Kind | Account types | What its gain is made of |
| --- | --- | --- |
| **Idle cash** | `Current account` · `Cash` · `Voucher` | Whatever interest a current account pays, less its fees and its wealth tax. Usually a little below zero, and **that is the figure this kind exists to show.** |
| **Deposits** | `Deposit account` · `Term deposit` | The interest credited, less the wealth tax on it. |
| **Securities** | `Brokerage` · `Brokerage cash` | Price movement, realised and unrealised, and dividends, less commissions, the taxes charged on purchases, the wealth tax on the securities deposit and the tax on gains — withheld on what was sold and on dividends, estimated on what is still held. |
| **Pension** | `Pension fund` | The fund's own revaluation, recorded as `value adjustment` transactions ([§2](02-domain-model.md)); its exit tax comes off what is paid in, not off what it earns. |

- **A broker is one kind, its cash leg included.** A `Brokerage cash` account is where the commissions are charged, the dividends land and the securities' wealth tax is levied ([§2](02-domain-model.md), [§11.6](#116-derived-matching)), so it is measured with the positions it funds, and money left waiting there is a drag on the Securities rate.
- **The kinds are not Portfolio's decomposition** ([§3.1](03-portfolio.md#31-behaviour)): the two share only the pension fund. Portfolio's *cash* line is spread over three of these kinds.

### What a kind is worth

**`value(k, d)` is the sum, over the kind's accounts whose `openingDate ≤ d`, of each account's balance at the end of day `d`** — [§11.4](#114-balances-and-net-worth)'s balance, the one net worth sums, evaluated at `d` by the arithmetic of [§11.5](#115-net-worth-over-time) exactly:

- a cash account other than a pension fund: `openingBalance + Σ transactions ≤ d`;
- a pension fund: `contributions(d) + revaluation(d) − exitTax(d)` — the exit tax of [§11.3](#113-hypothetical-liquidation) on the fund as it stood at `d`;
- a brokerage account: `Σ netProceeds(d)` over its holdings — `quantity(d) × price`, at the most recent Price record dated ≤ `d`, **less the institution's sell fee and the tax on the gain over `avgCost(d)`**, by the arithmetic of [§11.3](#113-hypothetical-liquidation) — and `quantity(d) × avgCost(d)`, with no fee and no tax, for a holding whose security has prices but none dated ≤ `d` yet, the fallback of [§11.5](#115-net-worth-over-time).

**The rates and the fee are today's at every `d`**, as on the chart of [§11.5](#115-net-worth-over-time). **The four kinds together at any day are the net worth line of [§11.5](#115-net-worth-over-time) at that day**, less any position left out of the measurement below, which contributes nothing to any value; today, they are the Portfolio headline less the same ([§3.1](03-portfolio.md#31-behaviour)).

### What counts as a flow

**Every transaction on a kind's accounts is a flow of that kind, except these:**

- **A transaction in a category whose role is `interest`, `value adjustment`, `bank fees` or `wealth tax` is never a flow**, on whichever account it lands. It is the gain or the cost of keeping the money where it is.
- **On the Securities kind's own accounts, `securities purchase` and `securities sale` are not flows** — the money changes shape inside the kind, from cash to a position and back — **and `dividends` is not one either**, being the position's return.

**Five further rules complete the list:**

- **An opening balance is a flow into its account's kind, on the account's `openingDate`.**
- **A `securities purchase`, `securities sale` or `dividends` transaction on an account of another kind is a flow of that kind and the opposite flow of Securities.** A broker whose cash leg is not a `Brokerage cash` account therefore still has its trades and dividends measured where they belong. **Its commission and its wealth tax are not moved with them**, nothing in a `bank fees` or `wealth tax` row saying which securities it was paid for ([Known weaknesses](#known-weaknesses)).
- **A position left out of the measurement turns its records into flows of Securities.** Two kinds of (security, account) are left out, on exactly [§11.8](#118-annualised-return)'s rule: one whose security has **no Price record at all**, whose value would be a cost nobody measured, and one that is **oversold**, which derives no holding at all ([§11.1](#111-weighted-average-cost)). Each of its purchases is a flow of `− (quantity × unitPrice + taxes)` out of Securities on its date, each sale a flow of `+ (quantity × unitPrice − taxes)` into it and each dividend a flow of `+ (amount − taxes)` into it — **the exact amounts of the account movements they pair with** ([§11.6](#116-derived-matching)), so the cash that paid for the position leaves the measurement with it rather than reading as a loss. **How many positions were left out is stated** wherever a total is shown ([§16](16-returns.md)), and checks 3, 8 and 9 name them ([§9](09-checks.md)).
- **A flow on a pension fund is measured after its exit tax**: `amount × (1 − exitTaxRate)`, at today's rate, on its date, its opening balance included. At a 15% rate, € 1.000 paid in from a current account is € 1.000 leaving Idle cash and € 850 arriving in Pension, the € 150 between them leaving the portfolio as a flow that day. **The fund's gain is then its revaluations exactly, whatever the rate**, for as long as it is worth at least what was paid into it. On a fund worth less, the exit tax falls on what is left ([§11.3](#113-hypothetical-liquidation)), and the part of the fall it no longer takes is the fund's tax on gains ([Where a gain comes from](#where-a-gain-comes-from)).
- **Bonuses and cashback are a flow**, their category carrying no role ([§6.3](06-categories.md#63-category-list)).

**Everything else is a flow, and that is most of the file**: pay, spending, gifts, pension contributions, voucher top-ups, an internal transfer leg. **Flows between two kinds cancel in the total**: an internal transfer's two legs are opposite amounts ([§9](09-checks.md), check 1), and a securities movement on another kind is a flow of that kind and the opposite flow of Securities. **The one exception is a movement into or out of a pension fund**, where the exit tax is what is left over. **The total's flows are therefore exactly what came into the portfolio from outside it and what left it, the exit tax on every contribution included.**

### Where a gain comes from

**A kind's gain over a period divides into seven sources, which add back to it exactly:**

| Source | Amount over the period | Kinds it can occur in |
| --- | --- | --- |
| Interest | Σ transactions in an `interest` category on the kind's accounts | Any |
| Dividends | Σ `amount − taxes` of the Dividend records of the positions measured ([§2](02-domain-model.md)) | Securities |
| Value adjustments | Σ transactions in a `value adjustment` category on the kind's accounts | Any, and almost always Pension |
| Price movement | The gain less the other six | Securities |
| Bank fees | Σ transactions in a `bank fees` category on the kind's accounts — commissions included ([§11.6](#116-derived-matching)) — less, on Securities, `Σ taxes` of the purchases of the positions measured, less the change over the period in the sell fees its holdings carry (`fees(end) − fees(start)`, [§11.3](#113-hypothetical-liquidation)) | Any |
| Wealth tax | Σ transactions in a `wealth tax` category on the kind's accounts | Any |
| Tax on gains | Securities: `− Σ taxes` of the sales of the positions measured, less the change over the period in the tax its holdings carry (`tax(end) − tax(start)`, [§11.3](#113-hypothetical-liquidation)). Pension: `exitTaxRate × Σ` the period's flows before the toll, less the change in the exit tax (`exitTax(end) − exitTax(start)`) — **zero while the fund is worth at least what was paid in** | Securities, Pension |

- **Price movement is a remainder, and only Securities has one.** On the other three kinds the gain *is* the sum of the interest, value adjustment, bank fees and wealth tax transactions on their accounts — and, on Pension, its tax on gains — every other transaction on them being a flow.
- **Price movement is realised and unrealised together, before tax.** The two are never shown apart.
- **The tax charged on a purchase is stated with the bank fees**. It has no transaction of its own, being inside the one that records the purchase ([§11.6](#116-derived-matching)).
- **Dividends are stated net**, as the institution credited them, like interest. Tax on gains is the one tax stated apart.
- **Tax on gains is accrued, not charged in a lump.** Each year carries the change in the tax its holdings would pay if sold at its end. **A sale moves no tax between years**: the year of the sale is charged only the gap between the estimate its value already carried and what the broker withheld. **The sell fees work the same way inside *Bank fees***: estimated while a holding is held, replaced by the commission when it is sold.

### A year: average capital and the rate

**A year's rate is the gain divided by the money that was there to earn it** — the *Modified Dietz* method.

- **The periods are calendar years**: 1 January to 31 December, except the **first**, which starts on the file's first day ([§11.5](#115-net-worth-over-time)), and the **current** one, which ends today. A period runs `N` days, counted actual.
- `startValue = value(k, the day before the period's first day)` and `endValue = value(k, the period's last day)`. **The first period starts from nothing**, every account contributing nothing before its opening date.
- `gain = endValue − startValue − Σ flowᵢ` over the flows dated inside the period.
- `averageCapital = startValue + Σ wᵢ × flowᵢ`, where `wᵢ = (N − dᵢ) ÷ N` and `dᵢ` is the flow's day in the period, the first being day 1. **A flow counts from the end of its day**, like every value in this section: one on the last day weighs nothing, and one on the first day nearly everything.
- `rate = gain ÷ averageCapital`, displayed as a percentage with one decimal ([§11](#11--calculations)). **It is *undefined* where `averageCapital` is zero or negative** — a kind that held no money that year, or less than none — **and where it is less than a tenth of the larger of `startValue` and `endValue`**: a kind emptied in the first weeks of the period or filled in its last ones, whose money was there for too little of it to divide by. **Only the rate is withheld**: the gain, the share and the contribution are still stated, so the contributions still add to the total rate. The rule applies to the total as to each kind, and not where both values are zero.
- **A year's figures add up across the kinds.** The total of a year is the four kinds summed — `Σ gain` and `Σ averageCapital` — and its rate is the one divided by the other. Every kind then has a **share** of the year, `averageCapital(k) ÷ averageCapital(total)`, and a **contribution** in percentage points, `gain(k) ÷ averageCapital(total)`, and **the contributions add up to the total rate exactly**.
- **A partial year is not annualised.** The first year and the current one state what they earned over the months they cover and are labelled with those months ([§16](16-returns.md)).
- **A kind that held nothing when the period began is measured from the day its first money arrived.** Where `startValue` is zero, its rate divides by an average capital of its own, taken over the days from the end of the day of its first flow to the end of the period: `wᵢ` is the days from flow `i` to the last day over the days from that first flow to the last day. The months before it had nothing in them to earn on, and counting them would divide a few months' gain by a fraction of the money that made it. **It changes that kind's rate and nothing else**: the average capital stated, the share and the contribution stay over the days every kind shares, which is what lets them add up, and the tenth above is tested on the rate's own capital. Where the two start on different days the rate is marked, with the day it is measured from ([§16](16-returns.md)).
- **The days every kind shares start by the same rule**: at the end of the day before the period, or, where no kind held anything, at the end of the day the first money of any arrived. The first year of a file is therefore measured from its opening balances, as its lifetime rate is.
- **A year whose start or end value carried a holding without a recent price is marked**: at cost, having no price dated on or before that day, exactly as the chart of [§11.5](#115-net-worth-over-time) dashes a month; **or at a price dated more than `priceStalenessDays` before that day** ([§10](10-settings.md)), the age at which check 3 calls a price stale ([§9](09-checks.md)). Either way part of that year's Securities figure stands on a value older than the day it is stated for, and **the year in which the next price falls takes the whole of the movement in between**. The mark says which year to distrust, and names the securities behind it and the end of the year each is behind ([§16.1](16-returns.md#161-behaviour)); the lifetime figure, which reads only today's value, is unaffected, and a window of the last three or five years is marked by the same rule for the day it starts from ([Over the last three or five years](#over-the-last-three-or-five-years)).

### Over the life of the file

**The lifetime rate is a money-weighted return, by [§11.8](#118-annualised-return)'s method exactly** — the same equation, the same bracket, the same hundred halvings in the same arithmetic — over different flows: every flow of the kind across the whole file, **a flow into the kind entering the equation negative and a flow out of it positive**, as a purchase and a sale do in [§11.8](#118-annualised-return), and the kind's value today as one final positive flow. The total's flows are the four kinds' together, those between kinds cancelling.

- **Under a year of history it is not annualised.** Where fewer than 365 days separate a figure's earliest flow from today, counted as [§11.8](#118-annualised-return) counts them, **its lifetime rate is the rate of [A year](#a-year-average-capital-and-the-rate) over one period running from the end of the day of that flow to today**, starting from nothing: its gain over its average capital, every rule of that section applying, the ones that make it *undefined* included. It is the rule [§11.8](#under-a-year-of-history) applies to a position. **It states what the money earned over those months, not a yearly rate**, and is marked as such wherever it is shown ([§16](16-returns.md)).
- **The test is made for each figure on its own**, the kinds and the total alike.
- **It reads *undefined* in the cases [§11.8](#118-annualised-return) lists that can arise here**: fewer than two flows or every flow of one sign, every flow on one day, and no sign change across the bracket. **Under a year of history it reads *undefined* where a year's rate would instead**, being one.
- **The lifetime gain is `value today − Σ every flow`**, the sum of every year's gain.
- **The lifetime rate is not the average of the yearly ones, and it does not add up across the kinds.**
- **The lifetime Securities rate is not the Holdings totals row** of [§7.1](07-investments.md#71-holdings), which is the positions alone and before every tax; this one includes the cash waiting at the broker and is after every tax.

### Over the last three or five years

**The same measurement as over the life of the file, started later**: what was held on the day the window starts is counted as money paid in that day.

- **The window of `N` years starts at the end of day `s`, the day `N` years before today**, the last day of the month where that month is too short to have it.
- **Its flows are one flow of `value(k, s)` into the kind on day `s`, where that is not zero, and every flow of the kind dated after `s`.** The rate is [the lifetime's](#over-the-life-of-the-file) over those flows and the value today, with every rule of that section: found on its earliest flow, a kind whose money first arrived less than 365 days ago is not annualised, and the *undefined* cases are the same.
- **The gain is `value today − value(k, s) − Σ flows after s`.** It is not a sum of calendar years, `s` being a day inside one.
- **The total's flows are the four kinds' together**, its value at `s` being the sum of theirs.
- **Where the file's first day is `s` or later, the window is the life of the file** and every figure is the lifetime's.
- **It stands on a value in the past, as a year does and the lifetime does not.** A holding with no price dated on or before `s` is carried there at cost, and one whose price is older than `priceStalenessDays` at that price; either marks the window, naming the securities ([§16](16-returns.md)).
- **A kind whose value is zero at both ends and that has no flow in between has no rate and no gain to state**, and is an em dash rather than *undefined*. The rule is the lifetime's too.

### What it is measured before and after

**After every tax and cost, those still to come included** — the basis of net worth and of the Portfolio headline ([§3.1](03-portfolio.md#31-behaviour)). Both halves of [§11.3](#113-hypothetical-liquidation) are in it.

- **Paid:** the tax withheld on interest, on dividends and on sales — the first two inside the cash that landed, the third counted in the tax on gains — the wealth tax, the tax charged on purchases, the bank fees and every commission. All of them are recorded facts.
- **Still to come:** the capital-gains tax and the sell fee that selling each holding would carry, estimated by [§11.3](#113-hypothetical-liquidation) at every day a value is taken, and a pension fund's exit tax, taken off what is paid in ([What counts as a flow](#what-counts-as-a-flow)).
- **A rate corrected today rewrites every year at once.**
- **Every figure is nominal** ([§15](15-out-of-scope.md)): a 2% year of 5% inflation reads 2%.

### Known weaknesses

**Each is recorded with the direction it errs in**, as the estimate of [§11.3](#113-hypothetical-liquidation) records its own.

- **A term deposit that pays at maturity earns nothing for years and then all of it at once.** Its interest is a transaction on the day it lands ([§15](15-out-of-scope.md)), so the years before read 0% and the year of maturity reads the whole term's interest. **The lifetime figure is right; the yearly ones are lumpy.**
- **A year-end value is only as recent as the price behind it.** A holding is valued at its latest price on or before the day, however old, so the movement of every unpriced stretch lands in the year of the next price. **The lifetime figure is right; the yearly ones are moved**, and the mark above names every year it happens in. Fetching the history is what removes it.
- **A pension fund's revaluation arrives when it is recorded**, which is as often as check 10 insists on and no oftener ([§9](09-checks.md)). A revaluation recorded in January for the year before lands in the wrong year, by the same lumpiness.
- **A commission or a wealth tax paid from an account that is not `Brokerage cash` is a cost of the kind it was paid from.** The trade and the dividend move to Securities by their role; the fee beside them has no role that says what it was for. **It errs towards flattering Securities and understating Idle cash**, and it does not arise for a broker recorded as the two accounts [§2](02-domain-model.md) describes.
- **A sale whose tax is settled with the annual return**, under the *regime dichiarativo*, records its tax as an ordinary *Income & other taxes* expense months later ([§15](15-out-of-scope.md)) — a flow, not a cost — so the tax the position carried until it was sold is released as a gain in the year of the sale, and its payment never reads as a cost. **It errs towards flattering Securities**, and it is the regime the application does not model.
- **No relief for a loss.** The tax of [§11.3](#113-hypothetical-liquidation) is never negative, holding by holding, and the estimate on what is still held knows nothing of the credit a realised loss leaves with the broker, which under the *regime amministrato* is set against the gains of the next four years. The tax withheld on a later sale does, so the year of that sale reads the credit as a gain. **It errs towards understating Securities** until then.
- **The tax is only as right as each security's `taxRate`.** A government-bond fund left at the default 26% when its rate is a blend nearer 12,5% ([§2](02-domain-model.md)) is charged too much tax in every year it gains. **It errs towards understating Securities** when a rate is too high.
- **Today's rates are applied to every year.** Capital gains were taxed at 20% until mid-2014 and at 26% since, and a pension fund's exit tax falls as its years of participation accumulate ([§11.3](#113-hypothetical-liquidation)). **Years before a rate rose read slightly low**; the pension's rate is untouched, its toll and its value moving together.
- **Every formula here assumes a file whose checks pass** ([§11](#11--calculations)), and this section is the one most exposed when they do not: **a transfer leg with no counterpart is a flow of one kind with nothing opposite it**, so the total reads it as money arriving from outside or leaving — never as a gain, but wrong all the same — and a purchase transaction with no trade behind it is cash spent on a position no value ever received, which **is** read as a loss. Checks 1, 6, 7 and 15 name both ([§9](09-checks.md)).

---

[← §10 Settings](10-settings.md) · [§12 Storage →](12-storage.md)
