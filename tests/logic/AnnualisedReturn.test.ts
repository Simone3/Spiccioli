import { makeAccount, makeDividend, makeInstitution, makePrice, makeSeededDocument, makeSecurity, makeTrade } from '../testUtils';
import { createSpiccioliTranslator } from 'src/i18n/Translations';
import {
	annualisedReturn,
	buildCashFlows,
	holdingAnnualisedReturn,
	measuredReturn,
	portfolioAnnualisedReturn,
	type CashFlow,
	type MeasuredReturn
} from 'src/logic/investments/AnnualisedReturn';
import { deriveHoldings, walkPositions } from 'src/logic/investments/Holdings';
import { MONEY_SCALES, widenToWorkingScale } from 'src/logic/money/Money';
import type { LedgerDocument, Trade } from 'src/types/LedgerTypes';

/**
 * The money-weighted return, its bisection and every case it refuses to produce a figure for.
 * A rate is a fraction in ten-thousandths here, exactly as every other percentage in the application is stored.
 */

const UNITS = 10000;
const QUANTITY_UNITS = 1000000;

const translator = createSpiccioliTranslator('en');

const euros = (amount: number): number => {
	return widenToWorkingScale(amount * 100, MONEY_SCALES.amount);
};

const flow = (date: string, amount: number): CashFlow => {
	return { date, amount: euros(amount) };
};

const purchase = (overrides: Partial<Trade> = {}): Trade => {
	return makeTrade({ kind: 'purchase', securityId: 'swda', accountId: 'dossier', fees: 0, ...overrides });
};

const documentWith = (trades: readonly Trade[], overrides: Partial<LedgerDocument> = {}): LedgerDocument => {
	return {
		...makeSeededDocument(),
		institutions: [ makeInstitution({ id: 'fineco', defaultSellFee: 0 }) ],
		accounts: [ makeAccount({ id: 'dossier', institutionId: 'fineco', type: 'brokerage', openingBalance: 0 }) ],
		securities: [ makeSecurity({ id: 'swda', ticker: 'SWDA' }) ],
		prices: [],
		trades: [ ...trades ],
		...overrides
	};
};

describe('the rate the flows reconcile to', () => {
	test('is the yearly rate that turns what went in into what is held', () => {
		// € 1.000,00 out and € 1.100,00 back exactly a year later
		expect(annualisedReturn([ flow('2020-01-01', -1000), flow('2020-12-31', 1100) ])).toBe(1000);
	});

	test('counts when each euro went in and not only how much did', () => {
		const late = annualisedReturn([ flow('2020-01-01', -1000), flow('2024-12-30', -1000), flow('2024-12-31', 2400) ]);
		const early = annualisedReturn([ flow('2020-01-01', -2000), flow('2024-12-31', 2400) ]);

		// The same € 400,00 of gain, but the second euro was only invested for a day rather than for five years
		expect(late).toBeGreaterThan(early ?? 0);
	});

	test('is negative where less came back than went in', () => {
		expect(annualisedReturn([ flow('2020-01-01', -1000), flow('2020-12-31', 900) ])).toBe(-1000);
	});

	test('reaches the same figure whatever order the flows are in', () => {
		const flows = [ flow('2020-01-01', -1000), flow('2022-06-15', -500), flow('2024-12-31', 1900) ];

		expect(annualisedReturn(flows)).toBe(annualisedReturn([ ...flows ].reverse()));
	});
});

describe('when it is undefined', () => {
	test('with fewer than two flows', () => {
		expect(annualisedReturn([ flow('2020-01-01', -1000) ])).toBeUndefined();
		expect(annualisedReturn([])).toBeUndefined();
	});

	test('with every flow of one sign', () => {
		expect(annualisedReturn([ flow('2020-01-01', -1000), flow('2021-01-01', -500) ])).toBeUndefined();
	});

	test('with every flow on one day', () => {
		expect(annualisedReturn([ flow('2020-01-01', -1000), flow('2020-01-01', 1200) ])).toBeUndefined();
	});

	test('with no sign change across the bracket', () => {
		// Better than a thousand percent a year, which is not worth printing
		expect(annualisedReturn([ flow('2020-01-01', -1), flow('2020-12-31', 100000) ])).toBeUndefined();
	});
});

