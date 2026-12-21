import { makeAccount, makeDividend, makeInstitution, makePrice, makeSeededDocument, makeSecurity, makeTrade, makeTransaction } from '../testUtils';
import { walkPositions } from 'src/logic/investments/Holdings';
import { MONEY_SCALES, narrowFromWorkingScale } from 'src/logic/money/Money';
import { derivePortfolioReturns, RETURN_KINDS, type PortfolioReturns, type ReturnYear } from 'src/logic/portfolio/Returns';
import type { LedgerDocument } from 'src/types/LedgerTypes';

/**
 * Returns on the whole portfolio ([§11.9]).
 *
 * **What these tests pin down is the boundary between a flow and a gain**, which is the one decision in the section that carries
 * weight: pay, spending, transfers and opening balances must never read as a gain, and interest, dividends, price movement and
 * revaluations must never read as money paid in. The arithmetic around it — Modified Dietz for a year, the money-weighted search
 * for the lifetime — is checked on cases small enough to work out by hand.
 */

// A unit price is four decimal places and a quantity six
const UNITS = 10000;
const QUANTITY_UNITS = 1000000;

const TODAY = '2025-12-31';

const cents = (working: number): number => {
	return narrowFromWorkingScale(working, MONEY_SCALES.amount);
};

const returnsDocument = (overrides: Partial<LedgerDocument> = {}): LedgerDocument => {
	return {
		...makeSeededDocument(),
		institutions: [ makeInstitution({ id: 'fineco', name: 'Fineco', defaultSellFee: 1900 }) ],
		securities: [ makeSecurity({ id: 'swda', ticker: 'SWDA', type: 'stock-etf', taxRate: 2600 }) ],
		accounts: [],
		prices: [],
		transactions: [],
		trades: [],
		dividends: [],
		...overrides
	};
};

const returnsOf = (document: LedgerDocument, today = TODAY): PortfolioReturns => {
	const returns = derivePortfolioReturns({ document, walk: walkPositions(document.trades), today });

	if(!returns) {
		throw new Error('Expected the file to have returns.');
	}

	return returns;
};

const yearOf = (returns: PortfolioReturns, year: number): ReturnYear => {
	const found = returns.years.find((candidate) => {
		return candidate.year === year;
	});

	if(!found) {
		throw new Error(`No year ${year}.`);
	}

	return found;
};

// The accounts a broker is recorded as, both opened the day before the year being measured
const current = makeAccount({ id: 'current', name: 'Conto', institutionId: 'fineco', type: 'current-account', openingBalance: 1000000, openingDate: '2024-12-31' });
const brokerageCash = makeAccount({ id: 'bcash', name: 'Liquidità', institutionId: 'fineco', type: 'brokerage-cash', openingBalance: 0, openingDate: '2024-12-31' });
const dossier = makeAccount({ id: 'dossier', name: 'Dossier', institutionId: 'fineco', type: 'brokerage', openingBalance: 0, openingDate: '2024-12-31' });

// Forty units at € 100,00, which is € 4.000,00 and the line the bank prints for it, plus € 5,00 of commission
const purchase = makeTrade({ id: 'buy', kind: 'purchase', securityId: 'swda', accountId: 'dossier', date: '2025-01-03', quantity: 40 * QUANTITY_UNITS, unitPrice: 100 * UNITS, fees: 500, taxes: 0 });

describe('the kinds of money', () => {
	test('are fixed by account type, and only the kinds the file holds are listed, in the fixed order', () => {
		const returns = returnsOf(returnsDocument({
			accounts: [
				makeAccount({ id: 'fund', name: 'Fondo', institutionId: 'fineco', type: 'pension-fund', exitTaxRate: 1500, openingBalance: 0, openingDate: '2024-12-31' }),
				current,
				brokerageCash
			]
		}));

		expect(returns.kinds).toStrictEqual([ 'idle-cash', 'securities', 'pension' ]);
	});
});

