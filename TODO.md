
# current







in bulk import page, move account selection to the left (first thing)

unicredit export

"receipt" filter: two values for N/A -> N/A (not required) or N/A (missing) or something like that
	or new filter by "categorized with receipt required"

fix pension fund check: on 28/11 on Cometa was still "In attesa del val. quota" but check fails for jul-aug-sep salaries

trade rep export reads GROSS values for account transactions for interest payouts and dividends!
	also reads 0 for stamp duties?

not found files should still be clickable or at least refreshed when the list is shown

"check balance" function that shows you each account at a time with an ok button - also linked check that checks if done recently
	or field to set somewhere and check simply compares balance and sum of movements?

custom update workflow that drives you in the update, possibly automated in the future - resumable if you put it in background







# maybe in the future

## cross

debts, e.g. a Liability account type (mortgage, loan, card balance)

multi-currency

export to CSV/Excel/PDF

registering .spiccioli with the OS, so double-clicking a ledger opens it

password or encryption on the file

backup browser: list the rotated copies, preview one, restore it

a second backup location (an external drive, a synced folder)

undo / redo

sortable columns

keyboard shortcuts

command palette / global search across accounts, transactions, securities and payslips

taxes check on all accounts? (wealth taxes, imposta di bollo, etc.)

## portfolio

inflation / real-terms figures

a projection of net worth from current savings rate

configurable Portfolio — choose and arrange the cards

net worth goals or milestones

over time graph: show to lines/areas for cash and investments? cash on the bottom and investments piled on top of them? -> explored the idea but the UI would not be that great

## transactions

wider import tolerance — trailing-sign and parenthesised negatives, debit/credit column pairs, D/C markers, header rows, quoted fields, BOMs, month-name and two-digit-year dates

add generic bulk import template that tries to find the correct rows (with column names with synonyms / multiple languages)

custom bulk import templates that the user can define and save

## categories

editing the category list at runtime — add, rename, delete

category groups

monthly reports instead of yearly only

budgets: a planned figure per category per year, against actuals

year-over-year comparison on the report

a per-category trend line across years

a monthly cash-flow chart

## deposits

define deposit account interests
	define one or more lines with percentage, start and end date, on what amount (whole balance, extra balance after day x, fixed, etc.), when payout happens (at end of month, at date, etc.)
	it is only useful to check if the actual payout matches what was expected
	see "Deposit account interest tracking" chat

term-deposit maturity dates, with reminders

## vouchers

voucher expiry tracking

## pension funds

splitting a pension fund's opening balance into contributions and revaluation

a pension fund that credits its three contributions as one payment

per-fund contribution cadence, with an effective date, instead of one setting for the whole installation

deriving the pension exit rate from years of participation instead of a typed number

## salaries

a pension in place of a salary

save payslip PDF attachment

## investments

individual bonds

extra operations on investments
	corporate actions (split/merger/ISIN-change adjustment records)
	transferring a position between brokers
	merging two securities (e.g. for the mistyped-ISIN case)

opening position on a holding

taxes
	loss offsetting in the liquidation estimate, across holdings rather than one at a time
	carried-forward capital losses, with a warning before the four-year expiry

percentage, tiered, or per-order sell fees instead of flat-per-holding

the gross-of-expenses rule on ETF gains

non-EUR quotes for investments converted rather than refused

a time-weighted return alongside the money-weighted one

bulk import of trades

marking a same-day round trip

FIFO cost basis as an option alongside weighted average

a watchlist of securities not yet held

benchmark comparison — the portfolio's line against an index

## checks

narrowing a check — a scope, an accepted failure, or a cut-off date

turning a check off

wealth-tax (imposta di bollo) check: does the amount charged match the balance it was levied on


