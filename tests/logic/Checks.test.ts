import { describe, expect, it } from 'vitest';
import {
	makeAccount,
	makeContract,
	makeDividend,
	makeInstitution,
	makePayslip,
	makePrice,
	makeSeededDocument,
	makeSecurity,
	makeTrade,
	makeTransaction
} from '../testUtils';
import { CHECK_IDS, countFailingChecks, runChecks, type CheckId, type CheckResult } from 'src/logic/checks/Checks';
import { deriveMatching } from 'src/logic/checks/Matching';
import { createSpiccioliTranslator } from 'src/i18n/Translations';
import { createFormatter } from 'src/logic/format/Formatter';
import { DEFAULT_PREFERENCES } from 'src/logic/preferences/Preferences';
import type { LedgerDocument } from 'src/types/LedgerTypes';
import type { Preferences } from 'src/types/PreferencesTypes';

/**
 * The seventeen checks. A check is exercised through the whole run rather than on its own, because what the specification fixes is
 * as much about the other sixteen staying quiet as about the one that fires.
 *
 * **Today is passed in**, so every age here is a fact about the file rather than about the day the suite runs.
 */

const TODAY = '2026-08-18';

const translator = createSpiccioliTranslator('en');

const run = (records: Partial<LedgerDocument>, preferences: Preferences = DEFAULT_PREFERENCES): CheckResult[] => {
	const document = { ...makeSeededDocument(), ...records };

	return runChecks({
		document,
		preferences,
		matching: deriveMatching({ document, preferences }),
		translator,
		formatter: createFormatter(preferences),
		today: TODAY
	});
};

// An amount as the entries write it
const amount = (cents: number, explicitSign?: boolean): string => {
	return createFormatter(DEFAULT_PREFERENCES).amount(cents, explicitSign);
};

const check = (results: readonly CheckResult[], id: CheckId): CheckResult => {
	const found = results.find((result) => {
		return result.id === id;
	});

	if(!found) {
		throw Error(`No check called ${id}`);
	}

	return found;
};

const failingIds = (results: readonly CheckResult[]): CheckId[] => {
	return results.filter((result) => {
		return !result.passed;
	}).map((result) => {
		return result.id;
	});
};

describe('the run as a whole', () => {
	it('returns all seventeen, in the order of the specification, on a file with nothing in it', () => {
		const results = run({});

		expect(results.map((result) => {
			return result.id;
		})).toEqual([ ...CHECK_IDS ]);
	});

	it('passes every check on an empty file, each stating that it examined nothing', () => {
		const results = run({});

		expect(failingIds(results)).toEqual([]);
		expect(check(results, 'payslipsMatchSalaries').reach).toBe('0 payslips');
		expect(check(results, 'purchasesMatch').reach).toBe('0 purchases');
	});

	it('counts failing checks and never the records they name between them', () => {
		const results = run({
			accounts: [ makeAccount({ actualBalance: 91500 }) ],
			transactions: [
				makeTransaction({ id: 'one', categoryId: null }),
				makeTransaction({ id: 'two', categoryId: null, insertionSeq: 2 })
			]
		});

		expect(failingIds(results)).toEqual([ 'transactionsCategorised' ]);
		expect(countFailingChecks(results)).toBe(1);
	});
});

describe('check 2 — every transaction has a category', () => {
	it('names the uncategorised rows in the transactions order and states the whole count', () => {
		const uncategorised = Array.from({ length: 7 }, (ignored, index) => {
			return makeTransaction({
				id: `transaction-${index}`,
				date: `2026-08-0${index + 1}`,
				categoryId: null,
				insertionSeq: index + 1
			});
		});

		const results = run({ accounts: [ makeAccount() ], transactions: uncategorised });
		const [ side ] = check(results, 'transactionsCategorised').sides;

		expect(side.total).toBe(7);
		expect(side.entries).toHaveLength(5);
		expect(side.entries[0].text).toContain('01/08/2026');
		expect(side.entries[0].link).toEqual({ screen: 'transactions', accountId: 'account-1', date: '2026-08-01' });
	});
});