describe('the flows a position produces', () => {
	test('take the fees out on both sides and add a sale’s tax back', () => {
		const trades = [
			purchase({ id: 'one', date: '2020-01-10', quantity: 10 * QUANTITY_UNITS, unitPrice: 50 * UNITS, fees: 1900 }),
			makeTrade({
				id: 'two',
				kind: 'sale',
				securityId: 'swda',
				accountId: 'dossier',
				date: '2021-01-10',
				quantity: 4 * QUANTITY_UNITS,
				unitPrice: 90 * UNITS,
				fees: 1900,
				taxes: 3200
			})
		];

		expect(buildCashFlows(trades)).toEqual([
			{ date: '2020-01-10', amount: euros(-519) },
			{ date: '2021-01-10', amount: euros(341) }
		]);
	});

	test('take the tax charged on a purchase out with it, being money that never went to work', () => {
		const trades = [ purchase({ date: '2020-01-10', quantity: 10 * QUANTITY_UNITS, unitPrice: 50 * UNITS, fees: 1900, taxes: 100 }) ];

		expect(buildCashFlows(trades)).toEqual([ { date: '2020-01-10', amount: euros(-520) } ]);
	});
});

describe('the dividends a position was paid', () => {
	const dividend = (date: string, amount: number) => {
		return makeDividend({ id: date, securityId: 'swda', accountId: 'dossier', date, amount: amount * 100, taxes: 0 });
	};

	test('are flows of their gross on the day they were paid', () => {
		const flows = buildCashFlows(
			[ purchase({ date: '2020-01-01', quantity: 10 * QUANTITY_UNITS, unitPrice: 100 * UNITS }) ],
			[ makeDividend({ date: '2020-06-30', amount: 3000, taxes: 800 }) ]
		);

		expect(flows).toEqual([
			{ date: '2020-01-01', amount: euros(-1000) },
			{ date: '2020-06-30', amount: euros(30) }
		]);
	});

	test('make the rate a total return where the price alone earned nothing', () => {
		const document = documentWith([
			purchase({ date: '2020-01-01', quantity: 10 * QUANTITY_UNITS, unitPrice: 100 * UNITS })
		], {
			prices: [ makePrice({ securityId: 'swda', date: '2020-12-31', value: 100 * UNITS }) ],
			dividends: [ dividend('2020-12-31', 100) ]
		});
		const walk = walkPositions(document.trades);
		const [ holding ] = deriveHoldings({ document, walk, translator });

		expect(holdingAnnualisedReturn(holding, walk, '2020-12-31').rate).toBe(0);
		expect(holdingAnnualisedReturn(holding, walk, '2020-12-31', document.dividends).rate).toBe(1000);
		expect(portfolioAnnualisedReturn(document, walk, '2020-12-31')).toEqual({ rate: 1000, annualised: true, omitted: 0 });
	});

	test('leave out a dividend paid before anything was bought, which check 9 names', () => {
		const document = documentWith([
			purchase({ date: '2020-01-01', quantity: 10 * QUANTITY_UNITS, unitPrice: 100 * UNITS })
		], {
			prices: [ makePrice({ securityId: 'swda', date: '2020-12-31', value: 100 * UNITS }) ],
			dividends: [ dividend('2019-12-31', 100) ]
		});

		expect(portfolioAnnualisedReturn(document, walkPositions(document.trades), '2020-12-31')).toEqual({ rate: 0, annualised: true, omitted: 0 });
	});
});