describe('a year', () => {
	test('divides the interest a deposit earned by the money that was there to earn it', () => {
		const returns = returnsOf(returnsDocument({
			accounts: [ makeAccount({ id: 'deposit', name: 'Deposito', institutionId: 'fineco', type: 'deposit-account', openingBalance: 1000000, openingDate: '2024-12-31' }) ],
			transactions: [ makeTransaction({ id: 'interest', accountId: 'deposit', categoryId: 'interest', date: '2025-12-31', amount: 20000 }) ]
		}));

		const deposits = yearOf(returns, 2025).kinds.deposits;

		expect(cents(deposits.startValue)).toBe(1000000);
		expect(cents(deposits.gain)).toBe(20000);
		expect(cents(deposits.averageCapital)).toBe(1000000);
		expect(deposits.rate).toBe(200);
		expect(cents(deposits.sources.interest)).toBe(20000);
	});

	test('reads pay, spending and a cashback as money arriving and leaving, never as a gain', () => {
		const returns = returnsOf(returnsDocument({
			accounts: [ current ],
			transactions: [
				makeTransaction({ id: 'pay', accountId: 'current', categoryId: 'salary', date: '2025-01-27', amount: 300000 }),
				makeTransaction({ id: 'shop', accountId: 'current', categoryId: 'groceries', date: '2025-03-01', amount: -50000 }),
				makeTransaction({ id: 'cashback', accountId: 'current', categoryId: 'bonuses-and-cashback', date: '2025-04-01', amount: 500 })
			]
		}));

		const idle = yearOf(returns, 2025).kinds['idle-cash'];

		expect(cents(idle.flows)).toBe(250500);
		expect(idle.gain).toBe(0);
		expect(idle.rate).toBe(0);
	});

	test('counts an opening balance as money paid in on the opening day, so the first year gains nothing from it', () => {
		const returns = returnsOf(returnsDocument({ accounts: [ current ] }));
		const first = yearOf(returns, 2024);

		expect(first.partial).toBe(true);
		expect(cents(first.kinds['idle-cash'].flows)).toBe(1000000);
		expect(first.kinds['idle-cash'].gain).toBe(0);
	});

	test('cancels a transfer between two kinds in the total, and the contributions add up to the total rate', () => {
		const returns = returnsOf(returnsDocument({
			accounts: [ current, makeAccount({ id: 'deposit', name: 'Deposito', institutionId: 'fineco', type: 'deposit-account', openingBalance: 0, openingDate: '2024-12-31' }) ],
			transactions: [
				makeTransaction({ id: 'out', accountId: 'current', categoryId: 'internal-transfer', date: '2025-07-02', amount: -500000 }),
				makeTransaction({ id: 'in', accountId: 'deposit', categoryId: 'internal-transfer', date: '2025-07-02', amount: 500000 }),
				makeTransaction({ id: 'fee', accountId: 'current', categoryId: 'bank-fees', date: '2025-06-30', amount: -1000 }),
				makeTransaction({ id: 'interest', accountId: 'deposit', categoryId: 'interest', date: '2025-12-31', amount: 5000 })
			]
		}));

		const year = yearOf(returns, 2025);

		expect(cents(year.kinds['idle-cash'].flows)).toBe(-500000);
		expect(cents(year.kinds.deposits.flows)).toBe(500000);
		expect(year.total.flows).toBe(0);
		expect(cents(year.total.gain)).toBe(4000);

		const contributions = RETURN_KINDS.reduce((running, kind) => {
			return running + (year.kinds[kind].contribution ?? 0);
		}, 0);

		expect(Math.abs(contributions - (year.total.rate ?? 0))).toBeLessThanOrEqual(1);
	});

	test('measures a broker with its cash leg: price movement and dividends, less the commission', () => {
		const returns = returnsOf(returnsDocument({
			accounts: [ current, brokerageCash, dossier ],
			prices: [ makePrice({ securityId: 'swda', date: '2025-12-31', value: 110 * UNITS }) ],
			transactions: [
				makeTransaction({ id: 'out', accountId: 'current', categoryId: 'internal-transfer', date: '2025-01-02', amount: -500000 }),
				makeTransaction({ id: 'in', accountId: 'bcash', categoryId: 'internal-transfer', date: '2025-01-02', amount: 500000 }),
				makeTransaction({ id: 'settle', accountId: 'bcash', categoryId: 'securities-purchase', date: '2025-01-03', amount: -400000 }),
				makeTransaction({ id: 'commission', accountId: 'bcash', categoryId: 'bank-fees', date: '2025-01-03', amount: -500 }),
				makeTransaction({ id: 'coupon', accountId: 'bcash', categoryId: 'dividends', date: '2025-06-01', amount: 1480 })
			],
			trades: [ purchase ],
			dividends: [ makeDividend({ id: 'div', securityId: 'swda', accountId: 'dossier', date: '2025-06-01', amount: 2000, taxes: 520 }) ]
		}));

		const securities = yearOf(returns, 2025).kinds.securities;

		expect(cents(securities.flows)).toBe(500000);
		expect(cents(securities.endValue)).toBe(540980);
		expect(cents(securities.gain)).toBe(40980);
		expect(cents(securities.sources.dividends)).toBe(1480);
		expect(cents(securities.sources['bank-fees'])).toBe(-500);
		expect(cents(securities.sources['price-movement'])).toBe(40000);
		expect(yearOf(returns, 2025).kinds['idle-cash'].gain).toBe(0);
	});

	test('moves a purchase settled from a current account to Securities, as a flow out of one and into the other', () => {
		const returns = returnsOf(returnsDocument({
			accounts: [ current, dossier ],
			prices: [ makePrice({ securityId: 'swda', date: '2025-12-31', value: 110 * UNITS }) ],
			transactions: [ makeTransaction({ id: 'settle', accountId: 'current', categoryId: 'securities-purchase', date: '2025-01-03', amount: -400000 }) ],
			trades: [ purchase ]
		}));

		const year = yearOf(returns, 2025);

		expect(cents(year.kinds['idle-cash'].flows)).toBe(-400000);
		expect(year.kinds['idle-cash'].gain).toBe(0);
		expect(cents(year.kinds.securities.flows)).toBe(400000);
		expect(cents(year.kinds.securities.gain)).toBe(40000);
	});

	test('takes a position nobody ever priced out with its cash, rather than reading what it cost as a loss', () => {
		const returns = returnsOf(returnsDocument({
			accounts: [ current, brokerageCash, dossier ],
			transactions: [
				makeTransaction({ id: 'out', accountId: 'current', categoryId: 'internal-transfer', date: '2025-01-02', amount: -500000 }),
				makeTransaction({ id: 'in', accountId: 'bcash', categoryId: 'internal-transfer', date: '2025-01-02', amount: 500000 }),
				makeTransaction({ id: 'settle', accountId: 'bcash', categoryId: 'securities-purchase', date: '2025-01-03', amount: -400000 }),
				makeTransaction({ id: 'commission', accountId: 'bcash', categoryId: 'bank-fees', date: '2025-01-03', amount: -500 }),
				makeTransaction({ id: 'coupon', accountId: 'bcash', categoryId: 'dividends', date: '2025-06-01', amount: 1480 })
			],
			trades: [ purchase ],
			dividends: [ makeDividend({ id: 'div', securityId: 'swda', accountId: 'dossier', date: '2025-06-01', amount: 2000, taxes: 520 }) ]
		}));

		const securities = yearOf(returns, 2025).kinds.securities;

		expect(returns.omittedPositions).toBe(1);
		expect(cents(securities.gain)).toBe(-500);
		expect(securities.sources.dividends).toBe(0);
	});

	test('values a pension fund before its exit tax, its contributions paid in and its revaluation gained', () => {
		const returns = returnsOf(returnsDocument({
			accounts: [ makeAccount({ id: 'fund', name: 'Fondo', institutionId: 'fineco', type: 'pension-fund', exitTaxRate: 1500, openingBalance: 0, openingDate: '2024-12-31' }) ],
			transactions: [
				makeTransaction({ id: 'paid', accountId: 'fund', categoryId: 'pension-fund-contribution', date: '2025-01-31', amount: 100000 }),
				makeTransaction({ id: 'grew', accountId: 'fund', categoryId: 'value-adjustment', date: '2025-12-31', amount: 5000 })
			]
		}));

		const pension = yearOf(returns, 2025).kinds.pension;

		expect(cents(pension.endValue)).toBe(105000);
		expect(cents(pension.flows)).toBe(100000);
		expect(cents(pension.gain)).toBe(5000);
		expect(cents(pension.sources.revaluations)).toBe(5000);
	});

	test('marks a year whose value carried a holding at cost, before its security was first priced', () => {
		const returns = returnsOf(returnsDocument({
			accounts: [ current, dossier ],
			prices: [ makePrice({ securityId: 'swda', date: '2026-02-01', value: 110 * UNITS }) ],
			transactions: [ makeTransaction({ id: 'settle', accountId: 'current', categoryId: 'securities-purchase', date: '2025-01-03', amount: -400000 }) ],
			trades: [ purchase ]
		}), '2026-03-31');

		// The year it was bought ends on its cost — the commission inside it, no fee row standing against it here — and the year it
		// was first priced starts on that cost and takes the whole movement since
		expect(yearOf(returns, 2024).fromCost).toBe(false);
		expect(yearOf(returns, 2025).fromCost).toBe(true);
		expect(cents(yearOf(returns, 2025).kinds.securities.gain)).toBe(500);
		expect(yearOf(returns, 2026).fromCost).toBe(true);
		expect(cents(yearOf(returns, 2026).kinds.securities.gain)).toBe(39500);
		expect(yearOf(returns, 2026).partial).toBe(true);
	});
});

