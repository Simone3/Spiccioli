import { isSameName } from 'src/logic/accounts/Accounts';
import type { TradeImportCells, TradeImportFigureSign, TradeImportReading } from 'src/logic/import/TradeImportTemplate';
import { createLedgerId, nextInsertionSeq } from 'src/logic/ledger/LedgerDocument';
import { tradeGrossWorking } from 'src/logic/investments/Trades';
import { divideAtWorkingScale, MONEY_SCALES, narrowFromWorkingScale, widenToWorkingScale } from 'src/logic/money/Money';
import { readAmount, readImportDate, readImportFigure, type ImportFormat } from 'src/logic/transactions/TransactionImport';
import type { Cents, Dividend, IsoDate, LedgerId, Millionths, Security, TenThousandths, Trade, TradeKind } from 'src/types/LedgerTypes';

/**
 * A broker's export turned into the rows the trade recap ticks and writes ([§7.7](../../../docs/functional/specs/07-investments.md#77-importing-from-a-broker)).
 *
 * **An imported trade is validated exactly as a typed one.** The rules here are the trade rules of the form and nothing more — a
 * date that is a real day and not a future one, a quantity and a unit price above zero and within their places, fees and taxes
 * that are not below zero — so there is no trade the form refuses that an export can nevertheless put in the file. **Nothing is
 * rounded**: a figure the file has no room for is a marked row.
 *
 * **Where an export prints what the execution moved rather than a unit price, the unit price is that total divided by the
 * quantity** — the one division here, rounded half away from zero to the four places a price is stored with. Where the quantity
 * times the rounded price no longer gives the total back to the cent the row says so, and stays writable: the difference is what
 * the pairing of checks 6 and 7 will see ([§11.6](../../../docs/functional/specs/11-calculations.md#116-derived-matching)).
 *
 * **Fees and taxes the export did not print are zeros, and the row says so.** It is the payslip recap's bargain
 * ([§8.1](../../../docs/functional/specs/08-salaries.md#81-payslips)): the zeros are shown as the zeros they will be and put right
 * on the row's own form afterwards. A cell that holds something that is not a figure is not missing, and is a marked row.
 *
 * **A row is matched to a security the way the purchase form matches one** — its ISIN first, its ticker where it has none — and
 * a row whose security the file does not hold offers to create it and nothing else. A security created that way belongs to the
 * recap until the import is written, and every row naming it is matched against it at once.
 *
 * **A duplicate is flagged and never refused**, and the rows of one export are never compared with each other: two fills of one
 * order at one price on one day are two trades.
 *
 * **A row may be a dividend**, where the template names the rows that are ([§7.7]). It is read by the same rules where they
 * apply — the date, the currency, the security, the taxes — and by its own where they do not: a gross above zero, and taxes no
 * greater than it. It reads no quantity, no price and no fee, and it is written as a dividend on its own sequence.
 */

// The two figures an export may leave out, which a row then writes as zeros
export type TradeImportZeroed = 'fees' | 'taxes';

/**
 * Why a row cannot be written: the first reason found, in the order a row is read in. It names what was wrong and never what
 * the cell held — the recap shows the cell itself, beside it.
 */
export type TradeImportRefusal = {
	reason: 'date' | 'futureDate' | 'currency' | 'securityMissing' | 'quantity' | 'unitPrice' | 'total' | 'fees' | 'taxes' | 'amount';
} | {

	// A ticker that names more than one security, which only an ISIN can tell apart
	reason: 'tickerAmbiguous';
	count: number;
};

// A trade row read: the trade's own figures, at the scales the file stores them in
export interface TradeImportTradeValues {
	kind: TradeKind;
	date: IsoDate;
	quantity: Millionths;
	unitPrice: TenThousandths;
	fees: Cents;
	taxes: Cents;

	// The figures the export did not print, which are the ones this row writes as zeros
	zeroed: readonly TradeImportZeroed[];

	/**
	 * Where the unit price was divided out of a total, the total — in cents, and only where the quantity times the rounded price
	 * does not give it back. Undefined where the export printed a unit price, or where the rounded price reproduces the total.
	 */
	roundedFrom: Cents | undefined;
}

// A dividend row read: the gross and the tax withheld from it, which is the whole of what a dividend carries besides its day
export interface TradeImportDividendValues {
	kind: 'dividend';
	date: IsoDate;
	amount: Cents;
	taxes: Cents;