describe('the portfolio-wide figure', () => {
	test('covers every trade in the file, positions since sold in full included', () => {
		const document = documentWith([
			purchase({ id: 'one', date: '2020-01-01', quantity: 10 * QUANTITY_UNITS, unitPrice: 100 * UNITS }),
			makeTrade({
				id: 'two',
				kind: 'sale',
				securityId: 'swda',
				accountId: 'dossier',
				date: '2020-12-31',
				quantity: 10 * QUANTITY_UNITS,
				unitPrice: 110 * UNITS,
				fees: 0,
				taxes: 0
			})
		], { prices: [ makePrice({ securityId: 'swda', date: '2021-01-01', value: 110 * UNITS }) ] });

		expect(portfolioAnnualisedReturn(document, walkPositions(document.trades), '2026-08-08')).toEqual({ rate: 1000, annualised: true, omitted: 0 });
	});

	test('leaves out a position whose security has no price at all, and says so', () => {
		const document = documentWith([
			purchase({ id: 'one', securityId: 'swda', date: '2020-01-01', quantity: 10 * QUANTITY_UNITS, unitPrice: 100 * UNITS }),
			purchase({ id: 'two', securityId: 'vwce', date: '2020-01-01', quantity: 10 * QUANTITY_UNITS, unitPrice: 100 * UNITS })
		], {
			securities: [ makeSecurity({ id: 'swda', ticker: 'SWDA' }), makeSecurity({ id: 'vwce', isin: 'IE00BK5BQT80', ticker: 'VWCE' }) ],
			prices: [ makePrice({ securityId: 'swda', date: '2020-12-31', value: 110 * UNITS }) ]
		});

		expect(portfolioAnnualisedReturn(document, walkPositions(document.trades), '2020-12-31')).toEqual({ rate: 1000, annualised: true, omitted: 1 });
	});

	test('leaves out an oversold position whole rather than dropping its terminal flow', () => {
		const document = documentWith([
			purchase({ id: 'one', date: '2020-01-01', quantity: 5 * QUANTITY_UNITS, unitPrice: 100 * UNITS }),
			makeTrade({
				id: 'two',
				kind: 'sale',
				securityId: 'swda',
				accountId: 'dossier',
				date: '2020-12-31',
				quantity: 9 * QUANTITY_UNITS,
				unitPrice: 110 * UNITS,
				fees: 0,
				taxes: 0
			})
		], { prices: [ makePrice({ securityId: 'swda', date: '2020-12-31', value: 110 * UNITS }) ] });

		expect(portfolioAnnualisedReturn(document, walkPositions(document.trades), '2020-12-31')).toEqual({ rate: undefined, annualised: true, omitted: 1 });
	});
});

describe('the rate of one holding', () => {
	const returnOf = (document: LedgerDocument, today: string): MeasuredReturn => {
		const walk = walkPositions(document.trades);
		const [ holding ] = deriveHoldings({ document, walk, translator });

		return holdingAnnualisedReturn(holding, walk, today);
	};

	test('is the rate the position reconciles to against what it is worth today', () => {
		const document = documentWith([
			purchase({ date: '2020-01-01', quantity: 10 * QUANTITY_UNITS, unitPrice: 100 * UNITS })
		], { prices: [ makePrice({ securityId: 'swda', date: '2020-12-31', value: 110 * UNITS }) ] });

		expect(returnOf(document, '2020-12-31')).toEqual({ rate: 1000, annualised: true });
	});

	test('is undefined where the security has no price at all, rather than the rate its cost would reconcile to', () => {
		const document = documentWith([
			purchase({ date: '2020-01-01', quantity: 10 * QUANTITY_UNITS, unitPrice: 100 * UNITS })
		]);

		// The holding is carried at its cost everywhere else, and a terminal flow at cost would solve to a rate of about
		// nothing — a position that earned exactly nothing, which is a performance claim nobody measured. Check 3 says why.
		expect(returnOf(document, '2020-12-31').rate).toBeUndefined();
	});

	test('is undefined on an unpriced holding even though its cost would reconcile perfectly well', () => {
		const document = documentWith([
			purchase({ date: '2020-01-01', quantity: 10 * QUANTITY_UNITS, unitPrice: 100 * UNITS })
		]);

		const walk = walkPositions(document.trades);
		const [ holding ] = deriveHoldings({ document, walk, translator });

		// What is being refused is a solvable figure and not an unsolvable one, which is the whole of why this is a rule
		expect(holding.marketValue).toBe(holding.invested);
		expect(measuredReturn(buildCashFlows(walk.positions.get('swda|dossier')?.trades ?? []), holding.marketValue, '2020-12-31').rate).toBe(0);
		expect(holdingAnnualisedReturn(holding, walk, '2020-12-31').rate).toBeUndefined();
	});
});

