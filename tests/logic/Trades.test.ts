import { makeTrade } from '../testUtils';
import { walkPositions } from 'src/logic/investments/Holdings';
import {
	countTradedSecurities,
	filterTrades,
	isAnyTradeFilterSet,
	NO_TRADE_FILTERS,
	sortTrades,
	sortTradesNewestFirst,
	sumRealisedGains,
	sumTradeAmounts,
	tradeSettlement,
	tradeTotal,
	tradesOfKind
} from 'src/logic/investments/Trades';
import { MONEY_SCALES, narrowFromWorkingScale } from 'src/logic/money/Money';
import type { Trade } from 'src/types/LedgerTypes';

const UNITS = 10000;
const QUANTITY_UNITS = 1000000;

const cents = (working: number): number => {
	return narrowFromWorkingScale(working, MONEY_SCALES.amount);
};

const purchase = (overrides: Partial<Trade> = {}): Trade => {
	return makeTrade({ kind: 'purchase', securityId: 'swda', accountId: 'dossier', fees: 0, ...overrides });
};

const sale = (overrides: Partial<Trade> = {}): Trade => {
	return makeTrade({ kind: 'sale', securityId: 'swda', accountId: 'dossier', fees: 0, taxes: 0, ...overrides });
};

describe('the trade total', () => {
	test('adds the fees on a purchase and takes the tax and the fees off a sale', () => {
		expect(tradeTotal(purchase({ quantity: 10 * QUANTITY_UNITS, unitPrice: 50 * UNITS, fees: 1900 }))).toBe(51900);
		expect(tradeTotal(sale({ quantity: 10 * QUANTITY_UNITS, unitPrice: 50 * UNITS, fees: 1900, taxes: 3200 }))).toBe(44900);
	});

	test('adds the tax charged on a purchase, which is part of what it cost', () => {
		// One share at € 151,30 with € 0,15 of transaction tax and € 1,00 of commission
		expect(tradeTotal(purchase({ quantity: QUANTITY_UNITS, unitPrice: 1513000, fees: 100, taxes: 15 }))).toBe(15245);
	});

	test('is rounded to the cent, a quantity times a price landing well below it', () => {
		// 1,5 units at € 3,3333 is € 4,99995
		expect(tradeTotal(purchase({ quantity: 1500000, unitPrice: 33333, fees: 0 }))).toBe(500);
	});
});

describe('the trade settlement figure', () => {
	test('leaves the fees out of both kinds and keeps the tax withheld on a sale', () => {
		expect(tradeSettlement(purchase({ quantity: 10 * QUANTITY_UNITS, unitPrice: 50 * UNITS, fees: 1900 }))).toBe(50000);
		expect(tradeSettlement(sale({ quantity: 10 * QUANTITY_UNITS, unitPrice: 50 * UNITS, fees: 1900, taxes: 3200 }))).toBe(46800);
	});

	test('keeps the tax charged on a purchase, which the institution debits with it', () => {
		expect(tradeSettlement(purchase({ quantity: QUANTITY_UNITS, unitPrice: 1513000, fees: 100, taxes: 15 }))).toBe(15145);
	});

	test('is the total on a trade that cost nothing to place', () => {
		const free = purchase({ quantity: 10 * QUANTITY_UNITS, unitPrice: 50 * UNITS, fees: 0 });

		expect(tradeSettlement(free)).toBe(tradeTotal(free));
	});
});

describe('the trades ordering', () => {
	test('is by date, then insertion sequence, then id', () => {
		const trades = [
			purchase({ id: 'c', date: '2021-01-01', insertionSeq: 3 }),
			purchase({ id: 'a', date: '2020-01-01', insertionSeq: 2 }),
			purchase({ id: 'b', date: '2020-01-01', insertionSeq: 1 })
		];

		expect(sortTrades(trades).map((trade) => {
			return trade.id;
		})).toEqual([ 'b', 'a', 'c' ]);
	});

	test('does not put a purchase before a sale it shares its date with, unlike the walk', () => {
		const bought = purchase({ id: 'bought', date: '2020-01-01', insertionSeq: 2 });
		const sold = sale({ id: 'sold', date: '2020-01-01', insertionSeq: 1 });

		expect(sortTrades([ bought, sold ])[0].id).toBe('sold');
	});

	test('is the same three keys reversed where the two tabs show them, so the most recent row is the first row', () => {
		const trades = [
			purchase({ id: 'c', date: '2021-01-01', insertionSeq: 3 }),
			purchase({ id: 'a', date: '2020-01-01', insertionSeq: 2 }),
			purchase({ id: 'b', date: '2020-01-01', insertionSeq: 1 })
		];

		expect(sortTradesNewestFirst(trades).map((trade) => {
			return trade.id;
		})).toEqual([ 'c', 'a', 'b' ]);
	});

	test('leaves the trades it was given alone', () => {
		const trades = [ purchase({ id: 'a', insertionSeq: 1 }), purchase({ id: 'b', insertionSeq: 2 }) ];

		sortTradesNewestFirst(trades);

		expect(trades.map((trade) => {
			return trade.id;
		})).toEqual([ 'a', 'b' ]);
	});
});

