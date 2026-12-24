# §6 — Categories

*[Index](../README.md) · [why it is this way](../why/06-categories.md)*

Three tabs: Report, Rules, Category list.

---

## 6.1 Report

The categories × years matrix.

- Rows are categories, **in the fixed `order` of [§2](02-domain-model.md)**, never by amount. Columns are calendar years plus a total. The whole table is shown; there is no paging.
- **Four groups, and every category appears in exactly one of them.** *Income*, *Expense* and *Internal* each list the categories of the type they are named after and end in a subtotal; **Net** is the sum of those three subtotals, the emphasised line. *Investments* follows below it, holding the `Investment`, `Divestment` and `Revaluation` types together, **ending in nothing**, and excluded from Net.
- **What Net is, exactly**: what the income left over after the spending. It is neither cash flow nor accounting income, and it reconciles to nothing else in the application.
  - **It counts money that never reached a bank account**: a pension fund contribution is `Income`, the employee's share withheld from pay included.
  - **It excludes what was bought and sold**, purchases and sales being in the Investments group.
  - **It excludes what the investments did**, value adjustments and realised capital gains alike; interest and dividends, being cash income, are inside it.
- Amounts **carry the sign and colour of the transactions behind them** — income green and positive, expense red and negative — exactly as on the Transactions screen.
- **Internal is inside Net, and only its row total with the account filter on *All* is expected to be zero**, both legs of every transfer being in scope. Filtered to one account only one leg is in view, and Net reads as what happened to that account's money. A transfer sent in December and received in January leaves both years' cells non-zero, and that is correct.
- **Beyond that, a non-zero Internal row total on *All* means a leg is missing**, and check 1 is failing and names it ([§9](09-checks.md)). The implication runs one way only: check 1 also fails on two legs that cancel but sit outside the matching window ([§11.6](11-calculations.md#116-derived-matching)).
- **Every figure in a category row is a link** to Transactions, filtered to that category, to the report's account filter as it stands, and to a period: the cell's year, or for the row total the first day of the earliest column shown to the last day of the latest ([§5.2](05-transactions.md#52-ordering-and-paging)). The subtotals and Net are not links.
- A cell with no transactions shows an em dash, not `€ 0,00`, so a real zero stays distinguishable from nothing recorded — and an em dash is not a link.
- **Two filters: years and account.**
  - **Years — *Last 5* or *All*, opening at *Last 5***: the current year and the four before it, or fewer where the file holds fewer. It is not a range.
  - ***All* runs from the year of the earliest transaction to the current year**, with a column for every year between them. A year with nothing recorded reads em dashes in its categories and `€ 0,00` in its subtotals and Net. Accounts and trades older than the first transaction add no column.
  - **Account — one cash account or *All***, closed ones marked and last.
- The current year is labelled with how many months of it have run: *8 months so far*.
- Uncategorised transactions appear in no row. Check 2 reports them.
- **Total income is money that arrived, not money that was earned**: pay that reached the bank, pension fund contributions and meal-voucher top-ups. It is not comparable to gross pay, which is on Salaries ([§8.1](08-salaries.md#81-payslips)).
- **Salary** here is the sum of *Salary* transactions, which is payslips' `netPayment` and **not the *netSalary* of [§11.7](11-calculations.md#117-salary-figures)**. December's pay typically arriving in January, a calendar year of it need not line up with that year's payslips.

## 6.2 Rules

- Ordered, draggable, numbered. **First match wins**. A rule is created with a substring and a category, nothing else.

### The list is edited as a session, and applied once

- **Editing the list changes nothing until *Apply changes* is pressed.** Additions, edits, deletions and reorderings accumulate on the screen as a **draft**. The header says how many changes are pending, *Apply changes* is enabled only while there are some, and *Discard changes* puts the list back to what the file holds.
- **Apply asks first, and what it shows is the consequence rather than the diff.** Pressing it runs the draft list over every transaction whose `categorySource = automatic`, compares the result with what those rows carry now, and reports:
  - **how many transactions change from one category to another**;
  - **how many lose their category**, the rows a deleted or narrowed rule was the only match for;
  - **how many currently uncategorised gain one**;
  - **how many are unchanged**.
- Confirm and the rules and every affected category are written **together, in one step**. Cancel and nothing at all is written: the draft is still on the screen, exactly as it was, and can be edited further or discarded. **A `manual` category is never touched by any of this** ([§2](02-domain-model.md)).
- **Leaving the tab, closing the file or quitting with a draft pending warns that the changes are unsaved**, and offers exactly two ways out: **discard**, which throws the draft away and proceeds, and **stay**, which cancels the departure and leaves the draft on screen untouched. **There is no *apply* on that prompt.**
- **The *Applies to* column describes the applied list**, not the draft: it counts the transactions each rule currently accounts for in the file. While a draft is pending it is dimmed and labelled as such.
- **A transaction counts towards a rule only where that rule is the first in the list to match it, and only if it is `automatic`.** The column therefore sums to the categorised `automatic` transactions in the file, and a rule reading *0 transactions* is either shadowed by one above it or matching nothing ([§13](13-validation.md)).
- **There is no per-rule tester.**
- **Deleting a rule un-categorises the rows only it matched**, unless a rule further down picks them up. It is the one delete confirmed later rather than at the click, by the summary of *Apply changes* ([§13](13-validation.md)).

### Finding a rule

- **Two filters, combined with AND: a search and *Applies to*.** Neither is set when the tab is first opened, and both are remembered while the file is open ([§5.3](05-transactions.md#53-filters), [§12.2](12-storage.md#122-the-menu-bar-and-which-file-is-open)).
- **The search matches a rule's substring or the name of its category**, either one, anywhere in it, **case- and accent-insensitive**.
- ***Applies to* is *Any* or *None*.** *None* keeps the rules reading *0* in the *Applies to* column. Like the column it reads the applied list, so **a rule added in the draft is never among them**.
- **The filters narrow the draft**, and *Edit* and *Delete* work on a filtered row as on any other.
- **A filtered row keeps its number.** The number is the rule's position in the whole list, never its place among the rows on screen.
- **Reordering is off while any filter is set.** The handles are disabled and the footer says why.
- **The header counts what is shown against the whole draft** while a filter is set, and a filter that keeps no rule says so in place of an empty table.

## 6.3 Category list

Twenty-nine, seeded into every new file and not editable at runtime: adding, renaming or removing one is a change to the application ([§15](15-out-of-scope.md)).

- **The tab is read-only and shows four columns: name, type, receipt tracked and a live transaction count.** The counts fall short of the transactions the file holds by exactly the uncategorised ones.
- **This list is alphabetical by name, and so is every picker and every filter.** Only the entries that are not categories sit outside the alphabet: *Automatic* at the top of the transaction picker and *Uncategorised* at the top of the filter. The report is the one table that reads in `order` ([§6.1](#61-report)).
- **`role` and `order` are shown on no screen**, nothing being able to set them. The table below records both, along with **was**, the old Italian label the one-off migration script maps from; the application stores no alias.

| Category | Type | Role | Order | Was | Receipt tracked |
| --- | --- | --- | --- | --- | --- |
| Bank fees | Expense | bank fees | 20 | Costo banca | |
| Bonuses & cashback | Income | — | 8 | Interessi, dividendi e bonus | |
| Culture & education | Expense | — | 23 | Cultura | |
| Dividends | Income | dividends | 7 | — new — | |
| Electricity | Expense | — | 15 | Luce | ✓ |
| Entertainment | Expense | — | 18 | Intrattenimento | |
| Gift received | Income | — | 4 | Regalo | |
| Groceries | Expense | — | 11 | Supermercato | |
| Health & personal care | Expense | — | 24 | Salute e persona | |
| Home & household | Expense | — | 13 | Casa | |
| Home internet | Expense | — | 16 | Internet casa | ✓ |
| Income & other taxes | Expense | — | 21 | Tassa non patrimoniale | ✓ |
| Interest | Income | interest | 6 | — new — | |
| Internal transfer | Internal | internal transfer | 26 | Trasferimento interno | |
| Mobile & phone | Expense | — | 17 | Internet telefono | ✓ |
| Other expense | Expense | — | 19 | Altro pagamento | |
| Other income | Income | — | 5 | Altra entrata | |
| Pension fund contribution | Income | pension contribution | 2 | Contribuzione fondo pensione | |
| Reimbursement | Income | — | 3 | Rimborso | |
| Rent & condominium fees | Expense | — | 14 | Affitto e spese condominiali | ✓ |
| Restaurants & bars | Expense | — | 10 | Ristorante e bar | |
| Salary | Income | salary | 1 | Stipendio | ✓ |
| Securities purchase | Investment | securities purchase | 27 | Acquisto titoli | |
| Securities sale | Divestment | securities sale | 28 | Vendita titoli | |
| Technology & devices | Expense | — | 25 | Tecnologia e devices | |
| Travel | Expense | — | 12 | Viaggio | |
| Value adjustment | Revaluation | value adjustment | 29 | — new — | |
| Voucher top-up | Income | — | 9 | Aggiunta voucher | |
| Wealth tax | Expense | wealth tax | 22 | Tassa patrimoniale | |

**`order` runs down the report**: 1 – 9 are the Income group, 10 – 25 Expense, 26 Internal, and 27 – 29 the Investments group below Net. It is contiguous and every category has one.

- **Value adjustment** realigns an account's balance with its real value when that value moves on its own. It counts towards balances and net worth and is excluded from every income and expense aggregate. **A pension fund is the only case anything asks for** (check 10), but the category is legal on any cash account, a term deposit's accrued interest included ([§15](15-out-of-scope.md)). Its role is also read by the *gains and costs* card ([§3.1](03-portfolio.md#31-behaviour)), the pension arithmetic of [§11.3](11-calculations.md#113-hypothetical-liquidation) and the returns of [§11.9](11-calculations.md#119-returns-on-the-whole-portfolio).
- **Interest** and **Dividends** are summed on one line of the *gains and costs* card and count as gains in the returns of [§11.9](11-calculations.md#119-returns-on-the-whole-portfolio). **`dividends` is the one a check reads**: every transaction carrying it pairs with a Dividend record under check 15 ([§11.6](11-calculations.md#116-derived-matching)). A distribution that is not a security's belongs under *Other income*.
- **Bonuses & cashback carries no role**: it is money arriving, not something the money earned ([§11.9](11-calculations.md#what-counts-as-a-flow)). **The upgrade to schema 2 moved every transaction and rule of the old combined *Interest, dividends & bonuses* here**, the file having nothing that says which is which, so interest and dividends recorded before it count as money arriving until the user moves them.
- **Receipt tracked** marks categories whose transactions are *expected* to carry a receipt state other than `na`: a document that ought to exist somewhere, such as the invoice, the contract or the payslip. **It changes nothing about what gets recorded: receipt state is entered by hand and by nothing else** ([§5.5](05-transactions.md#55-add-transaction)).
- **Check 13 therefore fails the moment a receipt-tracked row is imported.** Check 14 reads only rows already moved to `pending` ([§9](09-checks.md)).
- An amount whose sign contradicts its category type is **legal and not flagged**.

---

[← §5 Transactions](05-transactions.md) · [§7 Investments →](07-investments.md)