describe('check 3 — prices are recent', () => {
	const held = {
		institutions: [ makeInstitution() ],
		accounts: [ makeAccount({ id: 'account-2', name: 'Titoli', type: 'brokerage', openingBalance: 0 }) ],
		securities: [ makeSecurity() ],
		trades: [ makeTrade({ date: '2026-01-05' }) ]
	};

	it('passes on a price inside the staleness window', () => {
		expect(check(run({ ...held, prices: [ makePrice({ date: '2026-08-01' }) ] }), 'pricesRecent').passed).toBe(true);
	});

	it('names the security and the age of its latest price when that price is too old', () => {
		const results = run({ ...held, prices: [ makePrice({ date: '2026-06-07' }) ] });
		const [ side ] = check(results, 'pricesRecent').sides;

		expect(side.entries[0].text).toContain('72 days ago');
		expect(side.entries[0].link).toEqual({ screen: 'securities', securityId: 'security-1' });
	});

	it('fails on a holding with no price at all', () => {
		const results = run({ ...held, prices: [] });

		expect(check(results, 'pricesRecent').sides[0].entries[0].text).toContain('no price recorded');
	});

	it('says nothing about a security that is no longer held', () => {
		const results = run({
			...held,
			trades: [ makeTrade({ date: '2026-01-05' }), makeTrade({ id: 'trade-2', kind: 'sale', date: '2026-02-05', insertionSeq: 2 }) ],
			prices: []
		});

		expect(check(results, 'pricesRecent').passed).toBe(true);
		expect(check(results, 'pricesRecent').reach).toBe('0 securities held');
	});
});

