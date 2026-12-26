import { indexInstitutions } from 'src/logic/accounts/Accounts';
import { categoryIdsWithRole } from 'src/logic/categories/Categories';
import { addMonthsToIsoDate, daysBetweenIsoDates } from 'src/logic/checks/CheckDates';
import { annualisedReturn, type CashFlow } from 'src/logic/investments/AnnualisedReturn';
import { positionKey, valueHolding, walkPositions, type PositionWalk } from 'src/logic/investments/Holdings';
import { indexLatestPrices, indexPriceHistories, indexSecurities, priceOnOrBefore, sortSecurities } from 'src/logic/investments/Securities';
import { tradeGrossWorking, type WorkingAmount } from 'src/logic/investments/Trades';
import {
	divideAtWorkingScale,
	MONEY_SCALES,
	multiplyWorkingScaleByQuantityScale,
	multiplyWorkingScaleByRateScale,
	narrowFromWorkingScale,
	roundHalfAwayFromZero,
	widenToWorkingScale
} from 'src/logic/money/Money';
import { isPensionFund, netPensionFund } from 'src/logic/portfolio/NetWorth';
import { startOfFile } from 'src/logic/portfolio/NetWorthSeries';
import type { Account, AccountType, CategoryRole, IsoDate, LedgerDocument, LedgerId, Security, TenThousandths } from 'src/types/LedgerTypes';

/**
 * How well all of the money has done: four kinds of money, measured year by year, over the life of the file and over its last
 * three or five years ([§11.9]).
 *
 * **Everything here rests on one distinction, a flow against a gain.** Money arriving from outside a kind or leaving it — pay on a
 * current account, a card payment, a transfer to the broker — is a flow, and changes what the kind holds without saying anything
 * about how well it did. `gain = value at the end − value at the start − Σ flows`, for any kind over any period, and the rest of
 * this module is what counts as a flow and what a kind is worth.
 *
 * **Values are net, the net worth line's own**: a holding after the sell fee and the tax selling it would carry, a pension fund
 * after its exit tax, at today's rates on every day — **after every tax, those still to come included**. Taxes withheld on
 * interest and dividends are inside the cash that landed; the tax on gains is its own source, accrued year by year as the tax
 * the holdings carry changes, so a sale moves no tax between years. **The exit tax is a toll on what is paid in**, every flow
 * of a pension fund being measured after it, which keeps a fund's gain its revaluations whatever the rate.
 *
 * **A year is Modified Dietz, the lifetime is money-weighted.** A year's gain over its average capital adds up across the kinds —
 * each kind's contribution in points sums to the total rate — which is the reason for the method; over a decade only the
 * money-weighted rate of [§11.8] is exact, and it is reused here unchanged. **Under a year of history the lifetime is a period
 * of its own, measured the way a year is and not annualised**, an annual rate on a few months being an extrapolation. **A window
 * of the last years is the lifetime's own method started later**, what was held on its first day being money paid in that day.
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
	'tax-on-gains'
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

// The three stretches the headline and the kinds may be measured over ([§16.1])
export const RETURN_WINDOWS = [ '3-years', '5-years', 'all' ] as const;

export type ReturnWindow = typeof RETURN_WINDOWS[number];

// How many months back from today a window starts, where it does not start with the file
const WINDOW_MONTHS: Readonly<Record<Exclude<ReturnWindow, 'all'>, number>> = {
	'3-years': 36,
	'5-years': 60
};

const MILLISECONDS_PER_DAY = 86400000;

// Under this many days from a figure's first flow to today, its rate over a window is a period's and not an annual one
const DAYS_BEFORE_ANNUALISED = 365;

// A rate is withheld where the average capital is under this fraction of the larger end value: money there for too little of the period
const LEAST_CAPITAL_DIVISOR = 10;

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

	// Fractions in ten-thousandths. The rate is undefined where the average capital is zero or below, or under a tenth of the
	// larger end value; the share and the contribution where the total's average capital is zero or below.
	rate: TenThousandths | undefined;
	share: TenThousandths | undefined;
	contribution: TenThousandths | undefined;

	// Nothing held at either end and no money moved: a kind with nothing to measure that year, which is an em dash and not a rate
	empty: boolean;
}

/** The securities valued without a recent price on one day, each named once however many accounts hold it, ordered by ticker. */
export interface PriceGaps {

