import { categoryIdsWithRole } from 'src/logic/categories/Categories';
import { annualisedReturn, type CashFlow } from 'src/logic/investments/AnnualisedReturn';
import { positionKey, walkPositions, type PositionWalk } from 'src/logic/investments/Holdings';
import { indexLatestPrices, indexPriceHistories, priceOnOrBefore } from 'src/logic/investments/Securities';
import { tradeGrossWorking, type WorkingAmount } from 'src/logic/investments/Trades';
import {
	divideAtWorkingScale,
	MONEY_SCALES,
	multiplyQuantityByRateScale,
	multiplyWorkingScaleByQuantityScale,
	narrowFromWorkingScale,
	roundHalfAwayFromZero,
	widenToWorkingScale
} from 'src/logic/money/Money';
import { startOfFile } from 'src/logic/portfolio/NetWorthSeries';
import type { Account, AccountType, CategoryRole, IsoDate, LedgerDocument, LedgerId, TenThousandths } from 'src/types/LedgerTypes';

/**
 * How well all of the money has done: four kinds of money, measured year by year and over the life of the file ([§11.9]).
 *
 * **Everything here rests on one distinction, a flow against a gain.** Money arriving from outside a kind or leaving it — pay on a
 * current account, a card payment, a transfer to the broker — is a flow, and changes what the kind holds without saying anything
 * about how well it did. `gain = value at the end − value at the start − Σ flows`, for any kind over any period, and the rest of
 * this module is what counts as a flow and what a kind is worth.
 *
 * **Values are gross**: a pension fund before its exit tax, a holding at its price before the sell fee and the capital-gains tax.
 * Nothing hypothetical is subtracted, so no rate or fee of today's touches a past year — **after the taxes already paid, before
 * the taxes still to come**. Taxes withheld on interest and dividends are inside the cash that landed; the tax on a sale is its
 * own source.
 *
 * **A year is Modified Dietz, the lifetime is money-weighted.** A year's gain over its average capital adds up across the kinds —
 * each kind's contribution in points sums to the total rate — which is the reason for the method; over a decade only the
 * money-weighted rate of [§11.8] is exact, and it is reused here unchanged.
 *
 * **Every money figure is at the working scale** and is narrowed to the cent at display, like every other figure on Portfolio.
 */

export const RETURN_KINDS = [ 'idle-cash', 'deposits', 'securities', 'pension' ] as const;

export type ReturnKind = typeof RETURN_KINDS[number];

// Which kind an account is, by its type and by nothing else. A broker's cash leg is measured with the positions it funds.
const KIND_OF_TYPE: Readonly<Record<AccountType, ReturnKind>> = {
	'current-account': 'idle-cash',
	cash: 'idle-cash',
	voucher: 'idle-cash',
	'deposit-account': 'deposits',
	'term-deposit': 'deposits',
	'brokerage-cash': 'securities',
	brokerage: 'securities',
	'pension-fund': 'pension'
};

// The seven sources a gain divides into, in the order the year's detail reads them
export const RETURN_SOURCES = [
	'interest',
	'dividends',
	'revaluations',
	'price-movement',
	'bank-fees',
	'wealth-tax',
	'tax-on-sales'
] as const;

export type ReturnSource = typeof RETURN_SOURCES[number];

// The roles that are a gain or a cost wherever they land, and the source each one is
const GAIN_ROLES: ReadonlyMap<CategoryRole, ReturnSource> = new Map<CategoryRole, ReturnSource>([
	[ 'interest', 'interest' ],
	[ 'value-adjustment', 'revaluations' ],
	[ 'bank-fees', 'bank-fees' ],
	[ 'wealth-tax', 'wealth-tax' ]
]);

// The roles that are money changing shape inside Securities, and a flow between Securities and any other kind
const SECURITIES_ROLES: readonly CategoryRole[] = [ 'securities-purchase', 'securities-sale', 'dividends' ];

const SECURITIES: ReturnKind = 'securities';

const MILLISECONDS_PER_DAY = 86400000;

/** One kind of money, or all four together, over one period. */
export interface ReturnFigures {
	startValue: WorkingAmount;

	// What came in and went out, net: positive is money arriving
	flows: WorkingAmount;

	endValue: WorkingAmount;
	averageCapital: WorkingAmount;
	gain: WorkingAmount;

	// Adding up to the gain exactly, price movement being whatever the others do not explain
	sources: Readonly<Record<ReturnSource, WorkingAmount>>;

