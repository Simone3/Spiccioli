import { DateUtils } from 'src/framework/utils/DateUtils';
import { countedDividendsByPosition } from 'src/logic/investments/Dividends';
import { positionKey, type Holding, type PositionWalk } from 'src/logic/investments/Holdings';
import { indexLatestPrices } from 'src/logic/investments/Securities';
import { tradeGrossWorking, type WorkingAmount } from 'src/logic/investments/Trades';
import {
	divideAtWorkingScale,
	MONEY_SCALES,
	multiplyQuantityByRateScale,
	narrowFromWorkingScale,
	roundHalfAwayFromZero,
	widenToWorkingScale
} from 'src/logic/money/Money';
import type { Dividend, IsoDate, LedgerDocument, TenThousandths, Trade } from 'src/types/LedgerTypes';

/**
 * The one figure in the application that says how *well* the investments have done rather than by how much.
 *
 * It is a **money-weighted return**: the constant annual rate which, applied to every euro from the day it went in until it came
 * out or until today, reproduces exactly what is held now. A plain gain percentage is a ratio of two amounts with no time in it,
 * and on a position built by twenty purchases across eight years it is comparable with nothing at all.
 *
 * **It is a total return**: every dividend a position was paid is a flow of it, which is what makes a distributing fund comparable
 * with an accumulating one whose dividends are in its price. It is the one investment figure that counts them, gain being price
 * only.
 *
 * **It is gross**: no capital-gains tax on either side, neither the hypothetical one nor the tax a broker actually withheld, which
 * is why a sale's flow adds that tax back — and a dividend's flow is its gross for the same reason. Commissions are in it on both sides, a commission being money that never went to work.
 *
 * **The bracket, the halving count and the arithmetic are all specified rather than chosen here.** An iteration with an unstated
 * bracket, an unstated stopping rule or an unstated arithmetic is a figure two machines can disagree about, and naming the
 * arithmetic is what the other two rest on: a fixed count of halvings is only a fixed answer if the halving is the same operation
 * everywhere. Everything below is IEEE-754 binary64 throughout.
 *
 * **Under a year of history it is not annualised.** Raised to a year, ten days that made 2% would read 106%, so what the money
 * earned over those days is stated instead, and `annualised` says which of the two a figure is. **The Returns screen is measured
 * by the same function**, so one rule decides it for a holding, for a kind of money and for the whole portfolio.
 */

// The bracket the rate is searched in: a return worse than this is a total loss, and one better than it is not worth printing
const LOWEST_RATE = -0.999;

const HIGHEST_RATE = 10;

/**
 * How many times the bracket is halved. It is a margin rather than a calculation: a bracket this wide stops shrinking somewhere
 * around the sixtieth halving, a binary64 midpoint by then being equal to one of its own endpoints, and every halving after that
 * returns the same number.
 */
const HALVINGS = 100;

// Days are counted actual and the year is a constant. No month arithmetic and no leap-year rule.
const DAYS_PER_YEAR = 365;

// A rate is shown as a percentage, so it leaves here as the fraction every other percentage in the application is stored as
const RATE_SCALE = MONEY_SCALES.rate;

// Under this many days from a figure's first flow to today, its rate is what those days earned and not a yearly one
const DAYS_BEFORE_ANNUALISED = 365;

// A rate is withheld where the average capital is under this fraction of the larger end value: money there for too little of the period
const LEAST_CAPITAL_DIVISOR = 10;

/** One movement of money, on the day it happened. Negative is money going in. */
export interface CashFlow {
	date: IsoDate;
	amount: WorkingAmount;
}

/** A rate, and whether it is a yearly one. */
export interface MeasuredReturn {

	// A fraction in ten-thousandths, and undefined in every case the calculations name
	rate: TenThousandths | undefined;

	// False where fewer than a year's days separate the first flow from today, the rate being then what those days earned
	annualised: boolean;
}

/** What the portfolio-wide figure covers, and what it had to leave out whole. */
export interface PortfolioReturn extends MeasuredReturn {