describe('the filters', () => {
	const trades = [
		purchase({ id: 'a', securityId: 'swda', accountId: 'one', date: '2020-06-01' }),
		purchase({ id: 'b', securityId: 'vwce', accountId: 'one', date: '2022-06-01' }),
		purchase({ id: 'c', securityId: 'swda', accountId: 'two', date: '2024-06-01' })
	];

	const kept = (filters: Parameters<typeof filterTrades>[1]): string[] => {
		return filterTrades(trades, filters).map((trade) => {
			return trade.id;
		});
	};

	test('are no filters at all until one is set', () => {
		expect(isAnyTradeFilterSet(NO_TRADE_FILTERS)).toBe(false);
		expect(kept(NO_TRADE_FILTERS)).toEqual([ 'a', 'b', 'c' ]);
	});

	test('narrow by security and by account', () => {
		expect(kept({ ...NO_TRADE_FILTERS, securityId: 'swda' })).toEqual([ 'a', 'c' ]);
		expect(kept({ ...NO_TRADE_FILTERS, accountId: 'one' })).toEqual([ 'a', 'b' ]);
	});

	test('take a period that is inclusive at both ends', () => {
		expect(kept({ ...NO_TRADE_FILTERS, fromDate: '2022-06-01', toDate: '2024-06-01' })).toEqual([ 'b', 'c' ]);
	});

	test('combine, so a set filter narrows what the others left', () => {
		expect(kept({ ...NO_TRADE_FILTERS, securityId: 'swda', accountId: 'one' })).toEqual([ 'a' ]);
	});
});

describe('what a footer states', () => {
	test('separates the two tabs by kind', () => {
		const trades = [ purchase({ id: 'a' }), sale({ id: 'b' }), purchase({ id: 'c' }) ];

		expect(tradesOfKind(trades, 'purchase')).toHaveLength(2);
		expect(tradesOfKind(trades, 'sale')).toHaveLength(1);
	});

	test('sums an entered column over the filtered rows', () => {
		const trades = [ purchase({ id: 'a', fees: 1900 }), purchase({ id: 'b', fees: 1200 }) ];

		expect(sumTradeAmounts(trades, (trade) => {
			return trade.fees;
		})).toBe(3100);
	});

	test('counts the securities the rows are spread over', () => {
		const trades = [
			purchase({ id: 'a', securityId: 'swda', date: '2018-01-01' }),
			purchase({ id: 'b', securityId: 'vwce', date: '2026-01-01' }),
			purchase({ id: 'c', securityId: 'swda', date: '2021-01-01' })
		];

		expect(countTradedSecurities(trades)).toBe(2);
	});

	test('sums the realised gains that exist and says how many it left out', () => {
		const good = [
			purchase({ id: 'one', date: '2020-01-10', quantity: 10 * QUANTITY_UNITS, unitPrice: 50 * UNITS }),
			sale({ id: 'two', date: '2021-01-10', quantity: 4 * QUANTITY_UNITS, unitPrice: 90 * UNITS })
		];
		const broken = [
			purchase({ id: 'three', securityId: 'vwce', date: '2020-01-10', quantity: QUANTITY_UNITS, unitPrice: 50 * UNITS }),
			sale({ id: 'four', securityId: 'vwce', date: '2021-01-10', quantity: 9 * QUANTITY_UNITS, unitPrice: 90 * UNITS })
		];
		const walk = walkPositions([ ...good, ...broken ]);
		const totals = sumRealisedGains(tradesOfKind([ ...good, ...broken ], 'sale'), walk.realisedGains);

		// € 360,00 back against four units that cost € 50,00 each
		expect(cents(totals.total)).toBe(16000);
		expect(totals.omitted).toBe(1);
	});
});