	// Fractions in ten-thousandths. The rate is undefined where the average capital is zero or below; the share and the
	// contribution where the total's is.
	rate: TenThousandths | undefined;
	share: TenThousandths | undefined;
	contribution: TenThousandths | undefined;

	// Nothing held at either end and no money moved: a kind with nothing to measure that year, which is an em dash and not a rate
	empty: boolean;
}

/** One calendar year, or the part of one the file covers. */
export interface ReturnYear {
	year: number;
	firstDay: IsoDate;
	lastDay: IsoDate;

	// The first year starts on the file's first day and the current one ends today; neither is annualised
	partial: boolean;

	// Whether a holding was valued at what it cost at either end of the year, having no price yet
	fromCost: boolean;

	kinds: Readonly<Record<ReturnKind, ReturnFigures>>;
	total: ReturnFigures;
}

/** One kind of money, or all four, over the whole file. */
export interface LifetimeReturn {
	value: WorkingAmount;
	gain: WorkingAmount;
	rate: TenThousandths | undefined;
}

export interface PortfolioReturns {

	// The file's first day, which the lifetime figures are measured from
	start: IsoDate;

	// The kinds the file holds an account of, in the fixed order
	kinds: readonly ReturnKind[];

	// Ascending, from the year the file starts in to the current one, every year between included
	years: readonly ReturnYear[];

	lifetime: Readonly<Record<ReturnKind, LifetimeReturn>>;
	lifetimeTotal: LifetimeReturn;

	// (security, account) pairs left out with their cash — never priced, or oversold
	omittedPositions: number;
}

export interface PortfolioReturnsOptions {
	document: LedgerDocument;

	// The walk over the whole file, which is what says a position is oversold
	walk: PositionWalk;

	// The computer's own clock, as the file writes a day
	today: IsoDate;
}

interface Flow {
	date: IsoDate;
	kind: ReturnKind;
	amount: WorkingAmount;
}

interface SourceEntry {
	date: IsoDate;
	kind: ReturnKind;
	source: ReturnSource;
	amount: WorkingAmount;
}

interface KindValues {
	values: Record<ReturnKind, WorkingAmount>;
	fromCost: boolean;
}

/**
 * Says which kind of money an account is.
 * @param account The account.
 * @returns Its kind, by its type.
 */
export const returnKindOf = (account: Account): ReturnKind => {
	return KIND_OF_TYPE[account.type];
};

// A day as a whole number, which is all the weights need: an actual count, no month arithmetic and no leap-year rule
const dayNumber = (date: IsoDate): number => {
	return Date.UTC(Number(date.slice(0, 4)), Number(date.slice(5, 7)) - 1, Number(date.slice(8, 10))) / MILLISECONDS_PER_DAY;
};

const yearOf = (date: IsoDate): number => {
	return Number(date.slice(0, 4));
};

const zeroByKind = (): Record<ReturnKind, WorkingAmount> => {
	return { 'idle-cash': 0, deposits: 0, securities: 0, pension: 0 };
};

const zeroBySource = (): Record<ReturnSource, WorkingAmount> => {
	return {
		interest: 0,
		dividends: 0,
		revaluations: 0,
		'price-movement': 0,
		'bank-fees': 0,
		'wealth-tax': 0,
		'tax-on-sales': 0
	};
};

// A ratio as the fraction every other percentage in the application is stored as, or undefined where the base is not positive
const ratio = (numerator: WorkingAmount, denominator: WorkingAmount): TenThousandths | undefined => {
	return denominator > 0 ? narrowFromWorkingScale(divideAtWorkingScale(numerator, denominator), MONEY_SCALES.rate) : undefined;
};

/**
 * Classifies every record of the file: the flows of each kind, and the recorded part of each kind's gain by source.
 * @param document The ledger.
 * @param isOmitted Whether a (security, account) is left out of the measurement.
 * @returns The flows and the sources, in no particular order.
 */