	// Only the taxes can be left out, a dividend having no fee
	zeroed: readonly TradeImportZeroed[];
}

export type TradeImportValues = TradeImportTradeValues | TradeImportDividendValues;

/**
 * One row of the recap.
 *
 * **The key is the line of the sheet the row came off**, which no two rows share and which never changes while the recap is
 * open — a tick is remembered by it across every re-reading a created security causes.
 */
export type TradeImportRow = {
	key: string;
	cells: TradeImportCells;
} & ({
	outcome: 'refused';
	refusal: TradeImportRefusal;
} | {

	// Every figure read, and no security in the file for it: the row offers to create one and cannot be ticked until it has
	outcome: 'newSecurity';
	values: TradeImportValues;
} | {
	outcome: 'read';
	values: TradeImportValues;
	securityId: LedgerId;

	// Whether the file already holds this trade or dividend, which unticks the row and does not refuse it
	duplicate: boolean;

	// Whether the security was matched by its ISIN under a ticker other than the one the export printed
	tickerDiffers: boolean;
});

/**
 * A security the recap created for a row, which is not in the file until the import is written.
 *
 * **It stays bound to the row it was created from**, so that row is matched to it whatever was typed on the form — an ISIN
 * corrected there is still the security that row asked for.
 */
export interface CreatedSecurity {
	security: Security;
	rowKey: string;
}

export interface TradeImportOptions {

	// The rows of the export, as the template handed them over
	cells: readonly TradeImportCells[];

	// What the template says its cells are: how its dates and figures look, and what its price and its fees are
	reading: TradeImportReading;

	// The one account the whole export goes into
	accountId: LedgerId;

	// What the file holds, which is what a row is matched against and what a duplicate is one of
	securities: readonly Security[];
	trades: readonly Trade[];
	dividends: readonly Dividend[];

	// What the recap has created so far
	created: readonly CreatedSecurity[];

	today: IsoDate;
}

export interface TradeImportWriteOptions {
	rows: readonly TradeImportRow[];

	// The rows that are ticked, which are the only ones written
	ticked: ReadonlySet<string>;

	accountId: LedgerId;

	// Every trade and dividend in the file, which is what the sequence of the first written one of each is taken past
	trades: readonly Trade[];
	dividends: readonly Dividend[];

	created: readonly CreatedSecurity[];
}

export interface TradeImportWrite {
	trades: Trade[];
	dividends: Dividend[];

	// The securities the recap created that a written trade or dividend points at, and no others
	securities: Security[];
}

// The period the import hands to the tab it lands on: the first and the last day it wrote
export interface TradeImportPeriod {
	fromDate: IsoDate;
	toDate: IsoDate;
}

// What the recap's security form opens on for a row: what the row carried, and nothing it did not
export interface TradeImportSecurityPrefill {
	isin: string;
	ticker: string;
	name: string;
}

// What a row matched, or why it matched nothing
type SecurityMatch = {
	outcome: 'matched';
	security: Security;
} | {
	outcome: 'none';
} | {
	outcome: 'ambiguous';
	count: number;
};

/**
 * Finds the security a row names, the way the purchase form finds one: its ISIN first, and its ticker where it carries no ISIN.
 * @param cells The row.
 * @param securities What the file holds, and what the recap has created.
 * @returns What it matched.
 */
const matchSecurity = (cells: TradeImportCells, securities: readonly Security[]): SecurityMatch => {
	if(cells.isin !== '') {
		const byIsin = securities.find((security) => {
			return isSameName(security.isin, cells.isin);
		});

		return byIsin ? { outcome: 'matched', security: byIsin } : { outcome: 'none' };
	}

	const byTicker = securities.filter((security) => {
		return isSameName(security.ticker, cells.ticker);
	});

	if(byTicker.length > 1) {
		return { outcome: 'ambiguous', count: byTicker.length };
	}

	return byTicker.length === 1 ? { outcome: 'matched', security: byTicker[0] } : { outcome: 'none' };
};

/**
 * Reads a fee or a tax, which an export may leave out and may print over several rows.
 * @param texts The figures as the export printed them, none where it printed none.
 * @param written Whether the export writes the figure plainly or as money leaving the account.
 * @param format What the template says its figures look like.
 * @returns Their sum, zero where there are none, or undefined where one is not a figure or points the wrong way.
 */