describe('checks 4 and 5 — payslips and their contributions', () => {
	const employed = {
		accounts: [ makeAccount() ],
		contracts: [ makeContract() ],
		payslips: [ makePayslip() ]
	};

	it('reports the two sides separately, each with its own count', () => {
		const results = run({
			...employed,
			transactions: [ makeTransaction({ id: 'stray', date: '2026-08-01', amount: 999999, categoryId: 'salary' }) ]
		});

		const salaries = check(results, 'payslipsMatchSalaries');
		const [ payslips, transactions ] = salaries.sides;

		expect(salaries.passed).toBe(false);
		expect(payslips.label).toBe('Unmatched payslips');
		expect(payslips.entries[0].text).toContain('07/2026');
		expect(payslips.entries[0].link).toEqual({ screen: 'payslips', contractId: 'contract-1', year: 2026 });
		expect(transactions.label).toBe('Unmatched transactions');
		expect(transactions.total).toBe(1);
	});

	it('names which of the three pension figures is unmatched', () => {
		const results = run({
			...employed,
			payslips: [ makePayslip({ month: 5, employeeContribution: 5000, employerContribution: 0, severanceContribution: 0 }) ],
			transactions: [
				makeTransaction({ id: 'pay', date: '2026-06-01', amount: 210000, categoryId: 'salary' }),

				// The file reaches past the end of the window, so the credit is expected rather than set aside
				makeTransaction({ id: 'later', date: '2026-07-20' })
			]
		});

		const contributions = check(results, 'pensionContributionsMatch');

		expect(contributions.reach).toBe('1 contribution');
		expect(contributions.sides[0].entries[0].text).toContain('Employee share');
	});

	it('names the whole contribution period, and counts periods rather than payslips', () => {
		const results = run({
			...employed,
			payslips: [ 1, 2, 3 ].map((month) => {
				return makePayslip({
					id: `payslip-${month}`,
					month,
					employeeContribution: 5000,
					employerContribution: 0,
					severanceContribution: 0
				});
			}),
			transactions: [ makeTransaction({ id: 'stray', date: '2026-04-07', amount: 1, categoryId: 'pension-fund-contribution' }) ]
		}, { ...DEFAULT_PREFERENCES, pensionContributionMonths: 3 });

		const contributions = check(results, 'pensionContributionsMatch');

		// One quarter, one heading, one claim — three payslips summed into it
		expect(contributions.reach).toBe('1 contribution');
		expect(contributions.sides[0].entries[0].text).toContain('01/2026 – 03/2026');
		expect(contributions.sides[0].entries[0].text).toContain('€ 150,00');
		expect(contributions.sides[0].entries[0].link).toEqual({ screen: 'payslips', contractId: 'contract-1', year: 2026 });
	});

	it('sets aside a period the file could not hold a credit for yet, and says so beside the reach', () => {
		const results = run({
			...employed,
			payslips: [ 4, 5, 6 ].map((month) => {
				return makePayslip({ id: `payslip-${month}`, month, netPayment: 210000 });
			}),

			// The file is kept in batches and stops at June: the quarter's credits arrive in July and nothing has been imported yet
			transactions: [ makeTransaction({ id: 'pay', date: '2026-06-01', amount: 210000, categoryId: 'salary' }) ]
		}, { ...DEFAULT_PREFERENCES, pensionContributionMonths: 3 });

		const contributions = check(results, 'pensionContributionsMatch');

		expect(contributions.passed).toBe(true);
		expect(contributions.reach).toBe('3 contributions · 3 not yet recorded');
		expect(contributions.sides).toEqual([]);
	});

	it('expects the same period again once the file reaches past its window', () => {
		const results = run({
			...employed,
			payslips: [ 4, 5, 6 ].map((month) => {
				return makePayslip({ id: `payslip-${month}`, month, netPayment: 210000 });
			}),
			transactions: [
				makeTransaction({ id: 'pay', date: '2026-06-01', amount: 210000, categoryId: 'salary' }),

				// A later import: the window closed on 31 July and the file now holds August
				makeTransaction({ id: 'later', date: '2026-08-10' })
			]
		}, { ...DEFAULT_PREFERENCES, pensionContributionMonths: 3 });

		const contributions = check(results, 'pensionContributionsMatch');

		expect(contributions.passed).toBe(false);
		expect(contributions.reach).toBe('3 contributions');
		expect(contributions.sides[0].total).toBe(3);
	});

	it('waits as many months for a credit as the preference allows the fund', () => {
		const records = {
			...employed,
			payslips: [ 4, 5, 6 ].map((month) => {
				return makePayslip({ id: `payslip-${month}`, month });
			}),
			transactions: [ makeTransaction({ id: 'later', date: '2026-08-10' }) ]
		};
		const quarterly = { ...DEFAULT_PREFERENCES, pensionContributionMonths: 3 };

		// The file reaches 10 August: past the 31 July one month allows, and short of the 31 August two do
		expect(check(run(records, quarterly), 'pensionContributionsMatch').passed).toBe(false);

		const patient = check(run(records, { ...quarterly, pensionContributionDelayMonths: 2 }), 'pensionContributionsMatch');

		expect(patient.passed).toBe(true);
		expect(patient.reach).toBe('3 contributions · 3 not yet recorded');
	});

	it('does not let a transaction dated in the future buy the file any reach', () => {
		const results = run({
			...employed,
			transactions: [ makeTransaction({ id: 'ahead', date: '2027-03-01' }) ]
		});

		// July's window closes on 31 August, which is still ahead of today: a transaction dated next year does not make it past
		expect(check(results, 'pensionContributionsMatch').passed).toBe(true);
		expect(check(results, 'pensionContributionsMatch').reach).toBe('3 contributions · 3 not yet recorded');
	});

	it('reports both sides when a credit did arrive in the window and did not pair', () => {
		const results = run({
			...employed,
			payslips: [ makePayslip({ month: 7, employeeContribution: 5000, employerContribution: 0, severanceContribution: 0 }) ],

			// Inside the window, so something did arrive: a mismatch and not a gap, however far the file reaches
			transactions: [ makeTransaction({ id: 'credit', date: '2026-08-05', amount: 5100, categoryId: 'pension-fund-contribution' }) ]
		});

		const contributions = check(results, 'pensionContributionsMatch');

		expect(contributions.passed).toBe(false);
		expect(contributions.reach).toBe('1 contribution');
		expect(contributions.sides[0].total).toBe(1);
		expect(contributions.sides[1].total).toBe(1);
	});

	it('expects nothing at all of a file holding no transactions', () => {
		const results = run({ ...employed, transactions: [] });

		expect(check(results, 'payslipsMatchSalaries').passed).toBe(true);
		expect(check(results, 'payslipsMatchSalaries').reach).toBe('1 payslip · 1 not yet recorded');
		expect(check(results, 'pensionContributionsMatch').passed).toBe(true);
	});

	it('passes with nothing to say when every figure is zero', () => {
		const results = run({
			...employed,
			payslips: [ makePayslip({ employeeContribution: 0, employerContribution: 0, severanceContribution: 0 }) ],
			transactions: [ makeTransaction({ id: 'pay', date: '2026-08-01', amount: 210000, categoryId: 'salary' }) ]
		});

		expect(check(results, 'pensionContributionsMatch').passed).toBe(true);
		expect(check(results, 'pensionContributionsMatch').reach).toBe('0 contributions');
	});
});

