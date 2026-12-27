# §7 — Investments

*[Index](../README.md) · [why it is this way](../why/07-investments.md)*

Five tabs: Holdings, Securities, Purchases, Sales, Dividends. Holdings is entirely derived from the last three; Securities is what all four point at.

---

## 7.1 Holdings

- One row per (security, brokerage account) holding a position ([§2](02-domain-model.md)). **Every figure is derived, and nothing on this tab writes to the file.**
- **Ordered by the security's `ticker`**, then by account name, case- and accent-insensitively. Every column can be sorted by ([§5.2](05-transactions.md#52-ordering-and-paging)): *Security* sorts by ticker, and *Gain* by the amount. The totals row stays last whatever the sort.
- **Columns**: security, type, account, value, gain with its percentage, and annualised return ([§11.8](11-calculations.md#118-annualised-return)).
- **Selecting a row opens the detail panel.** Its upper half is what has happened: quantity held; quantity purchased with its number of lots; quantity sold; weighted average cost; invested total; the purchase fees and taxes inside that total; latest price and the date it is as of; dividends received, net of tax ([§7.8](#78-dividends)); annualised return. Its lower half, *If sold today*, is the hypothetical liquidation ([§11.3](11-calculations.md#113-hypothetical-liquidation)): gross proceeds, the sell fee with the institution whose default it is, taxable gain, tax with its rate and security, net proceeds, and net gain with its percentage.
- **A price older than `priceStalenessDays` is highlighted in the panel, in its date** ([§10](10-settings.md)). **A security with no price at all** reads *none* for its latest price and an em dash for its date; its row is carried at cost, so its value reads what it cost and its gain `€ 0,00` ([§11.3](11-calculations.md#113-hypothetical-liquidation)). Nothing on the row says so: check 3 and the Portfolio banner do ([§9](09-checks.md)).
- **Value and gain are gross**: before the hypothetical capital-gains tax and sell fee of [§11.3](11-calculations.md#113-hypothetical-liquidation). The net counterpart is the Portfolio headline ([§3.1](03-portfolio.md#31-behaviour)).
- **Gain is price only: dividends are not in it.** They count in the annualised return ([§11.8](11-calculations.md#118-annualised-return)) and are stated in the panel.
- **The fees and taxes already paid to buy are inside the cost**, so the gain is measured net of them ([§11.1](11-calculations.md#111-weighted-average-cost)). A broker commonly quotes the gain on the purchase price alone; the panel states the fees and taxes so the two can be reconciled.
- **Annualised return is the yearly rate the money in a position actually earned**, dividends included and gross of tax ([§11.8](11-calculations.md#118-annualised-return)). It is in the table and in the panel's upper half, where a one-line explanation sits beside it.
- **Under a year from the first purchase it is not annualised** ([§11.8](11-calculations.md#under-a-year-of-history)): it states what the money has earned in that time. In the table the figure is marked, a holding or the total alike, and pointing at the mark says so: *Less than a year since the first purchase: what this money has earned in that time, not a yearly rate.* The column header does not change. In the panel the figure is labelled *Return, not annualised*, and the explanation says the same.
- **The caveat of [§11.3](11-calculations.md#113-hypothetical-liquidation) is shown in the panel, next to the number it qualifies**: average cost is an approximation and a broker may match lots differently; the tax is worked out for this position alone, so a loss on another holding does not reduce it; the sell fee is charged once per holding. The last two both push the figure down.
- **The last row totals the table, each total under its own column.** Value and gain are summed, a holding with no price contributing its cost and `€ 0,00`, and the percentage is Σ gain ÷ (Σ value − Σ gain), *undefined* where that is zero ([§11](11-calculations.md)).
- **Its annualised return cell is the portfolio-wide one**, over every trade in the file, positions sold in full included ([§11.8](11-calculations.md#118-annualised-return)). A (security, account) that is oversold, or whose security has no price at all, is left out of it whole, and the note under the table says how many are, linking to checks 3, 8 and 9.
- **The note under the table** says that every figure is computed from the purchases, sales, dividends and securities and none is stored; that value and gain are before the tax and fee a sale would cost, while the fees and taxes already paid to buy are inside the cost; that gain is price only, the dividends being in the annualised return; and the exclusion count, where there is one.

## 7.2 Purchases

- Where purchase trades are created, corrected and deleted, all on the form of [§7.5](#75-recording-a-trade-and-where-securities-come-from). Nothing is edited on the row. A trade never moves between Purchases and Sales.
- **Account** is the brokerage account the security sits in, written *Institution · Account* ([§4](04-accounts.md)). The cash moved through a different account, and pairing the two is [§11.6](11-calculations.md#116-derived-matching).
- **Taxes** is the tax charged on the purchase itself, entered from the trade confirmation and zero on most purchases ([§2](02-domain-model.md)).
- **Total cost** is `qty × price + taxes + fees`: what the position cost, and what the cost basis is built on ([§11.1](11-calculations.md#111-weighted-average-cost)). **It is not the figure check 6 pairs**, which is `qty × price + taxes`, the commission being a `bank fees` transaction of its own ([§11.6](11-calculations.md#116-derived-matching)).
- **Matched** shows the date of the transaction the application paired the trade with ([§11.6](11-calculations.md#116-derived-matching)). A dash is what check 6 reports. **It is the transaction that settled the trade and never the commission's**, which check 17 answers for.
- Recording a trade **does not** create a transaction.
- **Trades may also arrive from a broker's export**, through *Import from broker…* in this tab's heading ([§7.7](#77-importing-from-a-broker)).
- **Ordering is the transactions list's** ([§5.2](05-transactions.md#52-ordering-and-paging)): newest first on `date`, `insertionSeq`, `id`, sortable by any column, each tab keeping its own sort, and read ascending by everything else. No paging.
- Filters: security, brokerage account and period ([§5.3](05-transactions.md#53-filters)).
- **The footer sums the filtered rows**: quantity is not totalled, and fees, taxes and total cost are, with the count beside them.

## 7.3 Sales

- The same table as Purchases, with three differences. *Taxes* is the capital-gains tax the broker actually withheld. *Net proceeds* replaces *Total cost*: `qty × price − taxes − fees`. **It is not the figure check 7 pairs**, which is before the commission ([§11.6](11-calculations.md#116-derived-matching)). *Realised gain* is derived per [§11.2](11-calculations.md#112-realised-gain-on-a-sale), net of everything the broker took.
- **Taxes is zero, not blank, when nothing was withheld** — a sale at a loss, or one whose gain the broker offset against a carried-forward loss.
- **Realised gain reads *n/m* on a sale out of a position with no average cost**, one whose running quantity ever went below zero ([§11.1](11-calculations.md#111-weighted-average-cost), [§11](11-calculations.md)). Checks 8 and 9 name the trade that caused it.
- The footer sums fees, taxes, net proceeds and realised gain. The realised-gain total covers the sales that have one and says how many it left out.
- Everything else is exactly as [§7.2](#72-purchases).

## 7.4 Securities

- **This is the only tab that writes a price**: the history, the form that records and corrects one, the delete, and *Update prices*. A price belongs to the security and not to a holding, so one record moves every row of that security.
- **A security is created in three places, with the same fields**: *Add security* here, inline on the purchase form ([§7.5](#75-recording-a-trade-and-where-securities-come-from)), and from a row of the trade import ([§7.7](#77-importing-from-a-broker)). It is corrected only here.
- **A security that comes back with no quote is most often a `ticker` or an `exchange` that names no listing**, and is put right here. Correcting either leaves the trades and the price history as they are.
- **Ordered by `ticker`**, like Holdings, and sortable by every column ([§5.2](05-transactions.md#52-ordering-and-paging)). Securities no longer held are not sorted apart.
- **Held** is the quantity across every brokerage account, closed ones included, and an em dash when nothing is held. **A security oversold in any account reads an em dash in a cell tinted light red**: no quantity can be stated ([§2](02-domain-model.md)), not even a partial one. Checks 8 and 9 name the trade.
- **Trades** is a count. A security can be deleted only when it has no trade and no dividend; its price history goes with it, and the confirmation says how many records that is ([§13](13-validation.md)).
- **Last priced** is the day the newest price is as of, or an em dash. **It is marked exactly where check 3 would name the security** ([§9](09-checks.md)): held, and either never priced or priced longer ago than `priceStalenessDays`. Nothing is marked on a security that is not held, or that is oversold in some account.
- **Every price record can be corrected or deleted.** *Add* and *Edit* open the same form: a value and an as-of date, defaulting to today on a new record. Saving another date **moves** the record, replacing whatever occupied the day it lands on. The form says what the chosen day already holds, and saving is not confirmed; deleting is ([§13](13-validation.md)).
- **A `···` menu at the head of the history clears it at once.** *Delete all prices* takes every record of that security; *Delete fetched prices* takes only what a pass wrote, and is offered only where the history holds both kinds. Both are confirmed, stating the count, the security and, where there are any, that hand-typed records are among them. The menu is absent on an empty history.
- The button reads *Add* and is named *Add price*. The line under the table states the whole history's count of records and the days it runs between.
- ***Update prices* opens the modal of [§7.6](#76-prices)** and sends nothing by itself.
- **The history carries the date, the value and the source** — *manual* or *fetched* ([§2](02-domain-model.md)) — and is the only screen that shows the source. Any edit a user makes sets it to *manual*.
- **Newest first, not sortable, twenty records to a page**, on the pager of [§5.2](05-transactions.md#52-ordering-and-paging). It opens on the first page, for each security selected, and **a record just written is followed to the page it landed on**.
- Changing a security's **tax rate** changes the [§11.3](11-calculations.md#113-hypothetical-liquidation) estimate for it, and therefore net worth and every year of Returns ([§11.9](11-calculations.md#known-weaknesses)). It changes nothing that was ever recorded.

## 7.5 Recording a trade, and where securities come from

- **Total cost** is computed and shown live, never entered.
- **Account** lists brokerage accounts only and starts empty.
- **A security can be created inline, here.** Typing an ISIN or ticker searches existing securities; if none matches, the form expands with the fields needed to create one, and it is saved together with the trade.
- **The exchange to enter is the one the order was filled on**, read off the trade confirmation: it is the listing whose price belongs to this position ([§2](02-domain-model.md)).
- **Tax rate** is pre-filled from `defaultTaxRate` and only needs touching for a government-bond ETF, whose rate is a blend below the ordinary one ([§2](02-domain-model.md)). The hint under the field, wherever the security form appears: *Pre-filled from your default. A Bond ETF holding government paper is the one that is not the default, carrying a blend below the ordinary rate. Check it: it is the tax taken off this holding in net worth and in every year on Returns, so a wrong rate misstates them all.*
- **The same form corrects a trade**, opened by *Edit* in its row menu, except that the security is then picked from the ones already recorded and cannot be created.
- **Both forms carry a Taxes field** below Fees, each with a hint saying which tax it is ([§2](02-domain-model.md)): what was charged on a purchase, what was withheld on a sale. **The sale form shows net proceeds** — `qty × price − taxes − fees` — live in place of total cost. Taxes defaults to zero and is never pre-filled from the hypothetical rate of [§11.3](11-calculations.md#113-hypothetical-liquidation).

## 7.6 Prices

- **A price has an as-of date, and every day is kept.** Recording a price for a day that already has one replaces that day and leaves the rest of the history alone. Two quotes that differ enough to matter are two listings, and belong to two securities.
- **A security with no price at all is valued at what its position cost** wherever a current figure is shown and on the chart of [§11.5](11-calculations.md#115-net-worth-over-time), and fails check 3 while it is held. The annualised return leaves it out instead ([§11.8](11-calculations.md#118-annualised-return)).
- **The application contacts the network only from the modal *Update prices* opens** — never automatically, on load or in the background, and there is no setting. The Prices step of an update opens the same modal ([§17.2](17-update.md#the-other-five)). It is fully usable without it.
- **The modal has two pages**: the one that chooses, and the one that fills itself in as the answers arrive and becomes the review. **Nothing is written until the second page is confirmed.**

### The first page — what to ask for

- **Every security in the file is listed, held or fully sold**, ordered by ticker like every other list of securities ([§7.4](#74-securities)). Each row states **what the file already holds** — the security's most recent price and the day it is for, or that it has never been priced — and **what the pass would ask for it**: the first day of its span, and how many days that is.
- **The securities holding an open position are ticked, and the fully sold ones are listed unticked.** A security oversold in some account counts as held, here and under *Held* below.
- **Five selectors set the ticks in one click** — *All*, *None*, *Held*, *Never priced* and *Stale* — where **stale means exactly what check 3 means** ([§9](09-checks.md)): a price older than `priceStalenessDays` ([§10](10-settings.md)).
- **How far back is one question with three answers, and the answer covers every ticked security:**
  - **the latest quote the provider has**, whatever day it belongs to;
  - **every day since the file last knew a price** — each security asked from **the day after its most recent Price record**, or from **its first purchase** where it holds no price at all;
  - **every day of the security's whole history** — each security asked from **its first purchase**, whatever prices it already holds.
- **There is no asking for a particular day, today included.**
- **A span ends at today where the position is open, and at the day of the last sale where it is closed.**
- **A span never begins after it ends.** A security already priced past the end of its span is asked for that one day.
- **A security with no purchase at all is asked for the latest quote whichever answer was given**.
- **Every ticked security is asked on the same terms, and nothing about the modal is remembered between two presses.**
- **The press that starts the pass says what it is about to ask for**, in securities and in days, and it is the only control on the page that reaches the network.

### The second page — while it runs

- **The review table is drawn when the pass starts and fills in row by row**, in the order the securities are asked in.
- **A pass says how far it has got while it runs.** How many securities of how many have been asked about, and which one is being asked for now.
- **Cancel is the one control that lives while the pass runs.** It asks first, then closes the modal and discards everything that came back. There is no pause and no way to keep a partial pass.

### The second page — the review

- **What comes back is put to the user before any of it is written**, and the page accounts for **every security in the file**:
  - **every security that got a quote**, with **the newest value**, **the date that quote belongs to** — the day the quote is *for*, not the day the button was pressed — and **what writing it would do to the file**: how many days came back, **how many of them are days the file holds no price for**, **how many would land on a day holding a different value**, and **how many are days that already hold exactly this figure**;
  - **the securities the provider had no quote for**, named;
  - **the securities that could not be fetched at all**, named, each with its reason;
  - **the securities that were not asked about**, named — the rows left unticked on the first page;
  - **the provider's own reference date**, where it gives one.
- **A day that came back holding what the file already holds for that day is not written at all**, and its record is not touched — **a value typed by hand and confirmed by the provider stays `manual`** ([§2](02-domain-model.md)). It is counted as unchanged, so **the same pass run twice writes nothing the second time**.
- **A row states its replacements and can show them.** Expanding a row lists **the days that would land on a different value**, each with the day, the value stored against it with its source, and the value that would replace it.
- **The page totals the pass in one line**: how many prices confirming writes and over how many securities, how many of them replace a different value and how many of those were typed by hand, how many days came back unchanged, and how many were dropped.
- **Every row that has something to write is ticked when the pass ends, and any of them can be unticked.** A row with nothing to write, one that failed, one the provider had no quote for and one that was not asked about **cannot be ticked at all**.
- **Confirm and every ticked row is written**, each as a `fetched` Price record dated the day its quote is for, replacing whatever that day already held ([§2](02-domain-model.md)), **a hand-typed value included**.
- **Cancel and nothing at all is written.**
- **Going back to the first page keeps the choice and the selection and discards what came back.**
- **Asking again covers only the securities whose answer could come back different, and it says how many those are.** A request that did not complete is one of them. **A refusal is not** — a quote stated in USD is stated in USD every time, and so are a quote with no currency, one of zero or less, and one dated in the future — and neither is a listing the provider does not carry. **The offer is absent where nothing qualifies.** It is an ordinary pass with the same span, and its answers land in the same table.
- **A pass with nothing to write still shows its review**, with nothing that can be ticked and the write disabled.

### What is refused, and what leaves the machine

- **What the provider states once is refused for the whole security**: a series, or a single quote, in any currency but EUR, or with no currency stated. The security appears among the ones that could not be fetched, with that as its reason.
- **What a day states is refused for that day**: a figure that is absent, zero or less, or dated in the future ([§13](13-validation.md)). Within a series the day is dropped and the row says how many were; where it was the security's one quote, the security could not be fetched, with that as its reason. A series every day of which was dropped is a security the provider had no quote for.
- **A non-EUR instrument is therefore one with no quote available**, priced by hand or not at all, and nothing else about it changes ([§15](15-out-of-scope.md)).
- **A security with no quote, or whose fetch failed, is left exactly as it is**: its last price stands and still ages towards check 3, which measures staleness from the quotes' own dates and not from the press.
- **What leaves the machine is one security's `ticker` and `exchange`, in whatever form the provider takes them, and the first day of the span where a span is asked for.** The ISIN never leaves, and neither does any amount, quantity, balance, cost or account.
- **The first page of the modal states this before anything is sent**, in a sentence naming the provider and in the column giving, security by security, the first day each request will carry.
- **There is one provider, Yahoo Finance, built in and named on the page that asks.** Whatever replaces it must be free, take a listing and a span, and answer with one dated quote per day and the currency they are stated in; changing it is a new version. No credential is ever compiled into the repository.

## 7.7 Importing from a broker

- **A broker's export is read into trades and dividends through *Import from broker…***, in the heading and the empty state of Purchases, of Sales and of Dividends, and in the screen's own empty state. **It does the same thing everywhere**: one file writes all three kinds together, the kind of every row coming from the file.
- **It opens a recap and never writes of its own accord**: a list and not a form, every row stating the record it would write, the ticked rows written by one press.

### Choosing what to read

- **The account and the template are chosen first, and the file second.** The account lists **brokerage accounts only**, starts empty — or on the account whose step of an update opened the import ([§17.2](17-update.md#a-brokerage-account)) — and covers the whole file. The template is chosen from the same narrowing list as the bulk import ([§5.7](05-transactions.md#57-bulk-import)). The file chooser opens once both are chosen, and takes one file.
- **The templates shipped are *Directa Excel* and *Trade Republic CSV***, reading the same files the bulk import reads for their cash movements. There is no generic mapper and no editor ([§15](15-out-of-scope.md)).
- **A template says what it reads, and the application reads exactly that**: which sheet or which delimiter, how the rows are found under whatever the export prints above them, which column carries the date, which says whether a row is a purchase or a sale, which carry the ISIN and the ticker, the quantity and the unit price, and — where the export prints them — the fees, the taxes withheld, the instrument's name and the currency. It also says what the export's dates and separators mean. Nothing is detected from the data.
- **An export may print a trade across more than one row, and a template says so.** Where the commission and the withholding are rows of their own — sharing the order's reference with the execution they belong to — the template lists the values of the direction column that mean each, matched whole like the purchase and sale ones, and **those rows are joined to the first trade of the export carrying the same reference**: two rows of one kind on one order are summed, and an order executed in two rows stays two trades with its commission on the first. They are never rows of the recap themselves.
- **An export may print what the execution moved instead of a unit price**, and a template says that too. The figure is the gross execution — before the commission and the withholding, which are stated apart — and **the unit price is it divided by the quantity**: the one division of the import, rounded half away from zero to the four places a price is stored with ([§11](11-calculations.md)). **A fee and a tax may be printed as the money that left the account**, negative the way a statement writes a debit, and a template says which way its export writes them; one pointing the other way is a marked row, never read as its magnitude.
- **The date read is the day the trade was made**, never the day it settled, the matching window running forwards from the trade ([§11.6](11-calculations.md#116-derived-matching)).
- **A file the template cannot read at all is refused whole** — the wrong sheet, a heading that is not there, no rows under it — with a message naming what was expected, and nothing opens ([§5.7](05-transactions.md#57-bulk-import)).

### Which rows are trades

- **A row the template's direction column does not name as a purchase, a sale or a dividend is not read, and is only counted.** The template lists the values that mean a purchase, the ones that mean a sale and the ones that mean a dividend, matched whole — trimmed and case-folded — and **every other row is left out**. **A template that lists no dividend values leaves its dividends out with the rest**, which is where *Directa Excel* stands: no export seen so far shows what Directa calls one. The recap says how many rows it left out and never lists them. **A commission or a withholding row whose order has no trade in the export is left out and counted with them**.
- **Every row the column does name is a row of the recap**, readable or not.

### What a row needs

- **A date, a quantity, a unit price and either an ISIN or a ticker**, besides the direction that made it a row. A row missing one of them, or carrying one that cannot be read, is **marked with the reason and cannot be ticked**, and never takes the rows around it down with it ([§5.7](05-transactions.md#57-bulk-import)): a date that is not a real day under the template's order, a date in the future, a quantity that is not more than zero or carries more than six decimals, a unit price that is not more than zero or carries more than four, and no ISIN and no ticker at all. **Nothing is rounded**: a figure the file has no room for is refused, **places past the scale being read wherever they are zeros**. Where the export prints a total instead of a unit price, a total that cannot be read, or that does not leave the account on a purchase and reach it on a sale, is marked the same way. These are the trade rules of [§13](13-validation.md).
- **A currency, where the template reads one, is EUR or the row is marked.** A template that reads none is one written for an export in EUR alone.
- **Where a unit price divided out of a total does not give the total back, the row says so, stating both figures, and stays writable.** The few cents it can be off by are what checks 6 and 7 would then report ([§11.6](11-calculations.md#116-derived-matching)).
- **Fees and taxes may be missing, and are then zero, and the recap says so.** An empty cell, a column the export does not have, or an order with no commission or withholding row joined to it, is written as `€ 0,00`, and **the row says in its last column which of its figures they were**. One that should have been something else is corrected on the row's own *Edit* once it is written. **A cell that holds something and cannot be read is not missing**: it is a marked row, and so is a fee or a tax below zero. Taxes are read on a purchase as on a sale.
- **Notes are empty** on every imported trade.

### What a dividend row needs

- **A date, a gross amount and either an ISIN or a ticker**, besides the direction. The quantity and the unit price are not read: a dividend has neither ([§2](02-domain-model.md)). **The template says whether its amount column is the gross or what was credited**, the way it says which way its fees and taxes are written; where it is what was credited, the gross is that plus the taxes. A gross that cannot be read, or that is not more than zero, marks the row, as does a date that is not a real day or is in the future.
- **The taxes are read as a trade's are**, from their column or from a row joined by reference, written the way the template says, and **zero where missing**, the row saying so in its last column. **Taxes greater than the gross mark the row** ([§13](13-validation.md)). **Fees are not read**: a dividend has none ([§2](02-domain-model.md)).
- **The currency rule is a trade's**: EUR, or the row is marked.
- ***Trade Republic CSV*** names a dividend `DIVIDEND`; its `amount` is the gross, in euros, and its `tax` is what was withheld, written as money out.

### Which security a row is

- **A row is matched to a security the way the purchase form matches one**: by its ISIN where it carries one, and by its ticker where it does not, with the comparison every name in the application is compared with ([§7.5](#75-recording-a-trade-and-where-securities-come-from)).
- **A ticker that names more than one security is marked**, the row needing an ISIN to say which of them it is. **An ISIN names one at most**, being unique ([§13](13-validation.md)).
- **A row whose ISIN matches a security under another ticker is written against that security, and says so** beside it.
- **A row whose security is not in the file offers to create it, and offers nothing else.** Its status carries *Create security…*, which opens **the ordinary security form** ([§7.4](#74-securities)) filled in with what the row carried — the ISIN, the ticker and the name where the template reads them — and the tax rate at `defaultTaxRate`, exactly as the purchase form's expanded fields open ([§7.5](#75-recording-a-trade-and-where-securities-come-from)). There is no picking an existing security instead, and until one is created the row cannot be ticked.
- **A security created here is not written yet.** It belongs to the recap until *Import* is pressed, and **every row naming the same ISIN or the same ticker is matched against it at once**, and arrives ticked. Its ISIN is unique against the file and against every security created in the same recap.
- **It is written with the trades, in the same step, and only if a ticked row points at it**. *Cancel* writes neither.

### Duplicates

- **A row matching a trade the file already holds is flagged and arrives unticked**, matched on the account, the security, the kind, the date, the quantity and the unit price — **a dividend row on the account, the security, the date and the gross**. The row can be ticked again.
- **Rows of one file are never compared with each other.**

### The recap

- **Every row states the record it would write**: the date, whether it is a purchase, a sale or a dividend, the security, the quantity, the unit price, the fees, the taxes, and the total cost, net proceeds or net dividend ([§7.2](#72-purchases), [§7.3](#73-sales), [§7.8](#78-dividends)) — a dividend's quantity, unit price and fees cells being empty — and, last, what the row would do. **Rows are in the order the file has them**; a row that cannot be written shows what the file said where it could not read it.
- **Every writable row arrives ticked, save for the duplicates**, and *All that can be written* and *None* set the ticks at once. *Import* writes the ticked rows in one go and is disabled while nothing is ticked; *Cancel* writes nothing at all.
- **A file with nothing that can be ticked still opens its recap** — every row saying why, and the count of the rows left out — with *Import* dead and *Cancel* the way out ([§14](14-empty-and-error-states.md)).

### After import

- **Trades are written in date order, and in the order the file has them within a day**, taking consecutive `insertionSeq` values ([§2](02-domain-model.md)); **dividends the same way, on their own count**.
- **The screen lands on the tab the import was opened from**, which is Purchases when a step of an update opened it ([§17.2](17-update.md#a-brokerage-account)), filtered to the account imported into and to the days of the records written, and to nothing else — the tab's filters are replaced rather than added to ([§12.2](12-storage.md#122-the-menu-bar-and-which-file-is-open)).
- **Checks 6, 7, 15 and 17 name the new records until the cash side is imported** ([§9](09-checks.md)).
- **The file is read and not kept.** Its path is written to the log and its contents never are ([§12](12-storage.md)), and a record that arrived this way is indistinguishable from one typed on the form. Nothing about the import is remembered but the folder its file chooser opens in, on the rule of [§5.7](05-transactions.md#57-bulk-import); each of the three imports keeps a folder of its own.

## 7.8 Dividends

- **Where the dividends a security paid are recorded, corrected and deleted**, one per payment ([§2](02-domain-model.md)).
- **Dividends count in the annualised return** ([§11.8](11-calculations.md#118-annualised-return)) and are stated in the holding's panel. **They are in no other investment figure**: not the gain, not the cost basis, not the hypothetical liquidation of [§11.3](11-calculations.md#113-hypothetical-liquidation).
- **Columns**: date, security, account, gross, taxes, net and *Matched*. **Net** is `gross − taxes` and **is the figure check 15 pairs against the transaction** ([§11.6](11-calculations.md#116-derived-matching)); **Matched** shows the date of the transaction paired with it, or a dash.
- **Ordering, filters and the footer are the Sales tab's** ([§7.3](#73-sales)), the footer summing gross, taxes and net.
- **The form**: security, account, date, gross, taxes and notes, with **net shown live** as the figures are typed. **The security is picked from the ones already recorded** and cannot be created here; one nothing was bought of before the dividend is what check 9 reports ([§9](09-checks.md)). The account lists brokerage accounts only and starts empty. **Taxes default to zero** and are entered from the broker's statement, never computed from a rate.
- **A row is corrected on the same form**, and deleted from the row menu with a confirmation ([§13](13-validation.md)).
- **Dividends may also arrive from a broker's export** ([§7.7](#77-importing-from-a-broker)).
- **The date is the day the dividend was paid** and credited, never the ex-date. Check 15 pairs from it, and the annualised return counts the flow on it.

---

[← §6 Categories](06-categories.md) · [§8 Salaries →](08-salaries.md)