const readOptionalAmount = (texts: readonly string[], written: TradeImportFigureSign, format: ImportFormat): Cents | undefined => {
	let total = 0;

	for(const text of texts) {
		const amount = readAmount(text, format);

		if(amount === undefined) {
			return undefined;
		}

		const figure = written === 'moneyOut' ? -amount : amount;

		if(figure < 0) {
			return undefined;
		}

		total += figure;
	}

	return total;
};

/**
 * The unit price of a row: the one the export printed, or the total it printed divided by the quantity.
 *
 * **A total is money**, out of the account on a purchase and into it on a sale — one pointing the other way is not read as its
 * magnitude but refused. The division is the one inexact step and rounds half away from zero, and **the total is handed back
 * where the rounded price does not reproduce it to the cent**, for the row to say so.
 * @param cells The row.
 * @param quantity The quantity, already read.
 * @param reading What the template says its cells are.
 * @param kind Whether the row is a purchase or a sale, which is which way its total points.
 * @returns The price and the total it may not reproduce, or why there is no price.
 */
const readUnitPrice = (
	cells: TradeImportCells,
	quantity: Millionths,
	reading: TradeImportReading,
	kind: TradeKind
): { unitPrice: TenThousandths; roundedFrom: Cents | undefined } | { refusal: TradeImportRefusal } => {
	if(reading.price === 'unit') {
		const unitPrice = readImportFigure(cells.price, reading.format, MONEY_SCALES.rate);

		return unitPrice === undefined || unitPrice <= 0 ? { refusal: { reason: 'unitPrice' } } : { unitPrice, roundedFrom: undefined };
	}

	const signed = readAmount(cells.price, reading.format);

	if(signed === undefined) {
		return { refusal: { reason: 'total' } };
	}

	const total = kind === 'purchase' ? -signed : signed;
	const perUnit = divideAtWorkingScale(widenToWorkingScale(total, MONEY_SCALES.amount), widenToWorkingScale(quantity, MONEY_SCALES.quantity));
	const unitPrice = narrowFromWorkingScale(perUnit, MONEY_SCALES.rate);

	// A total pointing the wrong way, or one so small against the quantity that no price of four places is above zero
	if(total <= 0 || unitPrice <= 0) {
		return { refusal: { reason: 'total' } };
	}

	const reproduced = narrowFromWorkingScale(tradeGrossWorking({ kind, quantity, unitPrice, fees: 0, taxes: 0 }), MONEY_SCALES.amount);

	return { unitPrice, roundedFrom: reproduced === total ? undefined : total };
};

/**
 * Reads the figures of a dividend row, once what every row is read for has been: the taxes, then the gross they came off.
 * @param cells The row.
 * @param reading What the template says its cells are.
 * @param date The day, already read.
 * @returns The figures, or why the row cannot be written.
 */
const readDividendValues = (
	cells: TradeImportCells,
	reading: TradeImportReading,
	date: IsoDate
): { values: TradeImportDividendValues } | { refusal: TradeImportRefusal } => {
	const taxes = readOptionalAmount(cells.taxes, reading.taxes, reading.format);

	if(taxes === undefined) {
		return { refusal: { reason: 'taxes' } };
	}

	const stated = readAmount(cells.amount, reading.format);

	if(stated === undefined) {
		return { refusal: { reason: 'amount' } };
	}

	// What was credited is what was left once the taxes were withheld, so the gross is the two together
	const amount = reading.dividendAmount === 'credited' ? stated + taxes : stated;

	if(amount <= 0) {
		return { refusal: { reason: 'amount' } };
	}

	if(taxes > amount) {
		return { refusal: { reason: 'taxes' } };
	}

	return { values: { kind: 'dividend', date, amount, taxes, zeroed: cells.taxes.length === 0 ? [ 'taxes' ] : [] } };
};

/**
 * Reads the figures of one row, in the order a row is read in.
 * @param cells The row.
 * @param options Everything the export is read against.
 * @returns The figures, or why the row cannot be written.
 */