describe('checks 8 and 9 — a position that went below zero', () => {
	const oversold = {
		institutions: [ makeInstitution() ],
		accounts: [ makeAccount({ id: 'account-2', name: 'Titoli', type: 'brokerage', openingBalance: 0 }) ],
		securities: [ makeSecurity() ],
		trades: [
			makeTrade({ id: 'buy', date: '2026-01-05' }),
			makeTrade({ id: 'sell', kind: 'sale', date: '2026-02-05', quantity: 25000000, insertionSeq: 2 })
		]
	};

	it('names the trade that took the running quantity negative', () => {
		const results = run(oversold);
		const [ side ] = check(results, 'noNegativeHolding').sides;

		expect(check(results, 'noNegativeHolding').passed).toBe(false);
		expect(side.entries[0].text).toContain('SWDA');
		expect(side.entries[0].link).toEqual({
			screen: 'trades',
			kind: 'sale',
			securityId: 'security-1',
			accountId: 'account-2',
			date: '2026-02-05'
		});
	});

	it('fails check 8 wherever check 9 fails, a sale with nothing bought before it also breaking the arithmetic', () => {
		const results = run({
			...oversold,
			trades: [ makeTrade({ id: 'sell', kind: 'sale', date: '2026-02-05' }) ]
		});

		expect(failingIds(results)).toContain('noNegativeHolding');
		expect(failingIds(results)).toContain('noSaleBeforePurchase');
	});

	it('counts a purchase and a sale on one day as an ordinary round trip', () => {
		const results = run({
			...oversold,
			trades: [
				makeTrade({ id: 'buy', date: '2026-01-05' }),
				makeTrade({ id: 'sell', kind: 'sale', date: '2026-01-05', insertionSeq: 2 })
			]
		});

		expect(check(results, 'noNegativeHolding').passed).toBe(true);
		expect(check(results, 'noSaleBeforePurchase').passed).toBe(true);
	});

	it('names a dividend paid before anything was bought, beside the sales, and leaves check 8 alone', () => {
		const results = run({
			...oversold,
			trades: [ makeTrade({ id: 'buy', date: '2026-01-05' }) ],
			dividends: [
				makeDividend({ id: 'early', date: '2026-01-04' }),
				makeDividend({ id: 'same-day', date: '2026-01-05', insertionSeq: 2 })
			]
		});
		const result = check(results, 'noSaleBeforePurchase');

		expect(result.passed).toBe(false);
		expect(result.reach).toBe('0 sales · 2 dividends');
		expect(result.sides[0].total).toBe(1);
		expect(result.sides[0].entries[0].link).toEqual({
			screen: 'dividends',
			securityId: 'security-1',
			accountId: 'account-2',
			date: '2026-01-04'
		});
		expect(check(results, 'noNegativeHolding').passed).toBe(true);
	});
});

