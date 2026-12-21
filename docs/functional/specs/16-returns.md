# §16 — Returns

*[Index](../README.md) · [why it is this way](../why/16-returns.md)*

How well the money has done. No tabs, and nothing on it can be edited. **Portfolio says what the money is, where it sits and how it has grown ([§3](03-portfolio.md)); this screen says how well it was kept** — what each kind of money earned, year by year and over the life of the file, against what it would have earned doing nothing. It sits **second in the sidebar, right after Portfolio**, and is numbered last only because section numbers never change ([README](../README.md)).

Every figure on it is [§11.9](11-calculations.md#119-returns-on-the-whole-portfolio)'s, and the kinds, the flows and the sources it names are defined there.

---

## 16.1 Behaviour

- **It reads, top to bottom**: the failing-check banner, the headline and the line saying what it is measured on, the four kinds of money, the gain by source year by year as a chart, the same years as a table, and the year selected in that table in detail.
- **Failing-check banner**, exactly as on Portfolio ([§3.1](03-portfolio.md#31-behaviour)): shown whenever any check fails, above everything else, with the count of failing checks and linking to [§9](09-checks.md). Absent when all pass.

### The headline

- **The headline is the lifetime annualised return of the whole portfolio** ([§11.9](11-calculations.md#over-the-life-of-the-file)), **with the lifetime gain in euros beside it** and the month and year the file starts in under both — *since March 2016*. The rate is what the screen exists to state; the amount is what the rate was earned on, and neither reads properly without the other.
- **It carries a note on hover saying what the figure is**, because an annualised return is the one kind of figure in the application whose name does not say what it is ([§11.8](11-calculations.md#118-annualised-return)): *The yearly rate all of your money earned since the file began, counting when each euro came in and when it left. Pay, spending and moves between your own accounts are not gains; interest, dividends, price movement and revaluations are, less the fees and the taxes already paid.*
- **A file younger than a year states its headline unannualised** ([§11.9](11-calculations.md#over-the-life-of-the-file)): the rate is what the money earned since the file began, the line under it reads *since March 2026 · not annualised*, and the note's first sentence becomes *What all of your money earned since the file began, over those months — not a yearly rate, there being less than a year to measure.* The rest of the note is unchanged. On the day the file is a year old the headline becomes annualised, and the line and the note go back to the ones above.
- **Directly under it, one line says what everything on the screen is measured on: *After the taxes already paid, before the taxes still to come.*** It carries a note of its own: *Counted: the tax withheld on interest, dividends and sales, the wealth tax, bank fees and commissions. Not taken off: € 8.412,30 — the tax that selling your holdings today would carry, their sell fees, and the pension funds' exit tax. Net worth on Portfolio takes them off; these figures do not.* The amount is `grossNetWorth − netWorth` ([§11.4](11-calculations.md#114-balances-and-net-worth)), today's, and it is stated whatever it is, `€ 0,00` included.
- **That line is the only statement of the basis, and the screen states it once rather than on every figure**, every figure on the screen being on the same one. **What it names is what separates this screen from the two others that state the same money**: Investments states the positions before every tax ([§7.1](07-investments.md#71-holdings)), Portfolio states everything after every tax including the ones not yet due ([§3.1](03-portfolio.md#31-behaviour)), and this screen sits between them ([§11.9](11-calculations.md#what-it-is-measured-before-and-after)).
- **Positions left out are stated under the basis line**, when there are any, and only then: *2 positions are left out — never priced, or sold beyond what was bought*, linking to [§9](09-checks.md), where checks 3, 8 and 9 name them ([§11.9](11-calculations.md#what-counts-as-a-flow)). **It is stated once for the whole screen**, every Securities figure and every total on it carrying the same omission.

### The four kinds of money

- **One row per kind of money the file holds an account of**, in a fixed order: *Idle cash*, *Deposits*, *Securities*, *Pension* ([§11.9](11-calculations.md#the-four-kinds-of-money)). A kind with no account in the file has no row — a file with no pension fund shows three. **The order is never by amount**: it runs from the money that does nothing to the money locked away longest, and it is the same order on every table and in every column on the screen.
- **Three columns: value today, lifetime gain, lifetime annualised return.** The value is the kinds' gross value today ([§11.9](11-calculations.md#what-a-kind-is-worth)); the gain and the rate are [§11.9](11-calculations.md#over-the-life-of-the-file)'s over the whole file.
- **A rate measured over less than a year is marked**, in its own cell, kind or total: a kind whose history in the file is shorter than a year states what it earned over its months and not a yearly rate ([§11.9](11-calculations.md#over-the-life-of-the-file)), and pointing at the mark says so: *Less than a year of history: what this money earned over those months, not a yearly rate.* **The column header stays *lifetime annualised return***, every rate in it becoming annualised once its money has a year behind it, and the mark is what tells the exceptions apart in the meantime.
- **The table ends on a total row**, whose gain and rate are the headline's. **Its value is Portfolio's gross total** ([§3.1](03-portfolio.md#31-behaviour)) less any position left out, and the value column's note says so: *Each kind before the tax that selling would carry and before the pension exit tax — the gross balance on Portfolio, account by account.*
- **Each kind's name carries a note on hover saying what is in it and what its gain is made of.** The note's own words are in italics; what follows in roman is this document's:
  - **Idle cash** — *Current accounts, cash and meal vouchers: money kept to be spent. Its gain is whatever interest it was paid, less its fees and its wealth tax.* **It is usually a little below nothing**, and that is the figure the row exists to show: the cost of money that is kept rather than put to work, which a nominal ledger can state no other way ([§15](15-out-of-scope.md)).
  - **Deposits** — *Deposit accounts and term deposits. Its gain is the interest credited, less the wealth tax. A term deposit that pays at maturity shows nothing until it does.*
  - **Securities** — *Every brokerage account and the broker's cash account beside it, so money left uninvested there counts against the rate. Its gain is price movement and dividends, less commissions, the tax withheld and the wealth tax. Not the annualised return on Investments, which is the positions alone and before tax.* **It is the one note that names another screen's figure**, the two being the likeliest pair on the application to be compared and found to differ ([§11.9](11-calculations.md#over-the-life-of-the-file)).
  - **Pension** — *Every pension fund, before its exit tax. Its gain is the revaluations recorded on it; the contributions are money paid in, not gain.*

### Gain by source, year by year

- **One bar per calendar year of the file, oldest on the left**, stacked from the five sources of the whole portfolio's gain: **interest**, **dividends**, **revaluations**, **price movement**, and **costs and taxes** — the last being bank fees, wealth tax and tax on sales together ([§11.9](11-calculations.md#where-a-gain-comes-from)). **What was gained stacks above the axis and what was taken stacks below it**, so a year's bar is as tall as everything that happened to the money that year and its gain is the difference between its two ends.
- **The chart answers where, and the table below answers how well.** It draws amounts and no rate: a rate would need a second axis, and the table under it states every year's rate in a column.
- **Pointing at a bar names its year, each source's amount and the year's gain**, and the year's row in the table lights up. **Clicking a bar selects that year**, exactly as clicking its row does.
- **It draws every year the file has; there is no window and no switch.** A decade is ten bars, which is a chart that fits, and a window over bars would cut the years without opening up the axis the way it does on the net worth line ([§3.1](03-portfolio.md#31-behaviour)), the bars being measured from zero either way.
- **A partial year is a bar like any other**, labelled with the months it covers like its row below; it is shorter because less happened in it, and the chart does not pretend otherwise.

### Year by year

- **One row per calendar year of the file, newest first**, so the year being lived in is the row on top. **Every year between the first and the current one has a row**, a year with nothing in it included.
- **The columns are the year, a rate for each kind the file holds, the total rate, and the total gain in euros** ([§11.9](11-calculations.md#a-year-average-capital-and-the-rate)). **The year's figures are not annualised**: a full year's rate is its rate, and **the first year and the current one are labelled with the months they cover** — *2026 · Jan – Dec 21* — and state what they earned over those months ([§11.9](11-calculations.md#a-year-average-capital-and-the-rate)).
- **A kind that held nothing in a year and saw no money move shows an em dash**, as the report does for a cell with nothing behind it ([§6.1](06-categories.md#61-report)). **A rate that could not be computed reads *undefined***, by the general rule of [§11](11-calculations.md#11--calculations) — a kind whose average capital that year was zero or below while money moved through it, **or under a tenth of what it held at the start or the end of the year**: money that left in the first weeks before its last interest or tax was booked, or arrived in the last ones ([§11.9](11-calculations.md#a-year-average-capital-and-the-rate)). **The year in detail still states that kind's gain and its contribution**, only the rate being withheld.
- **A year whose start or end value carried a holding without a recent price is marked** — at cost, or at a price older than the *stale price after* threshold of [§10](10-settings.md) — and pointing at the mark says so: *At least one holding is valued at the start or the end of this year without a recent price: at what it cost, having none yet, or at one more than 30 days older than that day. Part of this year's movement may belong to the years around it.* The number is the threshold in force. The cost half is the counterpart of the dashed month on Portfolio's chart ([§3.1](03-portfolio.md#31-behaviour)); the stale half is this screen's alone, a rate being the figure an old price moves furthest from the truth ([§11.9](11-calculations.md#a-year-average-capital-and-the-rate)).
- **Clicking a row selects its year**, which is the year shown in detail below. **The screen opens on the most recent complete year**, or on the current one when the file has no complete year yet, and **the selected year is found as it was left for as long as the file is open** ([§12.2](12-storage.md#122-the-menu-bar-and-which-file-is-open)).

### The year in detail

- **One table for the selected year, with a column for each kind the file holds and a total column**, reading down in three blocks:
  - **The money.** *Value at the start*, *money in and out* — the year's flows, net — and *value at the end*; then *average capital* and *share of the money*. **The first three reconcile with the gain below**: start, plus what came in, plus the gain, is the end, by construction ([§11.9](11-calculations.md#what-counts-as-a-flow)).
  - **Where the gain came from.** The seven sources of [§11.9](11-calculations.md#where-a-gain-comes-from) — interest, dividends, revaluations, price movement, bank fees, wealth tax, tax on sales — and their sum, **gain**. **This is the one place the costs are split into their three**, the chart carrying them as one.
  - **How well.** The year's **rate**, and its **contribution** to the total in percentage points. **The contributions add up to the total rate exactly**, which is the reading the block exists for: how much of the year's return each kind of money provided, given how much of the money it held ([§11.9](11-calculations.md#a-year-average-capital-and-the-rate)).
- **A source a kind cannot have, and a source with nothing in it that year, show an em dash** rather than `€ 0,00` — price movement, dividends and tax on sales outside Securities among them — for the same reason the report's empty cells do ([§6.1](06-categories.md#61-report)).
- **The total column's share is 100% and its contribution is its own rate**, which is what saying the contributions add up means on the screen.
- **No figure on the screen is a link.** The report of [§6.1](06-categories.md#61-report) is where a category's year opens onto the transactions behind it, and *Interest* there is the same transactions as the interest here, by role ([§6.3](06-categories.md#63-category-list)).

### Everything it counts

- **Every figure on this screen counts closed accounts**, exactly as Portfolio's do ([§11.4](11-calculations.md#114-balances-and-net-worth)).
- **Every figure is nominal** ([§15](15-out-of-scope.md)), and none is compared with an index, an inflation rate or a benchmark. **The comparison the screen offers is between the kinds of money themselves**: Securities against Idle cash, in the same years, weighted by how much of the money each held.

---

[← §15 Out of scope](15-out-of-scope.md)
