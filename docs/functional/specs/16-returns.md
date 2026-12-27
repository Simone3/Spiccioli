# §16 — Returns

*[Index](../README.md) · [why it is this way](../why/16-returns.md)*

How well the money has done. No tabs, and nothing on it can be edited. **Portfolio says what the money is, where it sits and how it has grown ([§3](03-portfolio.md)); this screen says how well it was kept**: what each kind of money earned, year by year, and over the life of the file or its last few years. It sits **second in the sidebar, right after Portfolio**.

Every figure on it is [§11.9](11-calculations.md#119-returns-on-the-whole-portfolio)'s, and the kinds, the flows and the sources it names are defined there.

---

## 16.1 Behaviour

- **It reads, top to bottom**: the headline and the line saying what it is measured on, the four kinds of money, two charts of the years side by side — the gain by source and the return — the same years as a table, and the selected year in detail.
- **No failing-check banner**: Portfolio carries it, and the sidebar badge counts the failing checks on every screen.

### The period

- **Three windows: *3 years*, *5 years* and *All***, over the headline and the four kinds of money together. **The window is the pair's**: each of the two cards carries the switch, and moving either moves both. It opens on *All* and is remembered while the file is open ([§12.2](12-storage.md#122-the-menu-bar-and-which-file-is-open)).
- **A window is a measurement of its own and not a cut of the view**: the rate and the gain are both worked out again over it, from what was held on the day it starts to today ([§11.9](11-calculations.md#over-the-last-three-or-five-years)).
- **Nothing below the two cards follows it.** The charts, the years table and the year in detail always hold every year the file has.
- **The three are always offered.** A window reaching back to the file's first day or beyond is the life of the file, and reads in every respect as *All* does, the line under the headline still naming the month the file starts in.
- There is no custom range.

### The headline

- **The headline is the annualised return of the whole portfolio over the window** — the lifetime one on *All* ([§11.9](11-calculations.md#over-the-life-of-the-file)) — **with the gain in euros over the same window beside it** and what both are measured since under them: the month and year the file starts in — *since March 2016* — or the day a shorter window starts on — *since 26/12/2021*.
- **It carries a note on hover saying what the figure is**: *The yearly rate all of your money has earned since your records begin, counting when each euro came in and when it left. Pay, spending and moves between your own accounts are not gains; interest, dividends, price movement and revaluations are, less the fees and the taxes — those already paid and those selling would still carry.* **On a window shorter than the file its first sentence becomes** *The yearly rate all of your money has earned over this period, counting what you already held when it started as money that came in that day, and after that when each euro came in and when it left.*
- **A window whose first day valued a holding without a recent price is marked beside the line saying since when**, on the rule and in the words a year is marked by ([Year by year](#year-by-year)): *Part of this period’s movement may belong to the time before it, some holdings having had no recent price to be valued at*, then one line for each problem that day has. *All* is never marked, starting from nothing.
- **A file younger than a year states its headline unannualised** ([§11.9](11-calculations.md#over-the-life-of-the-file)): the rate is what the money has earned since the records begin, it is labelled *Return* rather than *Annualised return*, the line under it reads *since March 2026 · not annualised*, and the note's first sentence becomes *What all of your money has earned since your records begin, over those months — not a yearly rate, there being less than a year to measure.* The rest of the note is unchanged.
- **Directly under it, one line says what everything on the screen is measured on: *After every tax, including those still to come.*** It carries a note of its own: *Counted: the tax withheld on interest, dividends and sales, the tax charged on purchases, the wealth tax, bank fees and commissions, and the tax and sell fee that selling your holdings would carry, estimated at today's rates. The pension funds' exit tax is taken off what you pay in, being a tax on contributions rather than on what they earn. Every value here is the one net worth on Portfolio uses.*
- **The screen states the basis once rather than on every figure.** It is Portfolio's basis, and not that of Investments, which states the positions before every tax ([§11.9](11-calculations.md#what-it-is-measured-before-and-after)).
- **Positions left out are stated under the basis line**, when there are any, and only then: *2 positions are left out — never priced, or sold beyond what was bought*, linking to [§9](09-checks.md), where checks 3, 8 and 9 name them ([§11.9](11-calculations.md#what-counts-as-a-flow)).

### The four kinds of money

- **One row per kind of money the file holds an account of**, in a fixed order: *Idle cash*, *Deposits*, *Securities*, *Pension* ([§11.9](11-calculations.md#the-four-kinds-of-money)). A kind with no account in the file has no row. The order is never by amount, and is the same on every table.
- **Three columns: *Value today*, *Gain* and *Annualised return*, the last two over the window.**
- **A rate that could not be computed reads *n/m* with a note of its own**: *Not meaningful: these movements cannot be turned into a yearly rate — they all fell on one day, money only went in or only came out, or the rate would be a loss of nearly everything or a gain of more than ten times over in a year.* A rate over less than a year that could not be computed carries the year's note instead, being measured as a year is. The headline's rate carries the same notes. **A kind that held nothing at either end of the window and saw no money move in it shows an em dash**, as it does in a year.
- **A rate measured over less than a year is marked**, in its own cell, kind or total, and pointing at the mark says so: *Less than a year of history: what this money earned over those months, not a yearly rate.* The column header does not change.
- **The table ends on a total row**, whose gain and rate are the headline's. **Its value is Portfolio's net worth headline** ([§3.1](03-portfolio.md#31-behaviour)) less any position left out, and the value column's note says so: *Each kind after the tax and sell fee that selling would carry and after the pension exit tax — the balance on Portfolio, account by account.*
- **Each kind's name carries a note on hover saying what is in it and what its gain is made of.**
  - **Idle cash** — *Current accounts, cash and meal vouchers: money kept to be spent. Its gain is whatever interest it was paid, less its fees and its wealth tax.* It is usually a little below nothing.
  - **Deposits** — *Deposit accounts and term deposits. Its gain is the interest credited, less the wealth tax. A term deposit that pays at maturity shows nothing until it does.*
  - **Securities** — *Every brokerage account and the broker's cash account beside it, so money left uninvested there counts against the rate. Its gain is price movement and dividends, less commissions, the taxes charged on purchases, the wealth tax and the tax on gains — withheld on what was sold, estimated on what is still held. Not the annualised return on Investments, which is the positions alone and before tax.*
  - **Pension** — *Every pension fund, after its exit tax. Its gain is the revaluations recorded on it. The contributions are money paid in, not gain, and the exit tax comes off them as they are paid in, being a tax on what was paid in rather than on what it earned.*

### Gain by source, year by year

- **One bar per calendar year of the file, oldest on the left**, stacked from the five sources of the whole portfolio's gain: **interest**, **dividends**, **revaluations**, **price movement**, and **costs and taxes** — the last being bank fees, wealth tax and tax on gains together ([§11.9](11-calculations.md#where-a-gain-comes-from)). **What was gained stacks above the axis and what was taken stacks below it**, so a year's bar is as tall as everything that happened to the money that year and its gain is the difference between its two ends. **Tax on gains is taken in a year prices rose and given back in one they fell**, the tax the holdings would carry shrinking with them, so in a bad year costs and taxes can stack above the axis.
- **The chart answers where, and the one beside it answers how well.** It draws amounts and no rate.
- **Pointing at a bar names its year, each source's amount and the year's gain**, and the year's row in the table lights up. **Clicking a bar selects that year**, exactly as clicking its row does.
- **It draws every year the file has; there is no window and no switch.**
- **A partial year is a bar like any other**, labelled with the months it covers like its row below.

### Return, year by year

- **Beside the gain by source, one bar per calendar year for the total rate of that year**, the *Total* column of the table below ([§11.9](11-calculations.md#a-year-average-capital-and-the-rate)), above the axis where the money gained and below it where it lost. The two charts have the same years in the same order, and drop under each other where there is no room for two.
- **It is the year's own rate and not an annualised one**, and a partial year is a bar like any other, labelled with the months it covers.
- **A year whose rate could not be computed has no bar**, and pointing at its place reads *n/m*.
- **Pointing at a bar names its year and its rate.** Pointing and clicking do here what they do on the chart beside it, and the year selected is marked on both.

### Year by year

- **One row per calendar year of the file, newest first**, so the year being lived in is the row on top. **Every year between the first and the current one has a row**, a year with nothing in it included.
- **The columns are the year, a rate for each kind the file holds, the total rate, and the total gain in euros** ([§11.9](11-calculations.md#a-year-average-capital-and-the-rate)). **The year's figures are not annualised**: a full year's rate is its rate, and **the first year and the current one are labelled with the months they cover** — *2026 · Jan – Dec 21* — and state what they earned over those months ([§11.9](11-calculations.md#a-year-average-capital-and-the-rate)).
- **A kind that held nothing in a year and saw no money move shows an em dash**, as the report does for a cell with nothing behind it ([§6.1](06-categories.md#61-report)). **A rate that could not be computed reads *n/m***, by the general rule of [§11](11-calculations.md#11--calculations), **with a note on hover saying why**: *Not meaningful: too little money was here for a rate to say anything — none, less than none, or under a tenth of what it held at the start or the end, as when an account is emptied early or filled late. The gain is still counted.* The rule is [§11.9](11-calculations.md#a-year-average-capital-and-the-rate)'s. **The year in detail still states that kind's gain and its contribution**, only the rate being withheld.
- **A kind that held nothing when the year began has its rate measured from the day its first money arrived** ([§11.9](11-calculations.md#a-year-average-capital-and-the-rate)), and the rate is marked, here and in the year in detail: *Measured from 01/10/2026, when the first of this money arrived: before that there was nothing here to earn anything. The average capital, the share and the contribution are over the whole period, like every other kind’s.* A kind whose money arrived on the period's first day carries no mark.
- **A year whose start or end value carried a holding without a recent price is marked** — at cost, or at a price older than the *stale price after* threshold of [§10](10-settings.md) — and **pointing at the mark says what is wrong with that year and which securities are behind it**. The note opens with what it means, *Part of this year’s movement may belong to the years around it, some holdings having had no recent price to be valued at*, and then has **one line for each problem the year has and none for a problem it has not**:
  - **At cost** — *At the start (31/12/2024), valued at cost, having no price yet: SWDA, VWCE.*
  - **At an old price** — *At the end (31/12/2025), valued at a price more than 30 days old: EIMI (from 15/03/2025).* The number is the threshold in force, and the day beside each security is the one its price is for.
  - **Each line names the end of the year it is about and the day that end is valued on**: the start is the day before the year's first, the end is its last day, and today for the current year. A missing price at the turn of a year is therefore named by both of the years it touches. **Every security is named, by ticker and in ticker order, once however many accounts hold it.**
- **Clicking a row, or a bar of the chart, selects the year shown in detail below.** **The screen opens on the current year**, the row on top, and **the selected year is found as it was left for as long as the file is open** ([§12.2](12-storage.md#122-the-menu-bar-and-which-file-is-open)).

### The year in detail

- **One table for the selected year, with a column for each kind the file holds and a total column**, reading down in three blocks:
  - **The money.** *Value at the start*, *money in and out* — the year's flows, net — and *value at the end*; then *average capital* and *share of the money*. **The first three reconcile with the gain below**: start, plus what came in, plus the gain, is the end, by construction ([§11.9](11-calculations.md#what-counts-as-a-flow)).
  - **Where the gain came from.** The seven sources of [§11.9](11-calculations.md#where-a-gain-comes-from) — interest, dividends, revaluations, price movement, bank fees, wealth tax, tax on gains — and their sum, **gain**.
  - **How well.** The year's **rate**, and its **contribution** to the total in percentage points. **The contributions add up to the total rate exactly** ([§11.9](11-calculations.md#a-year-average-capital-and-the-rate)). A kind's rate is its gain over the average capital stated above it, except where the rate is marked as measured from later than the rest of the year.
- **A source a kind cannot have, and a source with nothing in it that year, show an em dash** rather than `€ 0,00`.
- **The total column's share is 100% and its contribution is its own rate**.
- **No figure on the screen is a link.** The report of [§6.1](06-categories.md#61-report) is where a category's year opens onto the transactions behind it.

### Everything it counts

- **Every figure counts closed accounts, and every figure is nominal** ([§15](15-out-of-scope.md)); none is compared with an index, an inflation rate or a benchmark.

---

[← §15 Out of scope](15-out-of-scope.md) · [§17 Update →](17-update.md)
