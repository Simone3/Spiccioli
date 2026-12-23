# §5 — Transactions

*[Index](../README.md) · [why it is this way](../why/05-transactions.md)*

The screen with the most hours on it. No tabs.

---

## 5.1 Columns

- **Account** is one column carrying both halves — *Fineco · Conto Corrente*, never *Fineco* and never *Conto Corrente* — on the general rule of [§4](04-accounts.md), this screen having no institution column of its own. It is the account the row sits on, and what the matching of [§11.6](11-calculations.md#116-derived-matching) turns on.
- **Category** chip is violet when `categorySource = automatic` and a rule matched, neutral when `manual`, red when no category was assigned. Violet denotes provenance, not correctness.
- **Matched** is derived and read-only, and it names the counterpart for **every** kind of pairing [§11.6](11-calculations.md#116-derived-matching) makes: the counterpart account for a paired internal transfer, the security for a trade-matched securities transaction, the **payslip** for a salary transaction paired with one — its month and its label, *December 2025* or *December 2025 · 13th* — and, for a pension-fund credit, the **contribution period** whose figure claimed it: *December 2025* where a credit covers one month, *October 2025 – December 2025* where it covers a quarter ([§11.6](11-calculations.md#116-derived-matching)). An em dash otherwise.
- **Notes** is free text the user owns. **The application never writes to it.**
- **Receipt** is a picker with three values, chosen directly. The stored values are `pending`, `checked` and `na` ([§2](02-domain-model.md)); **the third is written *N/A* everywhere it is shown to the user** — in this picker, on the add-transaction form and in the checks that read it — and the lower-case `na` appears in this document and in the file, never on a screen. It is not a cycle and there is no order to work through ([§6.3](06-categories.md#63-category-list)).
- The footer sums the filtered rows, across all pages.

## 5.2 Ordering and paging

- Always the three keys `date`, `insertionSeq`, `id`. Columns are not sortable and the order is not configurable.
- **The list is shown newest first** — `date DESC, insertionSeq DESC, id DESC` — so the most recent row is the first row. **The ascending order of the same three keys is what everything else reads them in**, and it is what [§9](09-checks.md) and [§11.6](11-calculations.md#116-derived-matching) name when they name this ordering: the direction is a decision of the screen the rows are shown on — Purchases and Sales make the same one over the trades ([§7.2](07-investments.md#72-purchases)) — and the keys are the file's.
- **50 rows per page.** This is one of the two paginated tables in the application — the other is a security's price history, which pages at twenty in a panel of its own ([§7.4](07-investments.md#74-securities)) — and every other table is shown in full.
- **The screen opens on the first page**, so the most recent rows are in view. The pager is how you go back. That is the first page of what the filters match on a screen opened for the first time and on one arrived at by a link; a screen come back to from the sidebar reopens on the page that was in view when it was left ([§12.2](12-storage.md#122-the-menu-bar-and-which-file-is-open)).
- **The pager is five controls**: first, previous, the page in view as a box that can be typed into, next, last. A page number typed outside the range is refused and the box goes back to the page in view; nothing is clamped. **It states how many pages there are** and nothing else — how many rows a page holds is fixed above and is not a thing the pager repeats. **It is the same pager wherever a table pages**, the price history included: the page length is the table's and the five controls are not.
- **Changing a filter lands on the first page of what it now matches**, on the same rule and for the same reason. A page number carried over from the previous filter would point at a different part of a different list — page 7 of nine hundred rows is somewhere in 2019, and page 7 of eighty is the end — so the position is recomputed rather than kept. **This is the only thing a filter change does to the view**, the ordering and everything else being fixed ([§5.6](#56-selecting-and-deleting-in-bulk) is what it does to the selection).
- **However the screen is reached, it is the same screen.** Arriving from a report cell ([§6.1](06-categories.md#61-report)), from a finished import ([§5.7](#57-bulk-import)) or from a failing check's entry ([§9](09-checks.md)) sets the filters and changes nothing else: the first page of what those filters match, the same ordering, the same everything. **A screen reached that way is a fresh arrival** and keeps nothing of what it was showing before ([§12.2](12-storage.md#122-the-menu-bar-and-which-file-is-open)) — the handed filters are the whole of what is set, never an addition to filters left over from earlier.

## 5.3 Filters

Account · period · category · **set by** · amount range · receipt state · free-text search on description. **The account filter lists cash accounts only** ([§2](02-domain-model.md)). Combined with AND.

**Every filter in the application takes one value or none.** An account filter selects one account or *All*, a category filter one category, and there is no multiple selection anywhere — not here, not on the report ([§6.1](06-categories.md#61-report)) and not on Purchases and Sales ([§7.2](07-investments.md#72-purchases)). This is what lets one screen hand its filters to another and know they fit ([§5.2](#52-ordering-and-paging)).

**Each of the three that could be read two ways is fixed here, and the rule holds wherever the same filter appears** — the report's account filter, the period on Purchases and Sales ([§6.1](06-categories.md#61-report), [§7.2](07-investments.md#72-purchases)):

- **Period is two date pickers, *from* and *to*, and both ends are inclusive.** Either may be left empty, which leaves that end open, and both empty is no period filter at all. It is the same date picker used everywhere else ([§10](10-settings.md)).
- **The amount range is on the signed amount, and both ends are inclusive.** −100 to −10 selects payments between ten and a hundred euros; 0 to 0 selects the zero-amount rows ([§13](13-validation.md)); −10 to 10 selects the small ones in both directions.
- **The search is case- and accent-insensitive**, on the description only, and matches anywhere in it. It is the same comparison a rule makes ([§2](02-domain-model.md)).

Filters affect the footer totals and the page count. **No filter is applied when the screen is first opened** — it shows the whole history, and any period filter in force is one the user set. **Filters that are set stay set while the file is open**: coming back from the sidebar finds every one of them where it was left ([§12.2](12-storage.md#122-the-menu-bar-and-which-file-is-open)). The three ways in that arrive with filters already set say so as they hand over ([§5.2](#52-ordering-and-paging)): a report cell, a finished import and a failing check's entry each set them where the user would have, and each leaves every control free to be changed or cleared. The category filter lists the twenty-nine categories **alphabetically**, with an *Uncategorised* entry above them ([§6.3](06-categories.md#63-category-list)).

**Set by** filters on `categorySource`: *anything*, *a rule*, *by hand*.

**Receipt** filters on `receiptState`, and tells the two kinds of *N/A* apart: *any*, *Pending*, *Checked*, *N/A (missing)*, *N/A (not required)*.

- **N/A (missing)** is a row that is `na` in a category with `receiptTracked` ([§6.3](06-categories.md#63-category-list)). It selects exactly the rows check 13 names ([§9](09-checks.md)).
- **N/A (not required)** is every other row that is `na`, **an uncategorised one included**: no category says it needs a receipt. Between them the two hold every `na` row once.
- **The distinction is the filter's alone.** It is derived from the row's category and never stored, and the column and the add-transaction form go on offering the one *N/A* ([§5.1](#51-columns)). A row whose category changes moves from one to the other by itself.

## 5.4 Editing

- **A row is corrected on the form it was recorded on**, opened by *Edit* in the row menu and carrying the same seven fields ([§5.5](#55-add-transaction)) filled in with what the row holds. **Nothing on a row is edited where it sits**: the table states the record and the form is what changes it. The account picker offers only cash accounts; a transaction can never be moved onto a brokerage one.
- Setting a category by hand sets `categorySource = manual`, which protects it from every automatic re-categorisation.
- **The picker has no way to choose nothing.** It offers *Automatic* at the top and the twenty-nine categories **alphabetically** below it ([§6.3](06-categories.md#63-category-list)), and no clearing entry ([§13](13-validation.md)). The only empty category in the file is therefore one no rule matched, which is exactly what check 2 is counting.
- **This is reversible.** The category picker's special entry — *Automatic (let rules decide)* — sets `categorySource` back to `automatic` and immediately re-applies the rule list to that transaction, leaving the category empty if no rule matches. There is no state a hand-edit can trap a row in.
- **Editing the description of an `automatic` row re-runs the rule list over that row** as the form is saved ([§2](02-domain-model.md)). A `manual` row keeps its category whatever its description becomes.
- Row menu: **Edit**, **Duplicate**, **Delete**. Delete asks for confirmation — there is no undo.
- **Duplicate copies the record, writes it last among the rows sharing its date, and opens the copy on the form.** The copy is in the file the moment it is made and the form is what corrects it, so abandoning that form leaves the copy standing rather than undoing it. It carries over account, date, description, amount, category and notes; it takes a new `id` and a new `insertionSeq`, and that sequence is the highest in the file, so the ordering of [§5.2](#52-ordering-and-paging) puts it before every other row of that date, the list being shown newest first — immediately above the original when the original is the newest of them, which is the usual case, and a few rows further up when it is not. Change the date and it moves to where that date belongs, on the next redraw. Two fields do not come across as-is. `receiptState` resets to `na` ([§5.5](#55-add-transaction), [§6.3](06-categories.md#63-category-list)). `categorySource` is preserved: a copy of a hand-set row is itself hand-set and keeps the category, a copy of an automatic row is automatic and is re-derived from the description it inherited.
- **“Duplicate” here is not the “duplicate” of [§5.7](#57-bulk-import).** A row created by this action is not flagged by that detection — it is only consulted when rows are pasted.
- **There is no “apply rules” action on this screen.** The one place the list is applied is the Rules tab, and it is applied there as part of changing it ([§6.2](06-categories.md#62-rules)).

## 5.5 Add transaction

- **Seven fields, in this order: account, date, description, amount, category, receipt, notes** — every field of a transaction the user fills in. The three stored fields that are not on it are not asked for: `categorySource` follows from the category picker, *Automatic* meaning `automatic` and any category meaning `manual` ([§5.4](#54-editing)), and `id` and `insertionSeq` are the application's ([§2](02-domain-model.md)). Description is required and is the only thing a rule will match on ([§13](13-validation.md)); notes are optional and the application never writes to them ([§5.1](#51-columns)).
- **Account** starts empty and lists cash accounts only — closed ones among them, marked and last ([§4.3](04-accounts.md#43-creating-and-editing)). **No picker in the application remembers what was chosen last.**
- **Date** is a date picker defaulting to today and **offering no day after it** ([§13](13-validation.md)); **amount** is a validated numeric field, signed, negative being money out. **Neither holds text that has to be interpreted.** The date picker shows dates in the format `dateFormat` names and returns a day, not a string; the amount field accepts digits and **the one decimal character `decimalSeparator` names**, and nothing else — the other character is not typeable and a thousands separator is not typeable at all ([§10](10-settings.md), [§13](13-validation.md)). A preference decides which key means *decimal*; it never decides what an entered figure meant.
- **Category** defaults to *Automatic*, so a manually added row is categorised by the same rules as an imported one.
- **Receipt** defaults to *N/A*, and this form is **the one place a row can be given a state before it exists**: the picker offers all three values and whatever it holds on save is what the row is created with. Every other way a row arrives — an import, a duplicate — creates it `na` and leaves the state to be moved afterwards ([§5.7](#57-bulk-import), [§6.3](06-categories.md#63-category-list)). Nothing about the category the row ends up with changes it, on this form as everywhere else.
- **Save and add another** keeps the dialog open with account and date retained and the other fields cleared. It is offered while a row is being created and **not while one is being corrected** ([§5.4](#54-editing)), there being no second row to add.
- **The same form corrects a row**, opened by *Edit* in the row menu with every field filled in with what the row holds ([§5.4](#54-editing)). The fields are the same either way and so is the record.

## 5.6 Selecting and deleting in bulk

- A **checkbox column** leads every row. Click one, shift-click another and the range between them is selected; the header checkbox selects **everything the filters currently match**, across pages, not just the page in view.
- The only bulk action is **delete**. It confirms once, stating the count and the total amount about to disappear — *Delete 214 transactions totalling − € 8.412,90?* — because there is no undo ([§12](12-storage.md)).
- **There is no bulk edit.**
- **Selection survives paging, and nothing else.** Turning the page keeps every tick, so a selection may span pages and the count in the header and the footer is the whole of it, not the part in view. Coming back to a page shows the ticks still there.
- **Every other action clears it**: changing a filter, correcting a row, a row-menu *Duplicate* or *Delete*, leaving the screen, and the bulk delete itself.

## 5.7 Bulk import

One screen. One job: get raw rows in without duplicating anything. It is reached from the *Bulk import* button on the Transactions screen, and the sidebar stays on Transactions.

### One screen

- **The paste box, the three format controls and the consequences of the paste are on screen together.** Row count, preview, duplicate flags and the count on the *Import* button all update live as text is pasted or edited, or as a control is changed. There is no *Continue*, no review step and no way back: a mis-shaped paste is corrected where it was made.
- The **account is chosen once** for the whole paste, not per row. It **starts empty and is the first thing to pick** ([§5.5](#55-add-transaction)), and lists cash accounts only — a brokerage account holds no transactions to import.
- **Fixed column order: date · description · amount**, one row per line, **columns separated by tabs**.
- A line is split on tabs and each field trimmed; **a line that is empty or all whitespace is skipped silently**, not reported as unreadable.
- **Columns after the third are ignored**, not treated as an error. Only *fewer* than three columns makes a row unreadable.
- A single signed amount column; **the box never carries a debit/credit pair**, a template being what turns one into the signed column it takes ([below](#from-a-file)).
- **Leaving with anything in the paste box warns that the rows have not been imported**: by the sidebar, by opening or creating another file, by closing the file or by quitting. It offers exactly two ways out: **discard**, which throws the paste away and proceeds, and **stay**, which cancels the departure and leaves the screen untouched. **There is no *import* on that prompt.** An empty box is left without a question, and so is the screen by its own *Cancel*, which is already the decision to abandon the paste.

### From a file

**The paste box is still the only thing the application parses.** An account export cannot be pasted as it stands — it is a spreadsheet, not a column of tabs — so the screen carries an *Upload* button beside the box that reads one and **writes its rows into the box**. Everything after that is the screen exactly as it already is: the preview, the marks, the duplicate flags, the ticks and the count on *Import* all read the box and know nothing about where its text came from.

- **A template is chosen first, and a file second.** *Upload* opens a list of the templates the application ships, named for the institution and the export they read. **There is no generic template and no column mapper** ([§15](15-out-of-scope.md)): a shape nobody wrote a template for is reshaped by hand and pasted, as it always was.
- **The list is narrowed by typing**, one institution being able to have several templates and a list of them all being one nobody reads to the end of. **Typing narrows and never chooses**: a template is chosen by pressing it, so a search that happens to leave a single entry still takes the press that says it was the one meant — and a template the search has narrowed out of sight stops being chosen, so what was pressed and what is read can never be two different things.
- **A template says what it reads, and the application reads exactly that.** Which sheet, how the rows of figures are found under whatever the export prints above them, which columns carry the date, the description and the amount, and — because an export is not obliged to write them the way this file does — **what its dates and its separators mean**. Nothing is detected from the data: as with the three controls, the user names the shape and the application obeys.
- **A description may be several columns joined**, an institution routinely printing one across two or four of them, and a column that is empty on a row simply is not there — the join never leaves a separator dangling on nothing.
- **Choosing a template moves the three format controls** to what that template declares, and the box is filled with the rows as the export wrote them. The controls stay controls: they can be moved afterwards, and moving one re-reads the box like any other change. This is the one thing on the screen that sets them, and it sets them because the template states them — not because a row was examined.
- **Some exports print their headings again before every row**, with rows of detail under each that this import has no column for. Where a template says so, the rows read are the ones directly under a heading row and **nothing else on the sheet is a row at all**.
- **An export may be a printed list rather than a table.** *Unicredit Buddy PDF* prints each day once, as a heading in words, with that day's movements under it. **The day is written on every row under it**, a description printed over several lines is joined into one, and the account details above the first day, the page numbers and the total are not rows. A movement printed with no figure goes into the box without one and is marked in the preview.
- **Where a printed heading carries a year, that is the year; where it carries none, the order of the list says it.** Such a list is printed newest first, so the first day is the latest one of that name that is not after today, and each day after it the latest one that is not after the day above. Read on 5 January 2027, `3 gennaio` followed by `28 dicembre` is 03/01/2027 followed by 28/12/2026. The template states that order and the rows are not examined for it, and the preview shows every date with the year it was given. A heading naming a day that does not exist goes into the box as it is printed and is marked.
- **Where an export writes more than a date in its date column** — a timestamp, most often — the template says what part of it is the date. What is left over is dropped before the box ever sees it, the box reading a date and never a time beside one ([§15](15-out-of-scope.md)).
- **Two kinds of refusal, and they are not the same.** A file the template cannot read *at all* — the wrong sheet, a header that is not there, no rows where the rows should be — **is refused whole**, with a message naming what was expected, and **the box is left as it was**. A row the template read but the screen cannot is not a refusal at all: it goes into the box with everything else and is marked in the preview like any other unreadable row, because an unreadable row never blocks the rows around it.
- **An amount may be one signed column, a debit-and-credit pair, or a count and a unit price.** Where a template names a pair, the two are read into the one signed figure the box carries — money out negative, money in positive — and a row carrying a figure in both columns cannot be read. Where it names a count and a price, which is how a voucher account states a movement, the two are multiplied — exactly, a whole number of cents by a whole count — and **the direction comes from a column the template names**, against a closed list of what that column may say. **A row whose column says something the list does not carry keeps the cell as the export wrote it** and is marked in the preview: a movement the institution has just invented is a row to look at, never a figure pointed the way that was convenient.
- **A template may name columns to take off the amount**, for an export that prints on one row what the movement was and, beside it, what was withheld from it before it reached the account. Each is read by the same amount parser as the amount itself and the figures are then added, so the box carries **what actually reached the account**. ***Trade Republic CSV*** takes off its `tax` column: a dividend printed as `0.22` with `−0.08` of tax is the € 0,14 that was credited, a sale is its proceeds less the tax withheld, and a purchase printed as `−151.30` with `−0.15` of tax is the € 151,45 that was debited — which are the figures checks 7 and 6 pair against ([§11.6](11-calculations.md#116-derived-matching)). **Its `fee` column is not taken off**: a commission is a transaction of its own, never part of the line the institution prints for the trade ([§9](09-checks.md)). A cell that holds something and cannot be read marks the row, exactly as an unreadable amount does.
- **A description is written into the box with its whitespace collapsed**, a tab or a line break inside a cell being something the box cannot carry. It is the same normalisation the duplicate detection already applies, done one step earlier and visibly.
- **Uploading into a box that is not empty asks first**, and replaces rather than appends.
- **The chooser opens in the downloads folder the first time it is opened**, an export that has just been downloaded being there, and **where the last one was taken from every time after that**. It is remembered for as long as the application is running and no longer: a file a statement was imported from last month is not where the next one will be, and a folder remembered across runs would be a stored setting, which [§10](10-settings.md) has no place for. **A file the template then refuses still moves it**, the folder being where the user went whether or not what they found there could be read.
- **Nothing about the upload is remembered or recorded.** The template opens unchosen on every import, like every picker in the application ([§5.5](#55-add-transaction)); the file's path is written to the log and its contents never are ([§12](12-storage.md)); and the transactions the import writes carry no more trace of the file than a pasted row carries of the clipboard.

### The three format controls

- **Nothing about a paste is inferred.** The screen carries three controls — **date format**, **decimal separator** and **thousands separator** — and the rows are read exactly as those controls say they should be. There is no detection, no chip, no evidence weighed across rows and no fallback assumption. A row that does not fit what the controls say is a row that cannot be read.
- **Each control offers the same values as the preference of the same name** ([§10](10-settings.md)) and **opens at the value that preference currently holds**: `DD/MM/YYYY` · `MM/DD/YYYY` · `YYYY-MM-DD` for the date, `,` · `.` for the decimal separator, `.` · `,` · space · **none** for the thousands separator.
- **Changing one re-parses every row immediately** — the preview, the marks, the duplicate flags and the count on the *Import* button with it. This is the control to reach for when the preview looks wrong.
- **The controls belong to the paste, not to the preferences.** Changing one here changes nothing on Settings, and it is remembered nowhere: the next import opens at the preferences again, like every other picker in the application ([§5.5](#55-add-transaction)).
- **Decimal and thousands must differ**, the same rule the preferences carry ([§13](13-validation.md)); choosing the decimal separator's character as the thousands one is refused in place and the previous value stays in force. **None** never collides.

### Dates

- **The date control names the order of the three parts and nothing else.** `DD/MM/YYYY`, `MM/DD/YYYY` and `YYYY-MM-DD` are day-month-year, month-day-year and year-month-day; the last is what an ISO date is, so `2026-07-11` needs no entry of its own.
- **The separator between the parts may be `/`, `-` or `.`, whichever the control's label happens to print**, and carries no meaning: all three are accepted under every one of the three orders, and a paste may mix rows that use different ones. The control selects the order and nothing else.
- **The year is always four digits.** A two-digit year cannot be read and the row is marked like any other unreadable one.
- **A field that is not a real date under the chosen order cannot be read.** The three parts are taken in the positions the control names and each must be a real one: `31/02/2026` is marked rather than rolled into March, **a month outside 1 – 12 is marked** rather than carried into the next year, and so is a day of 0. Nothing is ever rolled over into a neighbouring month or year.
- **A date later than today cannot be read either** ([§13](13-validation.md)); the row is marked with that reason like any other.
- Anything else in the date column — a month name, a weekday, a time appended after the date — **cannot be read** ([§15](15-out-of-scope.md)).

### Amounts

- **The two separator controls say what the digits mean.** With the decimal separator at `,` and the thousands separator at `.`, `1.234,56` and `1234,56` are both € 1.234,56, and `1,234.56` cannot be read at all. Flip the two controls and the readings swap.
- **Zero, one or two decimals are all read**: `1234`, `1234,5` and `1234,56` are amounts. **Places past the cent are read too, as long as they are zeros**: an institution writing `3,860000` is writing € 3,86 in a longer hand, and the row is read as € 3,86 rather than marked. **A non-zero place past the cent cannot be read** — `1234,567` is an unreadable row, exactly as the amount field refuses a third decimal ([§13](13-validation.md)). Nothing is ever rounded: a figure the file has no room for is refused, never quietly shortened.
- **The decimal separator may appear at most once.** A field carrying two of them cannot be read, and that holds whichever character the control is set to — with the decimal at `.`, `1.234.56` is an unreadable row and not one thousand two hundred and thirty-four euros fifty-six. The character that groups is the thousands one and it is a different key; a field is never asked to work out which of two identical characters was meant as which.
- **Thousands separators are optional, and where they appear they must group the integer part in threes.** `1.234.567,89` reads; `1.2345` does not. **With the control at none, a thousands separator anywhere in the field makes the row unreadable** — which is what catches a control left on the wrong setting instead of quietly reading the number as something else.
- **The sign is a leading `-` for money out, and a leading `+` or nothing at all for money in.** Trailing signs, parentheses and `D`/`C` markers are not read ([§15](15-out-of-scope.md)).
- **A `€` or `EUR` marker on the amount is stripped before the separators are read**, leading or trailing, with or without a space between it and the digits: `€ -54,80`, `-54,80 €` and `-54,80 EUR` are the same amount as `-54,80`. **Those two spellings and no others.** **The sign may sit on either side of a leading marker**, with or without a space after it: `-€ 54,80`, `- €54,80` and `€ -54,80` are all the same amount too. It is still one sign and still a leading one — a field carrying a sign on both sides of the marker cannot be read. This is not configurable and there is no fourth control: there is no currency setting anywhere in the application ([§10](10-settings.md)), and `€` is simply what the amounts in this file are ([§1](01-premise-and-constraints.md)).

### Rows that cannot be read

- A row with fewer than three columns, whose date does not parse **under the chosen date format**, whose date is **in the future**, whose amount does not parse **under the chosen separators**, or **whose description is empty** once trimmed, appears in the preview **marked with the reason, and cannot be ticked**. It is excluded from the count on the *Import* button and from the import. These are the transaction rules of [§13](13-validation.md) and nothing more — an import cannot write a row the form would have refused.
- **An amount of `0,00` reads fine and is imported.** It is a legal amount ([§13](13-validation.md)), and a row is unreadable only when the amount cannot be understood — not when it is understood to be nothing.
- **A column of rows the preview says are in the future is the paste telling you the date control is wrong.** `07/11/2026` read as `MM/DD/YYYY` is next November; set the control to `DD/MM/YYYY` and the column reads.
- **An unreadable row never blocks the rows around it.** Import what is good, fix the rest, paste again — the duplicate detection below is what makes re-pasting safe.
- *Import* is disabled while no account is chosen or no row is selected, and by nothing else ([§13](13-validation.md)).

### Duplicates

- **Every readable row arrives ticked.** A flagged duplicate is the one thing that arrives unticked, and an unreadable row cannot be ticked at all ([§13](13-validation.md)) — so a paste with nothing wrong in it needs no ticking before *Import*, and the ticks that are missing are the two the screen has just explained.
- Exact match on **account + date + amount + normalised description** against transactions already in the file. Normalisation: trim, collapse whitespace, case-fold.
- A match is flagged and **unselected**, not removed. The user may re-select it.
- Rows within the paste are **never** compared with each other. Two identical rows in one paste that also match a single existing transaction are therefore **both** unselected.

### After import

**Rows are written in the order they were pasted**, taking consecutive `insertionSeq` values in that order ([§2](02-domain-model.md)). A paste is usually in date order already, but where it is not — two rows of one day the institution listed the other way round — the file keeps the order the export had, and that is the order the list ranks them by ([§5.2](#52-ordering-and-paging)). Rows the user left unticked take no sequence at all; the ones imported are consecutive among themselves.

Rows are inserted with `categorySource = automatic`, which means the rule list applies to them as they are written and they arrive categorised wherever a rule matches ([§2](02-domain-model.md)), and with `receiptState = na`. **The paste has no receipt column and the screen has no picker for one** ([§5.5](#55-add-transaction), [§6.3](06-categories.md#63-category-list)). Check 13 therefore fails straight after an import, which is that check working ([§9](09-checks.md)).

**No categorisation is previewed on this screen.** The user lands on Transactions filtered to the account imported into and to the date range of the rows imported — the ordinary screen on its first page, with two filters already set ([§5.2](#52-ordering-and-paging)) — where a wrong category is fixed on the row's own form, with the full filter set available ([§5.4](#54-editing)).

That filter is an ordinary account-and-period filter, reachable by hand like any other. **An import leaves no trace on the transactions it created**, and a row that came from a paste is indistinguishable from one typed by hand.

---

[← §4 Accounts](04-accounts.md) · [§6 Categories →](06-categories.md)
