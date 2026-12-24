# §17 — Update

*[Index](../README.md) · [why it is this way](../why/17-update.md)*

Bringing the file up to date, one account at a time. **A list of what an update is made of, each step leading to the screen that does the work**, and nothing on it does a second time what another screen already does. No tabs. It sits **between Salaries and Checks in the sidebar**, and is numbered last only because section numbers never change ([README](../README.md)).

---

## 17.1 Starting and ending

- **An update is started by hand and by nothing else.** With none running, the screen states the date of the file's latest transaction and how many days ago that was, and offers *Start update*. Nothing announces that one is due ([§15](15-out-of-scope.md)).
- **An update records nothing of its own.** Which steps were skipped, which balances were saved in it and what the file held when it started **live in memory and nowhere else** — not in the file and not in the preferences ([§10](10-settings.md)). What the steps themselves write — transactions, trades, prices, payslips, actual balances — is in the file like anything else.
- **It lasts until it is ended or the file is no longer open.** Going to other screens leaves it running, and there is nothing to pause. Opening another file, closing this one and quitting end it, with no question asked about it.
- **The heading states how it stands** — *3 done · 2 skipped · 5 to go* — over a bar that fills with the steps done and skipped, and carries the button that ends it:
  - **End update** while any step is still to go. It asks first, stating how many are open and that everything imported or typed stays in the file.
  - **Finish update** once every step is done or skipped, as the screen's primary button. It asks nothing.
- **Either way the screen then says what was added**: how many transactions, trades, dividends, prices and payslips the file holds that it did not hold when the update started, and how many checks still fail. That stays until another update is started or the file is closed.

## 17.2 The steps

- **Two groups: *Accounts*, then *Then*.** One step per **open** account comes first; the five that depend on what the accounts brought in come after them.
- **Accounts are ordered by institution name**, then the cash accounts of an institution before its `Brokerage` ones, then opening date, then account name. **`Cash` accounts, which have no institution, come last.**
- **The other five are always in this order**: Prices, Payslips, Categories, Receipts, Checks. **Prices is there only while a security has an open holding, and Payslips only while the file holds a contract.** The other three are always there.
- **The list is read from the file as it stands**, so an account opened during an update gains a step and one that is closed loses its own.
- **A step is a heading that opens onto its work.** The heading carries the step's mark, its name and one line saying where it stands. The mark is the first of these that applies: `✓` when it is done, `–` when it is skipped, `!` when a balance was saved and does not match, and `○` otherwise.
- **At most one step is open at a time.** Clicking a heading opens it and closes the one that was open; clicking the open one closes it. **Any step can be opened at any moment**, done and skipped ones included: the order is a suggestion and nothing enforces it.
- **A step that becomes done or is skipped while it is the open one closes, and the next that is neither opens** — the next one down, then round from the top. That holds when it is completed from another screen, so coming back finds the next step open. A done or skipped step opened by hand stays open until it is closed.
- **An open account step starts with the account's own notes** ([§2](02-domain-model.md)), as they were typed, which makes them the place for how its institution's export is reached. They are read there and changed on the account's form ([§4.3](04-accounts.md#43-creating-and-editing)). An account with none shows nothing in their place.
  - **A web address in them is a link**, which opens in the user's own browser and only when it is pressed. An address is what starts with `http://` or `https://`; everything else stays text. The application fetches nothing from it and sends nothing with it.
- **Done is read from the file and never ticked by hand.** A step that was done goes back to being open the moment the file stops bearing it out — a transaction added to an account whose balance matched is the ordinary case.

### A cash account

Two sub-steps, numbered, both on screen for as long as the step is open. **Neither waits for the other.**