describe('check 10 — pension fund revalued recently', () => {
	const fund = makeAccount({ id: 'account-5', name: 'Fondo Pensione', type: 'pension-fund', exitTaxRate: 900, openingBalance: 0 });

	it('fails a fund that has never been revalued', () => {
		const results = run({ institutions: [ makeInstitution() ], accounts: [ fund ] });

		expect(check(results, 'pensionFundRevalued').sides[0].entries[0].text).toContain('never revalued');
	});

	it('passes on an adjustment inside the window and fails on one outside it', () => {
		const adjustment = (date: string): LedgerDocument['transactions'] => {
			return [ makeTransaction({ id: 'adjustment', accountId: 'account-5', date, amount: 5000, categoryId: 'value-adjustment' }) ];
		};

		expect(check(run({
			institutions: [ makeInstitution() ],
			accounts: [ fund ],
			transactions: adjustment('2026-07-01')
		}), 'pensionFundRevalued').passed).toBe(true);

		expect(check(run({
			institutions: [ makeInstitution() ],
			accounts: [ fund ],
			transactions: adjustment('2026-01-01')
		}), 'pensionFundRevalued').passed).toBe(false);
	});

	it('reads open accounts only, what a closed fund still holds being check 11’s question', () => {
		const results = run({
			institutions: [ makeInstitution() ],
			accounts: [ { ...fund, closingDate: '2026-03-01' } ]
		});

		expect(check(results, 'pensionFundRevalued').passed).toBe(true);
		expect(check(results, 'pensionFundRevalued').reach).toBe('0 pension funds');
	});
});

describe('check 11 — closed accounts are empty', () => {
	it('names the balance left in a closed cash account', () => {
		const results = run({
			institutions: [ makeInstitution() ],
			accounts: [ makeAccount({ openingBalance: 25000, closingDate: '2026-06-30' }) ]
		});

		expect(check(results, 'closedAccountsEmpty').sides[0].entries[0].text).toContain('€ 250,00');
		expect(check(results, 'closedAccountsEmpty').sides[0].entries[0].link).toEqual({ screen: 'accounts', accountId: 'account-1' });
	});

	it('passes when the opening balance and the transactions come to nothing', () => {
		const results = run({
			institutions: [ makeInstitution() ],
			accounts: [ makeAccount({ openingBalance: 25000, closingDate: '2026-06-30' }) ],
			transactions: [ makeTransaction({ date: '2026-06-01', amount: -25000, categoryId: 'other-expense' }) ]
		});

		expect(check(results, 'closedAccountsEmpty').passed).toBe(true);
	});

	it('names a holding left in a closed brokerage account', () => {
		const results = run({
			institutions: [ makeInstitution() ],
			accounts: [ makeAccount({
				id: 'account-2',
				name: 'Titoli',
				type: 'brokerage',
				openingBalance: 0,
				closingDate: '2026-06-30'
			}) ],
			securities: [ makeSecurity() ],
			trades: [ makeTrade({ date: '2026-01-05' }) ]
		});

		expect(check(results, 'closedAccountsEmpty').sides[0].entries[0].text).toContain('still held');
	});
});

describe('check 12 — records fall within their account’s life', () => {
	it('names both ends, and puts the transactions before the trades', () => {
		const results = run({
			institutions: [ makeInstitution() ],
			accounts: [
				makeAccount({ openingDate: '2026-01-01', closingDate: '2026-06-30' }),
				makeAccount({ id: 'account-2', name: 'Titoli', type: 'brokerage', openingBalance: 0, openingDate: '2026-01-01' })
			],
			securities: [ makeSecurity() ],
			trades: [ makeTrade({ date: '2025-12-01' }) ],
			transactions: [
				makeTransaction({ id: 'too-early', date: '2025-11-01', categoryId: 'groceries' }),
				makeTransaction({ id: 'too-late', date: '2026-07-01', categoryId: 'groceries', insertionSeq: 2 })
			]
		});

		const [ side ] = check(results, 'recordsWithinAccountLife').sides;

		expect(side.total).toBe(3);
		expect(side.entries[0].text).toContain('the account opened on 01/01/2026');
		expect(side.entries[1].text).toContain('the account closed on 30/06/2026');
		expect(side.entries[2].link.screen).toBe('trades');
	});

	it('names a dividend dated before its account opened, after the trades', () => {
		const results = run({
			institutions: [ makeInstitution() ],
			accounts: [ makeAccount({ id: 'account-2', name: 'Titoli', type: 'brokerage', openingBalance: 0, openingDate: '2026-01-01' }) ],
			securities: [ makeSecurity() ],
			trades: [ makeTrade({ date: '2025-12-01' }) ],
			dividends: [ makeDividend({ date: '2025-12-15' }) ]
		});

		const [ side ] = check(results, 'recordsWithinAccountLife').sides;

		expect(side.total).toBe(2);
		expect(side.entries[1].link.screen).toBe('dividends');
		expect(check(results, 'recordsWithinAccountLife').reach).toBe('0 transactions · 1 trades · 1 dividends');
	});
});

