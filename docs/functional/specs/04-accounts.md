# §4 — Accounts

*[Index](../README.md) · [why it is this way](../why/04-accounts.md)*

Two tabs: Institutions, Accounts. The screen opens on Institutions.

> **How an account is written, everywhere in the application.** *Institution · Account* — *Fineco · Conto Corrente*, never either half on its own: two banks may each hold a *Conto Corrente* ([§13](13-validation.md)), and one institution several accounts.
>
> **A `Cash` account is written with its name alone** — *Wallet*, with no separator and nothing standing in for the institution it does not have ([§2](02-domain-model.md)).
>
> **The exception is a screen that gives the institution a field or a column of its own, and there are three**: the accounts table ([§4.1](#41-accounts)), the Portfolio breakdown by account ([§3.1](03-portfolio.md#31-behaviour)) and the account form ([§4.3](#43-creating-and-editing)). Everywhere else — every other table, every picker, the *Matched* column ([§5.1](05-transactions.md#51-columns)) and the records a failing check names ([§9](09-checks.md)) — an account is one string in two halves.

---

## 4.1 Accounts

- Every account ever opened, closed ones dimmed and last. The columns are the stored fields of [§2](02-domain-model.md) but `id` — name, institution, type, opening balance, actual balance, exit tax, opening date, closing date and notes — plus a **transaction count** and a **trade count**.
- **What blocks a row's delete** is its transactions on a cash account, and its trades and dividends on a `Brokerage` one ([§13](13-validation.md)).
- **No column shows the balance the file derives.** Balances are on Portfolio ([§3](03-portfolio.md)); **actual balance** is the figure the user typed, which check 16 compares with the derived one ([§9](09-checks.md)).
- **Six columns are em-dashed on the types that cannot carry them** ([§13](13-validation.md)): a `Brokerage` account shows one for opening balance, for actual balance and for transactions, every cash account shows one for trades, **every type but `Pension fund` shows one for exit tax**, and **a `Cash` account shows one for institution**.
- **Exit tax** is a percentage, and the only stored field on this table that changes a figure without recording anything: it moves a pension fund's balance on the estimate of [§11.3](11-calculations.md#113-hypothetical-liquidation).
- Ordered by **institution name**, then opening date, then account name. **The `Cash` accounts, which have none, come first**; **closed accounts sort last regardless**, after everything open.

## 4.2 Institutions

- An institution exists to **group accounts** and to **carry a sell fee**. It has no balance, no history and no screen of its own.
- **Institutions are created, edited and deleted here**, with the *Add institution* button above the list and the row menu on each line. This is the only place: the account form picks from what already exists and cannot create one ([§4.3](#43-creating-and-editing)).
- The list carries the name, the **default sell fee**, an **Accounts** count and **notes**. The count is the accounts pointing at it, open and closed alike, and an institution can be deleted only when it is zero.
- **Default sell fee** is the flat fee [§11.3](11-calculations.md#113-hypothetical-liquidation) charges once per holding when estimating what a position would leave you with; the fees actually charged sit on each trade. The field is required, and a zero is typed for an institution that charges nothing ([§13](13-validation.md)).
- An institution is **never retired**: it has no closing date and no status, and stays in this list while a closed account points at it.
- The list is ordered **by name**; there is no other order and no filter.

## 4.3 Creating and editing

Both forms live on the Accounts screen, and **each tab creates what it lists**: *Add institution* on the Institutions tab, *Add account* on the Accounts tab. They are two independent forms and neither opens the other.

- **Institution** offers the institutions already recorded and nothing else — no *None* entry and no *New institution…* entry ([§4.2](#42-institutions)). **It is required on seven of the eight types and disabled on the eighth**: on a `Cash` account it greys out and shows *None* ([§13](13-validation.md)). **Switching the type is what moves it**: choosing `Cash` clears the field and disables it, choosing anything else re-enables it empty and marks it until an institution is picked.
- **Opening balance** is the balance on the opening date, before any recorded transaction. Leave it at zero when the account’s full history is being imported; a *Brokerage* account has none, its value being entirely its holdings.
- **Actual balance** is what the account holds today according to whoever holds it — the figure on the institution's site, app or statement, or the notes in the wallet. It is required, takes any sign, and **starts at zero**, on a new account and on every account of a file upgraded from a version that had no such field ([§12](12-storage.md)): check 16 fails on any account whose derived balance is not zero until the real figure is typed. It carries no date: once a later transaction is recorded the two differ until it is typed again. **The Update screen writes this same field** in its *Check the balance* ([§17.2](17-update.md#a-cash-account)). It changes no balance and no total ([§2](02-domain-model.md)), and a *Brokerage* account has none.
- **Neither balance is on the form of a `Brokerage` account**: both fields disappear when the type is chosen and come back at zero if it is changed away again ([§13](13-validation.md)).
- **Exit tax** appears only when the type is `Pension fund`, and disappears again if the type is changed away from it ([§13](13-validation.md)). It is entered as a percentage and **pre-filled with 15,0%**, the Italian rate before any reduction for years of participation. There is no preference behind it. It affects the estimate of [§11.3](11-calculations.md#113-hypothetical-liquidation) and nothing that was ever recorded.
- **Closing date** is how an account is retired: fill it in and the account is marked closed and sorted last everywhere, keeping its history. The form does not require the account to be empty first — check 11 reports a closed account that still holds something, and check 12 the records dated outside the two dates. ([§9](09-checks.md)).
- **Closing changes no total** ([§11.4](11-calculations.md#114-balances-and-net-worth)), and a closed account stays in every picker, marked as closed and sorted after the open ones.

---

[← §3 Portfolio](03-portfolio.md) · [§5 Transactions →](05-transactions.md)