	// The day the holdings were valued on
	day: IsoDate;

	// Valued at what they cost, having no price dated on or before the day
	atCost: readonly Security[];

	// Valued at a price older than check 3 allows, with the day that price is for
	stale: readonly { security: Security; pricedOn: IsoDate }[];
}

/** One calendar year, or the part of one the file covers. */
export interface ReturnYear {
	year: number;
	firstDay: IsoDate;
	lastDay: IsoDate;

	// The first year starts on the file's first day and the current one ends today; neither is annualised
	partial: boolean;

	// What was valued without a recent price at each end of the year. The start is valued on the day before the first one, and is
	// undefined in the first year, which starts from nothing.
	startGaps: PriceGaps | undefined;
	endGaps: PriceGaps;

	kinds: Readonly<Record<ReturnKind, ReturnFigures>>;
	total: ReturnFigures;
}

/** One kind of money, or all four, over one window. */
export interface WindowReturn {

	// What it is worth today, whatever the window
	value: WorkingAmount;

	gain: WorkingAmount;
	rate: TenThousandths | undefined;

	// False where fewer than a year's days separate the first flow from today, the rate being then what those months earned
	annualised: boolean;

	// Nothing held at either end and no money moved, which is an em dash and not a rate
	empty: boolean;
}

/** The whole portfolio over one window: the life of the file, or the last years of it. */
export interface WindowReturns {

	// The day it is measured from: the file's first, or the one the window starts at the end of
	since: IsoDate;

	// Whether that is the whole life of the file, which a window longer than the file is
	wholeFile: boolean;

	// What the window's first day was valued at without a recent price. Undefined for the whole file, which starts from nothing.
	startGaps: PriceGaps | undefined;

	kinds: Readonly<Record<ReturnKind, WindowReturn>>;
	total: WindowReturn;
}

export interface PortfolioReturns {

	// The kinds the file holds an account of, in the fixed order
	kinds: readonly ReturnKind[];

	// Ascending, from the year the file starts in to the current one, every year between included
	years: readonly ReturnYear[];

	windows: Readonly<Record<ReturnWindow, WindowReturns>>;

	// (security, account) pairs left out with their cash — never priced, or oversold
	omittedPositions: number;
}

export interface PortfolioReturnsOptions {
	document: LedgerDocument;

	// The walk over the whole file, which is what says a position is oversold
	walk: PositionWalk;

	// The computer's own clock, as the file writes a day
	today: IsoDate;

	// How old a price may be before the value it gives a year end is marked, which is check 3's threshold
	priceStalenessDays: number;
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

	// What each kind's value has had taken off it for a tax and a sell fee still to come, which the sources accrue
	taxes: Record<ReturnKind, WorkingAmount>;
	fees: Record<ReturnKind, WorkingAmount>;
}

// What each kind is worth on a day, and what was valued without a recent price to say so
interface DayValues extends KindValues {
	gaps: PriceGaps;
}

// The tax still to come and the sell fees at the two ends of a period, which the period's sources take the change in
interface PeriodLatent {
	startTax: WorkingAmount;
	endTax: WorkingAmount;
	startFees: WorkingAmount;
	endFees: WorkingAmount;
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
		'tax-on-gains': 0
	};
};

// A ratio as the fraction every other percentage in the application is stored as, or undefined where the base is not positive
const ratio = (numerator: WorkingAmount, denominator: WorkingAmount): TenThousandths | undefined => {
	return denominator > 0 ? narrowFromWorkingScale(divideAtWorkingScale(numerator, denominator), MONEY_SCALES.rate) : undefined;
};

/**
 * A period's rate, withheld where the money was hardly there: a gain booked after the money left, or a few weeks of movement on
 * money that arrived at the end, divides by an average capital of almost nothing.
 * @param gain The period's gain.
 * @param averageCapital Its average capital.
 * @param startValue What was held at its start.
 * @param endValue What was held at its end.
 * @returns The rate, or undefined where the average capital is not positive or is under a tenth of the larger end value.
 */