	// (security, account) pairs left out entirely — oversold, or with no price ever recorded
	omitted: number;
}

const daysBetween = (from: IsoDate, to: IsoDate): number => {
	const start = DateUtils.fromStandardYearMonthDay(from);
	const end = DateUtils.fromStandardYearMonthDay(to);

	if(!start || !end) {
		return 0;
	}

	return DateUtils.dayOffsetFromToday(end) - DateUtils.dayOffsetFromToday(start);
};

/**
 * What the flows are worth at the earliest of their dates, discounted at a rate.
 *
 * **The day each flow falls on is counted once, before the search, and not on every halving**: it is the same subtraction every
 * time, and the whole-portfolio return of [§11.9] reconciles thousands of flows rather than a position's few dozen.
 * @param flows The flows.
 * @param offsets How many days after the earliest flow each one falls, in the same order.
 * @param rate The rate being tried.
 * @returns The present value, which the rate is the root of.
 */
const presentValueAt = (flows: readonly CashFlow[], offsets: readonly number[], rate: number): number => {
	return flows.reduce((running, flow, index) => {
		return running + flow.amount * (1 + rate) ** (-offsets[index] / DAYS_PER_YEAR);
	}, 0);
};

/**
 * Builds the flows one position produces: a purchase going out with the tax charged on it, a sale coming in with its tax added back
 * and a dividend coming in at its gross. What is still held is not one of them, being the value they are measured against.
 * @param trades The position's trades.
 * @param dividends The position's dividends the return counts, which are all of them but those check 9 names.
 * @returns The flows: the trades in the order they were walked in, then the dividends.
 */
export const buildCashFlows = (trades: readonly Trade[], dividends: readonly Dividend[] = []): CashFlow[] => {
	const flows: CashFlow[] = trades.map((trade) => {
		const fees = widenToWorkingScale(trade.fees, MONEY_SCALES.amount);
		const taxes = widenToWorkingScale(trade.taxes, MONEY_SCALES.amount);
		const gross = tradeGrossWorking(trade);

		return {
			date: trade.date,
			amount: trade.kind === 'purchase' ? -(gross + taxes + fees) : gross - fees
		};
	});

	for(const dividend of dividends) {
		flows.push({ date: dividend.date, amount: widenToWorkingScale(dividend.amount, MONEY_SCALES.amount) });
	}

	return flows;
};

/**
 * Solves for the rate the flows reconcile to, by bisection.
 *
 * It reads *undefined* rather than zero in every case the calculations name: fewer than two flows or every flow of one sign, where
 * there is nothing for a rate to reconcile; every flow on one day, where the exponent is zero throughout and no rate changes
 * anything; and no sign change across the bracket, which is a return worse than −99,9% or better than +1000% a year.
 *
 * **Where the flows change sign more than once, more than one rate can satisfy the equation.** The bisection returns one of them
 * and returns the same one on every machine; it does not claim the figure is unique.
 * @param flows The flows.
 * @returns The rate as a fraction in ten-thousandths, or undefined where there is none to state.
 */
export const annualisedReturn = (flows: readonly CashFlow[]): TenThousandths | undefined => {
	if(flows.length < 2) {
		return undefined;
	}

	const hasIncoming = flows.some((flow) => {
		return flow.amount > 0;
	});
	const hasOutgoing = flows.some((flow) => {
		return flow.amount < 0;
	});

	if(!hasIncoming || !hasOutgoing) {
		return undefined;
	}

	const dates = flows.map((flow) => {
		return flow.date;
	});
	const earliest = dates.reduce((first, date) => {
		return date < first ? date : first;
	});

	// Every flow on one day: a position opened and closed this morning made a profit and has no annual rate
	if(dates.every((date) => {
		return date === earliest;
	})) {
		return undefined;
	}

	const offsets = dates.map((date) => {
		return daysBetween(earliest, date);
	});

	const atLowest = presentValueAt(flows, offsets, LOWEST_RATE);
	const atHighest = presentValueAt(flows, offsets, HIGHEST_RATE);

	const isPositiveAtLowest = atLowest > 0;

	if(!Number.isFinite(atLowest) || !Number.isFinite(atHighest) || isPositiveAtLowest === (atHighest > 0)) {
		return undefined;
	}

	let low = LOWEST_RATE;
	let high = HIGHEST_RATE;

	for(let halving = 0; halving < HALVINGS; halving += 1) {
		const middle = (low + high) / 2;

		if((presentValueAt(flows, offsets, middle) > 0) === isPositiveAtLowest) {
			low = middle;
		}
		else {
			high = middle;
		}
	}

	return roundHalfAwayFromZero((low + high) / 2 * 10 ** RATE_SCALE);
};

