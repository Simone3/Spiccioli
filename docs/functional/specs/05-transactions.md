# §5 — Transactions

*[Index](../README.md) · [why it is this way](../why/05-transactions.md)*

The screen with the most hours on it. No tabs.

---

## 5.1 Columns

- **Account** is one column carrying both halves — *Fineco · Conto Corrente* ([§4](04-accounts.md)).
- **Category** chip is violet when `categorySource = automatic` and a rule matched, neutral when `manual`, red when no category was assigned. Violet denotes provenance, not correctness.
- **Matched** is derived and read-only, and it names the counterpart for **every** kind of pairing [§11.6](11-calculations.md#116-derived-matching) makes: the counterpart account for a paired internal transfer, the security for a securities transaction paired with a trade, for a bank fee paired with the trade it is the commission of and for a dividend transaction paired with a dividend, the **payslip** for a salary transaction paired with one — its month and its label, *December 2025* or *December 2025 · 13th* — and, for a pension-fund credit, the **contribution period** whose figure claimed it: *December 2025* where a credit covers one month, *October 2025 – December 2025* where it covers a quarter ([§11.6](11-calculations.md#116-derived-matching)). An em dash otherwise.
- **Notes** is free text the user owns. **The application never writes to it.**
- **Receipt** states one of three values, set on the row's form ([§5.4](#54-editing)). They are stored as `pending`, `checked` and `na` ([§2](02-domain-model.md)); **the third is written *N/A* everywhere it is shown to the user**, and the lower-case `na` only in this document and in the file.
- The footer sums the filtered rows, across all pages.

## 5.2 Ordering and paging

- The list opens on the three keys `date`, `insertionSeq`, `id`, and any column that states something can be sorted by instead.
- **The list is shown newest first** — `date DESC, insertionSeq DESC, id DESC` — so the most recent row is the first row. **Everything else reads the same three keys ascending**, which is what [§9](09-checks.md) and [§11.6](11-calculations.md#116-derived-matching) mean when they name this ordering.
- **Pressing a column's heading sorts the table by that column**, and pressing it again reverses it. **A text starts at A and a date or a figure starts at the newest or the largest**, which is the end each is usually looked for from. **One column at a time**: pressing another heading replaces the sort rather than adding to it. The heading in force carries an arrow, and the table opens with it on *Date*, so pressing *Date* is also the way back.
- **What the sorted column leaves tied is in the order the table opens in**, whichever way the column runs, so two rows are never in an accidental order. **Sorting by the column the table opens on is that whole order, or the whole of it reversed.**
- **A row with nothing in the sorted column comes last, in both directions**: an em dash, a figure that is *undefined*, an empty note, a transaction with no category. A column is compared by what it states — a date as a day, a figure by its signed value, a text by the words the cell reads, ignoring case and accents.
- **The sort is over everything the filters match and not over the page in view**, and choosing one lands on the first page.
- **The sort is the table's and nothing else's.** No figure, no footer, no check and no matching reads it. It is kept while the file is open and is never written anywhere ([§12.2](12-storage.md#122-the-menu-bar-and-which-file-is-open)).
- **Six tables sort, all by these rules**: this one, Holdings, Securities, Purchases, Sales and Dividends ([§7](07-investments.md)). Every other table keeps the one order its own section gives it ([§15](15-out-of-scope.md)).
- **50 rows per page.** This is one of the two paginated tables in the application — the other is a security's price history, which pages at twenty in a panel of its own ([§7.4](07-investments.md#74-securities)) — and every other table is shown in full.
- **The screen opens on the first page**, and a screen come back to from the sidebar on the page it was left on ([§12.2](12-storage.md#122-the-menu-bar-and-which-file-is-open)).
- **The pager is five controls**: first, previous, the page in view as a box that can be typed into, next, last. A page number typed outside the range is refused and the box goes back to the page in view; nothing is clamped. It states how many pages there are, and it is the same pager on the price history.
- **Changing a filter lands on the first page of what it now matches** and leaves the ordering as it is. What it does to the selection is [§5.6](#56-selecting-and-deleting-in-bulk).
- **However the screen is reached, it is the same screen.** Arriving from a report cell ([§6.1](06-categories.md#61-report)), from a finished import ([§5.7](#57-bulk-import)), from a failing check's entry ([§9](09-checks.md)) or from a step of an update ([§17.4](17-update.md#174-going-to-another-screen-and-back)) sets the filters and nothing else. **It is a fresh arrival**: the handed filters are the whole of what is set, never an addition to filters left over from earlier, and the list opens on its first page in its opening order ([§12.2](12-storage.md#122-the-menu-bar-and-which-file-is-open)). Every control stays free to be changed or cleared.

## 5.3 Filters

Account · period · category · **set by** · amount range · receipt state · free-text search on description. **The account filter lists cash accounts only** ([§2](02-domain-model.md)). Combined with AND.

**Every filter in the application takes one value or none**: one account or *All*, one category, never several. This is what lets one screen hand its filters to another ([§5.2](#52-ordering-and-paging)).

**Three rules hold wherever the same filter appears** — the report ([§6.1](06-categories.md#61-report)), Purchases, Sales and Dividends ([§7.2](07-investments.md#72-purchases)):

- **Period is two date pickers, *from* and *to*, and both ends are inclusive.** Either may be left empty, which leaves that end open, and both empty is no period filter at all.
- **The amount range is on the signed amount, and both ends are inclusive.** −100 to −10 selects payments between ten and a hundred euros; 0 to 0 selects the zero-amount rows ([§13](13-validation.md)); −10 to 10 selects the small ones in both directions.
- **The search is case- and accent-insensitive**, on the description only, and matches anywhere in it. It is the same comparison a rule makes ([§2](02-domain-model.md)).

Filters affect the footer totals and the page count. **No filter is applied when the screen is first opened**, and filters that are set stay set while the file is open ([§12.2](12-storage.md#122-the-menu-bar-and-which-file-is-open)). The category filter lists the twenty-nine categories **alphabetically**, with an *Uncategorised* entry above them ([§6.3](06-categories.md#63-category-list)).

**Set by** filters on `categorySource`: *anything*, *a rule*, *by hand*.

**Receipt** filters on `receiptState`, and tells the two kinds of *N/A* apart: *any*, *Pending*, *Checked*, *N/A (missing)*, *N/A (not required)*.

- **N/A (missing)** is a row that is `na` in a category with `receiptTracked` ([§6.3](06-categories.md#63-category-list)). It selects exactly the rows check 13 names ([§9](09-checks.md)).
- **N/A (not required)** is every other row that is `na`, **an uncategorised one included**: no category says it needs a receipt. Between them the two hold every `na` row once.
- **The distinction is the filter's alone.** It is derived from the row's category and never stored, and the column and the add-transaction form go on offering the one *N/A* ([§5.1](#51-columns)).

## 5.4 Editing

- **A row is corrected on the form it was recorded on**, opened by *Edit* in the row menu and carrying the same seven fields ([§5.5](#55-add-transaction)) filled in with what the row holds. **Nothing on a row is edited where it sits**: the table states the record and the form is what changes it. The account picker offers only cash accounts; a transaction can never be moved onto a brokerage one.
- Setting a category by hand sets `categorySource = manual`, which protects it from every automatic re-categorisation.
- **The picker has no way to choose nothing.** It offers *Automatic* at the top and the twenty-nine categories **alphabetically** below it ([§6.3](06-categories.md#63-category-list)), and no clearing entry ([§13](13-validation.md)). An empty category is therefore always one no rule matched, which is what check 2 counts.
- **This is reversible.** The category picker's special entry — *Automatic (let rules decide)* — sets `categorySource` back to `automatic` and immediately re-applies the rule list to that transaction, leaving the category empty if no rule matches.
- **Editing the description of an `automatic` row re-runs the rule list over that row** as the form is saved ([§2](02-domain-model.md)). A `manual` row keeps its category whatever its description becomes.
- Row menu: **Edit**, **Duplicate**, **Delete**. Delete asks for confirmation, and can be undone until the file is closed ([§12.3](12-storage.md#123-history)).
- **Duplicate writes a copy and opens it on the form.** The copy is in the file the moment it is made, so abandoning that form leaves it standing. It carries over account, date, description, amount, category, `categorySource` and notes — an automatic copy is re-derived from its description, a hand-set one keeps its category — and `receiptState` resets to `na`. It takes a new `id` and the highest `insertionSeq` in the file, which puts it above every other row of its date in the opening order. The list turns to the page it is on.
- **“Duplicate” here is not the “duplicate” of [§5.7](#57-bulk-import).** That detection is only consulted when rows are pasted.
- **There is no “apply rules” action on this screen.** Rules are applied on the Rules tab, as part of changing them ([§6.2](06-categories.md#62-rules)).

## 5.5 Add transaction

- **Seven fields, in this order: account, date, description, amount, category, receipt, notes**. `categorySource` follows from the category picker, *Automatic* meaning `automatic` and any category meaning `manual`. Which are required is in [§13](13-validation.md).
- **Account** starts empty and lists cash accounts only — closed ones among them, marked and last ([§4.3](04-accounts.md#43-creating-and-editing)). **No picker in the application remembers what was chosen last.** One can arrive already set, where the form was opened from an account's own step of an update ([§17.2](17-update.md#a-cash-account)).
- **Date** is a date picker defaulting to today and **offering no day after it** ([§13](13-validation.md)); **amount** is a validated numeric field, signed, negative being money out. The amount field accepts digits and **the one decimal character `decimalSeparator` names**; no other separator is typeable ([§10](10-settings.md), [§13](13-validation.md)).
- **Category** defaults to *Automatic*, so a manually added row is categorised by the same rules as an imported one.
- **Receipt** defaults to *N/A*, and this form is **the one place a row can be given a state before it exists**. Every other way a row arrives creates it `na`, and nothing about its category changes that ([§6.3](06-categories.md#63-category-list)).
- **Save and add another** keeps the dialog open with account and date retained and the other fields cleared. It is offered while a row is being created and **not while one is being corrected** ([§5.4](#54-editing)), there being no second row to add.
- **The same form corrects a row** ([§5.4](#54-editing)).

## 5.6 Selecting and deleting in bulk

- A **checkbox column** leads every row. Click one, shift-click another and the range between them, in the order shown, is selected; the header checkbox selects **everything the filters currently match**, across pages, not just the page in view.
- The only bulk action is **delete**. It confirms once, stating the count and the total amount about to disappear — *Delete 214 transactions totalling − € 8.412,90?* — and is undone as one change until the file is closed ([§12.3](12-storage.md#123-history)).
- **There is no bulk edit.**
- **Selection survives paging and sorting, and nothing else.** A selection may span pages, and the count in the header and the footer is the whole of it.
- **Every other action clears it**: changing a filter, correcting a row, a row-menu *Duplicate* or *Delete*, leaving the screen, and the bulk delete itself.

## 5.7 Bulk import

Gets raw rows in without duplicating anything. It is reached from the *Bulk import* button on the Transactions screen or from a cash account's step of an update ([§17.2](17-update.md#a-cash-account)), and the sidebar stays on Transactions.

### One screen

- **The paste box, the three format controls and the consequences of the paste are on screen together.** Row count, preview, duplicate flags and the count on the *Import* button all update live as text is pasted or edited, or as a control is changed. There is no separate review step.
- The **account is chosen once** for the whole paste. It starts empty, except where an account's own step of an update opened the screen, which arrives with that account chosen and free to be changed ([§17.4](17-update.md#174-going-to-another-screen-and-back)). The list is cash accounts only.
- **Fixed column order: date · description · amount**, one row per line, **columns separated by tabs**.
- A line is split on tabs and each field trimmed; **a line that is empty or all whitespace is skipped silently**, not reported as unreadable.
- **Columns after the third are ignored**, not treated as an error. Only *fewer* than three columns makes a row unreadable.
- A single signed amount column; **the box never carries a debit/credit pair**, a template being what turns one into the signed column it takes ([below](#from-a-file)).
- **Leaving with anything in the paste box warns that the rows have not been imported**: by the sidebar, by the bar of a running update ([§17.4](17-update.md#174-going-to-another-screen-and-back)), by opening or creating another file, by closing the file or by quitting. It offers exactly two ways out: **discard**, which throws the paste away and proceeds, and **stay**, which cancels the departure and leaves the screen untouched. **There is no *import* on that prompt.** An empty box is left without a question, and so is the screen by its own *Cancel*.

### From a file

**The paste box is still the only thing the application parses.** *Upload*, beside the box, reads an account export and **writes its rows into the box**; everything after that — the preview, the marks, the duplicate flags, the ticks — reads the box and knows nothing about where its text came from.

- **A template is chosen first, and a file second.** The templates shipped are *Isybank Excel*, *ING Excel*, *Directa Excel*, *Edenred Excel*, *Trade Republic CSV* and *Unicredit Buddy PDF*. **There is no generic template and no column mapper** ([§15](15-out-of-scope.md)): any other shape is reshaped by hand and pasted.
- **The list is narrowed by typing, and typing never chooses**: a template is chosen by pressing it, and one the search has narrowed out of sight stops being chosen.
- **A template says what it reads, and the application reads exactly that.** Which sheet, how the rows of figures are found under whatever the export prints above them, which columns carry the date, the description and the amount, and — because an export is not obliged to write them the way this file does — **what its dates and its separators mean**. Nothing is detected from the data.
- **A description may be several columns joined**; a column that is empty on a row is left out of the join, separator included.
- **Choosing a template moves the three format controls** to what that template declares, and the box is filled with the rows as the export wrote them. They can be moved afterwards like at any other time.
- **Some exports print their headings again before every row**, with rows of detail under each that this import has no column for. Where a template says so, the rows read are the ones directly under a heading row and **nothing else on the sheet is a row at all**.
- **An export may be a printed list rather than a table.** *Unicredit Buddy PDF* prints each day once, as a heading in words, with that day's movements under it. **The day is written on every row under it**, a description printed over several lines is joined into one, and the account details above the first day, the page numbers and the total are not rows. A movement printed with no figure goes into the box without one and is marked in the preview.
- **Where a printed heading carries a year, that is the year; where it carries none, the order of the list says it.** Such a list is printed newest first, so the first day is the latest one of that name that is not after today, and each day after it the latest one that is not after the day above. Read on 5 January 2027, `3 gennaio` followed by `28 dicembre` is 03/01/2027 followed by 28/12/2026. The template states that order and the rows are not examined for it, and the preview shows every date with the year it was given. A heading naming a day that does not exist goes into the box as it is printed and is marked. **A day named while a movement still has no figure may be part of its description**: it goes into the box as it is printed, its rows are marked, and it does not count towards the year of the days below it.
- **Where an export writes more than a date in its date column** — a timestamp, most often — the template says what part of it is the date. What is left over is dropped before the box ever sees it, the box reading a date and never a time beside one ([§15](15-out-of-scope.md)).
- A file the template cannot read *at all* — the wrong sheet, a header that is not there, no rows where the rows should be — **is refused whole**, with a message naming what was expected, and **the box is left as it was**. So is a file over 20 MB. A row the template read but the screen cannot is not a refusal: it goes into the box and is marked in the preview like any other unreadable row.
- **An amount may be one signed column, a debit-and-credit pair, or a count and a unit price.** Where a template names a pair, the two are read into the one signed figure the box carries — money out negative, money in positive — and a row carrying a figure in both columns cannot be read. Where it names a count and a price, which is how a voucher account states a movement, the two are multiplied — exactly, a whole number of cents by a whole count — and **the direction comes from a column the template names**, against a closed list of what that column may say. **A row whose column says something the list does not carry keeps the cell as the export wrote it** and is marked in the preview.
- **A template may name columns to take off the amount**, for an export that prints on one row what the movement was and, beside it, what was withheld from it before it reached the account. Each is read by the same amount parser as the amount itself and the figures are then added, so the box carries **what actually reached the account**. ***Trade Republic CSV*** takes off its `tax` column: a dividend printed as `0.22` with `−0.08` of tax is the € 0,14 that was credited, a sale is its proceeds less the tax withheld, and a purchase printed as `−151.30` with `−0.15` of tax is the € 151,45 that was debited — which are the figures checks 15, 7 and 6 pair against ([§11.6](11-calculations.md#116-derived-matching)). A cell that holds something and cannot be read marks the row, exactly as an unreadable amount does.
- **A template may name a column that becomes a row of its own**, for an export that prints a movement and the fee charged on it on one row: a commission is a transaction of its own, never part of the figure for the trade ([§11.6](11-calculations.md#116-derived-matching)). ***Trade Republic CSV*** does this with its `fee` column. **The fee's row goes into the box right under the movement's**, with the same date, the fee as its amount and *Trade Republic fee* followed by the security's ISIN as its description, so that one rule can file every one of them. **An empty fee, or one of zero, adds no row**; one that cannot be read, or that is not money out, adds a row that is marked. The row counts, is previewed, ticked and compared with the file like any other.
- **A description is written into the box with its whitespace collapsed**, as the duplicate detection does.
- **Uploading into a box that is not empty asks first**, and replaces rather than appends.
- **The file chooser opens in the downloads folder the first time, and afterwards where the last file was taken from**, for as long as the application is running. A file the template then refuses still moves it.
- **Nothing about the upload is remembered or recorded.** The template opens unchosen on every import; the file's path is written to the log and its contents never are ([§12](12-storage.md)); and the transactions carry no trace of it.

### The three format controls

- **Nothing about a paste is inferred.** The screen carries three controls — **date format**, **decimal separator** and **thousands separator** — and the rows are read exactly as those controls say they should be. A row that does not fit them cannot be read.
- **Each control offers the same values as the preference of the same name** ([§10](10-settings.md)) and **opens at the value that preference currently holds**: `DD/MM/YYYY` · `MM/DD/YYYY` · `YYYY-MM-DD` for the date, `,` · `.` for the decimal separator, `.` · `,` · space · **none** for the thousands separator.
- **Changing one re-parses every row immediately** — the preview, the marks, the duplicate flags and the count on the *Import* button with it.
- **The controls belong to the paste, not to the preferences.** Changing one here changes nothing on Settings, and the next import opens at the preferences again.
- **Decimal and thousands must differ**, the same rule the preferences carry ([§13](13-validation.md)); choosing the decimal separator's character as the thousands one is refused in place and the previous value stays in force. **None** never collides.

### Dates

- **The date control names the order of the three parts and nothing else.** `DD/MM/YYYY`, `MM/DD/YYYY` and `YYYY-MM-DD` are day-month-year, month-day-year and year-month-day; the last is what an ISO date is, so `2026-07-11` needs no entry of its own.
- **The separator between the parts may be `/`, `-` or `.`, whichever the control's label happens to print**, and carries no meaning: all three are accepted under every one of the three orders, and a paste may mix rows that use different ones. Within one date the two separators must be the same.
- **The year is always four digits.** A two-digit year cannot be read and the row is marked like any other unreadable one.
- **A field that is not a real date under the chosen order cannot be read.** The three parts are taken in the positions the control names and each must be a real one: `31/02/2026` is marked rather than rolled into March, **a month outside 1 – 12 is marked** rather than carried into the next year, and so is a day of 0.
- **A date later than today cannot be read either** ([§13](13-validation.md)); the row is marked with that reason like any other.
- Anything else in the date column — a month name, a weekday, a time appended after the date — **cannot be read** ([§15](15-out-of-scope.md)).

### Amounts

- **The two separator controls say what the digits mean.** With the decimal separator at `,` and the thousands separator at `.`, `1.234,56` and `1234,56` are both € 1.234,56, and `1,234.56` cannot be read at all. Flip the two controls and the readings swap.
- **Zero, one or two decimals are all read**: `1234`, `1234,5` and `1234,56` are amounts. **Places past the cent are read too, as long as they are zeros**: an institution writing `3,860000` is writing € 3,86 in a longer hand, and the row is read as € 3,86 rather than marked. **A non-zero place past the cent cannot be read** — `1234,567` is an unreadable row, exactly as the amount field refuses a third decimal ([§13](13-validation.md)). Nothing is ever rounded.
- **The decimal separator may appear at most once.** A field carrying two of them cannot be read, and that holds whichever character the control is set to — with the decimal at `.`, `1.234.56` is an unreadable row.
- **Thousands separators are optional, and where they appear they must group the integer part in threes.** `1.234.567,89` reads; `1.2345` does not. **With the control at none, a thousands separator anywhere in the field makes the row unreadable**.
- **The sign is a leading `-` for money out, and a leading `+` or nothing at all for money in.** Trailing signs, parentheses and `D`/`C` markers are not read ([§15](15-out-of-scope.md)).
- **A `€` or `EUR` marker on the amount is stripped before the separators are read**, leading or trailing, with or without a space between it and the digits: `€ -54,80`, `-54,80 €` and `-54,80 EUR` are the same amount as `-54,80`. **Those two spellings and no others.** **The sign may sit on either side of a leading marker**, with or without a space after it: `-€ 54,80`, `- €54,80` and `€ -54,80` are all the same amount too. It is still one sign and still a leading one — a field carrying a sign on both sides of the marker cannot be read.

### Rows that cannot be read

- A row with fewer than three columns, whose date does not parse **under the chosen date format**, whose date is **in the future**, whose amount does not parse **under the chosen separators**, or **whose description is empty** once trimmed, appears in the preview **marked with the reason, and cannot be ticked**. It is excluded from the count on the *Import* button and from the import. These are the transaction rules of [§13](13-validation.md).
- **An amount of `0,00` reads fine and is imported** ([§13](13-validation.md)).
- **An unreadable row never blocks the rows around it.** Import what is good, fix the rest, paste again.
- *Import* is disabled while no account is chosen or no row is selected, and by nothing else ([§13](13-validation.md)).

### Duplicates

- **Every readable row arrives ticked.** A flagged duplicate is the one thing that arrives unticked, and an unreadable row cannot be ticked at all ([§13](13-validation.md)).
- Exact match on **account + date + amount + normalised description** against transactions already in the file. Normalisation: trim, collapse whitespace, case-fold.
- A match is flagged and **unselected**, not removed. The user may re-select it.
- Rows within the paste are **never** compared with each other. Two identical rows in one paste that also match a single existing transaction are therefore **both** unselected.

### After import

**Rows are written in the order they were pasted**, taking consecutive `insertionSeq` values in that order ([§2](02-domain-model.md)). Unticked rows take none.

Rows are inserted with `categorySource = automatic`, which means the rule list applies to them as they are written ([§2](02-domain-model.md)), and with `receiptState = na`.

**No categorisation is previewed on this screen.** The user lands on Transactions filtered to the account imported into and the date range of the rows imported ([§5.2](#52-ordering-and-paging)), where a wrong category is fixed on the row's own form ([§5.4](#54-editing)).

**An import leaves no trace on the transactions it created.**

---

[← §4 Accounts](04-accounts.md) · [§6 Categories →](06-categories.md)