const classifyRecords = (
	document: LedgerDocument,
	isOmitted: (securityId: LedgerId, accountId: LedgerId) => boolean
): { flows: Flow[]; sources: SourceEntry[] } => {
	const flows: Flow[] = [];
	const sources: SourceEntry[] = [];
	const accounts = new Map(document.accounts.map((account) => {
		return [ account.id, account ];
	}));

	const roleOfCategory = new Map<LedgerId, CategoryRole>();

	for(const role of [ ...GAIN_ROLES.keys(), ...SECURITIES_ROLES ]) {
		categoryIdsWithRole(document.categories, role).forEach((categoryId) => {
			roleOfCategory.set(categoryId, role);
		});
	}

	// An opening balance is money that was there before the file began, and would otherwise read as a gain on the opening day
	for(const account of document.accounts) {
		if(account.openingBalance !== 0) {
			flows.push({ date: account.openingDate, kind: returnKindOf(account), amount: widenToWorkingScale(account.openingBalance, MONEY_SCALES.amount) });
		}
	}

	for(const transaction of document.transactions) {
		const account = accounts.get(transaction.accountId);

		if(!account) {
			continue;
		}

		const kind = returnKindOf(account);
		const amount = widenToWorkingScale(transaction.amount, MONEY_SCALES.amount);
		const role = transaction.categoryId === null ? undefined : roleOfCategory.get(transaction.categoryId);
		const gainSource = role === undefined ? undefined : GAIN_ROLES.get(role);

		if(gainSource !== undefined) {
			sources.push({ date: transaction.date, kind, source: gainSource, amount });

			continue;
		}

		if(role !== undefined && SECURITIES_ROLES.includes(role)) {
			// Inside the broker the money only changes shape; anywhere else it is money moving between that kind and Securities
			if(kind !== SECURITIES) {
				flows.push({ date: transaction.date, kind, amount });
				flows.push({ date: transaction.date, kind: SECURITIES, amount: -amount });
			}

			continue;
		}

		flows.push({ date: transaction.date, kind, amount });
	}

	for(const trade of document.trades) {
		const taxes = widenToWorkingScale(trade.taxes, MONEY_SCALES.amount);

		// A position left out takes its cash with it, at the amounts the bank moved, rather than reading as a loss of its cost
		if(isOmitted(trade.securityId, trade.accountId)) {
			const gross = tradeGrossWorking(trade);

			flows.push({ date: trade.date, kind: SECURITIES, amount: trade.kind === 'purchase' ? -gross : gross - taxes });

			continue;
		}

		if(trade.kind === 'sale' && taxes !== 0) {
			sources.push({ date: trade.date, kind: SECURITIES, source: 'tax-on-sales', amount: -taxes });
		}
	}

	for(const dividend of document.dividends) {
		const net = widenToWorkingScale(dividend.amount - dividend.taxes, MONEY_SCALES.amount);

		if(isOmitted(dividend.securityId, dividend.accountId)) {
			flows.push({ date: dividend.date, kind: SECURITIES, amount: net });
		}
		else {
			sources.push({ date: dividend.date, kind: SECURITIES, source: 'dividends', amount: net });
		}
	}

	return { flows, sources };
};

/**
 * Builds what each kind is worth at the end of each of the days given: every cash account at its balance, a pension fund before
 * its exit tax, and every holding at its price, or at its cost before its security's first price.
 *
 * **The transactions are swept forwards rather than re-summed at every day**; the trades are re-walked at each one, the weighted
 * average being an ordered state and not a sum. An account contributes nothing before it opened, and a position left out
 * contributes nothing at all.
 * @param document The ledger.
 * @param days The days, ascending.
 * @param isOmitted Whether a (security, account) is left out of the measurement.
 * @returns The values at each day, in the same order.
 */
const valuesAt = (
	document: LedgerDocument,
	days: readonly IsoDate[],
	isOmitted: (securityId: LedgerId, accountId: LedgerId) => boolean
): KindValues[] => {
	const priceHistories = indexPriceHistories(document.prices);
	const accounts = new Map(document.accounts.map((account) => {
		return [ account.id, account ];
	}));
	const transactions = [ ...document.transactions ].sort((first, second) => {
		return first.date.localeCompare(second.date);
	});
	const running = new Map<LedgerId, number>();
	let swept = 0;

	return days.map((day): KindValues => {
		while(swept < transactions.length && transactions[swept].date <= day) {
			const transaction = transactions[swept];

			running.set(transaction.accountId, (running.get(transaction.accountId) ?? 0) + transaction.amount);
			swept += 1;
		}

		const values = zeroByKind();
		let fromCost = false;

		for(const account of document.accounts) {
			if(account.openingDate > day || account.type === 'brokerage') {
				continue;
			}

			values[returnKindOf(account)] += widenToWorkingScale(account.openingBalance + (running.get(account.id) ?? 0), MONEY_SCALES.amount);
		}

		for(const position of walkPositions(document.trades, day).positions.values()) {
			const account = accounts.get(position.accountId);

			if(position.quantity <= 0 || position.avgCost === undefined || !account || account.openingDate > day) {
				continue;
			}

			if(isOmitted(position.securityId, position.accountId)) {
				continue;
			}

			const history = priceHistories.get(position.securityId);
			const price = history ? priceOnOrBefore(history, day) : undefined;

			if(price) {
				values[SECURITIES] += multiplyQuantityByRateScale(position.quantity, price.value);
			}
			else {
				fromCost = true;
				values[SECURITIES] += multiplyWorkingScaleByQuantityScale(position.avgCost, position.quantity);
			}
		}

		return { values, fromCost };
	});
};