const readValues = (cells: TradeImportCells, options: TradeImportOptions): { values: TradeImportValues } | { refusal: TradeImportRefusal } => {
	const { reading } = options;
	const date = readImportDate(cells.date, reading.format.dateFormat);

	if(date === undefined) {
		return { refusal: { reason: 'date' } };
	}

	if(date > options.today) {
		return { refusal: { reason: 'futureDate' } };
	}

	if(reading.acceptedCurrencies !== undefined && !reading.acceptedCurrencies.some((currency) => {
		return isSameName(currency, cells.currency);
	})) {
		return { refusal: { reason: 'currency' } };
	}

	if(cells.isin === '' && cells.ticker === '') {
		return { refusal: { reason: 'securityMissing' } };
	}

	if(cells.kind === 'dividend') {
		return readDividendValues(cells, reading, date);
	}

	const { kind } = cells;
	const quantity = readImportFigure(cells.quantity, reading.format, MONEY_SCALES.quantity);

	if(quantity === undefined || quantity <= 0) {
		return { refusal: { reason: 'quantity' } };
	}

	const price = readUnitPrice(cells, quantity, reading, kind);

	if('refusal' in price) {
		return price;
	}

	const fees = readOptionalAmount(cells.fees, reading.fees, reading.format);

	if(fees === undefined) {
		return { refusal: { reason: 'fees' } };
	}

	// A purchase carries no tax and never reads one, whatever the column says
	const isSale = kind === 'sale';
	const taxes = isSale ? readOptionalAmount(cells.taxes, reading.taxes, reading.format) : 0;

	if(taxes === undefined) {
		return { refusal: { reason: 'taxes' } };
	}

	const zeroed: TradeImportZeroed[] = [
		...cells.fees.length === 0 ? [ 'fees' as const ] : [],
		...isSale && cells.taxes.length === 0 ? [ 'taxes' as const ] : []
	];

	return { values: { kind, date, quantity, unitPrice: price.unitPrice, fees, taxes, zeroed, roundedFrom: price.roundedFrom } };
};

/**
 * The six fields a trade is found by, as one key.
 * @param trade The trade, or what a row would write.
 * @returns The key.
 */
const duplicateKey = (trade: Pick<Trade, 'accountId' | 'securityId' | 'kind' | 'date' | 'quantity' | 'unitPrice'>): string => {
	return JSON.stringify([ trade.accountId, trade.securityId, trade.kind, trade.date, trade.quantity, trade.unitPrice ]);
};

/**
 * The four fields a dividend is found by, as one key: the account, the security, the day and the gross.
 * @param dividend The dividend, or what a row would write.
 * @returns The key.
 */
const dividendDuplicateKey = (dividend: Pick<Dividend, 'accountId' | 'securityId' | 'date' | 'amount'>): string => {
	return JSON.stringify([ dividend.accountId, dividend.securityId, 'dividend', dividend.date, dividend.amount ]);
};

/**
 * Whether the file already holds what a row would write.
 * @param values What the row read.
 * @param accountId The account the export goes into.
 * @param securityId The security the row matched.
 * @param alreadyThere The keys of what the file holds.
 * @returns Whether the row is a duplicate.
 */
const isDuplicate = (values: TradeImportValues, accountId: LedgerId, securityId: LedgerId, alreadyThere: ReadonlySet<string>): boolean => {
	if(values.kind === 'dividend') {
		return alreadyThere.has(dividendDuplicateKey({ accountId, securityId, date: values.date, amount: values.amount }));
	}

	return alreadyThere.has(duplicateKey({ ...values, accountId, securityId }));
};

/**
 * Turns the rows of an export into the rows the recap shows.
 *
 * **It is run again every time a security is created**, a new security being able to resolve every row that names it at once.
 * @param options The rows, and everything they are read against.
 * @returns One row per row of the export, in the order the export has them.
 */
export const buildTradeImportRows = (options: TradeImportOptions): readonly TradeImportRow[] => {
	const known = [
		...options.securities,
		...options.created.map((entry) => {
			return entry.security;
		})
	];
	const alreadyThere = new Set([ ...options.trades.map(duplicateKey), ...options.dividends.map(dividendDuplicateKey) ]);

	return options.cells.map((cells): TradeImportRow => {
		const key = String(cells.line);
		const read = readValues(cells, options);

		if('refusal' in read) {
			return { key, cells, outcome: 'refused', refusal: read.refusal };
		}

		// The security a row created is its own whatever the form was saved with, and every other row is matched as the form matches
		const createdHere = options.created.find((entry) => {
			return entry.rowKey === key;
		});
		const match: SecurityMatch = createdHere ? { outcome: 'matched', security: createdHere.security } : matchSecurity(cells, known);

		if(match.outcome === 'ambiguous') {
			return { key, cells, outcome: 'refused', refusal: { reason: 'tickerAmbiguous', count: match.count } };
		}

		if(match.outcome === 'none') {
			return { key, cells, outcome: 'newSecurity', values: read.values };
		}

		const securityId = match.security.id;

		return {
			key,
			cells,
			outcome: 'read',
			values: read.values,
			securityId,
			duplicate: isDuplicate(read.values, options.accountId, securityId, alreadyThere),
			tickerDiffers: cells.ticker !== '' && !isSameName(cells.ticker, match.security.ticker)
		};
	});
};