describe('check 15 — dividend transactions match dividends', () => {
	const records = {
		institutions: [ makeInstitution() ],
		accounts: [ makeAccount(), makeAccount({ id: 'account-2', name: 'Titoli', type: 'brokerage', openingBalance: 0 }) ],
		securities: [ makeSecurity() ],
		trades: [ makeTrade({ date: '2026-01-05' }) ]
	};

	// € 22,00 gross with € 8,00 withheld: the institution credits € 14,00
	const credit = makeTransaction({ id: 'credit', date: '2026-09-16', amount: 1400, categoryId: 'dividends', description: 'Cash Dividend' });

	it('passes where the institution credited the net within the window', () => {
		const results = run({ ...records, dividends: [ makeDividend() ], transactions: [ credit ] });

		expect(check(results, 'dividendsMatch').passed).toBe(true);
		expect(check(results, 'dividendsMatch').reach).toBe('1 dividend');
	});

	it('names both sides where the row carries the gross rather than the net', () => {
		const results = run({ ...records, dividends: [ makeDividend() ], transactions: [ { ...credit, amount: 2200 } ] });
		const result = check(results, 'dividendsMatch');

		expect(result.passed).toBe(false);
		expect(result.sides.map((side) => {
			return [ side.key, side.total ];
		})).toEqual([ [ 'transactions', 1 ], [ 'dividends', 1 ] ]);
		expect(result.sides[1].entries[0].text).toContain('€ 14,00 after tax');
	});
});

describe('check 16 — actual balances match transactions', () => {
	const institutions = [ makeInstitution() ];

	it('passes when the opening balance and the transactions come to the actual balance, and states how many it compared', () => {
		const result = check(run({
			institutions,
			accounts: [ makeAccount({ openingBalance: 100000, actualBalance: 95750 }) ],
			transactions: [ makeTransaction({ amount: -4250 }) ]
		}), 'accountBalancesMatch');

		expect(result.passed).toBe(true);
		expect(result.reach).toBe('1 balance');
	});

	it('names the account with both balances and the signed difference, and links to it', () => {
		const result = check(run({
			institutions,
			accounts: [ makeAccount({ openingBalance: 100000, actualBalance: 90000 }) ],
			transactions: [ makeTransaction({ amount: -4250 }) ]
		}), 'accountBalancesMatch');

		expect(result.passed).toBe(false);
		expect(result.sides[0].entries[0].text).toBe(
			`Fineco · Conto Corrente — actual balance ${amount(90000)}, transactions come to ${amount(95750)}, difference ${amount(-5750, true)}`
		);
		expect(result.sides[0].entries[0].link).toEqual({ screen: 'accounts', accountId: 'account-1' });
	});

	it('compares a balance nobody has typed as the zero it is', () => {
		const untouched = makeAccount({ openingBalance: 100000, actualBalance: 0 });
		const empty = makeAccount({ openingBalance: 0, actualBalance: 0 });

		expect(check(run({ institutions, accounts: [ untouched ] }), 'accountBalancesMatch').passed).toBe(false);
		expect(check(run({ institutions, accounts: [ empty ] }), 'accountBalancesMatch').passed).toBe(true);
	});

	it('compares a pension fund before its exit tax', () => {
		const fund = makeAccount({ type: 'pension-fund', exitTaxRate: 1500, openingBalance: 100000, actualBalance: 100000 });

		expect(check(run({ institutions, accounts: [ fund ] }), 'accountBalancesMatch').passed).toBe(true);
	});

	it('reads closed accounts and leaves brokerage ones out', () => {
		const result = check(run({
			institutions,
			accounts: [
				makeAccount({ openingBalance: 100000, actualBalance: 0, closingDate: '2026-06-30' }),
				makeAccount({ id: 'account-2', name: 'Titoli', type: 'brokerage', openingBalance: 0, actualBalance: 0 })
			]
		}), 'accountBalancesMatch');

		expect(result.reach).toBe('1 balance');
		expect(result.sides[0].total).toBe(1);
	});
});