/**
 * The day the first money moved, a movement of nothing being no movement.
 * @param flows The flows, in any order.
 * @returns The earliest day, or undefined where nothing moved.
 */
export const firstFlowDay = (flows: readonly CashFlow[]): IsoDate | undefined => {
	return flows.reduce<IsoDate | undefined>((earliest, flow) => {
		return flow.amount !== 0 && (earliest === undefined || flow.date < earliest) ? flow.date : earliest;
	}, undefined);
};

/**
 * The money that was there over a period, on average: what it started with, and each flow for the part of the period it was there.
 *
 * **A flow counts from the end of its day**, and the period runs from the end of one day to the end of another: a flow on the day it
 * starts at weighs everything, and one on its last day nothing.
 * @param options What the average is taken over.
 * @param options.startValue What was held when the period started.
 * @param options.flows The flows inside it, negative being money going in.
 * @param options.from The day the period starts at the end of.
 * @param options.to The day it ends at the end of.
 * @returns The average, at the working scale, and only what it started with for a period of no days.
 */
export const averageCapitalOver = ({ startValue, flows, from, to }: {
	startValue: WorkingAmount;
	flows: readonly CashFlow[];
	from: IsoDate;
	to: IsoDate;
}): WorkingAmount => {
	const dayCount = daysBetween(from, to);

	if(dayCount <= 0) {
		return startValue;
	}

	return roundHalfAwayFromZero(flows.reduce((running, flow) => {
		return running - flow.amount * daysBetween(flow.date, to) / dayCount;
	}, startValue));
};

/**
 * A period's rate, withheld where the money was hardly there: a gain booked after the money left, or a few weeks of movement on
 * money that arrived at the end, divides by an average capital of almost nothing.
 * @param options What the rate is made from.
 * @param options.gain The period's gain.
 * @param options.averageCapital Its average capital.
 * @param options.startValue What was held at its start.
 * @param options.endValue What was held at its end.
 * @returns The rate, or undefined where the average capital is not positive or is under a tenth of the larger end value.
 */
export const periodRate = ({ gain, averageCapital, startValue, endValue }: {
	gain: WorkingAmount;
	averageCapital: WorkingAmount;
	startValue: WorkingAmount;
	endValue: WorkingAmount;
}): TenThousandths | undefined => {
	if(averageCapital <= 0 || averageCapital * LEAST_CAPITAL_DIVISOR < Math.max(startValue, endValue)) {
		return undefined;
	}

	return narrowFromWorkingScale(divideAtWorkingScale(gain, averageCapital), RATE_SCALE);
};

/**
 * Measures the flows against what is held today, as a yearly rate or as what the money earned while there is under a year of it.
 *
 * **A year of history or more is the money-weighted rate. Less is one period**, running from the day of the first flow to today,
 * starting from nothing and measured the way a year of the Returns screen is.
 * @param flows Every flow, negative being money going in.
 * @param value What is held today, at the working scale.
 * @param today Today, as the file writes a day.
 * @returns The rate, and whether it is a yearly one.
 */