/**
 * One period's figures for one kind, before its share and contribution are known.
 * @param options What the figures are made from.
 * @param options.startValue What the kind held at the end of the day before the period.
 * @param options.endValue What it held at the end of the period's last day.
 * @param options.flows Its flows inside the period.
 * @param options.sources The recorded part of its gain inside the period, by source.
 * @param options.firstDay The period's first day.
 * @param options.dayCount How many days the period runs.
 * @returns The figures.
 */
const periodFigures = ({ startValue, endValue, flows, sources, firstDay, dayCount }: {
	startValue: WorkingAmount;
	endValue: WorkingAmount;
	flows: readonly Flow[];
	sources: Record<ReturnSource, WorkingAmount>;
	firstDay: number;
	dayCount: number;
}): ReturnFigures => {
	let flowTotal = 0;
	let weighted = 0;

	for(const flow of flows) {
		// A flow counts from the end of its day: one on the last day weighs nothing, one on the first nearly everything
		const day = dayNumber(flow.date) - firstDay + 1;

		flowTotal += flow.amount;
		weighted += flow.amount * (dayCount - day) / dayCount;
	}

	const averageCapital = roundHalfAwayFromZero(startValue + weighted);
	const gain = endValue - startValue - flowTotal;

	// Price movement is whatever the recorded sources do not explain, which on a file whose checks pass is Securities' alone
	const recorded = RETURN_SOURCES.reduce((running, source) => {
		return running + sources[source];
	}, 0);

	return {
		startValue,
		flows: flowTotal,
		endValue,
		averageCapital,
		gain,
		sources: { ...sources, 'price-movement': gain - recorded },
		rate: ratio(gain, averageCapital),
		share: undefined,
		contribution: undefined,
		empty: startValue === 0 && endValue === 0 && flows.length === 0
	};
};

// The four kinds summed, which is the total of a year: every figure adds, and the rate is the sum of the gains over the sum of the capital
const sumFigures = (kinds: readonly ReturnFigures[]): ReturnFigures => {
	const sources = zeroBySource();
	let startValue = 0;
	let flows = 0;
	let endValue = 0;
	let averageCapital = 0;
	let gain = 0;

	for(const figures of kinds) {
		startValue += figures.startValue;
		flows += figures.flows;
		endValue += figures.endValue;
		averageCapital += figures.averageCapital;
		gain += figures.gain;

		for(const source of RETURN_SOURCES) {
			sources[source] += figures.sources[source];
		}
	}

	const rate = ratio(gain, averageCapital);

	return {
		startValue,
		flows,
		endValue,
		averageCapital,
		gain,
		sources,
		rate,
		share: averageCapital > 0 ? 10 ** MONEY_SCALES.rate : undefined,
		contribution: rate,
		empty: kinds.every((figures) => {
			return figures.empty;
		})
	};
};

/**
 * The money-weighted rate over the whole file: every flow going in negative and coming out positive, and the value today as one
 * final positive flow. Flows on the same day are netted first, which changes nothing about the rate and a great deal about how
 * long the search takes.
 * @param flows The flows.
 * @param value The value today.
 * @param today Today.
 * @returns The value, the gain and the rate.
 */
const lifetimeOf = (flows: readonly Flow[], value: WorkingAmount, today: IsoDate): LifetimeReturn => {
	const byDay = new Map<IsoDate, WorkingAmount>();
	let flowTotal = 0;

	for(const flow of flows) {
		byDay.set(flow.date, (byDay.get(flow.date) ?? 0) - flow.amount);
		flowTotal += flow.amount;
	}

	const cashFlows: CashFlow[] = [ ...byDay.entries() ].filter(([ , amount ]) => {
		return amount !== 0;
	}).map(([ date, amount ]) => {
		return { date, amount };
	});

	if(value !== 0) {
		cashFlows.push({ date: today, amount: value });
	}

	return { value, gain: value - flowTotal, rate: annualisedReturn(cashFlows) };
};

/**
 * Measures the whole portfolio: every year of the file for each kind of money and for all four, and the same over the whole of it.
 * @param options What the returns are measured from.
 * @param options.document The ledger.
 * @param options.walk The walk over the whole file.
 * @param options.today The computer's own clock.
 * @returns The returns, or undefined for a file with nothing dated in it, or one that starts after today.
 */