describe('check 17 — trade commissions match bank fees', () => {
	const records = {
		institutions: [ makeInstitution() ],
		accounts: [ makeAccount(), makeAccount({ id: 'account-2', name: 'Titoli', type: 'brokerage', openingBalance: 0 }) ],
		securities: [ makeSecurity() ],
		trades: [ makeTrade() ]
	};

	const commission = makeTransaction({ id: 'commission', date: '2026-08-08', amount: -295, categoryId: 'bank-fees' });

	it('passes where the commission is a bank fee of its own, and never names a bank fee no trade claims', () => {
		const transferFee = makeTransaction({ id: 'transfer-fee', date: '2026-08-08', amount: -100, categoryId: 'bank-fees', insertionSeq: 2 });
		const result = check(run({ ...records, transactions: [ commission, transferFee ] }), 'commissionsMatch');

		expect(result.passed).toBe(true);
		expect(result.reach).toBe('1 commission');
	});

	it('names the trade whose commission was never recorded, with the figure that is missing, and links to it', () => {
		const result = check(run(records), 'commissionsMatch');

		expect(result.passed).toBe(false);
		expect(result.sides).toHaveLength(1);
		expect(result.sides[0].entries[0].text).toContain('€ 2,95 commission');
		expect(result.sides[0].entries[0].link).toEqual({
			screen: 'trades',
			kind: 'purchase',
			securityId: 'security-1',
			accountId: 'account-2',
			date: '2026-08-08'
		});
	});
});

describe('checks 13 and 14 — receipts', () => {
	it('fails on a receipt-tracked row that still reads N/A, and passes once it carries a state', () => {
		const tracked = makeTransaction({ date: '2026-08-01', categoryId: 'electricity', receiptState: 'na' });

		expect(check(run({ accounts: [ makeAccount() ], transactions: [ tracked ] }), 'receiptTrackedHaveState').passed).toBe(false);
		expect(check(run({
			accounts: [ makeAccount() ],
			transactions: [ { ...tracked, receiptState: 'checked' } ]
		}), 'receiptTrackedHaveState').passed).toBe(true);
	});

	it('ages the transaction rather than the flag, so an old row marked pending is overdue at once', () => {
		const results = run({
			accounts: [ makeAccount() ],
			transactions: [ makeTransaction({ date: '2019-04-01', categoryId: 'electricity', receiptState: 'pending' }) ]
		});

		expect(check(results, 'noOverduePendingReceipt').passed).toBe(false);
		expect(check(results, 'noOverduePendingReceipt').sides[0].entries[0].text).toContain('pending 2,696 days');
	});

	it('says nothing about a pending row inside the window, and 14 cannot fail on an imported row', () => {
		const results = run({
			accounts: [ makeAccount() ],
			transactions: [ makeTransaction({ date: '2026-08-01', categoryId: 'electricity', receiptState: 'na' }) ]
		});

		expect(check(results, 'noOverduePendingReceipt').passed).toBe(true);
		expect(check(results, 'receiptTrackedHaveState').passed).toBe(false);
	});
});

