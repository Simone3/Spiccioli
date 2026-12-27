import type { TranslationTree } from 'src/framework/types/TranslationTypes';

/**
 * Every word Spiccioli shows the user, in English.
 * This bundle is the source of truth for the key type, so a key added here has to be translated in every other language
 * before that language compiles, and a key renamed here stops compiling everywhere it is used.
 *
 * It is imported by the Electron main process as well as the renderer, so it must stay free of Node, Electron and React imports.
 */
export const EN_TRANSLATIONS = {
	app: {
		name: 'Spiccioli'
	},

	window: {
		titleWithFile: '{name} — {app}'
	},

	// The two crash screens: the one the renderer draws over itself, and the dialog the main process opens when it has no window to draw in
	crash: {
		title: 'Something went wrong',
		message: 'Spiccioli could not draw this screen. Reloading starts over from the data on disk.',
		reload: 'Reload',
		mainProcessTitle: 'Spiccioli stopped working',
		mainProcessMessage: 'Spiccioli ran into a problem it could not recover from:\n\n{message}'
	},

	menu: {
		file: 'File',
		edit: 'Edit',
		view: 'View',
		window: 'Window',
		help: 'Help',

		// Names the whole drawn menu bar for anything reading the window out, which sees a row of buttons and nothing saying what they are
		bar: 'Application menu',

		newFile: 'New…',
		openFile: 'Open…',
		openRecent: 'Open Recent',
		noRecentFiles: 'No recent files',
		missingRecentFile: '{name} — not found',
		quit: 'Quit',
		about: 'About {name}',
		aboutVersion: 'Version {version}',

		// The entries the native menu takes from an Electron role, worded here for the menu bar Spiccioli draws itself
		undo: 'Undo',
		redo: 'Redo',
		cut: 'Cut',
		copy: 'Copy',
		paste: 'Paste',
		selectAll: 'Select All',
		resetZoom: 'Actual Size',
		zoomIn: 'Zoom In',
		zoomOut: 'Zoom Out',
		toggleFullScreen: 'Toggle Full Screen',
		minimize: 'Minimize',
		close: 'Close'
	},

	// The launch screen, which the application always opens with and which never reopens the last file on its own
	launch: {
		subtitle: 'Choose a file to open',
		noRecentFiles: 'No file has been opened yet. Create one, or browse for a file you already have.',
		open: 'Open…',
		newFile: 'New file…',
		recentFileDetail: '{directory} · {openedAt}',
		recentFileMissing: '{directory} · not found — moved, deleted or not connected',
		recentFiles: 'Recent files',
		refresh: 'Refresh',
		forget: 'Remove from the list',
		dismiss: 'Dismiss'
	},

	upgrade: {
		title: 'This file must be upgraded',
		writtenBy: 'Written by schema',
		thisVersionReads: 'This version reads',
		explanation: {
			one: 'Opening it will convert it to schema {toSchemaVersion}. A copy of the file as it stands is written to the backup folder first, and it is the one backup kept there — move it elsewhere if you want to keep it. If that copy cannot be written the upgrade does not run.',
			other: 'Opening it will convert it to schema {toSchemaVersion}. A copy of the file as it stands is written to the backup folder first, as one of the {count} backups kept there — it will be rotated out in time, so move it elsewhere if you want to keep it. If that copy cannot be written the upgrade does not run.'
		},
		categoryRetired: {
			one: '“{retired}” is retired, and the {count} transaction filed under it moves to “{replacement}”, whether it was categorised by a rule or by hand.',
			other: '“{retired}” is retired, and the {count} transactions filed under it move to “{replacement}”, whether they were categorised by a rule or by hand.'
		},
		emptyCategoryRetired: '“{retired}” is retired. Nothing is filed under it.',
		rulesRepointed: {
			one: 'The {count} rule pointing at it now points at “{replacement}”.',
			other: 'The {count} rules pointing at it now point at “{replacement}”.'
		},
		rulesReapplied: 'The categorisation rules are re-applied to every automatically categorised transaction as part of the upgrade. Categories you set by hand are not touched.',
		irreversible: 'After the upgrade, versions of Spiccioli that read schema {fromSchemaVersion} will no longer be able to open it.',
		backupFailed: 'The copy could not be written, so nothing has been changed: {message}',
		cancel: 'Cancel',
		confirm: 'Back up and upgrade',
		retry: 'Retry'
	},

	// The sidebar, the ten screens it lists, and the two reached from somewhere else
	screens: {
		navigation: 'Screens',
		portfolio: 'Portfolio',
		returns: 'Returns',
		accounts: 'Accounts',
		transactions: 'Transactions',
		bulkImport: 'Import transactions',
		categories: 'Categories',
		investments: 'Investments',
		salaries: 'Salaries',
		update: 'Update',
		checks: 'Checks',
		settings: 'Settings',
		history: 'History'
	},

	// What a screen with nothing on it says. Every one of them names the action that fills it, and none of them says "no data".
	emptyState: {
		portfolio: 'Nothing here yet — add the accounts you want to track.',
		returns: 'There is nothing to measure yet — add the accounts you want to track, and their returns build up as the money moves.',
		accounts: 'Add the first account — a current account is the usual place to start.',
		institutions: 'Add the first institution — the bank, broker or fund an account is held at. Only a Cash account needs none.',
		transactions: 'Import an account export, or add a row by hand.',
		transactionsFiltered: 'No transaction matches these filters.',
		bulkImport: 'There is no account to import into yet. Add a cash account first, and the import will offer it.',
		categories: 'Nothing is categorised automatically yet — add a rule, then apply the list and see what it would catch.',
		rulesFiltered: 'No rule matches these filters.',
		report: 'There is nothing to report yet — the table fills in as transactions arrive.',
		investments: 'Record a purchase to start tracking holdings.',
		holdings: 'Nothing is held yet. Record a purchase and the position appears here, valued at whatever it was last priced at.',
		purchases: 'Record the first purchase — the security can be created on the same form.',
		sales: 'Nothing has been sold yet. A sale is recorded here, with the tax the broker actually withheld.',
		tradesFiltered: 'No trade matches these filters.',
		dividends: 'No dividend has been recorded yet.',
		dividendsNoSecurity: 'No dividend has been recorded yet. A dividend is recorded against a security already bought, and this file holds none.',
		dividendsFiltered: 'No dividend matches these filters.',
		securities: 'Add the first security, or let the purchase form create one while you record the trade.',
		salaries: 'Add the employer, its months per year and its hours per day — everything on the other tab divides by them.',
		payslips: 'Nothing has been recorded against this contract yet — add the first payslip and its year fills itself in.',
		payslipsOfYear: 'Nothing was recorded for {year}. Add a payslip, or pick another year in the table above.',
		goToAccounts: 'Go to Accounts',
		goToImport: 'Import an account export',
		goToTransactions: 'Go to Transactions'
	},

	// The Portfolio screen, which is every other screen's output and states nothing of its own. Every note here is one plain
	// string: it is what the control beside the figure is called as well as what the popup says, so it reads the same way to
	// somebody hearing it as to somebody seeing it.
	portfolio: {
		failingChecks: {
			one: '1 check is failing.',
			other: '{count} checks are failing.'
		},
		reviewChecks: 'Review',
		netWorth: 'Net worth',
		netWorthChart: 'Net worth over time',

		// The four lines beneath the headline, which add up to it
		lines: {
			cash: 'Cash',
			securitiesAtCost: 'Securities at cost',
			unrealisedNetGain: 'Unrealised net investment gain',
			pensionNet: 'Pension funds, net'
		},

		// One note per line, and the four together are the estimation caveat split along the lines it actually applies to. Two
		// of them say what the figure is and nothing more, which is where the estimation has not reached yet; the two that
		// carry it open by saying so.
		notes: {
			cash: 'Every cash account that is not a pension fund, at its opening balance plus every transaction on it.',
			securitiesAtCost: 'Every holding still open, valued at what was paid for it with the purchase fees and taxes included.',
			unrealisedNetGain: 'An estimate. What selling every holding today would add to the portfolio or take out of it, after the capital-gains tax and the sell fee. The tax is worked out one holding at a time, so a loss on one does not reduce the tax on another, and the fee is charged once per holding — both push this figure down. The gross picture is on Investments.',
			pensionNet: 'An estimate. Every pension fund at its balance less the exit tax, which falls on what was paid in rather than on what the fund earned, at a rate typed by hand. Netting a fund for tax does not make it liquid: this is still money that cannot be had before retirement.',
			grossBalance: 'Gross value before taxes and sell fees. A pension fund at its balance before the exit tax, and a brokerage account at what its holdings are worth at their latest known price. No value for standard accounts, which only have the net balance. They are in the gross total all the same, so the two totals differ by exactly the tax and the fees.',
			netBalance: 'Opening balance plus every transaction on standard accounts. A pension fund is shown after its exit tax. A brokerage account reads as the net value of its holdings, after the capital-gains tax and the sell fee.'
		},

		// What the portfolio has gained and lost by being kept in banks and funds instead of as cash. Nothing on this card is
		// an estimate, which is the whole of what it has and the card above it has not.
		gains: {
			title: 'Gains and costs, all time',
			lines: {
				'bank-fees': 'Bank fees, excluding trade commissions',
				'wealth-tax': 'Wealth tax',
				'interest-and-dividends': 'Interest & dividends',
				'value-adjustment': 'Value adjustments'
			},
			bankFeesNote: 'Transfer fees, account charges and every other bank fee. The commissions on your trades are not here: they are already inside the gain, realised or unrealised, of what was traded.',
			realisedGain: 'Realised gain on sales',
			total: 'Total',
			omitted: {
				one: '1 sale has no average cost behind it and is left out of this figure and of the total.',
				other: '{count} sales have no average cost behind them and are left out of this figure and of the total.'
			},
			omittedLink: 'Checks 8 and 9 name the trades'
		},

		// The pie and the list beside it, over the seven cash types and the four security types
		types: {
			title: 'Breakdown by type',
			chart: 'Portfolio split by type',
			sliceCount: {
				one: 'type',
				other: 'types'
			},
			noShare: '0,0%',
			nothingPositive: 'No type is worth anything to divide up, so there is no shape to draw. Every amount is listed beside it.'
		},

		// The line, the two states the tooltip names it in, and the note under it about the rates every point is taken at
		chart: {
			title: 'Net worth over time',
			monthOfYear: '{month}/{year}',
			fromPrices: 'Holdings, if any, at their latest known price',
			fromCost: 'At least one holding at cost — no price to value it at',
			rates: 'Net of capital-gains tax, sell fees and pension exit tax at today’s rates',

			// The three stretches the line may be read over. Every point is the same figure under all three; what changes is how
			// many of them are drawn.
			window: {
				label: 'Period shown',
				'1-year': '1 year',
				'5-years': '5 years',
				all: 'All'
			},

			needsHistory: 'There is no history to draw yet — the line fills in as transactions and trades arrive. The figures above are the opening balances.'
		},

		// The one place besides the Accounts table where every account is shown together, and the one that carries the balance
		accounts: {
			title: 'Breakdown by account',
			table: 'Balances by account',
			columns: {
				institution: 'Institution',
				account: 'Account',
				type: 'Type',
				grossBalance: 'Gross balance',
				netBalance: 'Net balance'
			},
			total: 'Total',
			footer: '{accounts} · {closed} closed · {institutions}'
		}
	},

	// The Returns screen: how well the money was kept, by kind and by year. Every note is one plain string, for the same reason
	// as Portfolio's. The four kinds, the seven sources and the five the chart stacks are fixed by the specification.
	returns: {
		// The three windows the headline and the kinds are measured over
		window: {
			label: 'Period measured',
			'3-years': '3 years',
			'5-years': '5 years',
			all: 'All'
		},

		// The headline, the gain beside it and what both are measured since — the month the file starts in, or the day a shorter window
		// does — and the same while the file is under a year old, when the rate is what those months earned and not a yearly one
		headline: 'Annualised return',
		headlineShort: 'Return',
		headlineGain: 'Gain',
		since: 'since {start}',
		sinceShort: 'since {start} · not annualised',
		sinceMonth: '{month} {year}',
		headlineNote: 'The yearly rate all of your money has earned since your records begin, counting when each euro came in and when it left. Pay, spending and moves between your own accounts are not gains; interest, dividends, price movement and revaluations are, less the fees and the taxes — those already paid and those selling would still carry.',
		headlineNoteWindow: 'The yearly rate all of your money has earned over this period, counting what you already held when it started as money that came in that day, and after that when each euro came in and when it left. Pay, spending and moves between your own accounts are not gains; interest, dividends, price movement and revaluations are, less the fees and the taxes — those already paid and those selling would still carry.',
		headlineNoteShort: 'What all of your money has earned since your records begin, over those months — not a yearly rate, there being less than a year to measure. Pay, spending and moves between your own accounts are not gains; interest, dividends, price movement and revaluations are, less the fees and the taxes — those already paid and those selling would still carry.',

		// The one statement of what every figure on the screen is measured on
		basis: 'After every tax, including those still to come.',
		basisNote: 'Counted: the tax withheld on interest, dividends and sales, the tax charged on purchases, the wealth tax, bank fees and commissions, and the tax and sell fee that selling your holdings would carry, estimated at today’s rates. The pension funds’ exit tax is taken off what you pay in, being a tax on contributions rather than on what they earn. Every value here is the one net worth on Portfolio uses.',
		omitted: {
			one: '1 position is left out — never priced, or sold beyond what was bought.',
			other: '{count} positions are left out — never priced, or sold beyond what was bought.'
		},
		omittedLink: 'Checks names them',

		// Why a rate reads n/m: a period whose money was hardly there, or movements no yearly rate reconciles
		notMeaningful: {
			period: 'Not meaningful: too little money was here for a rate to say anything — none, less than none, or under a tenth of what it held at the start or the end, as when an account is emptied early or filled late. The gain is still counted.',
			annualised: 'Not meaningful: these movements cannot be turned into a yearly rate — they all fell on one day, money only went in or only came out, or the rate would be a loss of nearly everything or a gain of more than ten times over in a year.'
		},

		// Beside the rate of a kind that held nothing when the year began, the figures around it being over the whole year
		rateSince: 'Measured from {date}, when the first of this money arrived: before that there was nothing here to earn anything. The average capital, the share and the contribution are over the whole period, like every other kind’s.',

		// The four kinds of money, in the order the specification fixes, and what each is made of
		kinds: {
			'idle-cash': 'Idle cash',
			deposits: 'Deposits',
			securities: 'Securities',
			pension: 'Pension'
		},
		kindNotes: {
			'idle-cash': 'Current accounts, cash and meal vouchers: money kept to be spent. Its gain is whatever interest it was paid, less its fees and its wealth tax.',
			deposits: 'Deposit accounts and term deposits. Its gain is the interest credited, less the wealth tax. A term deposit that pays at maturity shows nothing until it does.',
			securities: 'Every brokerage account and the broker’s cash account beside it, so money left uninvested there counts against the rate. Its gain is price movement and dividends, less commissions, the taxes charged on purchases, the wealth tax and the tax on gains — withheld on what was sold, estimated on what is still held. Not the annualised return on Investments, which is the positions alone and before tax.',
			pension: 'Every pension fund, after its exit tax. Its gain is the revaluations recorded on it. The contributions are money paid in, not gain, and the exit tax comes off them as they are paid in, being a tax on what was paid in rather than on what it earned.'
		},

		kindsTable: {
			title: 'Kinds of money',
			table: 'Returns by kind of money',
			columns: {
				kind: 'Kind',
				value: 'Value today',
				gain: 'Gain',
				rate: 'Annualised return'
			},
			valueNote: 'Each kind after the tax and sell fee that selling would carry and after the pension exit tax — the balance on Portfolio, account by account.',
			notAnnualised: 'Less than a year of history: what this money earned over those months, not a yearly rate.',
			total: 'Total'
		},

		// The five the chart stacks, the last being the three costs together
		chart: {
			title: 'Gain by source, year by year',
			label: 'Gain by source in each year',
			gain: 'Gain',
			series: {
				interest: 'Interest',
				dividends: 'Dividends',
				revaluations: 'Revaluations',
				'price-movement': 'Price movement',
				costs: 'Costs and taxes'
			}
		},

		// The total rate of each year, which is not annualised
		ratesChart: {
			title: 'Return, year by year',
			label: 'Total return in each year',
			rate: 'Return'
		},

		// A year is labelled with the months it covers wherever the file does not cover all of it
		partialYear: '{year} · {months}',
		partialYearMonths: '{from} – {to}',
		monthDay: '{month} {day}',
		monthsShort: {
			jan: 'Jan',
			feb: 'Feb',
			mar: 'Mar',
			apr: 'Apr',
			may: 'May',
			jun: 'Jun',
			jul: 'Jul',
			aug: 'Aug',
			sep: 'Sep',
			oct: 'Oct',
			nov: 'Nov',
			dec: 'Dec'
		},
		monthsLong: {
			jan: 'January',
			feb: 'February',
			mar: 'March',
			apr: 'April',
			may: 'May',
			jun: 'June',
			jul: 'July',
			aug: 'August',
			sep: 'September',
			oct: 'October',
			nov: 'November',
			dec: 'December'
		},

		years: {
			title: 'Year by year',
			table: 'Returns in each year',
			columns: {
				year: 'Year',
				total: 'Total',
				gain: 'Gain'
			},
			select: 'Show {year} in detail'
		},

		// The note on a year, or a window, valued without a recent price: what it means, then one line for each problem it has
		priceGaps: {
			yearMeaning: 'Part of this year’s movement may belong to the years around it, some holdings having had no recent price to be valued at.',
			windowMeaning: 'Part of this period’s movement may belong to the time before it, some holdings having had no recent price to be valued at.',
			startAtCost: 'At the start ({date}), valued at cost, having no price yet: {securities}.',
			endAtCost: 'At the end ({date}), valued at cost, having no price yet: {securities}.',
			startStale: {
				one: 'At the start ({date}), valued at a price more than 1 day old: {securities}.',
				other: 'At the start ({date}), valued at a price more than {count} days old: {securities}.'
			},
			endStale: {
				one: 'At the end ({date}), valued at a price more than 1 day old: {securities}.',
				other: 'At the end ({date}), valued at a price more than {count} days old: {securities}.'
			},
			staleSecurity: '{ticker} (from {date})'
		},

		// The selected year, read down in three blocks
		detail: {
			title: 'In detail: {year}',
			table: 'The year in detail',
			line: 'Line',
			total: 'Total',
			lines: {
				startValue: 'Value at the start',
				flows: 'Money in and out',
				endValue: 'Value at the end',
				averageCapital: 'Average capital',
				share: 'Share of the money',
				interest: 'Interest',
				dividends: 'Dividends',
				revaluations: 'Revaluations',
				'price-movement': 'Price movement',
				'bank-fees': 'Bank fees',
				'wealth-tax': 'Wealth tax',
				'tax-on-gains': 'Tax on gains',
				gain: 'Gain',
				rate: 'Rate',
				contribution: 'Contribution, in points of the total'
			}
		}
	},

	// The Accounts screen. An account is written "Institution · Account" everywhere in the application; this screen, the
	// Portfolio breakdown by account and the account form are the three that give the institution a column or a field of its own.
	accounts: {
		tabs: {
			accounts: 'Accounts',
			institutions: 'Institutions'
		},
		add: 'Add account',
		table: 'Accounts',
		qualifiedName: '{institution} · {name}',
		closedOption: '{name} — closed',
		summary: '{accounts} · {open} · {institutions}',
		footer: '{summary} · {transactions} · {trades}',
		count: {
			one: '1 account',
			other: '{count} accounts'
		},
		openCount: '{count} open',
		institutionCount: {
			one: '1 institution',
			other: '{count} institutions'
		},
		transactionCount: {
			one: '1 transaction',
			other: '{count} transactions'
		},
		tradeCount: {
			one: '1 trade',
			other: '{count} trades'
		},
		columns: {
			name: 'Name',
			institution: 'Institution',
			type: 'Type',
			openingBalance: 'Opening balance',
			actualBalance: 'Actual balance',
			exitTax: 'Exit tax',
			opened: 'Opened',
			closed: 'Closed',
			transactions: 'Transactions',
			trades: 'Trades',
			notes: 'Notes'
		},
		types: {
			'current-account': 'Current account',
			cash: 'Cash',
			'brokerage-cash': 'Brokerage cash',
			'deposit-account': 'Deposit account',
			'term-deposit': 'Term deposit',
			'pension-fund': 'Pension fund',
			voucher: 'Voucher',
			brokerage: 'Brokerage'
		},
		rowMenu: 'What can be done to {name}',
		deleteTitle: 'Delete this account?',
		deleteMessage: 'Delete {name}? This can be undone in History until the file is closed.',
		deleteConfirm: 'Delete account',

		// A deletion refused because something points at the record says what does, where the record is, and never in a modal
		deleteBlockedByTransactions: {
			one: '{name} cannot be deleted: 1 transaction points at it. Set a closing date if you just want to retire it.',
			other: '{name} cannot be deleted: {count} transactions point at it. Set a closing date if you just want to retire it.'
		},
		deleteBlockedByTrades: {
			one: '{name} cannot be deleted: 1 trade points at it. Set a closing date if you just want to retire it.',
			other: '{name} cannot be deleted: {count} trades point at it. Set a closing date if you just want to retire it.'
		},
		deleteBlockedByDividends: {
			one: '{name} cannot be deleted: 1 dividend points at it. Set a closing date if you just want to retire it.',
			other: '{name} cannot be deleted: {count} dividends point at it. Set a closing date if you just want to retire it.'
		},
		form: {
			addTitle: 'Add account',
			editTitle: 'Edit account',
			name: 'Name',
			namePlaceholder: 'e.g. Current account',
			institution: 'Institution',
			institutionNone: 'None',
			institutionChoose: 'Choose an institution',
			institutionOnlyCash: 'A Cash account is money held by nobody, so it has no institution.',
			type: 'Type',
			typeLocked: 'A cash account and a brokerage account cannot become one another. Delete this one and record it again to move it across.',
			openingBalance: 'Opening balance',
			actualBalance: 'Actual balance',
			actualBalanceHint: 'What the institution says the account holds now. The Checks screen compares it with the opening balance plus every transaction.',
			actualBalanceHintCash: 'What you count in cash now. The Checks screen compares it with the opening balance plus every transaction.',
			exitTax: 'Exit tax',
			exitTaxExplanation: 'The rate this fund’s payout would be taxed at. It moves the estimate of what the fund is worth and nothing that was ever recorded.',
			openingDate: 'Opening date',
			closingDate: 'Closing date',
			closingDateHint: 'Empty while the account is open. Filling it in is what retires an account.',
			closingBeforeOpening: 'The closing date cannot be before the opening date.',
			notes: 'Notes',
			nameTaken: 'Another account at this institution already uses this name.',
			nameTakenWithoutInstitution: 'Another account without an institution already uses this name.'
		}
	},

	// The Institutions tab of the Accounts screen. An institution groups accounts and carries a sell fee, and it is created,
	// edited and deleted here and nowhere else.
	institutions: {
		add: 'Add institution',
		table: 'Institutions',
		summary: {
			one: '1 institution',
			other: '{count} institutions'
		},
		footer: '{institutions} · {accounts}',
		accountCount: {
			one: '1 account',
			other: '{count} accounts'
		},
		columns: {
			name: 'Name',
			defaultSellFee: 'Default sell fee',
			accounts: 'Accounts',
			notes: 'Notes'
		},
		rowMenu: 'What can be done to {name}',
		deleteTitle: 'Delete this institution?',
		deleteMessage: 'Delete {name}? This can be undone in History until the file is closed.',
		deleteConfirm: 'Delete institution',
		deleteBlocked: {
			one: '{name} cannot be deleted while an account points at it: {accounts}.',
			other: '{name} cannot be deleted while {count} accounts point at it: {accounts}.'
		},
		form: {
			addTitle: 'Add institution',
			editTitle: 'Edit institution',
			name: 'Name',
			namePlaceholder: 'e.g. Acme Bank',
			defaultSellFee: 'Default sell fee',
			defaultSellFeeExplanation: 'The flat fee charged once per holding when estimating what a position would leave you with. It is required, so type a zero to see gross figures.',
			notes: 'Notes',
			nameTaken: 'An institution with this name is already recorded.'
		}
	},

	// The Transactions screen: the whole history, seven filters over it, and every row edited on the form that recorded it
	transactions: {
		add: 'Add transaction',
		bulkImport: 'Bulk import',
		table: 'Transactions',
		count: {
			one: '1 transaction',
			other: '{count} transactions'
		},
		summaryFiltered: '{shown} of {total} transactions',
		resultCount: {
			one: '1 result',
			other: '{count} results'
		},
		selectedCount: '{count} selected',
		footer: '{results} · {total}',
		footerWithSelection: '{results} · {selected} · {total}',
		columns: {
			date: 'Date',
			account: 'Account',
			description: 'Description',
			amount: 'Amount',
			category: 'Category',
			matched: 'Matched',
			receipt: 'Receipt',
			notes: 'Notes'
		},

		// The Matched column, which is derived and read-only. It names the counterpart of every kind of pairing there is: the
		// other account for a transfer, the security for a trade-matched row, the payslip for a salary or a pension credit.
		matched: {
			counterpart: '⇄ {name}',
			none: '—',
			noneLabel: 'Nothing is paired with this row'
		},

		noCategory: 'no category',
		noNotes: '—',
		select: 'Select {description}',
		selectAll: 'Select every transaction these filters match',
		rowMenu: 'What can be done to {description}',
		deleteTitle: 'Delete this transaction?',
		deleteMessage: 'Delete {description} of {amount}? This can be undone in History until the file is closed.',
		deleteConfirm: 'Delete transaction',
		bulkDelete: 'Delete {count} selected',
		bulkDeleteTitle: 'Delete these transactions?',
		bulkDeleteMessage: {
			one: 'Delete 1 transaction totalling {total}? This can be undone in History until the file is closed.',
			other: 'Delete {count} transactions totalling {total}? This can be undone in History until the file is closed.'
		},
		bulkDeleteConfirm: 'Delete transactions',

		filters: {
			account: 'Account',
			period: 'Period',
			from: 'From',
			to: 'To',
			category: 'Category',
			setBy: 'Set by',
			setByAnything: 'Anything',
			setByRule: 'A rule',
			setByHand: 'By hand',
			amount: 'Amount',
			amountFrom: 'Amount from',
			amountTo: 'Amount to',
			receipt: 'Receipt',
			receiptAny: 'Any',

			// The one place N/A is two entries, the difference being what the row's category expects rather than anything stored
			receiptOptions: {
				pending: 'Pending',
				checked: 'Checked',
				naMissing: 'N/A (missing)',
				naNotRequired: 'N/A (not required)'
			},
			search: 'Search',
			searchPlaceholder: 'Search description…',
			accountAll: 'All'
		},
		form: {
			addTitle: 'Add transaction',
			editTitle: 'Edit transaction',
			account: 'Account',
			accountChoose: 'Choose an account',
			date: 'Date',
			description: 'Description',
			descriptionPlaceholder: 'e.g. TRAVEL EXPENSE REFUND',
			amount: 'Amount',
			amountHint: 'Signed: money out is negative, and zero is a legal amount.',
			category: 'Category',
			receipt: 'Receipt',
			notes: 'Notes',
			saveAndAddAnother: 'Save and add another'
		}
	},

	// Bulk import: one screen and one job, which is getting raw rows in without duplicating anything. Nothing about a paste is
	// inferred — the three controls say what its characters mean, and a row that does not fit them is a row that cannot be read.
	import: {
		cancel: 'Cancel',
		action: {
			one: 'Import 1 transaction',
			other: 'Import {count} transactions'
		},
		summary: '{pasted} · {selected}',
		summaryWithDuplicates: '{pasted} · {selected} · {duplicates}',
		summaryWithUnreadable: '{pasted} · {selected} · {unreadable}',
		summaryWithBoth: '{pasted} · {selected} · {duplicates} · {unreadable}',
		rowCount: {
			one: '1 row pasted',
			other: '{count} rows pasted'
		},
		selectedCount: '{count} selected',
		duplicateCount: {
			one: '1 duplicate',
			other: '{count} duplicates'
		},
		unreadableCount: {
			one: '1 unreadable',
			other: '{count} unreadable'
		},
		upload: 'Upload…',
		uploadReading: 'Reading…',
		uploadTitle: 'Upload an account export',
		uploadChooseFile: 'Choose file…',
		uploadDialogTitle: 'Choose an account export',
		template: 'Template',
		templateSearch: 'Search templates',
		templateSearchPlaceholder: 'Type an institution name',
		templateNoMatch: 'No template is called anything like “{search}”.',
		templateNote: 'Pick a template for your account export.',
		uploadedNotice: {
			one: 'Read 1 row from {fileName}.',
			other: 'Read {count} rows from {fileName}.'
		},

		// The file is refused whole and the paste box is left as it was. A row the template read and the screen cannot is not
		// one of these: it goes into the box and is marked in the preview like any other unreadable row.
		uploadRefusal: {
			notAWorkbook: 'That file is not a spreadsheet this template can read. Nothing has been changed.',
			notAPdf: 'That file is not a PDF this template can read. Nothing has been changed.',
			sheetMissing: 'That workbook carries no sheet called “{sheet}”, which is where this template expects the rows. Nothing has been changed.',
			empty: 'That file holds no rows at all. Nothing has been changed.',
			unreadable: 'That file could not be read. Nothing has been changed.',
			headerMissing: 'The headings this template expects are not in that file. Nothing has been changed.',
			columnMissing: 'That file carries no “{label}” column, which this template needs. Nothing has been changed.',
			noRows: 'The template found its headings and no rows under them. Nothing has been changed.'
		},

		// What the chooser calls the files it offers, named for the shape rather than for the extension
		fileTypes: {
			xlsx: 'Excel workbook',
			csv: 'CSV file',
			pdf: 'PDF document'
		},

		// One entry per template the application ships, each written against a real export of that institution's
		templates: {
			isybank: { name: 'Isybank Excel' },
			ing: { name: 'ING Excel' },
			directa: { name: 'Directa Excel' },
			edenred: { name: 'Edenred Excel' },
			'trade-republic': { name: 'Trade Republic CSV' },
			'unicredit-buddy': { name: 'Unicredit Buddy PDF' }
		},
		replaceTitle: 'Replace what is in the box?',
		replaceMessage: {
			one: 'The paste box already holds 1 row. Uploading replaces it.',
			other: 'The paste box already holds {count} rows. Uploading replaces them.'
		},
		replaceConfirm: 'Replace',
		pasteTitle: 'Paste rows — tab separated',
		pasteLabel: 'Pasted rows',
		pastePlaceholder: 'Paste the three columns straight out of your institution’s export.',
		formatTitle: 'Read these rows as',
		dateFormat: 'Date format',
		decimalSeparator: 'Decimal separator',
		thousandsSeparator: 'Thousands separator',
		formatNote: 'These three start at your Settings values and apply to this paste only. Change one and every row is read again.',
		accountTitle: 'Import into',
		account: 'Account',
		accountChoose: 'Choose an account',
		accountNote: 'The account is chosen once for the whole paste, and only cash accounts are listed — a brokerage account holds no transactions to import.',
		outcomeTitle: 'Outcome',
		outcomePasted: 'Rows pasted',
		outcomeSelected: 'Selected for import',
		outcomeDuplicates: 'Already in the file',
		outcomeUnreadable: 'Cannot be read',
		columnsTitle: 'Expected column order',
		columnsNote: 'Every import uses this order, one row per line with the columns separated by tabs; rearrange the export before pasting if your institution produces something else. A fourth column and beyond is ignored.',
		previewTitle: 'Preview',
		previewEmpty: 'Nothing has been pasted yet. Rows appear here as they are pasted, read exactly as the controls say they should be.',
		table: 'Rows to import',
		columns: {
			date: 'Date',
			description: 'Description',
			amount: 'Amount',
			amountSigned: 'Amount — signed',
			status: 'Status'
		},
		select: 'Import the row pasted on line {line}',
		cannotSelect: 'The row pasted on line {line} cannot be read',
		statusNew: 'new',
		statusDuplicate: 'already imported',
		statusUnreadable: 'cannot be read — {reason}',

		// Why a row cannot be read, as the preview states it beside the row itself
		refusal: {
			columns: {
				one: '1 column, and three are needed',
				other: '{count} columns, and three are needed'
			},
			date: 'the date is not a real day written as {dateFormat}',
			futureDate: 'the date is in the future',
			amount: 'the amount cannot be read with these separators',
			description: 'the description is empty'
		},
		duplicateNotice: {
			one: '1 row is already in the file and has been unselected — tick it anyway if the duplicate is genuine.',
			other: '{count} rows are already in the file and have been unselected — tick one anyway if the duplicate is genuine.'
		},
		unreadableNotice: {
			one: '1 row cannot be read and cannot be ticked: correct it in the paste above, or import without it.',
			other: '{count} rows cannot be read and cannot be ticked: correct them in the paste above, or import without them.'
		}
	},

	// The panel an import states what it would write in, whichever import opened it: the ticks and the two selectors over them
	importRecap: {
		selectLabel: 'Select',
		selectors: {
			writable: 'All that can be written',
			none: 'None'
		}
	},

	// The three receipt states, written the same way wherever they are shown. The stored "na" is never one of them.
	receiptStates: {
		pending: 'Pending',
		checked: 'Checked',
		na: 'N/A'
	},

	// The category picker, and the entries that are not categories: one on a transaction, one on a filter, one on a rule
	categoryPicker: {
		automatic: 'Automatic (let rules decide)',
		uncategorised: 'Uncategorised',
		all: 'All',
		choose: 'Choose a category'
	},

	// The three tabs of the Categories screen: the report, the rules that fill it, and the list both are made of
	categoryTabs: {
		report: 'Report',
		rules: 'Rules',
		list: 'Category list'
	},

	// The six types a category can be, written the same way wherever one is shown
	categoryTypes: {
		income: 'Income',
		expense: 'Expense',
		investment: 'Investment',
		divestment: 'Divestment',
		internal: 'Internal',
		revaluation: 'Revaluation'
	},

	// The category list tab: read-only, alphabetical, and the only place the whole taxonomy is visible at once
	categoryList: {
		table: 'Categories',
		summary: {
			one: '1 category',
			other: '{count} categories'
		},
		footer: '{categories} · {transactions} categorised',
		tracked: 'Receipt tracked',
		columns: {
			name: 'Category',
			type: 'Type',
			receiptTracked: 'Receipt tracked',
			transactions: 'Transactions'
		}
	},

	// The report tab: the categories × years matrix, the one screen that answers where the money goes
	report: {
		table: 'Where the money goes, by category and year',
		range: '{from} – {to}',
		noYears: 'No year has anything in it yet',
		partialYear: {
			one: '1 month so far',
			other: '{count} months so far'
		},
		net: 'Net',
		openCell: 'Show the {category} transactions of {year}',
		openTotal: 'Show every {category} transaction in this table',
		columns: {
			category: 'Category',
			total: 'Total'
		},
		groups: {
			income: 'Income',
			expense: 'Expense',
			internal: 'Internal',
			investments: 'Investments'
		},
		subtotals: {
			income: 'Total income',
			expense: 'Total expense',
			internal: 'Total internal'
		},
		filters: {
			years: 'Years',
			account: 'Account',
			accountAll: 'All'
		},
		years: {
			'last-5': 'Last 5',
			all: 'All'
		}
	},

	// The rules tab: ordered, draggable, numbered, and edited as a session that writes nothing until it is applied
	rules: {
		add: 'Add rule',
		discard: 'Discard changes',
		table: 'Categorisation rules',
		count: {
			one: '1 rule',
			other: '{count} rules'
		},
		summary: {
			one: '1 rule · first match wins · case and accent insensitive',
			other: '{count} rules · first match wins · case and accent insensitive'
		},
		summaryFiltered: '{shown} of {total} rules',
		summaryPending: '{rules} · {pending}',
		pendingCount: {
			one: '1 unapplied change',
			other: '{count} unapplied changes'
		},
		footerApplied: '“Applies to” still counts the list as applied',
		footerPending: '{rules} after these edits · nothing written yet · {applied}',

		// Said under a filtered list, where the handles are off: a rule dropped among visible rows would land among hidden ones
		footerFiltered: '{rules} · clear the filters to reorder',

		// The two filters the list is narrowed by
		filters: {
			search: 'Search',
			searchPlaceholder: 'Search rule or category…',
			appliesTo: 'Applies to',
			appliesToAny: 'Any',
			appliesToNone: 'None'
		},
		reorder: 'Reorder {rule}',
		rowMenu: 'What can be done to {rule}',
		columns: {
			order: 'Order',
			position: '#',
			substring: 'Matches description containing',
			category: 'Category',
			appliesTo: 'Applies to'
		},

		// What a rule is doing that the file does not know about yet
		marker: {
			added: 'added',
			edited: 'edited'
		},

		// What the drag says out loud, for whoever is moving a rule with the keyboard rather than with a pointer
		drag: {
			instructions: 'Press Space to pick a rule up, the arrow keys to move it, Space again to drop it and Escape to leave it where it was.',
			picked: 'Picked up {rule}. It is rule {position} of {of}.',
			over: 'Moving {rule} to position {position} of {of}.',
			dropped: 'Dropped {rule} at position {position} of {of}.',
			cancelled: 'Left {rule} where it was.'
		},
		form: {
			addTitle: 'Add rule',
			editTitle: 'Edit rule',
			substring: 'Matches description containing',
			substringPlaceholder: 'e.g. SUPERMARKET',
			substringHint: 'Matched anywhere in the description, ignoring case and accents.',
			category: 'Category'
		},

		// What applying the draft would do, as the four figures the confirmation states
		apply: {
			action: 'Apply changes',
			title: 'Apply these changes?',
			lead: {
				one: '1 edit in this session. Nothing has been written yet.',
				other: '{count} edits in this session. Nothing has been written yet.'
			},
			figures: 'What will happen to transactions',
			changed: 'Change category',
			lost: 'Lose their category',
			gained: 'Uncategorised → categorised',
			unchanged: 'Unchanged',
			unchangedOf: '{unchanged} of {total}',
			note: 'Hand-set categories are never touched.',
			confirm: 'Apply'
		}
	},

	// The five tabs of the Investments screen. Holdings is entirely derived from the last three, and Securities is what all four point at.
	investmentTabs: {
		holdings: 'Holdings',
		securities: 'Securities · {count}',
		purchases: 'Purchases · {count}',
		sales: 'Sales · {count}',
		dividends: 'Dividends · {count}'
	},

	// The four types a security can be, written the same way wherever one is shown
	securityTypes: {
		stock: 'Stock',
		'stock-etf': 'Stock ETF',
		'bond-etf': 'Bond ETF',
		etc: 'ETC'
	},

	// Where a security is listed. Eurozone only, every amount in the file being EUR.
	exchanges: {
		milan: 'Milan',
		xetra: 'XETRA',
		frankfurt: 'Frankfurt',
		amsterdam: 'Amsterdam',
		paris: 'Paris',
		brussels: 'Brussels',
		lisbon: 'Lisbon',
		madrid: 'Madrid',
		vienna: 'Vienna',
		helsinki: 'Helsinki',
		dublin: 'Dublin',
		athens: 'Athens',
		stuttgart: 'Stuttgart',
		dusseldorf: 'Düsseldorf',
		munich: 'Munich',
		hamburg: 'Hamburg',
		tallinn: 'Tallinn',
		vilnius: 'Vilnius'
	},

	// The Holdings tab: every figure derived, every column read-only, and before the cost of a sale throughout
	holdings: {
		table: 'Holdings',
		summary: '{positions} · {accounts}',
		summaryStale: '{positions} · {accounts} · {stale}',
		positionCount: {
			one: '1 open position',
			other: '{count} open positions'
		},
		accountCount: {
			one: '1 brokerage account',
			other: '{count} brokerage accounts'
		},
		staleCount: {
			one: '1 stale',
			other: '{count} stale'
		},
		columns: {
			security: 'Security',
			type: 'Type',
			account: 'Where',
			value: 'Value',
			gain: 'Gain',
			annualisedReturn: 'Ann. return'
		},
		notAnnualised: 'Less than a year since the first purchase: what this money has earned in that time, not a yearly rate.',
		noPrice: 'none',
		gainWithPercentage: '{gain} · {percentage}',

		// What the columns with nothing to total read, the last row of the table stating every total under its own column
		total: 'Total',
		footerDerived: 'Everything in this table is computed from your purchases, your sales, your dividends and your securities. Value and gain are before the capital-gains tax and the sell fee a sale would cost; the fees and taxes you paid to buy are already in what the positions cost. Gain is price only: the dividends are in the annualised return.',
		footerReturnOmitted: {
			one: '1 position is left out of the annualised return whole: it is oversold, or its security has never been priced.',
			other: '{count} positions are left out of the annualised return whole: they are oversold, or their security has never been priced.'
		},
		select: 'Show the detail of {security}',

		// The detail panel: the facts about the position's history first, and what selling it today would produce after them
		detail: {
			held: 'Held',
			purchased: 'Purchased',
			purchasedLots: {
				one: 'Purchased, 1 lot',
				other: 'Purchased, {count} lots'
			},
			sold: 'Sold',
			avgCost: 'Weighted average cost',
			invested: 'Invested, incl. fees and taxes',
			purchaseCharges: 'Of which purchase fees and taxes',
			purchaseChargesPartlySold: 'Purchase fees and taxes paid',

			// A price belongs to the security and not to this holding, which is why it is stated here and kept on Securities
			latestPrice: 'Latest price',
			lastPriced: 'Last priced',
			annualisedReturn: 'Annualised return',
			returnNotAnnualised: 'Return, not annualised',
			returnExplanation: 'What the money in this position has earned per year, counting when each purchase was made and not just how much went in, and counting every dividend it paid — which the gain does not. Before tax.',
			returnExplanationShort: 'What the money in this position has earned since the first purchase — not a yearly rate, there being less than a year to measure — counting when each purchase was made and not just how much went in, and counting every dividend it paid, which the gain does not. Before tax.',

			// What reached the account, the gross and the tax being on the Dividends tab row by row
			dividends: 'Dividends received, net',
			dividendsNone: 'none',
			ifSoldToday: 'If sold today',
			grossProceeds: 'Gross proceeds',
			sellFee: 'Sell fee, {institution} default',
			taxableGain: 'Taxable gain',
			tax: 'Tax, {rate} — {security} rate',
			netProceeds: 'Net proceeds',
			netGain: 'Net gain',
			caveat: 'Average cost is an approximation, and your broker may match lots differently when it computes the taxable gain. Two things make the figure cautious rather than optimistic: the tax is worked out for this position alone, so a loss on another holding does not reduce it, and the sell fee is charged once per holding.'
		}
	},

	// The Purchases and Sales tabs: the same table, with three columns Sales has and Purchases does not
	trades: {
		addPurchase: 'Add purchase',
		addSale: 'Add sale',
		tablePurchases: 'Purchases',
		tableSales: 'Sales',
		purchaseCount: {
			one: '1 purchase',
			other: '{count} purchases'
		},
		saleCount: {
			one: '1 sale',
			other: '{count} sales'
		},
		securityCount: {
			one: '1 security',
			other: '{count} securities'
		},
		summaryFiltered: '{shown} of {trades}',
		shownCount: '{shown} of {total} shown',
		footerPurchases: '{purchases} · {securities} · fees {fees} · taxes {taxes} · total cost {total}',
		footerSales: '{sales} · {securities} · fees {fees} · taxes {taxes} · net proceeds {total} · realised gain {gain}',
		footerSalesOmitted: {
			one: '{footer}, which leaves out 1 sale with no cost basis behind it',
			other: '{footer}, which leaves out {count} sales with no cost basis behind them'
		},
		columns: {
			date: 'Date',
			security: 'Security',
			account: 'Account',
			quantity: 'Qty',
			unitPrice: 'Unit price',
			fees: 'Fees',
			taxes: 'Taxes',
			totalCost: 'Total cost',
			netProceeds: 'Net proceeds',
			realisedGain: 'Realised gain',
			matched: 'Matched',
			notes: 'Notes'
		},

		// Matched shows the date of the transaction the trade was paired with. A dash is what checks 6 and 7 report.
		matched: {
			date: '⇄ {date}',
			none: '—',
			noneLabel: 'No transaction is paired with this trade'
		},
		noNotes: '—',
		rowMenu: 'What can be done to the {security} trade of {date}',
		deleteTitle: 'Delete this trade?',
		deleteMessage: 'Delete the {security} trade of {date} for {total}? This can be undone in History until the file is closed.',
		deleteConfirm: 'Delete trade',
		filters: {
			security: 'Security',
			securityAll: 'All',
			account: 'Account',
			accountAll: 'All',
			period: 'Period',
			from: 'From',
			to: 'To'
		},
		form: {
			addPurchaseTitle: 'Add purchase',
			addSaleTitle: 'Add sale',
			editPurchaseTitle: 'Edit purchase',
			editSaleTitle: 'Edit sale',
			date: 'Date',
			account: 'Account',
			accountChoose: 'Choose an account',
			security: 'Security',
			securityChoose: 'Choose a security',
			securitySearch: 'ISIN or ticker',
			securitySearchHint: 'Type an ISIN or a ticker. If no security matches, the fields to create one appear below and it is saved with the trade.',
			securityNotFound: '{text} — not found',
			newSecurity: 'New security',
			quantity: 'Quantity',
			unitPrice: 'Unit price',
			fees: 'Fees',
			taxes: 'Taxes',
			taxesHintPurchase: 'What was charged on the purchase itself, such as the financial transaction tax on Italian shares. Zero, not blank, when nothing was.',
			taxesHintSale: 'What the broker actually withheld, from the trade confirmation. Zero, not blank, when nothing was.',
			notes: 'Notes',
			totalCost: 'Total cost',
			netProceeds: 'Net proceeds',
			noBrokerageAccount: 'There is no brokerage account yet. Add one on Accounts, and this form will offer it.'
		},

		// A broker's export read into trades and dividends: the account and the template first, the file second, and a recap before anything is written
		import: {
			action: 'Import from broker…',
			reading: 'Reading…',
			title: 'Import from a broker',
			templateNote: 'Pick a template for your broker’s export. Purchases, sales and dividends are read from the same file.',
			templateSearchPlaceholder: 'Type a broker name',
			account: 'Account',
			accountChoose: 'Choose an account',
			dialogTitle: 'Choose a broker export',

			// One entry per template the application ships
			templates: {
				directa: { name: 'Directa Excel' },
				'trade-republic': { name: 'Trade Republic CSV' }
			},
			recap: {

				// Not "Import from a broker", which is the panel this one opens from: a title says which of the two is up
				title: 'What this export holds',
				subtitle: '{account} · {template} · {fileName}',
				notice: 'Nothing is written until you import. Purchases, sales and dividends are written together, each landing on its own tab.',
				droppedNotice: {
					one: '1 row of the export is not a purchase, a sale or a dividend, and is left out.',
					other: '{count} rows of the export are not purchases, sales or dividends, and are left out.'
				},
				table: 'The trades and dividends this export would write',
				tickAll: 'Import every row that can be written',
				select: 'Import row {line}',
				cannotSelect: 'Nothing can be written from row {line} yet',
				columns: {
					line: 'Row',
					kind: 'Kind',
					total: 'Total',
					status: 'What it would do'
				},
				kinds: {
					purchase: 'Purchase',
					sale: 'Sale',
					dividend: 'Dividend'
				},
				statusNew: 'New',
				statusDuplicate: 'Already recorded',
				statusZeroed: 'not printed, written as 0: {figures}',
				zeroedFigures: {
					fees: 'fees',
					taxes: 'taxes'
				},
				statusRounded: 'unit price rounded to 4 decimals — the trade moves {gross}, the export says {total}',
				statusTickerDiffers: 'matched by ISIN — the export calls it {ticker}',
				statusNewSecurity: 'Not in this file',
				createSecurity: 'Create security…',
				createSecurityLabel: 'Create the security row {line} names',
				createSecuritySubtitle: 'For row {line} of {fileName}',
				recordCount: {
					one: '1 record',
					other: '{count} records'
				},
				rowCount: {
					one: '1 row',
					other: '{count} rows'
				},
				footer: '{ticked} of {rows} ticked.',
				nothingYet: 'Nothing can be written until the securities these rows name are created.',
				nothingToWrite: 'Nothing in this export can be written. Cancel is the way out of it.',
				save: {
					one: 'Import 1 record',
					other: 'Import {count} records'
				},

				// A refusal as a row states it, which is short because it sits in a cell beside the row it is about
				refusals: {
					date: 'The date is not a real day written as {dateFormat}',
					futureDate: 'The date is in the future',
					currency: 'Not stated in EUR',
					securityMissing: 'No ISIN and no ticker',
					quantity: 'The quantity is not above 0 with at most 6 decimals',
					unitPrice: 'The unit price is not above 0 with at most 4 decimals',
					total: 'The amount cannot be read, or does not leave the account on a purchase and reach it on a sale',
					fees: 'The fees are not a figure the account paid',
					taxes: 'The taxes are not a figure the account paid, or are more than the dividend',
					amount: 'The dividend cannot be read, or is not above 0',
					tickerAmbiguous: {
						one: '1 security has this ticker — the row needs an ISIN',
						other: '{count} securities have this ticker — the row needs an ISIN'
					}
				}
			}
		}
	},

	// The Dividends tab: one row per payment, gross and taxes entered, net derived and paired with the institution's transaction
	dividends: {
		add: 'Add dividend',
		table: 'Dividends',
		count: {
			one: '1 dividend',
			other: '{count} dividends'
		},
		footer: '{dividends} · {securities} · gross {gross} · taxes {taxes} · net {net}',
		columns: {
			date: 'Date',
			security: 'Security',
			account: 'Account',
			amount: 'Gross',
			taxes: 'Taxes',
			net: 'Net',
			matched: 'Matched'
		},
		matched: {
			noneLabel: 'No transaction is paired with this dividend'
		},
		rowMenu: 'What can be done to the {security} dividend of {date}',
		deleteTitle: 'Delete this dividend?',
		deleteMessage: 'Delete the {security} dividend of {date} for {amount} gross? This can be undone in History until the file is closed.',
		deleteConfirm: 'Delete dividend',
		form: {
			addTitle: 'Add dividend',
			editTitle: 'Edit dividend',
			security: 'Security',
			securityChoose: 'Choose a security',
			account: 'Account',
			accountChoose: 'Choose an account',
			date: 'Date',
			dateHint: 'The day it was paid, which is the day it was credited — not the ex-date.',
			amount: 'Gross',
			amountHint: 'Before any tax was withheld, from the broker’s statement.',
			taxes: 'Taxes',
			taxesHint: 'What was withheld before the dividend reached the account. Zero, not blank, when nothing was.',
			taxesAboveGross: 'The taxes cannot be more than the gross.',
			notes: 'Notes',
			net: 'Net'
		}
	},

	// The Securities tab: where a security is created and corrected, and where its whole price history lives
	securities: {
		add: 'Add security',
		table: 'Securities',
		option: '{ticker} · {name}',
		summary: '{securities} · {held} held · {sold} fully sold',
		summaryPlain: '{securities}',
		count: {
			one: '1 security',
			other: '{count} securities'
		},
		footer: '{securities} · {sold} no longer held',
		columns: {
			ticker: 'Ticker',
			isin: 'ISIN',
			exchange: 'Exchange',
			type: 'Type',
			taxRate: 'Tax rate',
			held: 'Held',
			trades: 'Trades',
			prices: 'Prices',
			lastPriced: 'Last priced'
		},
		oversold: 'Oversold — no quantity can be stated',
		stalePrice: 'Stale — this security is held and its latest price is older than your staleness threshold',
		neverPriced: 'Never priced — this security is held and is carried at what it cost',
		select: 'Show the price history of {ticker}',
		rowMenu: 'What can be done to {ticker}',
		deleteTitle: 'Delete this security?',
		deleteMessage: {
			one: 'Delete {ticker}? Its 1 price record goes with it. This can be undone in History until the file is closed.',
			other: 'Delete {ticker}? Its {count} price records go with it. This can be undone in History until the file is closed.'
		},
		deleteMessageNoPrices: 'Delete {ticker}? This can be undone in History until the file is closed.',
		deleteConfirm: 'Delete security',
		deleteBlockedByTrades: {
			one: '{ticker} cannot be deleted: 1 trade points at it.',
			other: '{ticker} cannot be deleted: {count} trades point at it.'
		},
		deleteBlockedByDividends: {
			one: '{ticker} cannot be deleted: 1 dividend points at it.',
			other: '{ticker} cannot be deleted: {count} dividends point at it.'
		},
		form: {
			addTitle: 'Add security',
			editTitle: 'Edit security',
			isin: 'ISIN',
			isinPlaceholder: 'e.g. IE00B4L5Y983',
			isinTaken: 'A security with this ISIN is already recorded.',
			ticker: 'Ticker',
			tickerPlaceholder: 'e.g. SWDA',
			tickerHint: 'The code the exchange below lists this security under, not a label of your own: the two together are what a price lookup asks for.',
			exchange: 'Exchange',
			exchangeHint: 'Where this security is quoted. Getting it wrong costs nothing that is recorded — only a quote that does not arrive.',
			name: 'Name',
			namePlaceholder: 'e.g. iShares Core MSCI World',
			type: 'Type',
			taxRate: 'Tax rate',
			taxRateHint: 'Pre-filled from your default. A Bond ETF holding government paper is the one that is not the default, carrying a blend below the ordinary rate. Check it: it is the tax taken off this holding in net worth and in every year on Returns, so a wrong rate misstates them all.',
			notes: 'Notes'
		}
	},

	// The price history of one security: its records newest first, and the only place a price is recorded, corrected or deleted by hand
	prices: {
		// The button says one word, the panel around it saying which list it adds to; what a screen reader reads is the whole of it
		add: 'Add',
		addLabel: 'Add price',
		table: 'Price history',
		heading: 'Price history',
		records: {
			one: '1 record',
			other: '{count} records'
		},
		empty: 'Nothing has been priced yet. Add a price, or fetch one with Update prices.',
		footer: '{count} · {range}',
		range: '{from} – {to}',
		columns: {
			date: 'Date',
			value: 'Value',
			source: 'Source'
		},
		sources: {
			manual: 'manual',
			fetched: 'fetched'
		},
		rowMenu: 'What can be done to the price of {date}',
		deleteTitle: 'Delete this price?',
		deleteMessage: 'Delete the price of {date}, {value}? This can be undone in History until the file is closed.',
		deleteConfirm: 'Delete price',
		historyMenu: 'What can be done to the whole price history of {ticker}',
		clearAll: 'Delete all prices',
		clearAllTitle: 'Delete the whole price history?',
		clearAllMessage: {
			one: 'Delete the 1 price record of {ticker}? This can be undone in History until the file is closed.',
			other: 'Delete all {count} price records of {ticker}? This can be undone in History until the file is closed.'
		},
		clearAllMessageMixed: {
			one: 'Delete the 1 price record of {ticker}? This can be undone in History until the file is closed.',
			other: 'Delete all {count} price records of {ticker}? The ones you typed by hand go with them. This can be undone in History until the file is closed.'
		},
		clearFetched: 'Delete fetched prices',
		clearFetchedTitle: 'Delete every fetched price?',
		clearFetchedMessage: {
			one: 'Delete the 1 price record of {ticker} that a price update wrote? What you typed by hand stays. This can be undone in History until the file is closed.',
			other: 'Delete all {count} price records of {ticker} that a price update wrote? What you typed by hand stays. This can be undone in History until the file is closed.'
		},
		form: {
			addTitle: 'Add price',
			editTitle: 'Edit price',
			subtitle: '{ticker} — one price per day, and a second one for a day replaces it',
			date: 'As of',
			value: 'Value',
			replaces: 'This day already holds {value}, and saving replaces it.'
		}
	},

	// The modal the *Update prices* button opens: which securities, how far back, what came back, and what writing it would do
	updatePrices: {
		button: 'Update prices',
		title: 'Update prices',
		fetching: 'Fetching prices',
		fetched: 'Prices fetched',
		providerName: 'Yahoo Finance',
		steps: {
			choose: '1 Choose',
			fetch: '2 Fetch and review'
		},

		// Said on the page that sends, beside the listings it will send and the column of first days that goes with them
		whatLeaves: 'Fetching sends each ticked security’s ticker and exchange to {provider} — and, where more than the latest quote is asked for, the day in the Ask from column — and nothing else: never the ISIN, never an amount, a quantity or an account.',

		// How far back, which is one question with three answers and covers every ticked security
		spanLegend: 'How far back',
		spans: {
			latest: 'Latest quote only',
			latestNote: 'One figure per security, whatever day the provider has it for. This is what keeps an open file current.',
			sinceLast: 'Since the last price',
			sinceLastNote: 'From the day after each security’s most recent price. One with no price at all is asked from its first purchase.',
			wholeHistory: 'The whole history',
			wholeHistoryNote: 'From each security’s first purchase to today, or to its last sale where the position is closed. This is what fills a history in, and it asks for years of days at a time.'
		},

		select: 'Select',
		selectors: {
			all: 'All',
			none: 'None',
			held: 'Held',
			neverPriced: 'Never priced',
			stale: 'Stale',
			writable: 'All that can be written'
		},
		selectAll: 'Ask about every security',
		askAbout: 'Ask about {ticker}',
		tickAll: 'Write every security that can be written',
		write: 'Write the prices fetched for {ticker}',
		cannotWrite: 'Nothing to write for {ticker}',

		chooseTable: 'Securities to ask about',
		reviewTable: 'What came back',
		columns: {
			security: 'Security',
			lastPrice: 'Last price',
			pricedOn: 'Priced on',
			askFrom: 'Ask from',
			days: 'Days',
			quote: 'Newest quote',
			quoteDate: 'Quote is for',
			cameBack: 'What came back'
		},
		neverPriced: 'never priced',
		notHeld: 'no longer held',
		latestOnly: 'latest quote',
		securityCount: {
			one: '1 security',
			other: '{count} securities'
		},
		dayCount: {
			one: '1 day to ask for',
			other: '{count} days to ask for'
		},
		chooseFooter: '{securities} ticked · {days}',
		fetch: 'Fetch {securities}',
		fetchDays: 'Fetch {securities} · {days}',

		// How far the running pass has got, which a file asked day by day is slow enough to need
		progress: '{done} of {total} asked · {ticker}',
		progressAsked: '{done} of {total} asked',
		stillRunning: 'Nothing is written while the pass runs.',
		queued: 'queued',
		asking: 'asking…',
		notAsked: 'not asked for',

		// What one row says came back, which is what writing it would do to the file
		daysBack: {
			one: '1 day',
			other: '{count} days'
		},
		newDays: {
			one: '1 new',
			other: '{count} new'
		},
		replacedDays: {
			one: '1 replaces',
			other: '{count} replace'
		},
		unchangedDays: {
			one: '1 unchanged',
			other: '{count} unchanged'
		},
		droppedDays: {
			one: '1 dropped',
			other: '{count} dropped'
		},
		showReplacements: 'Show the days that change',
		hideReplacements: 'Hide the days that change',
		replacementsTitle: {
			one: 'The day that changes',
			other: 'The {count} days that change'
		},
		replacementNow: 'now {value} · {source}',

		referenceDate: 'Provider reference date {date}',
		reviewFooter: '{writes} over {securities} · {replaced} · {rest}',
		writeCount: {
			one: '1 price to write',
			other: '{count} prices to write'
		},
		replacedNone: 'every day is new',
		replaced: '{count} replace a different value, {manual}',
		replacedManual: {
			one: '1 of them typed by hand',
			other: '{count} of them typed by hand'
		},
		unchangedAndDropped: '{unchanged} · {dropped}',
		unchangedCount: {
			one: '1 day unchanged',
			other: '{count} days unchanged'
		},
		droppedCount: {
			one: '1 day dropped',
			other: '{count} days dropped'
		},

		changeOptions: '← Change options',
		retry: {
			one: 'Retry the 1 that failed',
			other: 'Retry the {count} that failed'
		},
		canRetry: 'can be retried',

		// Cancelling a running pass, which throws away what is already on screen
		stopTitle: 'Stop fetching?',
		stopMessage: 'The pass is not finished. Closing now discards the prices already fetched, including the ones you can see — nothing has been written, and every price the file holds still stands.',
		stopConfirm: 'Stop and close',
		stopCancel: 'Keep fetching',

		problems: 'Nothing to write for these — they keep the prices they have',
		reasons: {
			noQuote: 'the provider has no quote for it',
			futureDate: 'could not be fetched — the quote is dated in the future',
			notPositive: 'could not be fetched — the quote is zero or less',
			notEuro: 'could not be fetched — quoted in {currency}, not EUR',
			noCurrency: 'could not be fetched — the provider stated no currency',
			failed: 'could not be fetched — {message}'
		},
		passFailed: 'The price pass could not be started.',
		nothingToWrite: 'Nothing came back that can be written. Every price the file holds still stands, and fetching again is the remedy — as is typing a price in by hand.',
		confirm: {
			one: 'Write 1 price',
			other: 'Write {count} prices'
		},
		close: 'Close',
		wrote: {
			one: '1 price written.',
			other: '{count} prices written.'
		}
	},

	// The two tabs of the Salaries screen. Contracts is the denominator every figure on Payslips divides by, which is why they sit together.
	salaryTabs: {
		payslips: 'Payslips',
		contracts: 'Contracts · {count}'
	},

	// The Contracts tab. A contract is never retired, only ended: it stays in the selector and keeps its payslips and its years.
	contracts: {
		table: 'Contracts',
		add: 'Add contract',
		selector: 'Contract',
		select: 'Show the payslips of {name}',
		count: {
			one: '1 contract',
			other: '{count} contracts'
		},
		payslipCount: {
			one: '1 payslip',
			other: '{count} payslips'
		},
		yearCount: {
			one: '1 year',
			other: '{count} years'
		},
		range: '{from} – {to}',
		summary: '{contracts} · {payslips} · {range}',
		summaryWithoutPayslips: '{contracts} · {payslips}',
		footer: '{contracts} · {ended} · {payslips}',
		endedNone: 'none ended',
		ended: {
			one: '1 ended',
			other: '{count} ended'
		},

		// The terms the payslips of the selected contract are read against, stated under the heading
		terms: '{name} · {months} · {hours}',
		monthsPerYear: {
			one: '1 month per year',
			other: '{count} months per year'
		},
		hoursPerDay: '{hours} hours per day',
		columns: {
			name: 'Employer',
			monthsPerYear: 'Months / year',
			hoursPerDay: 'Hours / day',
			startDate: 'Start',
			endDate: 'End',
			payslips: 'Payslips',
			notes: 'Notes'
		},
		rowMenu: 'Actions for {name}',
		deleteTitle: 'Delete this contract?',
		deleteMessage: '{name} will be removed, and the working days recorded against its years with it. This can be undone in History until the file is closed.',
		deleteConfirm: 'Delete contract',
		deleteBlocked: {
			one: '{name} cannot be deleted while 1 payslip points at it. Delete it first.',
			other: '{name} cannot be deleted while {count} payslips point at it. Delete them first.'
		},
		form: {
			addTitle: 'Add contract',
			editTitle: 'Edit contract',
			name: 'Employer',
			namePlaceholder: 'e.g. Acme Inc.',
			nameTaken: 'There is already a contract with this employer.',
			monthsPerYear: 'Months per year',
			monthsPerYearHint: 'It may be thirteen or fourteen where the year carries extra months of pay.',
			hoursPerDay: 'Hours per day',
			startDate: 'Start date',
			endDate: 'End date',
			endDateHint: 'Left empty while the contract is running.',
			endBeforeStart: 'The end date cannot be before the start date.',

			// Narrowing is what is refused; widening is always fine, and is what an employer extending a contract looks like
			narrowedPastPayslips: {
				one: 'These dates would leave 1 payslip outside the contract: {months}. Delete it first, or leave the dates as they are.',
				other: 'These dates would leave {count} payslips outside the contract: {months}. Delete them first, or leave the dates as they are.'
			},
			narrowedPastYears: {
				one: 'These dates would leave the working days recorded for {years} outside the contract. Clear that year first, or leave the dates as they are.',
				other: 'These dates would leave the working days recorded for {years} outside the contract. Clear those years first, or leave the dates as they are.'
			},
			notes: 'Notes'
		}
	},

	// The Payslips tab: the per-year table above, the payslips of the selected year below, and the two charts over every year of the contract
	payslips: {
		add: 'Add payslip',
		yearTable: 'Per year',
		table: 'Payslips of {year}',
		monthOfYear: '{month}/{year}',

		// How a payslip is named away from its own table: in the Matched column, and in everything checks 4 and 5 report
		periodWithLabel: '{month} · {label}',

		// The two ends of a contribution period longer than one month
		periodRange: '{from} – {to}',

		yearColumns: {
			year: 'Year',
			payslipCount: 'Payslips',
			yearContractGross: 'Annual contract gross',
			totalGross: 'Total gross',
			totalNetSalary: 'Total net salary',
			workingDays: 'Working days',
			grossPerHour: 'Gross / hour',
			netPerHour: 'Net / hour'
		},
		columns: {
			month: 'Month',
			label: 'Label',
			contractGross: 'Contract gross',
			gross: 'Gross',
			netPayment: 'Net payment',
			refunds: 'Refunds',
			carPayment: 'Car',
			netSalary: 'Net salary',
			pensionFund: 'Pension fund',
			notes: 'Notes'
		},

		// The three credits in the one column they reach the fund through, in the order the form asks for them
		pensionFundSum: '{employee} + {employer} + {severance}',

		// The one delete that is not confirmed: the record is the form, so saving it empty puts the year back where it was
		selectYear: 'Show the payslips of {year}',
		editWorkingDays: 'Edit the working days of {year}',
		workingDaysTitle: 'Working days',
		workingDaysSubtitle: 'the year {year} of this contract',
		workingDaysClears: 'Leave this empty and the year goes back to having no working days recorded.',
		yearFooter: '{years} · {payslips} · {days}',
		workingDaysMissing: {
			one: '1 year without working days',
			other: '{count} years without working days'
		},
		workingDaysComplete: 'every year has its working days',
		rowMenu: 'Actions for the payslip of {month}',
		deleteTitle: 'Delete this payslip?',
		deleteMessage: 'The payslip of {month} for {net} will be removed. This can be undone in History until the file is closed.',
		deleteConfirm: 'Delete payslip',

		// The two charts, side by side, covering every year of the contract
		charts: {
			averages: 'Average per month, per year',
			averageGross: 'average gross',
			averageNet: 'average net',
			totals: 'Totals per year',
			totalGross: 'gross',
			totalNet: 'net salary',
			contractLine: 'contract × months',

			// The three stretches both charts are read over. A point here is a year, so these count years rather than name spans.
			window: {
				label: 'Years shown',
				'last-5': 'Last 5',
				'last-10': 'Last 10',
				all: 'All'
			}
		},
		form: {
			addTitle: 'Add payslip',
			editTitle: 'Edit payslip',
			year: 'Year',
			month: 'Month',
			monthOutsideContract: 'The contract does not cover {month}.',
			label: 'Label',
			labelPlaceholder: 'e.g. 13th month',
			contractGross: 'Contract gross',
			gross: 'Gross',
			netPayment: 'Net payment',
			refunds: 'Refunds',
			carPayment: 'Car',
			pensionSection: 'Pension fund',
			employeeContribution: 'Employee',
			employerContribution: 'Employer',
			severanceContribution: 'TFR',
			netSalary: 'Net salary',
			netSalaryHint: 'Derived: net payment − refunds + car.',
			notes: 'Notes'
		},

		// Reading a payslip document onto the form. Nothing here writes a payslip: what a document was read as is what the
		// *Add payslip* form opens on, and the payslip exists once that form is saved.
		import: {
			action: 'Import payslip…',
			reading: 'Reading…',
			title: 'Import payslips',
			dialogTitle: 'Choose one or more payslips',
			chooseFile: 'Choose documents…',

			// The one place the number of documents can be said before the chooser opens, the chooser itself being the system's
			templateNote: 'Pick the template your payslips were printed on. You can choose several documents at once, and they are all read under this one template.',
			templateSearchPlaceholder: 'Type an employer name',
			notice: 'Read from {fileName}. Check every figure before saving.',
			noticeWithMissing: 'Read from {fileName}. Not found on it: {figures}. Check every figure before saving.',

			// The document is refused whole and the screen is left as it was. A figure the template did not find is not one of
			// these: it is an empty field on the form, named in the notice above it.
			refusal: {
				noText: 'That document prints no text at all, so there is nothing to read. A scan of a payslip is a picture of one. Nothing has been changed.',
				periodMissing: 'The line naming the month and the year is not in that document, so this template does not describe it. Nothing has been changed.',
				yearOutsideContract: 'That payslip is for {year}, which is outside {contract}. Nothing has been changed.'
			},

			// One entry per template the application ships, each written against a real payslip of that employer's
			templates: {
				'reply-italy': { name: 'Reply Italy PDF' }
			},

			// What a payslip a document says carries a name is called. The form's own shorthand for one is a payroll's and
			// says nothing to anybody reading the Payslips table, so the application names it and the document only says which.
			labels: {
				thirteenth: '13th'
			},

			// Several documents at once, which open a recap instead of a form: one row per document, a tick on each, one save
			batch: {

				// Not "Import payslips", which is the panel this one opens from: a title says which of the two is up
				title: 'What these documents hold',
				subtitle: '{contract} · {template} · {documents}',
				documentCount: {
					one: '1 document',
					other: '{count} documents'
				},
				payslipCount: {
					one: '1 payslip',
					other: '{count} payslips'
				},

				// The recap has nothing to type into, so what a document did not print is written as a zero and said so here
				notice: 'Nothing is written until you save. A figure a document did not print is written as 0 — the last column says how many — and is corrected on the payslip’s own form afterwards.',

				table: 'The payslips these documents would write',
				tickAll: 'Write every document that can be written',
				select: 'Write the payslip read from {document}',
				cannotSelect: 'Nothing can be written from {document}',
				columns: {
					document: 'Document',
					status: 'What it would do'
				},
				statusNew: 'New',
				statusDuplicate: 'Already recorded',
				statusDuplicateInSelection: 'Same as a row above',
				statusZeroed: {
					one: '1 figure was not printed and is written as 0',
					other: '{count} figures were not printed and are written as 0'
				},
				footer: '{ticked} of {documents} ticked.',
				nothingToWrite: 'Nothing in this selection can be written. Cancel is the way out of it.',
				save: {
					one: 'Save 1 payslip',
					other: 'Save {count} payslips'
				},

				// A refusal as a row states it, which is short because it sits in a cell beside the document it is about
				refusals: {
					noText: 'Prints no text at all — a scan of a payslip, not a payslip',
					periodMissing: 'No line naming the month: not a document this template describes',
					yearOutsideContract: '{year} is outside this contract',
					monthOutsideContract: 'That month is outside this contract',
					grossMissing: 'Not printed: {figures} — and a gross may not be zero',
					notAPdf: 'Not a PDF that can be opened',
					unreadable: 'Could not be read off the disk'
				},

				// The one refusal the whole selection takes, nothing having been read for it
				tooMany: 'That is {count} documents, and an import reads at most {limit} at a time. Nothing has been changed.'
			}
		}
	},

	// What is said when something on screen has not been written and the user is leaving anyway. There is no *apply*
	// here, and no *import*.
	// The Update screen, and the bar that recaps it on every other one
	update: {
		start: 'Start update',
		startAnother: 'Start another update',
		end: 'End update',
		finish: 'Finish update',
		backToUpdate: 'Back to update',
		progress: '{handled}/{total}',

		idle: {
			latest: 'The latest transaction in the file is dated {date}.',
			latestAge: {
				one: 'The latest transaction in the file is dated {date}, {count} day ago.',
				other: 'The latest transaction in the file is dated {date}, {count} days ago.'
			},
			noTransactions: 'No transaction has been recorded yet.',
			explanation: 'An update walks through each open account, then prices, payslips, categories, receipts and checks. You can leave it at any point and come back to it for as long as the file is open.'
		},

		summary: {
			title: 'The update is over',
			added: 'It added {transactions}, {trades}, {dividends}, {prices} and {payslips}.',
			nothingAdded: 'It added nothing to the file.',
			transactions: {
				one: '{count} transaction',
				other: '{count} transactions'
			},
			trades: {
				one: '{count} trade',
				other: '{count} trades'
			},
			dividends: {
				one: '{count} dividend',
				other: '{count} dividends'
			},
			prices: {
				one: '{count} price',
				other: '{count} prices'
			},
			payslips: {
				one: '{count} payslip',
				other: '{count} payslips'
			},
			checksFailing: {
				one: '{count} check is still failing.',
				other: '{count} checks are still failing.'
			},
			checksPassing: 'Every check passes.'
		},

		heading: {
			done: '{count} done',
			skipped: '{count} skipped',
			toGo: '{count} to go',
			progressLabel: 'Steps done or skipped'
		},

		endConfirmation: {
			title: 'End this update?',
			message: {
				one: '{count} step is still open. Everything you imported or typed stays in the file; only the list of what you have been through is dropped.',
				other: '{count} steps are still open. Everything you imported or typed stays in the file; only the list of what you have been through is dropped.'
			},
			stay: 'Keep going'
		},

		groups: {
			accounts: 'Accounts',
			following: 'Then'
		},

		// A line of a heading, said as a sentence once the step is open
		sentence: '{line}.',

		// What a step's mark is read as, the mark itself being a character
		states: {
			done: 'Done',
			skipped: 'Skipped',
			mismatch: 'Does not match',
			toDo: 'To do'
		},

		steps: {
			prices: 'Prices',
			payslips: 'Payslips',
			categories: 'Categories',
			receipts: 'Receipts',
			checks: 'Checks'
		},

		// The one line a step's heading carries, which the bar repeats
		lines: {
			skipped: 'Skipped · {line}',
			balanceMatches: 'Balance matches',
			balanceMatchesAdded: {
				one: '{count} transaction added, balance matches',
				other: '{count} transactions added, balance matches'
			},
			balanceOff: 'Balance off by {difference}',
			balanceToCheck: {
				one: '{count} transaction added, balance still to check',
				other: '{count} transactions added, balance still to check'
			},
			latestTransaction: 'Last transaction {date}',
			noTransactions: 'No transactions yet',
			recordsAdded: {
				one: '{count} trade or dividend added',
				other: '{count} trades and dividends added'
			},
			paymentsWaiting: {
				one: '{count} payment with no trade or dividend',
				other: '{count} payments with no trade or dividend'
			},
			latestTrade: 'Last trade {date}',
			noTrades: 'No trades yet',
			afterAccounts: 'After the accounts',
			prices: {
				one: '{count} security has no recent price',
				other: '{count} securities have no recent price'
			},
			pricesNone: 'Every price is recent',
			payslips: {
				one: '{count} salary has no payslip',
				other: '{count} salaries have no payslip'
			},
			payslipsNone: 'No salary is waiting for a payslip',
			categories: {
				one: '{count} transaction has no category',
				other: '{count} transactions have no category'
			},
			categoriesNone: 'Every transaction has a category',
			receipts: {
				one: '{count} transaction has no receipt state',
				other: '{count} transactions have no receipt state'
			},
			receiptsNone: 'No receipt is missing',
			checks: {
				one: '{count} check is failing',
				other: '{count} checks are failing'
			},
			checksNone: 'Every check passes'
		},

		transactions: {
			importTitle: 'Import transactions',
			importFrom: 'Download them from {institution}’s site, from {date} onwards. Rows already in the file are recognised and left out.',
			addTitle: 'Add transactions',
			addSince: 'What you spent or withdrew since {date}.',
			added: {
				one: '{count} transaction added.',
				other: '{count} transactions added.'
			},
			openImport: 'Open bulk import',
			importMore: 'Import more',
			add: 'Add transaction',
			addAnother: 'Add another'
		},

		balance: {
			title: 'Check the balance',
			prompt: 'Type the balance {institution} shows now. It is compared with your transactions.',
			promptCash: 'Count what is in it and type the total. It is compared with your transactions.',
			field: 'Balance now',
			save: 'Save balance',
			matches: 'It matches your transactions: {balance}.',
			off: 'Off by {difference}. Your transactions give {derived}.',
			offImportFirst: 'Import the new ones first.',
			offCheckRows: 'One is missing or wrong.',
			showTransactions: 'Show its transactions'
		},

		// Over the notes the account carries, which are the user's own words
		notes: 'Notes',

		trades: {
			title: 'Import trades',
			waiting: {
				one: '{count} payment at {institution} has no matching trade or dividend yet.',
				other: '{count} payments at {institution} have no matching trade or dividend yet.'
			},
			prompt: 'Purchases, sales and dividends, from the file {institution} lets you download. The latest trade in the file is dated {date}.',
			promptNone: 'Purchases, sales and dividends, from the file {institution} lets you download. The account holds no trade yet.',
			action: 'Import from broker'
		},

		// The five that follow: what each asks for and the button that goes there
		following: {
			prices: {
				title: 'Update prices',
				action: 'Update prices'
			},
			payslips: {
				title: 'Import payslips',
				action: 'Import payslip'
			},
			categories: {
				title: 'Categorise what no rule matched',
				action: 'Show them'
			},
			receipts: {
				title: 'Check the receipts',
				action: 'Show them'
			},
			checks: {
				title: 'Look at what still fails',
				action: 'Open Checks'
			},
			afterAccounts: 'Nothing so far. This is worth a look once every account has its transactions.'
		},

		skip: {
			nothing: 'Nothing to update, skip',
			anyway: 'Skip for this update',
			skipped: 'Skipped in this update.',
			undo: 'Undo skip'
		},

		bar: {
			label: 'Update in progress',
			progress: 'Update {handled}/{total}',
			next: 'Next: {step}',
			finished: 'Everything has been gone through'
		}
	},

	unsavedDraft: {
		rules: {
			title: 'These changes have not been applied',
			message: 'The rule list has been edited and nothing has been written. Leaving now throws those edits away.',
			discard: 'Discard changes'
		},
		import: {
			title: 'These rows have not been imported',
			message: 'The paste box still holds rows and nothing has been written to the file. Leaving now throws them away.',
			discard: 'Discard rows'
		},
		stay: 'Stay'
	},

	// What a close says when the file never took the changes the session is ending with. It is the write failure again, at the one
	// moment where carrying on in memory is not on offer, so it states the file, what the system said and what closing costs.
	unwrittenChanges: {
		title: 'Your last changes have not been saved',
		message: '{name} could not be written, so the most recent changes are still only in memory.',
		consequence: 'Closing now throws those changes away. Staying keeps them, and the file can be written once whatever stopped it has been put right.',
		discard: 'Discard changes and close',
		stay: 'Stay'
	},

	// The preferences, which belong to the installation and not to the open file
	settings: {
		preferenceCount: {
			one: '1 preference',
			other: '{count} preferences'
		},
		scopeTitle: 'These settings belong to Spiccioli, not to the open file.',
		scopeExplanation: 'They are stored with the application and apply to every file you open.',
		formats: 'Formats',
		thresholds: 'Thresholds',
		file: 'File',
		diagnostics: 'Diagnostics',
		dateFormat: 'Date format',
		decimalSeparator: 'Decimal separator',
		thousandsSeparator: 'Thousands separator',
		separatorsMustDiffer: 'The decimal and thousands separators must differ, so this one was not applied.',
		separators: {
			comma: ', comma',
			dot: '. dot',
			space: 'space',
			none: 'none'
		},
		defaultTaxRate: 'Default tax rate',
		priceStalenessDays: 'Stale price after',
		pensionRevaluationMonths: 'Revalue pension every',
		receiptPendingMonths: 'Receipt pending for',
		transferMatchWindowDays: 'Transfer match window',
		transferMatchBackwardDays: 'Receiving leg may precede by',
		tradeMatchWindowDays: 'Trade match window',
		pensionContributionMonths: 'Pension fund credits',
		pensionContributionDelayMonths: 'Pension credit arrives within',
		backupCount: 'Backups kept',
		logLevel: 'Log level',

		// What each level lets through, said as what is written rather than as a threshold: the list is read top to bottom and
		// every entry of a level includes the ones above it
		logLevels: {
			error: 'Errors only',
			warn: 'Warnings and errors',
			info: 'Info, warnings and errors',
			debug: 'Everything, tracing included'
		},

		// How long one contribution period is, written as how often the fund credits
		pensionContributionPeriods: {
			one: 'Every month',
			other: 'Every {count} months'
		},
		units: {
			days: 'days',
			months: 'months'
		},
		dataFile: 'Data file',
		backupFolder: 'Backup folder',
		logFolder: 'Log folder',
		pathUnknown: 'No file is open',

		// A path the main process could not be asked for, which is a bridge that did not answer rather than a file that is not open
		pathUnavailable: 'Not available'
	},

	// What a field says when it will not take a value. The message sits where the offending value is, and never in a modal.
	field: {
		required: 'This is required.',
		tooLow: 'This cannot be less than {minimum}.',
		tooHigh: 'This cannot be more than {maximum}.'
	},

	// What a form and a table say wherever they appear, since neither wording belongs to one screen
	form: {
		save: 'Save',
		optional: 'optional'
	},

	// What a chart says for itself, wherever it is drawn
	chart: {
		// The value axis writes an amount at the coarsest scale it is short at, so that a tick is one line and never wraps
		axisThousands: 'k',
		axisMillions: 'M'
	},

	table: {
		// A column a record's type cannot carry: a field that cannot be filled rather than one nobody got round to
		notApplicable: '—',

		// A figure that cannot be evaluated: not meaningful, the mark statements use. Never zero, never blank, and never the word undefined.
		undefined: 'n/m'
	},

	// What a paged table's pager says, wherever one is: the transactions list and a security's price history. The four steps are
	// drawn as glyphs and are named here rather than lettered, the name being what the keyboard and a reading get; how long a page
	// is is said by none of them.
	pager: {
		label: 'Pages',
		of: 'of {pages}',
		goTo: 'Go to page',
		first: 'First page',
		previous: 'Previous page',
		next: 'Next page',
		last: 'Last page'
	},

	// A line a screen puts above its list to say what it would not do. It is never a modal and it never blocks.
	notice: {
		dismiss: 'Dismiss'
	},

	rowMenu: {
		nothingToDo: 'Nothing to do here',
		edit: 'Edit',
		duplicate: 'Duplicate',
		delete: 'Delete'
	},

	dialog: {
		cancel: 'Cancel'
	},

	filters: {
		clear: 'Clear filters'
	},

	// What the file has to say while it is open, on whichever screen the user is on
	session: {
		saved: 'Saved {time}',
		retrying: 'Could not save — retrying, attempt {attempt} of {attempts}',
		retryingExplanation: 'The file could not be written. Trying again — your work is here and nothing has been lost.',
		saveFailed: 'The file could not be written',
		externalModification: {
			one: 'This file was changed while you had it open. That version has been saved to the backup folder as {name}, and your work has been kept. That copy is the one backup kept there, so it will be rotated out in time — move it somewhere else if you want to keep it.',
			other: 'This file was changed while you had it open. That version has been saved to the backup folder as {name}, and your work has been kept. That copy is one of the {count} backups kept there, so it will be rotated out in time — move it somewhere else if you want to keep it.'
		},
		externalModificationNotCopied: 'This file was changed while you had it open, and the version that was on disk could not be copied to the backup folder: {message}. Your work has been kept and the next save overwrites that version.',
		closingBackupFailed: 'The backup of the file you just closed could not be written: {message}',
		dismiss: 'Dismiss'
	},

	// Every change to the open file, and the way back through them. A single record is named and several are counted.
	history: {
		empty: 'Nothing has been changed since this file was opened. Every change made from here on is listed here, and can be undone until the file is closed.',
		summary: {
			one: '{count} change since the file was opened',
			other: '{count} changes since the file was opened'
		},
		summaryUndone: '{changes} · {undone} undone',
		summaryTrimmed: {
			one: 'The last change',
			other: 'The last {count} changes'
		},
		undo: 'Undo',
		redo: 'Redo',
		goBack: 'Go back to here',
		goBackTo: 'Go back to: {change}',
		redoUpTo: 'Redo up to here',
		redoUpToChange: 'Redo up to: {change}',
		current: 'Now',
		undone: 'Undone',

		// A change that touched more than one kind of record says so for each
		alsoChanged: '{changes} · {change}',
		opened: 'The file as it was opened',
		earliest: 'The earliest point that can be gone back to',

		names: {
			price: '{security} of {date}',
			transaction: '{description}, {amount}',
			purchase: '{security}, purchase of {date}',
			sale: '{security}, sale of {date}',
			dividend: '{security} of {date}',
			contractYear: '{year}, {contract}',
			payslip: '{period}, {contract}'
		},

		changes: {
			institutions: {
				added: {
					one: 'Added institution {name}',
					other: 'Added {count} institutions'
				},
				edited: {
					one: 'Edited institution {name}',
					other: 'Edited {count} institutions'
				},
				deleted: {
					one: 'Deleted institution {name}',
					other: 'Deleted {count} institutions'
				}
			},
			accounts: {
				added: {
					one: 'Added account {name}',
					other: 'Added {count} accounts'
				},
				edited: {
					one: 'Edited account {name}',
					other: 'Edited {count} accounts'
				},
				deleted: {
					one: 'Deleted account {name}',
					other: 'Deleted {count} accounts'
				}
			},
			securities: {
				added: {
					one: 'Added security {name}',
					other: 'Added {count} securities'
				},
				edited: {
					one: 'Edited security {name}',
					other: 'Edited {count} securities'
				},
				deleted: {
					one: 'Deleted security {name}',
					other: 'Deleted {count} securities'
				}
			},
			prices: {
				added: {
					one: 'Added price {name}',
					other: 'Added {count} prices'
				},
				edited: {
					one: 'Edited price {name}',
					other: 'Edited {count} prices'
				},
				deleted: {
					one: 'Deleted price {name}',
					other: 'Deleted {count} prices'
				}
			},
			transactions: {
				added: {
					one: 'Added transaction {name}',
					other: 'Added {count} transactions'
				},
				edited: {
					one: 'Edited transaction {name}',
					other: 'Edited {count} transactions'
				},
				deleted: {
					one: 'Deleted transaction {name}',
					other: 'Deleted {count} transactions'
				}
			},
			trades: {
				added: {
					one: 'Added trade {name}',
					other: 'Added {count} trades'
				},
				edited: {
					one: 'Edited trade {name}',
					other: 'Edited {count} trades'
				},
				deleted: {
					one: 'Deleted trade {name}',
					other: 'Deleted {count} trades'
				}
			},
			dividends: {
				added: {
					one: 'Added dividend {name}',
					other: 'Added {count} dividends'
				},
				edited: {
					one: 'Edited dividend {name}',
					other: 'Edited {count} dividends'
				},
				deleted: {
					one: 'Deleted dividend {name}',
					other: 'Deleted {count} dividends'
				}
			},
			contracts: {
				added: {
					one: 'Added contract {name}',
					other: 'Added {count} contracts'
				},
				edited: {
					one: 'Edited contract {name}',
					other: 'Edited {count} contracts'
				},
				deleted: {
					one: 'Deleted contract {name}',
					other: 'Deleted {count} contracts'
				}
			},
			contractYears: {
				added: {
					one: 'Added working days for {name}',
					other: 'Added {count} years of working days'
				},
				edited: {
					one: 'Edited working days for {name}',
					other: 'Edited {count} years of working days'
				},
				deleted: {
					one: 'Deleted working days for {name}',
					other: 'Deleted {count} years of working days'
				}
			},
			payslips: {
				added: {
					one: 'Added payslip {name}',
					other: 'Added {count} payslips'
				},
				edited: {
					one: 'Edited payslip {name}',
					other: 'Edited {count} payslips'
				},
				deleted: {
					one: 'Deleted payslip {name}',
					other: 'Deleted {count} payslips'
				}
			},
			rules: {
				added: {
					one: 'Added rule {name}',
					other: 'Added {count} rules'
				},
				edited: {
					one: 'Edited rule {name}',
					other: 'Edited {count} rules'
				},
				deleted: {
					one: 'Deleted rule {name}',
					other: 'Deleted {count} rules'
				}
			}
		}
	},

	// The one error that belongs to no screen, and one of exactly two things in the application that block
	writeFailure: {
		title: 'The file cannot be written',
		subtitle: '{name} · after 5 attempts',
		location: 'Location',
		systemSaid: 'The system said',
		reassurance: 'Everything you have done is still here, in memory. Free the disk, reconnect the volume or unlock the file, and then retry.',
		retry: 'Retry'
	},

	// What the main process says about the file. These reach the user as "what the system said", so they are wording rather than developer text.
	storage: {
		fileTypeName: 'Spiccioli ledger',
		openDialogTitle: 'Open a ledger',
		newDialogTitle: 'Where should the new ledger go?',
		newFileDefaultName: 'finances',
		writeTimedOut: 'The write did not finish within {seconds} seconds.',
		noFileOpen: 'No ledger file is open.',

		// The save dialog checks for an existing file under the name that was typed, and the extension goes on afterwards — so
		// this is the overwrite warning it could not give, asked only where the name it checked was not the name being written
		overwriteTitle: 'Replace this ledger?',
		overwriteMessage: '{name} already exists.',
		overwriteDetail: 'Creating a new ledger there replaces the one that is there now, and everything in it. Its backups are not touched.',
		overwriteReplace: 'Replace',
		overwriteCancel: 'Cancel'
	},

	// What the reader did not understand about a file, stated on the launch screen with the other files still openable. A refusal
	// says where it was raised down to the record's own id and quotes back what the file held there, so that the row can be found
	// by searching for it. That quoted value is shown here and never written to the log, where an amount may not appear.
	refusal: {
		locationFile: 'the file',

		// The whole array of an entity, which is what a refusal on the shape of the list itself is raised on
		locationList: 'the {entity} list',

		// A position counts records of that entity and never lines of the file: the 2.857th transaction is not line 2.857
		locationRecord: 'the {position} {entity}',
		locationRecordWithId: 'the {position} {entity}, id “{recordId}”',

		// English writes a position as 1st, 2nd, 3rd, 4th, and which of the four a number takes is the language's own rule
		ordinalOne: '{position}st',
		ordinalTwo: '{position}nd',
		ordinalFew: '{position}rd',
		ordinalOther: '{position}th',

		// Follows the sentence below whenever there was a value to quote, which is what turns a refusal into something findable
		foundValue: 'The value found is “{value}”.',
		entity: {
			institutions: 'institutions',
			accounts: 'accounts',
			securities: 'securities',
			prices: 'prices',
			transactions: 'transactions',
			trades: 'trades',
			dividends: 'dividends',
			contracts: 'contracts',
			contractYears: 'contract years',
			payslips: 'payslips',
			categories: 'categories',
			rules: 'rules'
		},

		// The same twelve, one at a time, because a refusal is raised on one record and not on the entity
		entitySingular: {
			institutions: 'institution',
			accounts: 'account',
			securities: 'security',
			prices: 'price',
			transactions: 'transaction',
			trades: 'trade',
			dividends: 'dividend',
			contracts: 'contract',
			contractYears: 'contract year',
			payslips: 'payslip',
			categories: 'category',
			rules: 'rule'
		},
		reason: {
			malformedJson: 'The file is not valid JSON, so none of it could be read.',
			wrongType: 'In {location}, “{field}” is of a kind this version does not expect.',
			unknownKey: 'In {location}, there is a key this version has never heard of: “{field}”.',
			missingKey: 'In {location}, a key this version requires is missing: “{field}”.',
			unknownEnumValue: 'In {location}, “{field}” is not one of the {enumName} this version knows.',
			unknownCategory: 'In {location}, the file holds a category this version does not know.',
			nonIntegerFigure: 'In {location}, “{field}” is not a whole number in the minor units that field is stored in.',
			malformedDate: 'In {location}, “{field}” is not a day written as YYYY-MM-DD.',
			duplicateKey: 'In {location}, two records cannot be told apart: they share the key other records point at.',
			danglingReference: 'In {location}, “{field}” points at a record the file does not hold.',
			unsupportedSchemaVersion: 'The file was written by schema version {foundSchemaVersion}, and this version of Spiccioli reads schema version {supportedSchemaVersion}. A newer file cannot be opened by an older version.'
		}
	},

	// The Checks screen: seventeen checks in the order of the specification's table, each stating what it examined and, where it
	// failed, naming at most five of the records it found. Nothing here is a warning: a check passes or it fails.
	checks: {
		summary: '{total} checks · {passing} passing · {failing} failing',
		allPassing: '{total} checks · all passing',
		passed: 'Passed',
		failed: 'Failed',

		// How many records a side found, which is the figure that says how bad the failure is: it names them as failing, so that
		// it is never read as the reach beside it and the reach is never read as it
		showingSome: {
			one: 'showing {shown} of {count} failing records',
			other: 'showing {shown} of {count} failing records'
		},
		showingAll: {
			one: '{count} failing record',
			other: '{count} failing records'
		},

		// What each of the seventeen is called, and the sentence under it saying what it looks for. A sentence that states a
		// threshold leaves it to a {placeholder}: the figure is the preference's own, read at the run rather than written here.
		items: {
			transfersBalance: {
				name: 'Internal transfers balance out',
				description: 'Every transaction in an internal-transfer category pairs one-to-one with a leg of the exactly opposite amount on a different account, dated {window}. Legs left without a partner are listed.'
			},
			transactionsCategorised: {
				name: 'Every transaction has a category',
				description: 'Every transaction carries a category, on open and closed accounts alike. Categories can be assigned either manually or automatically with a rule.'
			},
			pricesRecent: {
				name: 'Prices are recent',
				description: 'Every security with an open holding has a price dated within the last {days}, so today no earlier than {date}. A security with no price at all fails too: its holding is carried at what it cost rather than valued.'
			},
			payslipsMatchSalaries: {
				name: 'Payslips match salary transactions',
				description: 'Each payslip pairs one-to-one with a transaction in a salary category for exactly its net payment, sign included, dated in the payslip’s own month or the one after. Payslips and transactions left over are listed separately. A payslip whose window closes after the file’s last transaction is set aside: nothing that could have paid it has been imported yet.'
			},
			pensionContributionsMatch: {
				name: 'Payslip pension contributions match transactions',
				description: 'Each non-zero pension figure of one contract — employee share, employer share, TFR — {period}, pairs with a credit of the same amount in a pension-contribution category, dated from the period’s first day to the end of the {delay} it ends. The three figures are expected as three separate credits; a figure summing to zero expects none. A period whose window closes after the file’s last transaction is set aside: nothing that could have credited it has been imported yet.'
			},
			purchasesMatch: {
				name: 'Purchase transactions match purchases',
				description: 'Every purchase trade pairs one-to-one with a transaction in a securities-purchase category for quantity × price plus any tax charged on it but without commission — negative, the money leaving — in an account of the same institution, dated {window}. Commission is its own bank-fees transaction and is never part of the figure.'
			},
			salesMatch: {
				name: 'Sale transactions match sales',
				description: 'Every sale trade pairs one-to-one with a transaction in a securities-sale category for quantity × price minus tax withheld but without commission — positive, the money arriving — in an account of the same institution, dated {window}. Commission is its own bank-fees transaction and is never part of the figure.'
			},
			noNegativeHolding: {
				name: 'No holding has gone negative',
				description: 'Walking each security in each account by date, purchases before sales on a day they share, the running quantity never drops below zero. The trade that took a position negative is the one named.'
			},
			noSaleBeforePurchase: {
				name: 'No sale or dividend precedes its purchase',
				description: 'Every sale and every dividend has at least one purchase of that security in the same account dated on or before it. A dividend named here is left out of the annualised return.'
			},
			pensionFundRevalued: {
				name: 'Pension fund revalued recently',
				description: 'Every open pension fund account carries a value-adjustment transaction from the last {months}, so dated {date} or later. A fund that has never been revalued fails too.'
			},
			closedAccountsEmpty: {
				name: 'Closed accounts are empty',
				description: 'An account with a closing date has nothing left in it: a balance of exactly zero, or, on a brokerage account, no holding with a quantity above zero.'
			},
			recordsWithinAccountLife: {
				name: 'Records fall within their account’s life',
				description: 'No transaction, trade or dividend is dated before its account’s opening date or after its closing date.'
			},
			receiptTrackedHaveState: {
				name: 'Receipt-tracked transactions carry a state',
				description: 'A transaction in a receipt-tracked category reads Pending or Checked, never N/A.'
			},
			noOverduePendingReceipt: {
				name: 'No receipt has been pending too long',
				description: 'No transaction marked Pending is dated before {date}, which is {months} back from today. It is the transaction’s own date that ages, not the moment it was marked.'
			},
			dividendsMatch: {
				name: 'Dividend transactions match dividends',
				description: 'Every dividend pairs one-to-one with a transaction in a dividends category for its gross minus the tax withheld — positive, the money arriving — in an account of the same institution, dated {window}.'
			},
			accountBalancesMatch: {
				name: 'Actual balances match transactions',
				description: 'On every account but the brokerage ones, the opening balance plus every transaction comes to exactly the actual balance typed on the account. A pension fund is compared before its exit tax.'
			},
			commissionsMatch: {
				name: 'Trade commissions match bank fees',
				description: 'Every purchase and sale with a commission pairs one-to-one with a transaction in a bank-fees category for exactly that amount — negative, the money leaving — in an account of the same institution, dated {window}. A bank fee that no trade claims is not reported: it may be a transfer fee or any other charge.'
			}
		},

		// What a description leaves to a {placeholder}: every one of them is a preference of [§10] read at the run, and every
		// one of them is a link to the setting that decided it. A window of no days at all is the same day rather than "up to 0 days".
		thresholds: {
			days: {
				one: '1 day',
				other: '{count} days'
			},
			months: {
				one: '1 month',
				other: '{count} months'
			},

			// The window either side of the sending leg, which is the only one of the five that reaches backwards
			transferWindow: {
				sameDay: 'on the sending leg’s own day',
				both: '{forward} the sending leg or {backward} it',
				forwardOnly: '{forward} the sending leg',
				backwardOnly: 'on the sending leg’s own day or {backward} it',
				forward: {
					one: 'up to 1 day after',
					other: 'up to {count} days after'
				},
				backward: {
					one: 'up to 1 day before',
					other: 'up to {count} days before'
				}
			},

			// How long after a trade the institution may have settled it, which checks 6, 7 and 17 share, and check 15 borrows for a dividend
			tradeWindow: {
				sameDay: 'on the trade’s own day',
				after: 'on the trade’s day or {days} it',
				days: {
					one: 'up to 1 day after',
					other: 'up to {count} days after'
				}
			},

			// How many months of payslips one credit into the pension fund covers
			pensionPeriod: {
				one: 'taken one month at a time',
				other: 'summed over each block of {count} months from January'
			},

			// How many months after that period ends the credit may still be dated
			pensionDelay: {
				one: 'month after',
				other: '{count} months after'
			}
		},

		// What a threshold in a description is called when it is read out of its sentence, it being a control and not wording
		thresholdLink: '{value}, set in Settings',

		// What a check examined, stated whether it passed or failed, so that one that passed on nothing is distinguishable
		reach: {
			transferLegs: {
				one: '{count} transfer leg',
				other: '{count} transfer legs'
			},
			transactions: {
				one: '{count} transaction',
				other: '{count} transactions'
			},
			securitiesHeld: {
				one: '{count} security held',
				other: '{count} securities held'
			},
			payslips: {
				one: '{count} payslip',
				other: '{count} payslips'
			},
			contributions: {
				one: '{count} contribution',
				other: '{count} contributions'
			},
			purchases: {
				one: '{count} purchase',
				other: '{count} purchases'
			},
			sales: {
				one: '{count} sale',
				other: '{count} sales'
			},
			positions: {
				one: '{count} position',
				other: '{count} positions'
			},
			pensionFunds: {
				one: '{count} pension fund',
				other: '{count} pension funds'
			},
			closedAccounts: {
				one: '{count} closed account',
				other: '{count} closed accounts'
			},
			dividends: {
				one: '{count} dividend',
				other: '{count} dividends'
			},
			salesAndDividends: '{sales} · {dividends}',
			records: '{transactions} transactions · {trades} trades · {dividends} dividends',
			trackedTransactions: {
				one: '{count} tracked transaction',
				other: '{count} tracked transactions'
			},
			pendingReceipts: {
				one: '{count} pending receipt',
				other: '{count} pending receipts'
			},
			balances: {
				one: '{count} balance',
				other: '{count} balances'
			},
			commissions: {
				one: '{count} commission',
				other: '{count} commissions'
			},

			// What checks 4 and 5 set aside because the file could not hold a counterpart for it yet, stated beside the reach so
			// that a check which went quiet says why. The count is part of the reach and never of the failure.
			notYetRecorded: {
				one: '{reach} · 1 not yet recorded',
				other: '{reach} · {count} not yet recorded'
			}
		},

		// What the two lists of a check with two sides are called
		sides: {
			payslips: 'Unmatched payslips',
			contributions: 'Unmatched contributions',
			transactions: 'Unmatched transactions',
			purchases: 'Unmatched purchases',
			sales: 'Unmatched sales',
			dividends: 'Unmatched dividends'
		},

		// Which of a payslip's three pension figures an entry is about
		pensionFigures: {
			employee: 'Employee share',
			employer: 'Employer share',
			severance: 'TFR'
		},

		// One record, written the way the screen it lives on writes it
		entries: {
			transaction: '{date} · {account} · {description} · {amount}',
			trade: '{date} · {ticker} · {account} · {total}',

			// Checks 6 and 7 name the figure the institution moved, which is the trade without its commission, and say so
			tradeSettlement: '{date} · {ticker} · {account} · {amount} without commission',
			dividend: '{date} · {ticker} · {account} · {amount} gross',

			// Check 17 names the figure its missing row carries, which is the commission alone
			tradeCommission: '{date} · {ticker} · {account} · {amount} commission',

			// Check 15 names the figure the institution credited, which is the dividend after the tax withheld, and says so
			dividendNet: '{date} · {ticker} · {account} · {amount} after tax',
			payslip: '{month} · {contract} · {amount}',
			pensionFigure: '{period} · {contract} · {figure} · {amount}',
			stalePrice: {
				one: '{ticker} · {name} · {price} on {date} — {count} day ago',
				other: '{ticker} · {name} · {price} on {date} — {count} days ago'
			},
			noPrice: '{ticker} · {name} — no price recorded',
			oversold: '{ticker} · {account} · {date} — sold {quantity} more than was held',
			neverRevalued: '{account} — never revalued',
			lastRevalued: '{account} — last revalued {date}',
			closedAccountBalance: '{account} · closed {date} — {balance} left in it',
			closedAccountHolding: '{account} · closed {date} — {quantity} still held',
			balanceMismatch: '{account} — actual balance {actual}, transactions come to {derived}, difference {difference}',
			transactionRecord: '{date} · {description}',
			tradeRecord: '{date} · {ticker}',
			dividendRecord: '{date} · {ticker} dividend',
			beforeOpening: '{record} · {account} — the account opened on {boundary}',
			afterClosing: '{record} · {account} — the account closed on {boundary}',
			overdueReceipt: {
				one: '{date} · {account} · {description} · {amount} — pending {count} day',
				other: '{date} · {account} · {description} · {amount} — pending {count} days'
			}
		}
	},

	// The twenty-nine categories seeded into every new file. They are wording, so they live here; the seed copies them into the
	// file as it writes it, and the ids they are stored under are fixed in code.
	categories: {
		salary: 'Salary',
		pensionFundContribution: 'Pension fund contribution',
		reimbursement: 'Reimbursement',
		giftReceived: 'Gift received',
		otherIncome: 'Other income',
		interest: 'Interest',
		dividends: 'Dividends',
		bonusesAndCashback: 'Bonuses & cashback',
		voucherTopUp: 'Voucher top-up',
		restaurantsAndBars: 'Restaurants & bars',
		groceries: 'Groceries',
		travel: 'Travel',
		homeAndHousehold: 'Home & household',
		rentAndCondominiumFees: 'Rent & condominium fees',
		electricity: 'Electricity',
		homeInternet: 'Home internet',
		mobileAndPhone: 'Mobile & phone',
		entertainment: 'Entertainment',
		otherExpense: 'Other expense',
		bankFees: 'Bank fees',
		incomeAndOtherTaxes: 'Income & other taxes',
		wealthTax: 'Wealth tax',
		cultureAndEducation: 'Culture & education',
		healthAndPersonalCare: 'Health & personal care',
		technologyAndDevices: 'Technology & devices',
		internalTransfer: 'Internal transfer',
		securitiesPurchase: 'Securities purchase',
		securitiesSale: 'Securities sale',
		valueAdjustment: 'Value adjustment'
	}
} as const satisfies TranslationTree;