const periodRate = (gain: WorkingAmount, averageCapital: WorkingAmount, startValue: WorkingAmount, endValue: WorkingAmount): TenThousandths | undefined => {
	if(averageCapital * LEAST_CAPITAL_DIVISOR < Math.max(startValue, endValue)) {
		return undefined;
	}

	return ratio(gain, averageCapital);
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

	// A flow on a pension fund arrives after its exit tax, the tax being levied on what is paid in rather than on what it earns:
	// the toll is the fund's tax on gains, which its change in exit tax takes back while the fund is worth what was paid in
	const addFlow = (account: Account, date: IsoDate, amount: WorkingAmount): void => {
		const kind = returnKindOf(account);

		if(isPensionFund(account)) {
			const toll = multiplyWorkingScaleByRateScale(amount, account.exitTaxRate ?? 0);

			flows.push({ date, kind, amount: amount - toll });
			sources.push({ date, kind, source: 'tax-on-gains', amount: toll });

			return;
		}

		flows.push({ date, kind, amount });
	};

	const roleOfCategory = new Map<LedgerId, CategoryRole>();

	for(const role of [ ...GAIN_ROLES.keys(), ...SECURITIES_ROLES ]) {
		categoryIdsWithRole(document.categories, role).forEach((categoryId) => {
			roleOfCategory.set(categoryId, role);
		});
	}

	// An opening balance is money that was there before the file began, and would otherwise read as a gain on the opening day
	for(const account of document.accounts) {
		if(account.openingBalance !== 0) {
			addFlow(account, account.openingDate, widenToWorkingScale(account.openingBalance, MONEY_SCALES.amount));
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
				addFlow(account, transaction.date, amount);
				flows.push({ date: transaction.date, kind: SECURITIES, amount: -amount });
			}

			continue;
		}

		addFlow(account, transaction.date, amount);
	}

	for(const trade of document.trades) {
		const taxes = widenToWorkingScale(trade.taxes, MONEY_SCALES.amount);

		// A position left out takes its cash with it, at the amounts the institution moved, rather than reading as a loss of its cost
		if(isOmitted(trade.securityId, trade.accountId)) {
			const gross = tradeGrossWorking(trade);

			flows.push({ date: trade.date, kind: SECURITIES, amount: trade.kind === 'purchase' ? -(gross + taxes) : gross - taxes });

			continue;
		}

		// The tax on a purchase is a cost of buying and no tax on a gain, so it stands with the commission charged beside it
		if(taxes !== 0) {
			sources.push({ date: trade.date, kind: SECURITIES, source: trade.kind === 'purchase' ? 'bank-fees' : 'tax-on-gains', amount: -taxes });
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
 * Builds what each kind is worth at the end of each of the days given — the net worth line's own figure, account by account:
 * every cash account at its balance, a pension fund after its exit tax, and every holding after the sell fee and the tax selling
 * it would carry, or at its cost before its security's first price. **The rates and the fee are today's at every day**, none of
 * them having a history.
 *
 * **The transactions are swept forwards rather than re-summed at every day**, each account keeping the two halves a pension
 * fund's exit tax needs; the trades are re-walked at each one, the weighted average being an ordered state and not a sum. An
 * account contributes nothing before it opened, and a position left out contributes nothing at all.
 * @param document The ledger.
 * @param days The days, ascending.
 * @param isOmitted Whether a (security, account) is left out of the measurement.
 * @param priceStalenessDays How old a price may be before the value it gives is marked.
 * @returns The values at each day, in the same order.
 */
const valuesAt = (
	document: LedgerDocument,
	days: readonly IsoDate[],
	isOmitted: (securityId: LedgerId, accountId: LedgerId) => boolean,
	priceStalenessDays: number
): DayValues[] => {
	const priceHistories = indexPriceHistories(document.prices);
	const securities = indexSecurities(document.securities);
	const byTicker = sortSecurities(document.securities);
	const institutions = indexInstitutions(document.institutions);
	const valueAdjustmentCategoryIds = categoryIdsWithRole(document.categories, 'value-adjustment');
	const accounts = new Map(document.accounts.map((account) => {
		return [ account.id, account ];
	}));
	const transactions = [ ...document.transactions ].sort((first, second) => {
		return first.date.localeCompare(second.date);
	});

	// Each account's running sum, split as a pension fund's exit tax needs it: inside a value adjustment category and outside one
	const inside = new Map<LedgerId, number>();
	const outside = new Map<LedgerId, number>();
	let swept = 0;

	return days.map((day): DayValues => {
		while(swept < transactions.length && transactions[swept].date <= day) {
			const transaction = transactions[swept];
			const halves = transaction.categoryId !== null && valueAdjustmentCategoryIds.has(transaction.categoryId) ? inside : outside;

			halves.set(transaction.accountId, (halves.get(transaction.accountId) ?? 0) + transaction.amount);
			swept += 1;
		}

		const values = zeroByKind();
		const taxes = zeroByKind();
		const fees = zeroByKind();

		// Keyed by security, one held in two accounts being one missing price
		const atCost = new Set<LedgerId>();
		const stale = new Map<LedgerId, IsoDate>();

		for(const account of document.accounts) {
			if(account.openingDate > day || account.type === 'brokerage') {
				continue;
			}

			const kind = returnKindOf(account);
			const contributions = account.openingBalance + (outside.get(account.id) ?? 0);
			const revaluation = inside.get(account.id) ?? 0;

			if(isPensionFund(account)) {
				const fund = netPensionFund({ account, contributions, revaluation });

				values[kind] += widenToWorkingScale(fund.balance, MONEY_SCALES.amount);
				taxes[kind] += widenToWorkingScale(fund.exitTax, MONEY_SCALES.amount);

				continue;
			}

			values[kind] += widenToWorkingScale(contributions + revaluation, MONEY_SCALES.amount);
		}

		for(const position of walkPositions(document.trades, day).positions.values()) {
			const account = accounts.get(position.accountId);
			const security = securities.get(position.securityId);

			if(position.quantity <= 0 || position.avgCost === undefined || !account || !security || account.openingDate > day) {
				continue;
			}

			if(isOmitted(position.securityId, position.accountId)) {
				continue;
			}

			const history = priceHistories.get(position.securityId);
			const price = history ? priceOnOrBefore(history, day) : undefined;

			// At cost before the first price, or at a price older than check 3 allows: either way not measured on the day
			if(!price) {
				atCost.add(security.id);
			}
			else if(daysBetweenIsoDates(price.date, day) > priceStalenessDays) {
				stale.set(security.id, price.date);
			}

			const institution = account.institutionId === null ? undefined : institutions.get(account.institutionId);
			const valued = valueHolding({
				quantity: position.quantity,
				invested: multiplyWorkingScaleByQuantityScale(position.avgCost, position.quantity),
				price: price?.value,
				sellFee: institution?.defaultSellFee ?? 0,
				taxRate: security.taxRate
			});

			values[SECURITIES] += valued.netProceeds;
			taxes[SECURITIES] += valued.tax;
			fees[SECURITIES] += valued.sellFee;
		}

		return {
			values,
			taxes,
			fees,
			gaps: {
				day,
				atCost: byTicker.filter((security) => {
					return atCost.has(security.id);
				}),
				stale: byTicker.flatMap((security) => {
					const pricedOn = stale.get(security.id);

					return pricedOn === undefined ? [] : [ { security, pricedOn } ];
				})
			}
		};
	});
};

/**
 * One period's figures for one kind, before its share and contribution are known.
 * @param options What the figures are made from.
 * @param options.startValue What the kind held at the end of the day before the period.
 * @param options.endValue What it held at the end of the period's last day.
 * @param options.flows Its flows inside the period.
 * @param options.sources The recorded part of its gain inside the period, by source.
 * @param options.latent The tax still to come and the sell fees at the two ends, whose change the sources accrue.
 * @param options.firstDay The period's first day.
 * @param options.dayCount How many days the period runs.
 * @returns The figures.
 */
const periodFigures = ({ startValue, endValue, flows, sources, latent, firstDay, dayCount }: {
	startValue: WorkingAmount;
	endValue: WorkingAmount;
	flows: readonly Flow[];
	sources: Record<ReturnSource, WorkingAmount>;
	latent: PeriodLatent;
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

	// The tax and the sell fees still to come are accrued: each period is charged what its change in them was
	const accrued: Record<ReturnSource, WorkingAmount> = {
		...sources,
		'tax-on-gains': sources['tax-on-gains'] - (latent.endTax - latent.startTax),
		'bank-fees': sources['bank-fees'] - (latent.endFees - latent.startFees)
	};

	// Price movement is whatever the recorded sources do not explain, which on a file whose checks pass is Securities' alone
	const recorded = RETURN_SOURCES.reduce((running, source) => {
		return source === 'price-movement' ? running : running + accrued[source];
	}, 0);

	return {
		startValue,
		flows: flowTotal,
		endValue,
		averageCapital,
		gain,
		sources: { ...accrued, 'price-movement': gain - recorded },
		rate: periodRate(gain, averageCapital, startValue, endValue),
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

	return {
		startValue,
		flows,
		endValue,
		averageCapital,
		gain,
		sources,
		rate: periodRate(gain, averageCapital, startValue, endValue),
		share: averageCapital > 0 ? 10 ** MONEY_SCALES.rate : undefined,

		// Stated even where the rate is withheld, so the kinds' contributions still have a whole to add to
		contribution: ratio(gain, averageCapital),
		empty: kinds.every((figures) => {
			return figures.empty;
		})
	};
};

/**
 * Over one window: every flow going in negative and coming out positive, and the value today as one final positive flow.
 *
 * **A year of history or more is the money-weighted rate**, flows on the same day netted first, which changes nothing about the
 * rate and a great deal about how long the search takes. **Less than a year is one period measured the way a year is**, from the
 * day of the first flow to today and starting from nothing, and is not annualised: raised to a year, two months that made 8%
 * would read 59%.
 * @param flows The flows, what was held when the window started among them.
 * @param value The value today.
 * @param today Today.
 * @returns The value, the gain, the rate and whether the rate is annual.
 */
const windowReturnOf = (flows: readonly Flow[], value: WorkingAmount, today: IsoDate): WindowReturn => {
	const byDay = new Map<IsoDate, WorkingAmount>();
	let flowTotal = 0;
	let earliest: IsoDate | undefined;

	for(const flow of flows) {
		byDay.set(flow.date, (byDay.get(flow.date) ?? 0) - flow.amount);
		flowTotal += flow.amount;
		earliest = earliest === undefined || flow.date < earliest ? flow.date : earliest;
	}

	const gain = value - flowTotal;
	const empty = value === 0 && flows.length === 0;

	if(earliest !== undefined && dayNumber(today) - dayNumber(earliest) < DAYS_BEFORE_ANNUALISED) {
		const firstDay = dayNumber(earliest);
		const dayCount = dayNumber(today) - firstDay + 1;

		const weighted = flows.reduce((running, flow) => {
			return running + flow.amount * (dayCount - (dayNumber(flow.date) - firstDay + 1)) / dayCount;
		}, 0);

		return { value, gain, rate: periodRate(gain, roundHalfAwayFromZero(weighted), 0, value), annualised: false, empty };
	}

	const cashFlows: CashFlow[] = [ ...byDay.entries() ].filter(([ , amount ]) => {
		return amount !== 0;
	}).map(([ date, amount ]) => {
		return { date, amount };
	});

	if(value !== 0) {
		cashFlows.push({ date: today, amount: value });
	}

	return { value, gain, rate: annualisedReturn(cashFlows), annualised: true, empty };
};

/**
 * Measures every kind and the total over one window.
 *
 * **What was held when the window started is a flow into it on that day**, which is the whole of what tells a window from the life
 * of the file: the rest is the same flows, fewer of them, and the same value today.
 * @param options What the window is measured from.
 * @param options.flows Every flow of the file.
 * @param options.valuesToday What each kind is worth today.
 * @param options.today Today.
 * @param options.fileStart The file's first day.
 * @param options.start The day the window starts at the end of and what was held then, or undefined for the life of the file.
 * @returns The window's figures.
 */
const windowReturnsOf = ({ flows, valuesToday, today, fileStart, start }: {
	flows: readonly Flow[];
	valuesToday: Readonly<Record<ReturnKind, WorkingAmount>>;
	today: IsoDate;
	fileStart: IsoDate;
	start: DayValues | undefined;
}): WindowReturns => {
	const measured = start === undefined ?
		flows :
		[
			...RETURN_KINDS.filter((kind) => {
				return start.values[kind] !== 0;
			}).map((kind): Flow => {
				return { date: start.gaps.day, kind, amount: start.values[kind] };
			}),
			...flows.filter((flow) => {
				return flow.date > start.gaps.day;
			})
		];

	const kinds = Object.fromEntries(RETURN_KINDS.map((kind) => {
		return [ kind, windowReturnOf(measured.filter((flow) => {
			return flow.kind === kind;
		}), valuesToday[kind], today) ];
	})) as Record<ReturnKind, WindowReturn>;

	const totalToday = RETURN_KINDS.reduce((running, kind) => {
		return running + valuesToday[kind];
	}, 0);

	return {
		since: start?.gaps.day ?? fileStart,
		wholeFile: start === undefined,
		startGaps: start?.gaps,
		kinds,
		total: windowReturnOf(measured, totalToday, today)
	};
};

/**
 * Measures the whole portfolio: every year of the file for each kind of money and for all four, and the same over each window.
 * @param options What the returns are measured from.
 * @param options.document The ledger.
 * @param options.walk The walk over the whole file.
 * @param options.today The computer's own clock.
 * @param options.priceStalenessDays How old a price may be before the year end it values is marked.
 * @returns The returns, or undefined for a file with nothing dated in it, or one that starts after today.
 */
export const derivePortfolioReturns = ({ document, walk, today, priceStalenessDays }: PortfolioReturnsOptions): PortfolioReturns | undefined => {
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

	// The day each window starts at the end of, or undefined for one that reaches back to the file's first day or beyond
	const windowStartOf = (window: ReturnWindow): IsoDate | undefined => {
		const day = window === 'all' ? undefined : addMonthsToIsoDate(today, -WINDOW_MONTHS[window]);

		return day !== undefined && day > start ? day : undefined;
	};

	// One forward sweep values every day anything is measured from or to
	const valuedDays = [ ...new Set([
		...periods.map((period) => {
			return period.lastDay;
		}),
		...RETURN_WINDOWS.flatMap((window) => {
			return windowStartOf(window) ?? [];
		})
	]) ].sort();

	const valuesByDay = new Map(valuesAt(document, valuedDays, isOmitted, priceStalenessDays).map((values) => {
		return [ values.gaps.day, values ];
	}));

	const ends = periods.flatMap((period) => {
		return valuesByDay.get(period.lastDay) ?? [];
	});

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

	// The file starts from nothing: no value, and no tax or fee still to come
	const nothing: KindValues = { values: zeroByKind(), taxes: zeroByKind(), fees: zeroByKind() };

	const years = periods.map((period, index): ReturnYear => {
		const firstDay = dayNumber(period.firstDay);
		const dayCount = dayNumber(period.lastDay) - firstDay + 1;
		const yearFlows = flowsByYear.get(period.year) ?? [];
		const yearSources = sourcesByYear.get(period.year) ?? [];
		const before = index === 0 ? nothing : ends[index - 1];
		const after = ends[index];

		const perKind = RETURN_KINDS.map((kind) => {
			const kindSources = zeroBySource();

			for(const entry of yearSources) {
				if(entry.kind === kind) {
					kindSources[entry.source] += entry.amount;
				}
			}

			return periodFigures({
				startValue: before.values[kind],
				endValue: after.values[kind],
				flows: yearFlows.filter((flow) => {
					return flow.kind === kind;
				}),
				sources: kindSources,
				latent: {
					startTax: before.taxes[kind],
					endTax: after.taxes[kind],
					startFees: before.fees[kind],
					endFees: after.fees[kind]
				},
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
			startGaps: index === 0 ? undefined : ends[index - 1].gaps,
			endGaps: after.gaps,
			kinds,
			total
		};
	});

	const valuesToday = ends[ends.length - 1].values;

	const windows = Object.fromEntries(RETURN_WINDOWS.map((window) => {
		const windowStart = windowStartOf(window);

		return [ window, windowReturnsOf({
			flows,
			valuesToday,
			today,
			fileStart: start,
			start: windowStart === undefined ? undefined : valuesByDay.get(windowStart)
		}) ];
	})) as Record<ReturnWindow, WindowReturns>;

	const present = new Set(document.accounts.map(returnKindOf));

	return {
		kinds: RETURN_KINDS.filter((kind) => {
			return present.has(kind);
		}),
		years,
		windows,
		omittedPositions
	};
};