describe('what each check says it looks for', () => {
	const sentence = (results: readonly CheckResult[], id: CheckId): string => {
		return check(results, id).description.map((part) => {
			return part.text;
		}).join('');
	};

	const thresholds = (results: readonly CheckResult[], id: CheckId): string[] => {
		return check(results, id).description.filter((part) => {
			return part.link !== undefined;
		}).map((part) => {
			return part.text;
		});
	};

	it('states the thresholds the run actually used, each of them a link to the preference that set it', () => {
		const results = run({});

		expect(sentence(results, 'pricesRecent')).toContain('within the last 30 days, so today no earlier than 19/07/2026');
		expect(thresholds(results, 'pricesRecent')).toEqual([ '30 days', '19/07/2026' ]);
		expect(thresholds(results, 'noOverduePendingReceipt')).toEqual([ '18/05/2026', '3 months' ]);
		expect(check(results, 'pensionFundRevalued').description.every((part) => {
			return part.link === undefined || part.link.screen === 'settings';
		})).toBe(true);
	});

	it('says the same sentence whether the check passed or failed', () => {
		const failing = run({
			accounts: [ makeAccount() ],
			transactions: [ makeTransaction({ date: '2026-08-01', categoryId: null }) ]
		});

		expect(check(failing, 'transactionsCategorised').passed).toBe(false);
		expect(sentence(failing, 'transactionsCategorised')).toBe(sentence(run({}), 'transactionsCategorised'));
	});

	it('leaves a check with no threshold one run of plain wording', () => {
		const description = check(run({}), 'closedAccountsEmpty').description;

		expect(description).toHaveLength(1);
		expect(description[0].link).toBeUndefined();
	});

	it('follows the preferences, a day count reading as a plural entry rather than as “1 days”', () => {
		const results = run({}, { ...DEFAULT_PREFERENCES, priceStalenessDays: 1, pensionContributionMonths: 3, pensionContributionDelayMonths: 2 });

		expect(thresholds(results, 'pricesRecent')).toEqual([ '1 day', '17/08/2026' ]);
		expect(thresholds(results, 'pensionContributionsMatch')).toEqual([ 'summed over each block of 3 months from January', '2 months after' ]);
		expect(sentence(results, 'pensionContributionsMatch')).toContain('to the end of the 2 months after it ends.');
		expect(sentence(run({}), 'pensionContributionsMatch')).toContain('to the end of the month after it ends.');
	});

	it('writes a window of no days at all as the same day, on either side of a transfer and on both', () => {
		const bothWays = run({});
		const forwardOnly = run({}, { ...DEFAULT_PREFERENCES, transferMatchBackwardDays: 0 });
		const backwardOnly = run({}, { ...DEFAULT_PREFERENCES, transferMatchWindowDays: 0, transferMatchBackwardDays: 1 });
		const sameDay = run({}, { ...DEFAULT_PREFERENCES, transferMatchWindowDays: 0, transferMatchBackwardDays: 0 });

		expect(sentence(bothWays, 'transfersBalance')).toContain('dated up to 5 days after the sending leg or up to 3 days before it.');
		expect(sentence(forwardOnly, 'transfersBalance')).toContain('dated up to 5 days after the sending leg.');
		expect(sentence(backwardOnly, 'transfersBalance')).toContain('dated on the sending leg’s own day or up to 1 day before it.');
		expect(sentence(sameDay, 'transfersBalance')).toContain('dated on the sending leg’s own day.');
		expect(thresholds(sameDay, 'transfersBalance')).toEqual([ 'on the sending leg’s own day' ]);
	});

	it('writes the trade window on both of the checks that share it, the same way', () => {
		const window = run({});
		const sameDay = run({}, { ...DEFAULT_PREFERENCES, tradeMatchWindowDays: 0 });

		expect(sentence(window, 'purchasesMatch')).toContain('dated on the trade’s day or up to 5 days after it.');
		expect(thresholds(window, 'salesMatch')).toEqual([ 'up to 5 days after' ]);
		expect(sentence(sameDay, 'purchasesMatch')).toContain('dated on the trade’s own day.');
		expect(sentence(sameDay, 'salesMatch')).toContain('dated on the trade’s own day.');
	});
});