export const measuredReturn = (flows: readonly CashFlow[], value: WorkingAmount, today: IsoDate): MeasuredReturn => {
	const from = firstFlowDay(flows);

	if(from !== undefined && daysBetween(from, today) < DAYS_BEFORE_ANNUALISED) {
		const gain = flows.reduce((running, flow) => {
			return running + flow.amount;
		}, value);

		return {
			rate: periodRate({
				gain,
				averageCapital: averageCapitalOver({ startValue: 0, flows, from, to: today }),
				startValue: 0,
				endValue: value
			}),
			annualised: false
		};
	}

	const moved = flows.filter((flow) => {
		return flow.amount !== 0;
	});

	return { rate: annualisedReturn(value === 0 ? moved : [ ...moved, { date: today, amount: value } ]), annualised: true };
};

/**
 * The annualised return of one holding, which is every trade in that position, every dividend it was paid, and what it is worth
 * today.
 *
 * **A holding whose security has no price at all reads *undefined* rather than a rate**, and this is the one place the cost
 * fallback of [§11.3] is refused. The holding is carried at its cost everywhere else, and a terminal flow at cost solves
 * perfectly well — to a rate of about zero, a position that earned nothing, which is a performance claim nobody measured and is
 * indistinguishable on screen from a real one. An amount standing on cost is a fallback the reader can see; a rate standing on it
 * is a fabrication. Check 3 says why instead.
 * @param holding The holding.
 * @param walk The positions as the walk left them.
 * @param today Today, as the file writes a day.
 * @param dividends The holding's dividends the return counts, as `countedDividendsByPosition` gives them.
 * @returns The rate, undefined where there is none to state, and whether it is a yearly one.
 */
export const holdingAnnualisedReturn = (
	holding: Holding,
	walk: PositionWalk,
	today: IsoDate,
	dividends: readonly Dividend[] = []
): MeasuredReturn => {
	const position = walk.positions.get(positionKey(holding.securityId, holding.accountId));

	// A rate is the one figure that may not rest on the cost an unpriced holding is carried at
	if(!position || holding.price === undefined) {
		return { rate: undefined, annualised: true };
	}

	return measuredReturn(buildCashFlows(position.trades, dividends), holding.marketValue, today);
};

/**
 * The portfolio-wide annualised return: **every trade and every dividend in the file**, positions since sold in full included — those being exactly
 * the ones a lifetime performance figure must not drop — against the value of everything still open.
 *
 * **Two kinds of (security, account) are left out entirely, and the figure says how many**: an oversold one, which derives no
 * holding and so has no terminal value at all, and one whose security has no Price record at all, which has no *measured* one —
 * the cost it is carried at everywhere else being a fallback, and a rate the one figure that may not rest on it. **Left out means
 * every flow in that position and not merely its terminal one**, its dividends included — dropping the terminal flow alone would leave the purchases
 * behind and report a position that returned nothing, which is a rate arrived at by omission rather than by arithmetic. A holding
 * whose price is merely stale is not left out. **A dividend check 9 names is no flow at all**, there having been no position for
 * it to be the return of.
 * @param document The ledger.
 * @param walk The positions as the walk left them.
 * @param today Today, as the file writes a day.
 * @returns The rate, whether it is a yearly one, and the count of the positions it could not cover.
 */
export const portfolioAnnualisedReturn = (document: LedgerDocument, walk: PositionWalk, today: IsoDate): PortfolioReturn => {
	const latestPrices = indexLatestPrices(document.prices);
	const dividends = countedDividendsByPosition(document.dividends, document.trades);
	const flows: CashFlow[] = [];
	let value = 0;
	let omitted = 0;

	for(const position of walk.positions.values()) {
		const latest = latestPrices.get(position.securityId);

		if(position.oversold || !latest) {
			omitted += 1;

			continue;
		}

		// A position sold in full is worth nothing today, its sales and its dividends being the whole of what came back
		value += multiplyQuantityByRateScale(position.quantity, latest.value);
		flows.push(...buildCashFlows(position.trades, dividends.get(positionKey(position.securityId, position.accountId))));
	}

	return { ...measuredReturn(flows, value, today), omitted };
};