/**
 * Whether a row would write a trade or a dividend, which is what a tick box is offered for.
 * @param row The row.
 * @returns Whether it can be written.
 */
export const isWritableTradeImportRow = (row: TradeImportRow): row is TradeImportRow & { outcome: 'read' } => {
	return row.outcome === 'read';
};

/**
 * The rows that arrive ticked: everything that can be written and is not a duplicate.
 *
 * **A duplicate is unticked and not untickable**, so this says where the selection starts and not what it is limited to. It is
 * also what a row resolved by a security created afterwards arrives with, the screen ticking the rows this adds.
 * @param rows The rows of the recap.
 * @returns The keys that arrive ticked.
 */
export const defaultTradeImportSelection = (rows: readonly TradeImportRow[]): ReadonlySet<string> => {
	return new Set(rows.filter((row) => {
		return row.outcome === 'read' && !row.duplicate;
	}).map((row) => {
		return row.key;
	}));
};

/**
 * What the security form opens on for a row whose security the file does not hold: what the row carried, and nothing else.
 * @param row The row.
 * @returns The ISIN, the ticker and the name as the export wrote them.
 */
export const tradeImportSecurityPrefill = (row: TradeImportRow): TradeImportSecurityPrefill => {
	return { isin: row.cells.isin, ticker: row.cells.ticker, name: row.cells.name };
};

/**
 * What the ticked rows are written as: the trades, the dividends, and the securities the recap created that they point at.
 *
 * **Trades are written in date order, and in the order the export has them within a day**, taking consecutive sequence values.
 * An export is commonly newest first, and the order within a day is the one thing it says that nothing else does
 * ([§7.7](../../../docs/functional/specs/07-investments.md#77-importing-from-a-broker)). **Dividends the same way, on their own count.**
 * @param options The rows, which of them are ticked, and what the file already holds.
 * @returns The records to write.
 */
export const buildImportedTrades = (options: TradeImportWriteOptions): TradeImportWrite => {
	const writing = options.rows.filter((row) => {
		return options.ticked.has(row.key);
	}).filter(isWritableTradeImportRow).sort((first, second) => {
		if(first.values.date !== second.values.date) {
			return first.values.date < second.values.date ? -1 : 1;
		}

		return first.cells.line - second.cells.line;
	});
	const trades: Trade[] = [];
	const dividends: Dividend[] = [];
	const firstTradeSeq = nextInsertionSeq(options.trades);
	const firstDividendSeq = nextInsertionSeq(options.dividends);

	for(const row of writing) {
		const { values } = row;

		if(values.kind === 'dividend') {
			dividends.push({
				id: createLedgerId(),
				securityId: row.securityId,
				accountId: options.accountId,
				date: values.date,
				amount: values.amount,
				taxes: values.taxes,
				notes: '',
				insertionSeq: firstDividendSeq + dividends.length
			});

			continue;
		}

		trades.push({
			id: createLedgerId(),
			kind: values.kind,
			securityId: row.securityId,
			accountId: options.accountId,
			date: values.date,
			quantity: values.quantity,
			unitPrice: values.unitPrice,
			fees: values.fees,
			taxes: values.taxes,
			notes: '',
			insertionSeq: firstTradeSeq + trades.length
		});
	}

	const used = new Set([ ...trades, ...dividends ].map((record) => {
		return record.securityId;
	}));

	return {
		trades,
		dividends,
		securities: options.created.map((entry) => {
			return entry.security;
		}).filter((security) => {
			return used.has(security.id);
		})
	};
};

/**
 * The days the written records run between, which is the period the tab the import lands on is filtered to.
 * @param records What was written, trades and dividends alike.
 * @returns The first and the last day, or undefined where nothing was.
 */
export const importedTradePeriod = (records: readonly { date: IsoDate }[]): TradeImportPeriod | undefined => {
	if(records.length === 0) {
		return undefined;
	}

	const dates = records.map((record) => {
		return record.date;
	}).sort();

	return { fromDate: dates[0], toDate: dates[dates.length - 1] };
};
