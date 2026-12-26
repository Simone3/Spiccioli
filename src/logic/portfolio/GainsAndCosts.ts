import { categoryIdsWithRole } from 'src/logic/categories/Categories';
import type { PositionWalk } from 'src/logic/investments/Holdings';
import { sumRealisedGains, tradesOfKind, type WorkingAmount } from 'src/logic/investments/Trades';
import { MONEY_SCALES, widenToWorkingScale } from 'src/logic/money/Money';
import type { CategoryRole, Cents, LedgerDocument, LedgerId } from 'src/types/LedgerTypes';

/**
 * What the portfolio has gained and lost by being kept in banks and funds instead of as cash: five lifetime figures and the
 * total they make.
 *
 * **Nothing here is an estimate.** Four of the five are the lifetime sums of the categories carrying a role — `bank fees`,
 * `wealth tax`, `value adjustment`, and `interest` and `dividends` summed on one line between them — and the fifth is
 * the realised gain of the sales that have one.
 * Every line is a recorded fact, which is the whole of what this card has and the one above it has not: **the exit tax and the
 * unrealised gain are deliberately absent**, both being [§11.3] estimates.
 *
 * **The bank fees line leaves the trades' commissions out**, a commission being a `bank fees` transaction and part of its trade's
 * cost or proceeds at once: it is counted in the gain of what was traded, and counting it here as well would take it twice. What
 * comes out is the `fees` the trades state and not the transactions the matching paired, so that the figure never depends on a
 * window; check 17 is what holds the two to the same amounts.
 *
 * **The two roles on one line are kept apart for check 15 and the report, not for this card**, which asks one question of both:
 * what the money was paid for being kept. **Bonuses and cashback are not on it**, a cashback being a discount on spending and a
 * sign-up bonus a payment for opening an account — neither is something the money earned by being kept. **It sums transactions and never dividend records** — the cash the institutions
 * credited, net of what they withheld — so a dividend is counted once.
 *
 * **The four line sums key off roles and never off names**, so a category renamed in the bundle changes nothing about what reads
 * it, and each line sums whatever carries the role without asking which account it was on: a term deposit's accrued interest
 * lands under value adjustments beside a pension fund's own revaluation.
 *
 * **A sale in a position that has ever gone oversold has no realised gain at all**, so the fifth line sums the sales that have
 * one and states how many it left out — and **the total carries the same omission and the same count**, being made of a line
 * that omits them.
 */

// The four lines the card sums, in the order it reads them: what was taken, then what was added
const SUMMED_LINES = [ 'bank-fees', 'wealth-tax', 'interest-and-dividends', 'value-adjustment' ] as const;

export type GainsAndCostsLine = typeof SUMMED_LINES[number];

// The roles each line sums. Every role appears on one line at most, so no transaction reaches two of them.
const LINE_ROLES: Readonly<Record<GainsAndCostsLine, readonly CategoryRole[]>> = {
	'bank-fees': [ 'bank-fees' ],
	'wealth-tax': [ 'wealth-tax' ],
	'interest-and-dividends': [ 'interest', 'dividends' ],
	'value-adjustment': [ 'value-adjustment' ]
};

export interface GainsAndCosts {

	// One per line, at the sign the transactions carry: the two costs come out negative because the rows do. The bank fees are
	// without the trades' commissions.
	lineTotals: Readonly<Record<GainsAndCostsLine, Cents>>;

	realisedGain: WorkingAmount;

	// How many sales the realised gain left out, which the card states and the total carries
	omittedSales: number;

	total: WorkingAmount;
}

export interface GainsAndCostsOptions {
	document: LedgerDocument;

	// The positions as the walk of [§11.1] left them, which is where a sale's realised gain comes from
	walk: PositionWalk;
}

// The four lines, in the order the card reads them, so a caller draws them without knowing which roles they are made of
export const GAINS_AND_COSTS_LINES: readonly GainsAndCostsLine[] = SUMMED_LINES;

/**
 * Sums the five lifetime figures and the total they make.
 * @param options What the figures are summed from.
 * @param options.document The ledger.
 * @param options.walk The positions as the walk left them.
 * @returns The five figures, the count of the sales left out, and the total.
 */
export const deriveGainsAndCosts = ({ document, walk }: GainsAndCostsOptions): GainsAndCosts => {
	const lineOfCategory = new Map<LedgerId, GainsAndCostsLine>();

	for(const line of SUMMED_LINES) {
		for(const role of LINE_ROLES[line]) {
			categoryIdsWithRole(document.categories, role).forEach((categoryId) => {
				lineOfCategory.set(categoryId, line);
			});
		}
	}

	const lineTotals: Record<GainsAndCostsLine, Cents> = {
		'bank-fees': 0,
		'wealth-tax': 0,
		'interest-and-dividends': 0,
		'value-adjustment': 0
	};

	for(const transaction of document.transactions) {
		if(transaction.categoryId === null) {
			continue;
		}

		const line = lineOfCategory.get(transaction.categoryId);

		if(line !== undefined) {
			lineTotals[line] += transaction.amount;
		}
	}

	// Added back, a fee being stored positive on a trade and negative on the transaction that paid it
	for(const trade of document.trades) {
		lineTotals['bank-fees'] += trade.fees;
	}

	const realised = sumRealisedGains(tradesOfKind(document.trades, 'sale'), walk.realisedGains);
	const recorded = SUMMED_LINES.reduce((running, line) => {
		return running + lineTotals[line];
	}, 0);

	return {
		lineTotals,
		realisedGain: realised.total,
		omittedSales: realised.omitted,
		total: widenToWorkingScale(recorded, MONEY_SCALES.amount) + realised.total
	};
};
