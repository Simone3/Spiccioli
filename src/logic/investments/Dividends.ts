import { positionKey } from 'src/logic/investments/Holdings';
import type { TradeFilters } from 'src/logic/investments/Trades';
import type { Cents, Dividend, LedgerId, Trade } from 'src/types/LedgerTypes';

/**
 * Everything pure about the dividend table: the one order it is in, the filters over it, what a dividend nets to, what its footer
 * sums, and which dividends have no position behind them ([§7.8]).
 *
 * **A dividend is not a trade.** It moves no quantity and has no unit price, and nothing that reads trades reads it — the walk of
 * the weighted average cost, the realised gain, check 8. It is read in three places only: check 15 pairs it with the institution's
 * *Dividends* transaction, check 9 asks whether a purchase stood behind it, and the annualised return counts it as a flow.
 *
 * **It stores the gross and the tax beside it**, exactly as a sale stores its proceeds and the tax taken from them, and the net —
 * what the institution credited — is derived. The keys and the two directions are the trade tables': ascending is what everything
 * reads them in, and the tab shows them newest first.
 */

/**
 * Orders the dividends the one way everything that walks them reads them: oldest first.
 * @param dividends The dividends.
 * @returns The dividends, ordered by date, then insertion sequence, then id, all ascending.
 */
export const sortDividends = (dividends: readonly Dividend[]): Dividend[] => {
	return [ ...dividends ].sort((first, second) => {
		if(first.date !== second.date) {
			return first.date < second.date ? -1 : 1;
		}

		if(first.insertionSeq !== second.insertionSeq) {
			return first.insertionSeq - second.insertionSeq;
		}

		return first.id < second.id ? -1 : 1;
	});
};

/**
 * Orders the dividends the way their tab shows them: the same three keys, reversed.
 * @param dividends The dividends.
 * @returns The dividends, newest first.
 */
export const sortDividendsNewestFirst = (dividends: readonly Dividend[]): Dividend[] => {
	return sortDividends(dividends).reverse();
};

/**
 * Keeps the dividends the filters select. The filters are the trade tables' own three, a dividend pointing at a security and a
 * brokerage account exactly as a trade does.
 * @param dividends The dividends, in whatever order they were given in.
 * @param filters The filters.
 * @returns The dividends the filters match, in the order they arrived in.
 */
export const filterDividends = (dividends: readonly Dividend[], filters: TradeFilters): Dividend[] => {
	return dividends.filter((dividend) => {
		if(filters.securityId !== undefined && dividend.securityId !== filters.securityId) {
			return false;
		}

		if(filters.accountId !== undefined && dividend.accountId !== filters.accountId) {
			return false;
		}

		if(filters.fromDate !== undefined && dividend.date < filters.fromDate) {
			return false;
		}

		return filters.toDate === undefined || dividend.date <= filters.toDate;
	});
};

/** The two figures a net is made of, so the form can compute it live as they are typed. */
export type DividendFigures = Pick<Dividend, 'amount' | 'taxes'>;

/**
 * What reached the account: the gross less everything withheld before it was credited. It is the figure check 15 pairs against
 * the institution's *Dividends* transaction.
 * @param dividend The dividend, or the figures a form holds.
 * @returns The net, in cents.
 */
export const dividendNet = (dividend: DividendFigures): Cents => {
	return dividend.amount - dividend.taxes;
};

/**
 * Sums an entered or derived amount over the filtered rows, which is what the footer totals the three money columns with.
 * @param dividends The dividends to total.
 * @param figure What to read off each one.
 * @returns The total, in cents.
 */
export const sumDividendAmounts = (dividends: readonly Dividend[], figure: (dividend: Dividend) => Cents): Cents => {
	return dividends.reduce((running, dividend) => {
		return running + figure(dividend);
	}, 0);
};

/**
 * The dividends with no purchase of their security in their account dated on or before them — what check 9 names beside the
 * sales it already names, and what the annualised return leaves out, there having been no position for them to be the return of.
 * A purchase on the same day is enough, exactly as it is for a sale.
 * @param dividends The dividends.
 * @param trades Every trade, of both kinds.
 * @returns The ids of the dividends with no purchase before them.
 */
export const dividendsWithoutPurchase = (dividends: readonly Dividend[], trades: readonly Trade[]): Set<LedgerId> => {
	const firstPurchase = new Map<string, string>();

	for(const trade of trades) {
		if(trade.kind !== 'purchase') {
			continue;
		}

		const key = positionKey(trade.securityId, trade.accountId);
		const known = firstPurchase.get(key);

		if(known === undefined || trade.date < known) {
			firstPurchase.set(key, trade.date);
		}
	}

	return new Set(dividends.filter((dividend) => {
		const first = firstPurchase.get(positionKey(dividend.securityId, dividend.accountId));

		return first === undefined || first > dividend.date;
	}).map((dividend) => {
		return dividend.id;
	}));
};

/**
 * The dividends each position's annualised return counts: every one of them **but those check 9 names**, which had no purchase
 * on or before them and so no position to be the return of ([§11.8]).
 * @param dividends The dividends.
 * @param trades Every trade, of both kinds.
 * @returns The counted dividends of every position, keyed the way the holdings are, oldest first.
 */
export const countedDividendsByPosition = (dividends: readonly Dividend[], trades: readonly Trade[]): Map<string, Dividend[]> => {
	const unbought = dividendsWithoutPurchase(dividends, trades);
	const byPosition = new Map<string, Dividend[]>();

	for(const dividend of sortDividends(dividends)) {
		if(unbought.has(dividend.id)) {
			continue;
		}

		const key = positionKey(dividend.securityId, dividend.accountId);

		byPosition.set(key, [ ...byPosition.get(key) ?? [], dividend ]);
	}

	return byPosition;
};

/** What one position was paid, gross and the tax withheld from it, whose net is what the holding's panel states. */
export interface PositionDividends {
	amount: Cents;
	taxes: Cents;
	count: number;
}

/**
 * Totals the dividends of every position, keyed the way the holdings are.
 * @param dividends The dividends.
 * @returns One entry per (security, account) that was paid anything.
 */
export const totalDividendsByPosition = (dividends: readonly Dividend[]): Map<string, PositionDividends> => {
	const totals = new Map<string, PositionDividends>();

	for(const dividend of dividends) {
		const key = positionKey(dividend.securityId, dividend.accountId);
		const known = totals.get(key) ?? { amount: 0, taxes: 0, count: 0 };

		totals.set(key, { amount: known.amount + dividend.amount, taxes: known.taxes + dividend.taxes, count: known.count + 1 });
	}

	return totals;
};
