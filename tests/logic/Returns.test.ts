import { makeAccount, makeDividend, makeInstitution, makePrice, makeSeededDocument, makeSecurity, makeTrade, makeTransaction } from '../testUtils';
import { createSpiccioliTranslator } from 'src/i18n/Translations';
import { deriveHoldings, walkPositions } from 'src/logic/investments/Holdings';
import { MONEY_SCALES, narrowFromWorkingScale } from 'src/logic/money/Money';
import { deriveGainsAndCosts } from 'src/logic/portfolio/GainsAndCosts';
import { derivePortfolioBalances } from 'src/logic/portfolio/NetWorth';
import { derivePortfolioReturns, RETURN_KINDS, type PortfolioReturns, type PriceGaps, type ReturnYear } from 'src/logic/portfolio/Returns';
import type { LedgerDocument, Trade } from 'src/types/LedgerTypes';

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

// Check 3's default: a price older than this many days leaves the year end it values marked
const STALENESS_DAYS = 30;

const returnsOf = (document: LedgerDocument, today = TODAY): PortfolioReturns => {
	const returns = derivePortfolioReturns({ document, walk: walkPositions(document.trades), today, priceStalenessDays: STALENESS_DAYS });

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

// What a year was valued without a recent price for, one line per security and end, in the order the note states them
const gapsOf = (year: ReturnYear): string[] => {
	const linesOf = (end: string, gaps: PriceGaps | undefined): string[] => {
		return gaps === undefined ?
			[] :
			[
				...gaps.atCost.map((security) => {
					return `${end} ${gaps.day}: ${security.ticker} at cost`;
				}),
				...gaps.stale.map(({ security, pricedOn }) => {
					return `${end} ${gaps.day}: ${security.ticker} from ${pricedOn}`;
				})
			];
	};

	return [ ...linesOf('start', year.startGaps), ...linesOf('end', year.endGaps) ];
};

// The accounts a broker is recorded as, both opened the day before the year being measured
const current = makeAccount({ id: 'current', name: 'Conto', institutionId: 'fineco', type: 'current-account', openingBalance: 1000000, openingDate: '2024-12-31' });
const brokerageCash = makeAccount({ id: 'bcash', name: 'Liquidità', institutionId: 'fineco', type: 'brokerage-cash', openingBalance: 0, openingDate: '2024-12-31' });
const dossier = makeAccount({ id: 'dossier', name: 'Dossier', institutionId: 'fineco', type: 'brokerage', openingBalance: 0, openingDate: '2024-12-31' });

// Forty units at € 100,00, which is € 4.000,00 and the line the institution prints for it, plus € 5,00 of commission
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

	test('measures a broker with its cash leg, after the sell fee and the tax selling would carry', () => {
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

		// € 4.400,00 of shares less a € 19,00 fee and 26% of the € 376,00 gain over their € 4.005,00 cost, and € 1.009,80 of cash
		expect(cents(securities.flows)).toBe(500000);
		expect(cents(securities.endValue)).toBe(529304);
		expect(cents(securities.gain)).toBe(29304);
		expect(cents(securities.sources.dividends)).toBe(1480);
		expect(cents(securities.sources['bank-fees'])).toBe(-2400);
		expect(cents(securities.sources['tax-on-gains'])).toBe(-9776);
		expect(cents(securities.sources['price-movement'])).toBe(40000);
		expect(yearOf(returns, 2025).kinds['idle-cash'].gain).toBe(0);
	});

	test('states the tax charged on a purchase with the bank fees, and not as a fall in the price', () => {
		const returns = returnsOf(returnsDocument({
			accounts: [ current, dossier ],
			prices: [ makePrice({ securityId: 'swda', date: '2025-12-31', value: 110 * UNITS }) ],
			transactions: [ makeTransaction({ id: 'settle', accountId: 'current', categoryId: 'securities-purchase', date: '2025-01-03', amount: -400400 }) ],
			trades: [ { ...purchase, taxes: 400 } ]
		}));

		const { sources } = yearOf(returns, 2025).kinds.securities;

		// The € 4,00 of tax and the € 19,00 sell fee the holding carries
		expect(cents(sources['bank-fees'])).toBe(-2300);
		expect(cents(sources['price-movement'])).toBe(40000);
	});

	test('takes a purchase nobody ever priced out with the tax its transaction carried', () => {
		const returns = returnsOf(returnsDocument({
			accounts: [ current, dossier ],
			transactions: [ makeTransaction({ id: 'settle', accountId: 'current', categoryId: 'securities-purchase', date: '2025-01-03', amount: -400400 }) ],
			trades: [ { ...purchase, taxes: 400 } ]
		}));

		expect(returns.omittedPositions).toBe(1);
		expect(yearOf(returns, 2025).kinds.securities.gain).toBe(0);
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
		expect(cents(year.kinds.securities.sources['price-movement'])).toBe(40000);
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

	test('takes a pension fund\'s exit tax off what is paid in, so its gain is its revaluation and the toll leaves the portfolio', () => {
		const returns = returnsOf(returnsDocument({
			accounts: [ makeAccount({ id: 'fund', name: 'Fondo', institutionId: 'fineco', type: 'pension-fund', exitTaxRate: 1500, openingBalance: 0, openingDate: '2024-12-31' }) ],
			transactions: [
				makeTransaction({ id: 'paid', accountId: 'fund', categoryId: 'pension-fund-contribution', date: '2025-01-31', amount: 100000 }),
				makeTransaction({ id: 'grew', accountId: 'fund', categoryId: 'value-adjustment', date: '2025-12-31', amount: 5000 })
			]
		}));

		const pension = yearOf(returns, 2025).kinds.pension;

		// € 1.050,00 less 15% of the € 1.000,00 paid in, against € 850,00 arriving
		expect(cents(pension.endValue)).toBe(90000);
		expect(cents(pension.flows)).toBe(85000);
		expect(cents(pension.gain)).toBe(5000);
		expect(cents(pension.sources.revaluations)).toBe(5000);
		expect(cents(pension.sources['tax-on-gains'])).toBe(0);
		expect(cents(pension.sources['price-movement'])).toBe(0);
	});

	test('marks a year whose value carried a holding at cost, before its security was first priced, or at a stale price', () => {
		const returns = returnsOf(returnsDocument({
			accounts: [ current, dossier ],
			prices: [ makePrice({ securityId: 'swda', date: '2026-02-01', value: 110 * UNITS }) ],
			transactions: [ makeTransaction({ id: 'settle', accountId: 'current', categoryId: 'securities-purchase', date: '2025-01-03', amount: -400000 }) ],
			trades: [ purchase ]
		}), '2026-03-31');

		// The year it was bought ends on its cost — the commission inside it, no fee row standing against it here, and no fee or tax
		// estimated on a holding nobody priced — and the year it was first priced starts on that cost and takes the whole movement
		// since, less the fee and the tax the price now carries
		expect(gapsOf(yearOf(returns, 2024))).toEqual([]);
		expect(gapsOf(yearOf(returns, 2025))).toEqual([ 'end 2025-12-31: SWDA at cost' ]);
		expect(cents(yearOf(returns, 2025).kinds.securities.gain)).toBe(500);
		expect(gapsOf(yearOf(returns, 2026))).toEqual([ 'start 2025-12-31: SWDA at cost', 'end 2026-03-31: SWDA from 2026-02-01' ]);
		expect(cents(yearOf(returns, 2026).kinds.securities.gain)).toBe(27824);
		expect(yearOf(returns, 2026).partial).toBe(true);
	});

	test('marks a year whose end value stands on a price older than check 3 allows, and not one whose price is recent', () => {
		const document = returnsDocument({
			accounts: [ current, dossier ],
			prices: [
				makePrice({ securityId: 'swda', date: '2025-01-03', value: 100 * UNITS }),
				makePrice({ securityId: 'swda', date: '2026-12-20', value: 130 * UNITS })
			],
			transactions: [ makeTransaction({ id: 'settle', accountId: 'current', categoryId: 'securities-purchase', date: '2025-01-03', amount: -400000 }) ],
			trades: [ purchase ]
		});

		const returns = returnsOf(document, '2026-12-31');

		// 2025 ends on a price from January; 2026 starts there and ends eleven days after a fresh one
		expect(gapsOf(yearOf(returns, 2025))).toEqual([ 'end 2025-12-31: SWDA from 2025-01-03' ]);
		expect(gapsOf(yearOf(returns, 2026))).toEqual([ 'start 2025-12-31: SWDA from 2025-01-03' ]);
		expect(gapsOf(yearOf(returnsOf(document, '2027-01-10'), 2027))).toEqual([]);
	});

	test('names every security behind the mark by ticker, once however many accounts hold it, and none that was sold by then', () => {
		const buy = (id: string, securityId: string, accountId = 'dossier'): Trade => {
			return makeTrade({ ...purchase, id, securityId, accountId });
		};

		const returns = returnsOf(returnsDocument({
			accounts: [ current, dossier, makeAccount({ ...dossier, id: 'second', name: 'Secondo dossier' }) ],
			securities: [ 'VWCE', 'SWDA', 'EIMI', 'SOLD' ].map((ticker) => {
				return makeSecurity({ id: ticker.toLowerCase(), ticker, type: 'stock-etf', taxRate: 2600 });
			}),
			prices: [
				...[ 'vwce', 'swda', 'sold' ].map((securityId) => {
					return makePrice({ securityId, date: '2026-01-02', value: 100 * UNITS });
				}),
				makePrice({ securityId: 'eimi', date: '2025-03-15', value: 100 * UNITS })
			],
			trades: [
				buy('vwce', 'vwce'),
				buy('swda', 'swda'),
				buy('swda-again', 'swda', 'second'),
				buy('eimi', 'eimi'),
				buy('sold', 'sold'),
				makeTrade({ ...purchase, id: 'sale', kind: 'sale', securityId: 'sold', date: '2025-06-03' })
			]
		}), '2026-01-10');

		expect(gapsOf(yearOf(returns, 2025))).toEqual([
			'end 2025-12-31: SWDA at cost',
			'end 2025-12-31: VWCE at cost',
			'end 2025-12-31: EIMI from 2025-03-15'
		]);
	});
});

describe('the tax on gains', () => {
	test('is accrued as prices rise, so the year of a sale is not charged the tax of the years before it', () => {
		const document = returnsDocument({
			institutions: [ makeInstitution({ id: 'fineco', name: 'Fineco', defaultSellFee: 0 }) ],
			accounts: [ current, brokerageCash, dossier ],
			prices: [
				makePrice({ securityId: 'swda', date: '2025-01-03', value: 100 * UNITS }),
				makePrice({ securityId: 'swda', date: '2025-12-31', value: 150 * UNITS }),
				makePrice({ securityId: 'swda', date: '2026-06-30', value: 150 * UNITS })
			],
			transactions: [
				makeTransaction({ id: 'out', accountId: 'current', categoryId: 'internal-transfer', date: '2025-01-02', amount: -400000 }),
				makeTransaction({ id: 'in', accountId: 'bcash', categoryId: 'internal-transfer', date: '2025-01-02', amount: 400000 }),
				makeTransaction({ id: 'settle', accountId: 'bcash', categoryId: 'securities-purchase', date: '2025-01-03', amount: -400000 }),
				makeTransaction({ id: 'proceeds', accountId: 'bcash', categoryId: 'securities-sale', date: '2026-06-30', amount: 548000 })
			],
			trades: [
				makeTrade({ ...purchase, fees: 0 }),
				makeTrade({ id: 'sell', kind: 'sale', securityId: 'swda', accountId: 'dossier', date: '2026-06-30', quantity: 40 * QUANTITY_UNITS, unitPrice: 150 * UNITS, fees: 0, taxes: 52000 })
			]
		});

		const returns = returnsOf(document, '2026-12-31');

		// The € 2.000,00 rise is charged its € 520,00 of tax in the year it happened, and the sale that withholds it moves nothing
		expect(cents(yearOf(returns, 2025).kinds.securities.sources['tax-on-gains'])).toBe(-52000);
		expect(cents(yearOf(returns, 2025).kinds.securities.gain)).toBe(148000);
		expect(cents(yearOf(returns, 2026).kinds.securities.sources['tax-on-gains'])).toBe(0);
		expect(yearOf(returns, 2026).kinds.securities.gain).toBe(0);
	});
});

describe('a kind that held nothing when the year began', () => {
	const deposit = makeAccount({ id: 'deposit', name: 'Deposito', institutionId: 'fineco', type: 'deposit-account', openingBalance: 0, openingDate: '2024-12-31' });

	const arriving = (date: string, interest: number, openingBalance = 0): PortfolioReturns => {
		return returnsOf(returnsDocument({
			accounts: [ current, { ...deposit, openingBalance } ],
			transactions: [
				makeTransaction({ id: 'out', accountId: 'current', categoryId: 'internal-transfer', date, amount: -1000000 }),
				makeTransaction({ id: 'in', accountId: 'deposit', categoryId: 'internal-transfer', date, amount: 1000000 }),
				makeTransaction({ id: 'interest', accountId: 'deposit', categoryId: 'interest', date: '2025-12-31', amount: interest })
			]
		}));
	};

	test('is rated from the day its first money arrived, as the kinds table rates it', () => {
		const returns = arriving('2025-10-01', 50000);
		const { deposits } = yearOf(returns, 2025).kinds;

		// € 500,00 on € 10.000,00 is 5%, and not the 20% it would be of what was there over the whole year
		expect(deposits.rate).toBe(500);
		expect(deposits.rateSince).toBe('2025-10-01');
		expect(returns.windows.all.kinds.deposits.rate).toBe(500);
	});

	test('keeps its capital, its share and its contribution over the whole year, so the kinds still add up', () => {
		const { kinds, total } = yearOf(arriving('2025-10-01', 50000), 2025);

		// € 10.000,00 for the last 91 of 365 days
		expect(cents(kinds.deposits.averageCapital)).toBe(249315);
		expect(cents(kinds.deposits.averageCapital) + cents(kinds['idle-cash'].averageCapital)).toBe(cents(total.averageCapital));
		expect((kinds.deposits.contribution ?? 0) + (kinds['idle-cash'].contribution ?? 0)).toBe(total.rate);
		expect(total.rateSince).toBeUndefined();
	});

	test('is rated even where its money arrived in the last weeks, which is all the time there is to measure', () => {
		expect(yearOf(arriving('2025-12-20', 1000), 2025).kinds.deposits.rate).toBe(10);
	});

	test('is not what a kind that held anything at all is, there being no day its money arrived on', () => {
		const { deposits } = yearOf(arriving('2025-10-01', 50000, 100000), 2025).kinds;

		expect(deposits.rateSince).toBeUndefined();
		expect(deposits.rate).toBe(1431);
	});
});

describe('a rate withheld', () => {
	test('where the money left before the last of its gain was booked, though the gain and the contribution are stated', () => {
		const returns = returnsOf(returnsDocument({
			accounts: [ current, makeAccount({ id: 'deposit', name: 'Deposito', institutionId: 'fineco', type: 'deposit-account', openingBalance: 1000000, openingDate: '2024-12-31' }) ],
			transactions: [
				makeTransaction({ id: 'out', accountId: 'deposit', categoryId: 'internal-transfer', date: '2025-01-05', amount: -1000000 }),
				makeTransaction({ id: 'in', accountId: 'current', categoryId: 'internal-transfer', date: '2025-01-05', amount: 1000000 }),
				makeTransaction({ id: 'late', accountId: 'deposit', categoryId: 'interest', date: '2025-01-31', amount: 1500 })
			]
		}));

		const deposits = yearOf(returns, 2025).kinds.deposits;

		expect(cents(deposits.gain)).toBe(1500);
		expect(deposits.rate).toBeUndefined();
		expect(deposits.contribution).toBeDefined();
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

		expect(cents(returns.windows.all.kinds.deposits.value)).toBe(1040400);
		expect(cents(returns.windows.all.kinds.deposits.gain)).toBe(40400);
		expect(returns.windows.all.kinds.deposits.rate).toBe(200);
		expect(returns.windows.all.kinds.deposits.annualised).toBe(true);
		expect(returns.windows.all.total.rate).toBe(200);
	});

	test('is what the months earned and not a yearly rate while there is less than a year of history', () => {
		const returns = returnsOf(returnsDocument({
			accounts: [ makeAccount({ id: 'deposit', name: 'Deposito', institutionId: 'fineco', type: 'deposit-account', openingBalance: 1000000, openingDate: '2025-10-31' }) ],
			transactions: [ makeTransaction({ id: 'interest', accountId: 'deposit', categoryId: 'interest', date: '2025-12-31', amount: 10000 }) ]
		}));

		// One per cent over two months, stated as one per cent rather than raised to a year
		expect(returns.windows.all.total.annualised).toBe(false);
		expect(returns.windows.all.total.rate).toBe(100);

		// The file starts from nothing, so its one year is the same measurement over the same days
		expect(yearOf(returns, 2025).total.rate).toBe(100);
		expect(cents(returns.windows.all.total.gain)).toBe(10000);
	});

	test('reads undefined for money that only arrived and was never valued, and the gain is the years summed', () => {
		const returns = returnsOf(returnsDocument({
			accounts: [ makeAccount({ id: 'deposit', name: 'Deposito', institutionId: 'fineco', type: 'deposit-account', openingBalance: 0, openingDate: '2024-12-31' }) ]
		}));

		expect(returns.windows.all.total.rate).toBeUndefined();
		expect(returns.windows.all.total.gain).toBe(0);
	});
});

describe('a window of the last years', () => {
	const deposit = makeAccount({ id: 'deposit', name: 'Deposito', institutionId: 'fineco', type: 'deposit-account', openingBalance: 1000000, openingDate: '2019-12-31' });

	const interest = (date: string, amount: number): LedgerDocument['transactions'][number] => {
		return makeTransaction({ id: date, accountId: 'deposit', categoryId: 'interest', date, amount });
	};

	test('starts from what was held on its first day, counted as money paid in that day', () => {
		// Two per cent a year for three years and four per cent for the three after
		const { windows } = returnsOf(returnsDocument({
			accounts: [ deposit ],
			transactions: [
				interest('2020-12-31', 20000),
				interest('2021-12-31', 20400),
				interest('2022-12-31', 20808),
				interest('2023-12-31', 42448),
				interest('2024-12-31', 44146),
				interest('2025-12-31', 45912)
			]
		}));

		expect(windows['3-years'].since).toBe('2022-12-31');
		expect(windows['3-years'].wholeFile).toBe(false);
		expect(windows['3-years'].total.rate).toBe(400);
		expect(cents(windows['3-years'].total.gain)).toBe(132506);
		expect(windows['3-years'].kinds.deposits).toStrictEqual(windows['3-years'].total);

		expect(windows['5-years'].since).toBe('2020-12-31');
		expect(cents(windows['5-years'].total.gain)).toBe(173714);

		expect(windows.all.since).toBe('2019-12-31');
		expect(windows.all.wholeFile).toBe(true);
		expect(cents(windows.all.total.gain)).toBe(193714);

		// Six years hold two leap days, and a year here is always 365
		expect(windows.all.total.rate).toBe(299);
	});

	test('counts money moved inside it as a flow and not as a gain', () => {
		const { windows } = returnsOf(returnsDocument({
			accounts: [ deposit ],
			transactions: [
				makeTransaction({ id: 'before', accountId: 'deposit', categoryId: 'salary', date: '2022-12-31', amount: 500000 }),
				makeTransaction({ id: 'inside', accountId: 'deposit', categoryId: 'salary', date: '2023-01-01', amount: 700000 }),
				interest('2025-12-31', 10000)
			]
		}));

		expect(cents(windows['3-years'].total.gain)).toBe(10000);
		expect(cents(windows['3-years'].total.value)).toBe(2210000);
	});

	test('is the life of the file where it reaches back to the first day or beyond', () => {
		const young = returnsOf(returnsDocument({ accounts: [ { ...deposit, openingDate: '2022-12-31' } ], transactions: [ interest('2025-12-31', 20000) ] }));

		expect(young.windows['3-years']).toStrictEqual(young.windows.all);
		expect(young.windows['5-years']).toStrictEqual(young.windows.all);
	});

	test('does not annualise a kind that arrived under a year ago, and has nothing to state for one emptied before it', () => {
		const { windows } = returnsOf(returnsDocument({
			accounts: [ deposit, { ...current, openingBalance: 0, openingDate: '2019-12-31' } ],
			transactions: [
				makeTransaction({ id: 'out', accountId: 'deposit', categoryId: 'internal-transfer', date: '2021-06-30', amount: -1000000 }),
				makeTransaction({ id: 'pay', accountId: 'current', categoryId: 'salary', date: '2025-09-30', amount: 100000 })
			]
		}));

		expect(windows['3-years'].kinds['idle-cash'].annualised).toBe(false);
		expect(windows['3-years'].kinds.deposits.empty).toBe(true);
		expect(windows.all.kinds.deposits.empty).toBe(false);
	});

	test('names what its first day was valued at without a recent price, which the life of the file never needs', () => {
		const { windows } = returnsOf(returnsDocument({
			accounts: [ { ...current, openingDate: '2019-12-31' }, { ...dossier, openingDate: '2019-12-31' } ],
			prices: [
				makePrice({ securityId: 'swda', date: '2021-06-30', value: 100 * UNITS }),
				makePrice({ securityId: 'swda', date: '2025-12-31', value: 110 * UNITS })
			],
			transactions: [ makeTransaction({ id: 'settle', accountId: 'current', categoryId: 'securities-purchase', date: '2020-01-03', amount: -400000 }) ],
			trades: [ { ...purchase, date: '2020-01-03' } ]
		}));

		expect(windows['5-years'].startGaps?.atCost.map((security) => {
			return security.ticker;
		})).toEqual([ 'SWDA' ]);
		expect(windows['3-years'].startGaps?.stale).toMatchObject([ { pricedOn: '2021-06-30' } ]);
		expect(windows.all.startGaps).toBeUndefined();
	});
});

describe('a file with nothing to measure', () => {
	test('has no returns at all', () => {
		expect(derivePortfolioReturns({ document: returnsDocument(), walk: walkPositions([]), today: TODAY, priceStalenessDays: STALENESS_DAYS })).toBeUndefined();
	});
});

describe('the gain over the life of the file', () => {
	test('is the gains and costs card and the unrealised gain of Portfolio together, every commission counted once', () => {
		const document = returnsDocument({
			accounts: [
				current,
				brokerageCash,
				dossier,
				makeAccount({ id: 'fund', name: 'Fondo', institutionId: 'fineco', type: 'pension-fund', exitTaxRate: 1500, openingBalance: 100000, openingDate: '2024-12-31' })
			],
			prices: [ makePrice({ securityId: 'swda', date: '2025-12-30', value: 130 * UNITS }) ],
			trades: [
				purchase,
				makeTrade({ id: 'sell', kind: 'sale', securityId: 'swda', accountId: 'dossier', date: '2025-06-03', quantity: 10 * QUANTITY_UNITS, unitPrice: 120 * UNITS, fees: 700, taxes: 5000, insertionSeq: 2 })
			],
			dividends: [ makeDividend({ securityId: 'swda', accountId: 'dossier', date: '2025-05-02', amount: 2200, taxes: 800 }) ],
			transactions: [
				makeTransaction({ id: 'out', accountId: 'current', categoryId: 'internal-transfer', date: '2025-01-02', amount: -500000 }),
				makeTransaction({ id: 'in', accountId: 'bcash', categoryId: 'internal-transfer', date: '2025-01-02', amount: 500000 }),
				makeTransaction({ id: 'bought', accountId: 'bcash', categoryId: 'securities-purchase', date: '2025-01-03', amount: -400000 }),
				makeTransaction({ id: 'buying', accountId: 'bcash', categoryId: 'bank-fees', date: '2025-01-03', amount: -500 }),
				makeTransaction({ id: 'sold', accountId: 'bcash', categoryId: 'securities-sale', date: '2025-06-03', amount: 115000 }),
				makeTransaction({ id: 'selling', accountId: 'bcash', categoryId: 'bank-fees', date: '2025-06-03', amount: -700 }),
				makeTransaction({ id: 'dividend', accountId: 'bcash', categoryId: 'dividends', date: '2025-05-02', amount: 1400 }),
				makeTransaction({ id: 'transfer-fee', accountId: 'current', categoryId: 'bank-fees', date: '2025-02-01', amount: -100 }),
				makeTransaction({ id: 'stamp', accountId: 'bcash', categoryId: 'wealth-tax', date: '2025-07-01', amount: -900 }),
				makeTransaction({ id: 'interest', accountId: 'current', categoryId: 'interest', date: '2025-07-01', amount: 1500 }),
				makeTransaction({ id: 'revaluation', accountId: 'fund', categoryId: 'value-adjustment', date: '2025-07-01', amount: 4000 }),
				makeTransaction({ id: 'pay', accountId: 'current', categoryId: 'salary', date: '2025-01-27', amount: 300000 })
			]
		});

		const walk = walkPositions(document.trades);
		const holdings = deriveHoldings({ document, walk, translator: createSpiccioliTranslator('en') });
		const { unrealisedNetGain } = derivePortfolioBalances({ document, holdings }).figures;
		const gains = deriveGainsAndCosts({ document, walk });

		expect(gains.lineTotals['bank-fees']).toBe(-100);
		expect(cents(returnsOf(document).windows.all.total.gain)).toBe(cents(unrealisedNetGain + gains.total));
	});
});