describe('the lifetime', () => {
	test('is the money-weighted rate, from the opening balance to what is there today', () => {
		const returns = returnsOf(returnsDocument({
			accounts: [ makeAccount({ id: 'deposit', name: 'Deposito', institutionId: 'fineco', type: 'deposit-account', openingBalance: 1000000, openingDate: '2023-12-31' }) ],
			transactions: [
				makeTransaction({ id: 'first', accountId: 'deposit', categoryId: 'interest', date: '2024-12-31', amount: 20000 }),
				makeTransaction({ id: 'second', accountId: 'deposit', categoryId: 'interest', date: '2025-12-31', amount: 20400 })
			]
		}));

		expect(cents(returns.lifetime.deposits.value)).toBe(1040400);
		expect(cents(returns.lifetime.deposits.gain)).toBe(40400);
		expect(returns.lifetime.deposits.rate).toBe(200);
		expect(returns.lifetimeTotal.rate).toBe(200);
	});

	test('reads undefined for money that only arrived and was never valued, and the gain is the years summed', () => {
		const returns = returnsOf(returnsDocument({
			accounts: [ makeAccount({ id: 'deposit', name: 'Deposito', institutionId: 'fineco', type: 'deposit-account', openingBalance: 0, openingDate: '2024-12-31' }) ]
		}));

		expect(returns.lifetimeTotal.rate).toBeUndefined();
		expect(returns.lifetimeTotal.gain).toBe(0);
	});
});

describe('a file with nothing to measure', () => {
	test('has no returns at all', () => {
		expect(derivePortfolioReturns({ document: returnsDocument(), walk: walkPositions([]), today: TODAY })).toBeUndefined();
	});
});