- **1 · Import transactions.** It names the institution and **the date of the account's latest transaction, which is the day to export from**: rows already in the file are recognised and arrive unticked ([§5.7](05-transactions.md#57-bulk-import)), so an export that overlaps costs nothing. An account with no transactions names its opening date instead. *Open bulk import* goes to that screen with this account chosen ([§17.4](#174-going-to-another-screen-and-back)).
  - **On a `Cash` account it is *Add transactions***, and *Add transaction* opens the form of [§5.5](05-transactions.md#55-add-transaction) over the list with this account chosen. There is no export of a wallet.
  - **A `Pension fund` offers both**, its revaluation being commonly one row typed by hand and the one check 10 asks for ([§9](09-checks.md)).
  - It is marked once the account holds a transaction it did not hold when the update started, however that one arrived, and says how many there are. *Open bulk import* then reads *Import more*, and *Add transaction* reads *Add another*.
- **2 · Check the balance.** An amount field for what the institution shows now, or what was counted in the wallet, and *Save balance* beside it. **Pressing the button or Enter writes the account's `actualBalance`** ([§2](02-domain-model.md)) — the field on the account's own form ([§4.3](04-accounts.md#43-creating-and-editing)), under the same rules ([§13](13-validation.md)).
  - **The field starts empty in every update.** The balance saved last time is not proposed, and neither is the one the transactions give.
  - **The comparison is check 16's** ([§9](09-checks.md)): the balance saved against the opening balance plus every transaction, a pension fund's before its exit tax. The answer is stated as soon as it is saved: that it matches, or **the difference, what the transactions give**, and a link to the account's rows on Transactions.
- **The step is done when a balance has been saved during this update and it matches.** The first sub-step is not required: an account can be brought up to date by typing, or have moved by nothing at all. **A balance saved on the account's own form does not count**, the update being unable to tell one read today from one read last month.
  - **It counts for as long as the account still holds it.** Undoing it on History ([§12.3](12-storage.md#123-history)), or typing another on the account's own form, leaves the balance to be checked again; redoing it counts again.
- The heading says, in this order of precedence: that the balance matches, with how many transactions were added; what it is off by; how many transactions were added, with the balance still to check; or the date of the latest transaction.

### A brokerage account

- **Import trades.** *Import from broker* opens that import on Investments with this account chosen ([§7.7](07-investments.md#77-importing-from-a-broker)). There is no balance to check, a `Brokerage` account having none ([§2](02-domain-model.md)).
- **It says how many payments are waiting for a record**: the purchase, sale and dividend transactions at the account's institution that checks 6, 7 and 15 could not pair ([§11.6](11-calculations.md#116-derived-matching)). Two brokerage accounts at one institution state the same count, the pairing being by institution. With none waiting it gives the date of the account's latest trade, or says that it has none.
- **It is done when the account holds a trade or a dividend it did not hold when the update started, and no payment at its institution is waiting.** A quarter with no trades in it is a skip.

### The other five

| Step | States | Its button goes to | Done when |
| --- | --- | --- | --- |
| Prices | How many securities check 3 names | The *Update prices* modal, on the Securities tab ([§7.6](07-investments.md#76-prices)) | Check 3 passes |
| Payslips | How many salary transactions check 4 could pair with no payslip | *Import payslip*, on the contract the Salaries screen opens on by itself ([§8.1](08-salaries.md#81-payslips)) | There are none |
| Categories | How many transactions have no category | Transactions, filtered to *Uncategorised* ([§5.3](05-transactions.md#53-filters)) | Check 2 passes |
| Receipts | How many transactions check 13 names | Transactions, filtered to *N/A (missing)* ([§5.3](05-transactions.md#53-filters)) | Check 13 passes |
| Checks | How many checks fail | Checks ([§9](09-checks.md)) | All sixteen pass |

- **Payslips, Categories, Receipts and Checks are never done before every cash account has been dealt with** — a balance saved in this update, matching or not, or the step skipped. Until then a count of zero says only that nothing has arrived yet, and Categories and Receipts say so in place of the count. Prices depends on no account and can be done from the start.
- **The counts are over the whole file**, not over what the update brought in: they are the checks' own.
- ***Update prices* sends nothing from here.** The step opens the modal and the pass starts where it always does ([§7.6](07-investments.md#76-prices)).

## 17.3 Skipping

- **Every step that is not done can be skipped.** The button reads *Nothing to update, skip* while the step has nothing to show for itself — no transaction added and no balance saved on a cash account, a count of zero on any other — and *Skip for this update* otherwise. Skipping a cash account skips both of its sub-steps.
- **A skip writes nothing and fixes nothing.** An account skipped with a balance that does not match goes on saying what it is off by, a step skipped with a count goes on stating it, and the checks behind them go on failing ([§9](09-checks.md)).
- **A skip lapses when the step finds more to do than when it was skipped.** Payslips skipped before the salaries are imported is to do again once they are. This is every step's rule but a cash account's, whose skip stands until it is undone or the step becomes done.
- **A skipped step can be opened, and offers *Undo skip*.** The whole step stays usable, and completing it makes it done.

## 17.4 Going to another screen and back

- **Every button that leaves the list is a hand-over** and lands on an ordinary screen, started over ([§12.2](12-storage.md#122-the-menu-bar-and-which-file-is-open)). An account it chose is a choice like any other: the picker shows it and it can be changed.
- **What the other screen does is unchanged.** A finished bulk import still lands on Transactions filtered to what it wrote ([§5.7](05-transactions.md#57-bulk-import)), an import from a broker on its tab ([§7.7](07-investments.md#77-importing-from-a-broker)). **Nothing returns to the list by itself.**
- **While an update runs, a bar sits at the top of every screen but this one**, above everything on it and still in view when the screen scrolls. **It is a recap and a way back, and holds no other control**: how many steps are done or skipped out of how many, the open step with its heading's line, and *Back to update*.
  - **When the open step has just been completed from another screen, the bar says that instead**: that step with its `✓`, and the name of the next one. It goes back to the ordinary line once the list has been seen again.
  - With every step closed by hand it names the first that is still to go; with none to go it says that everything has been gone through.
- ***Back to update* leaves a screen the way the sidebar does**, so a paste that was not imported and a rule list that was not applied both ask first ([§5.7](05-transactions.md#57-bulk-import), [§6.2](06-categories.md#62-rules)).
- **The sidebar entry carries the same count while an update runs** — *3/10* — in plain figures and not in a badge, which is what a failing check wears ([§12.2](12-storage.md#122-the-menu-bar-and-which-file-is-open)).

---

[← §16 Returns](16-returns.md)