export const derivePortfolioReturns = ({ document, walk, today }: PortfolioReturnsOptions): PortfolioReturns | undefined => {
	const start = startOfFile(document);

	if(start === undefined || start > today) {
		return undefined;
	}

	const latestPrices = indexLatestPrices(document.prices);

	// Left out on exactly [§11.8]'s rule: a position nobody ever priced, and one whose walk went below zero
	const isOmitted = (securityId: LedgerId, accountId: LedgerId): boolean => {
		return walk.positions.get(positionKey(securityId, accountId))?.oversold === true || !latestPrices.has(securityId);
	};

	let omittedPositions = 0;

	for(const position of walk.positions.values()) {
		if(isOmitted(position.securityId, position.accountId)) {
			omittedPositions += 1;
		}
	}

	const { flows, sources } = classifyRecords(document, isOmitted);
	const firstYear = yearOf(start);
	const lastYear = yearOf(today);

	const periods = Array.from({ length: lastYear - firstYear + 1 }, (_, index) => {
		const year = firstYear + index;
		const firstDay = year === firstYear ? start : `${year}-01-01`;
		const lastDay = year === lastYear ? today : `${year}-12-31`;

		return { year, firstDay, lastDay };
	});

	const ends = valuesAt(document, periods.map((period) => {
		return period.lastDay;
	}), isOmitted);

	const flowsByYear = new Map<number, Flow[]>();
	const sourcesByYear = new Map<number, SourceEntry[]>();

	for(const flow of flows) {
		const yearFlows = flowsByYear.get(yearOf(flow.date)) ?? [];

		yearFlows.push(flow);
		flowsByYear.set(yearOf(flow.date), yearFlows);
	}

	for(const entry of sources) {
		const yearSources = sourcesByYear.get(yearOf(entry.date)) ?? [];

		yearSources.push(entry);
		sourcesByYear.set(yearOf(entry.date), yearSources);
	}

	const years = periods.map((period, index): ReturnYear => {
		const firstDay = dayNumber(period.firstDay);
		const dayCount = dayNumber(period.lastDay) - firstDay + 1;
		const yearFlows = flowsByYear.get(period.year) ?? [];
		const yearSources = sourcesByYear.get(period.year) ?? [];
		const startValues = index === 0 ? zeroByKind() : ends[index - 1].values;

		const perKind = RETURN_KINDS.map((kind) => {
			const kindSources = zeroBySource();

			for(const entry of yearSources) {
				if(entry.kind === kind) {
					kindSources[entry.source] += entry.amount;
				}
			}

			return periodFigures({
				startValue: startValues[kind],
				endValue: ends[index].values[kind],
				flows: yearFlows.filter((flow) => {
					return flow.kind === kind;
				}),
				sources: kindSources,
				firstDay,
				dayCount
			});
		});

		const total = sumFigures(perKind);

		// A kind's share of the year's money and its part of the year's rate, which add to the whole by construction
		const kinds = Object.fromEntries(RETURN_KINDS.map((kind, kindIndex) => {
			const figures = perKind[kindIndex];

			return [ kind, {
				...figures,
				share: ratio(figures.averageCapital, total.averageCapital),
				contribution: ratio(figures.gain, total.averageCapital)
			} ];
		})) as Record<ReturnKind, ReturnFigures>;

		return {
			year: period.year,
			firstDay: period.firstDay,
			lastDay: period.lastDay,
			partial: !period.firstDay.endsWith('-01-01') || !period.lastDay.endsWith('-12-31'),
			fromCost: ends[index].fromCost || (index > 0 && ends[index - 1].fromCost),
			kinds,
			total
		};
	});

	const valuesToday = ends[ends.length - 1].values;

	const lifetime = Object.fromEntries(RETURN_KINDS.map((kind) => {
		return [ kind, lifetimeOf(flows.filter((flow) => {
			return flow.kind === kind;
		}), valuesToday[kind], today) ];
	})) as Record<ReturnKind, LifetimeReturn>;

	const totalToday = RETURN_KINDS.reduce((running, kind) => {
		return running + valuesToday[kind];
	}, 0);

	const present = new Set(document.accounts.map(returnKindOf));

	return {
		start,
		kinds: RETURN_KINDS.filter((kind) => {
			return present.has(kind);
		}),
		years,
		lifetime,
		lifetimeTotal: lifetimeOf(flows, totalToday, today),
		omittedPositions
	};
};
