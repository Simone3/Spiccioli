import { makeDividend, makeTrade } from '../testUtils';
import {
	countedDividendsByPosition,
	dividendNet,
	dividendsWithoutPurchase,
	filterDividends,
	sortDividends,
	sortDividendsNewestFirst,
	sumDividendAmounts,
	totalDividendsByPosition
} from 'src/logic/investments/Dividends';
import { positionKey } from 'src/logic/investments/Holdings';
import { NO_TRADE_FILTERS } from 'src/logic/investments/Trades';

/**
 * Everything pure about the dividend table: the order, the filters, the net, the footer's sums, and which dividends had no
 * purchase behind them — the one question checks 9 and the annualised return both ask of a dividend.
 */

describe('the order of the dividends', () => {
	test('is date, then insertion sequence, then id, and the tab shows it reversed', () => {
		const dividends = [
			makeDividend({ id: 'b', date: '2026-03-01', insertionSeq: 2 }),
			makeDividend({ id: 'c', date: '2026-01-01', insertionSeq: 3 }),
			makeDividend({ id: 'a', date: '2026-03-01', insertionSeq: 1 })
		];
		const ids = (ordered: readonly { id: string }[]): string[] => {
			return ordered.map((dividend) => {
				return dividend.id;
			});
		};

		expect(ids(sortDividends(dividends))).toEqual([ 'c', 'a', 'b' ]);
		expect(ids(sortDividendsNewestFirst(dividends))).toEqual([ 'b', 'a', 'c' ]);
	});
});

describe('the filters', () => {
	test('select by security, account and period, both ends inclusive', () => {
		const dividends = [
			makeDividend({ id: 'in', date: '2026-02-01' }),
			makeDividend({ id: 'edge', date: '2026-03-31' }),
			makeDividend({ id: 'other-security', securityId: 'other', date: '2026-02-01' }),
			makeDividend({ id: 'late', date: '2026-04-01' })
		];

		expect(filterDividends(dividends, { ...NO_TRADE_FILTERS, securityId: 'security-1', fromDate: '2026-02-01', toDate: '2026-03-31' }).map((dividend) => {
			return dividend.id;
		})).toEqual([ 'in', 'edge' ]);
	});
});

describe('the figures', () => {
	test('net is the gross less the taxes, and the footer sums any of the three', () => {
		const dividends = [ makeDividend({ amount: 2200, taxes: 800 }), makeDividend({ id: 'two', amount: 1000, taxes: 0 }) ];

		expect(dividendNet(dividends[0])).toBe(1400);
		expect(sumDividendAmounts(dividends, dividendNet)).toBe(2400);
		expect(sumDividendAmounts(dividends, (dividend) => {
			return dividend.taxes;
		})).toBe(800);
	});

	test('a position states what it was paid, gross and the tax beside it', () => {
		const totals = totalDividendsByPosition([ makeDividend(), makeDividend({ id: 'two', amount: 1000, taxes: 150 }) ]);

		expect(totals.get(positionKey('security-1', 'account-2'))).toEqual({ amount: 3200, taxes: 950, count: 2 });
	});
});

describe('a dividend with no purchase behind it', () => {
	const purchase = makeTrade({ id: 'buy', date: '2026-01-05' });

	test('is one dated before the first purchase of its position, a purchase on the same day being enough', () => {
		const orphaned = dividendsWithoutPurchase([
			makeDividend({ id: 'before', date: '2026-01-04' }),
			makeDividend({ id: 'same-day', date: '2026-01-05' }),
			makeDividend({ id: 'elsewhere', accountId: 'another', date: '2026-02-01' })
		], [ purchase, makeTrade({ id: 'sold', kind: 'sale', accountId: 'another', date: '2026-01-01' }) ]);

		expect([ ...orphaned ].sort()).toEqual([ 'before', 'elsewhere' ]);
	});

	test('is left out of what each position counts, the rest arriving oldest first', () => {
		const counted = countedDividendsByPosition([
			makeDividend({ id: 'later', date: '2026-06-01' }),
			makeDividend({ id: 'before', date: '2026-01-04' }),
			makeDividend({ id: 'earlier', date: '2026-03-01' })
		], [ purchase ]);

		expect(counted.get(positionKey('security-1', 'account-2'))?.map((dividend) => {
			return dividend.id;
		})).toEqual([ 'earlier', 'later' ]);
	});
});
