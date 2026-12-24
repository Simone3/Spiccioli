# §1 — Premise and constraints

*[Index](../README.md) · [why it is this way](../why/01-premise-and-constraints.md)*

---

- **One user, one file.** No accounts, no server, no sync logic. The file may sit in any folder, including one a cloud client is syncing, and the application neither knows nor cares which. It does not **coordinate two of itself**: no locking, no merge, no live collaboration. Two machines editing the same synced file is detected, reported and settled as last writer wins with the loser kept: the session in front of the user is saved, after the version found on disk is copied into the backup folder ([§12](12-storage.md)).
- **A desktop application on macOS, Windows and Linux.** The same build behaves identically on each. Only two things are platform-shaped, and neither is behaviour: where preferences are kept ([§10](10-settings.md)) and where the menu bar is drawn ([§12.2](12-storage.md#122-the-menu-bar-and-which-file-is-open)). No mobile, no web deployment ([§15](15-out-of-scope.md)).
- **Nothing leaves the machine** except a security's `ticker` and `exchange` — and, when a history is asked for, the day it starts from — sent to the price provider when the user presses *Update prices* ([§7.6](07-investments.md#76-prices)). A web address the user wrote in an account's notes is opened by their own browser when they press it ([§17.2](17-update.md#172-the-steps)), and the application itself contacts nothing.
- **Euro only, and currency is not a concept the application has.** No record carries a currency field, no form asks for one, no preference sets a symbol, and there are no exchange rates: figures are printed with `€` ([§11](11-calculations.md), [§15](15-out-of-scope.md)).
- **English only.** The interface ships in one language and there is no language selector. Nothing user-facing is hard-coded in a way that would make a second language a rewrite: strings stay separable from the code, and dates and decimal separators come from preferences rather than a system locale ([§10](10-settings.md)).
- **Dark theme only.**
- **Assets only. Nothing in the file is a debt**, so “net worth” is the total of what is owned ([§11.4](11-calculations.md#114-balances-and-net-worth)): no mortgage, no loan, no credit card balance and no account type that holds one ([§15](15-out-of-scope.md)). A figure goes below zero only on an overdrawn account or a holding worth less than the fee to sell it.
- **The application replaces a spreadsheet** holding ten years of history. Data entry speed and the ability to spot a mistake matter more than features.
- **Derived data is never stored.** Balances, holdings, averages, totals and pairings are recomputed from records every time they are shown, never persisted. Plenty of figures are still entered by hand — opening balances, prices, payslip lines, working days, sell fees — but none of them is something the application could have calculated for itself. **One value is computed and then written down, deliberately:** the category a rule assigns to a transaction is stored on the transaction and held in step with the rule list at all times, so that every total can read it instead of re-deriving it ([§2](02-domain-model.md)). It is the only exception.
- **Two independent sources of truth are kept deliberately unlinked** — transactions come from account exports, trades and payslips are entered by hand — and the application's job is to tell you when they disagree. **Nothing is auto-generated from anything else** ([§9](09-checks.md)).

---

[§2 Domain model →](02-domain-model.md)