describe('under a year of history', () => {
	test('states what the money earned and not a yearly rate', () => {
		// 2% in ten days, which raised to a year would read 106%, and 3% lost in five, which would read − 89%
		expect(measuredReturn([ flow('2026-12-17', -1000) ], euros(1020), '2026-12-27')).toEqual({ rate: 200, annualised: false });
		expect(measuredReturn([ flow('2026-12-22', -1000) ], euros(970), '2026-12-27')).toEqual({ rate: -300, annualised: false });
	});

	test('becomes a yearly rate on the day a year has passed since the first flow', () => {
		const flows = [ flow('2025-03-01', -1000) ];

		expect(measuredReturn(flows, euros(1100), '2026-02-28')).toEqual({ rate: 1000, annualised: false });
		expect(measuredReturn(flows, euros(1100), '2026-03-01')).toEqual({ rate: 1000, annualised: true });
	});

	test('counts each euro for the part of the time it was there', () => {
		// € 1.000,00 for a hundred days and € 1.000,00 for the last fifty of them: € 1.500,00 on average, which earned € 30,00
		expect(measuredReturn([ flow('2026-01-01', -1000), flow('2026-02-20', -1000) ], euros(2030), '2026-04-11').rate).toBe(200);
	});

	test('counts a dividend and what was sold as money that came back', () => {
		// The € 500,00 sold halfway leaves € 750,00 there on average, and € 15,00 more came back than went in
		expect(measuredReturn([ flow('2026-01-01', -1000), flow('2026-02-20', 500) ], euros(515), '2026-04-11').rate).toBe(200);
	});

	test('has nothing to state for money that arrived today, or was hardly there', () => {
		expect(measuredReturn([ flow('2026-04-11', -1000) ], euros(1010), '2026-04-11').rate).toBeUndefined();
		expect(measuredReturn([ flow('2026-01-01', -10), flow('2026-04-10', -1000) ], euros(1030), '2026-04-11').rate).toBeUndefined();
	});

	test('is decided for each figure on its own, a new holding not being annualised in a portfolio that is', () => {
		const document = documentWith([
			purchase({ id: 'old', securityId: 'swda', date: '2020-01-01', quantity: 10 * QUANTITY_UNITS, unitPrice: 100 * UNITS }),
			purchase({ id: 'new', securityId: 'vwce', date: '2020-12-01', quantity: 10 * QUANTITY_UNITS, unitPrice: 100 * UNITS })
		], {
			securities: [ makeSecurity({ id: 'swda', ticker: 'SWDA' }), makeSecurity({ id: 'vwce', isin: 'IE00BK5BQT80', ticker: 'VWCE' }) ],
			prices: [
				makePrice({ securityId: 'swda', date: '2020-12-31', value: 110 * UNITS }),
				makePrice({ securityId: 'vwce', date: '2020-12-31', value: 102 * UNITS })
			]
		});
		const walk = walkPositions(document.trades);
		const returns = deriveHoldings({ document, walk, translator }).map((holding) => {
			return holdingAnnualisedReturn(holding, walk, '2020-12-31');
		});

		expect(returns).toEqual([ { rate: 1000, annualised: true }, { rate: 200, annualised: false } ]);
		expect(portfolioAnnualisedReturn(document, walk, '2020-12-31').annualised).toBe(true);
	});
});
