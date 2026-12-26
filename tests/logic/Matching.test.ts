import { describe, expect, it } from 'vitest';
import {
	makeAccount,
	makeContract,
	makeDividend,
	makeInstitution,
	makePayslip,
	makeSeededDocument,
	makeSecurity,
	makeTrade,
	makeTransaction
} from '../testUtils';
import {
	deriveMatching,
	describeMatchedTransactions,
	groupPayslipsIntoPeriods,
	matchCommissionsToTransactions,
	matchDividendsToTransactions,
	matchedDividendDates,
	matchedTradeDates,
	matchInternalTransfers,
	matchPayslipsToSalaries,
	matchPensionContributions,
	matchTradesToTransactions,
	pensionFigureKey,
	sortPayslipsForMatching,
	type PensionPeriod,
	type TransferMatchWindow
} from 'src/logic/checks/Matching';
import { createSpiccioliTranslator } from 'src/i18n/Translations';
import { tradeSettlement, tradeTotal } from 'src/logic/investments/Trades';
import { DEFAULT_PREFERENCES } from 'src/logic/preferences/Preferences';
import type { LedgerDocument, Payslip, Trade, Transaction } from 'src/types/LedgerTypes';

/**
 * The seven pairings. What is being pinned down here is the determinism the specification is explicit about: the order the
 * claiming side is walked in, the nearest-dated counterpart each record takes, the displacement that keeps a first fit from
 * stranding a pair, and the fact that nothing is left to iteration order.
 */

// What most of these run with: the forward reach alone, the backward one being the subject of its own tests
const forwardWindow = (forwardDays: number): TransferMatchWindow => {
	return { forwardDays, backwardDays: 0 };
};

const translator = createSpiccioliTranslator('en');

const withRecords = (records: Partial<LedgerDocument>): LedgerDocument => {
	return { ...makeSeededDocument(), ...records };
};

const leg = (id: string, accountId: string, date: string, amount: number, insertionSeq = 1): Transaction => {
	return makeTransaction({ id, accountId, date, amount, insertionSeq, categoryId: 'internal-transfer', description: id });
};

describe('internal transfer legs', () => {
	const accounts = [ makeAccount(), makeAccount({ id: 'account-2', name: 'Conto Arancio' }) ];

	it('pairs a sending leg with the receiving leg of exactly the opposite amount', () => {
		const document = withRecords({
			accounts,
			transactions: [
				leg('out', 'account-1', '2026-08-05', -200000),
				leg('in', 'account-2', '2026-08-06', 200000)
			]
		});

		const matching = matchInternalTransfers(document, forwardWindow(5));

		expect(matching.counterparts.get('out')).toBe('in');
		expect(matching.counterparts.get('in')).toBe('out');
		expect(matching.unpaired).toHaveLength(0);
		expect(matching.legCount).toBe(2);
	});

	it('never pairs two legs on the same account', () => {
		const document = withRecords({
			accounts,
			transactions: [
				leg('out', 'account-1', '2026-08-05', -200000),
				leg('in', 'account-1', '2026-08-05', 200000)
			]
		});

		expect(matchInternalTransfers(document, forwardWindow(5)).unpaired.map((unpaired) => {
			return unpaired.id;
		})).toEqual([ 'in', 'out' ]);
	});

	it('leaves a receiving leg outside the window unpaired', () => {
		const document = withRecords({
			accounts,
			transactions: [
				leg('out', 'account-1', '2026-08-05', -200000),
				leg('in', 'account-2', '2026-08-12', 200000)
			]
		});

		expect(matchInternalTransfers(document, forwardWindow(5)).unpaired).toHaveLength(2);
	});

	it('runs the window forwards only while the backward reach is zero, so a leg dated before the money left does not pair', () => {
		const document = withRecords({
			accounts,
			transactions: [
				leg('out', 'account-1', '2026-08-05', -200000),
				leg('in', 'account-2', '2026-08-04', 200000)
			]
		});

		expect(matchInternalTransfers(document, forwardWindow(5)).unpaired).toHaveLength(2);
	});

	it('pairs a receiving leg dated before the sending one, two banks dating one movement differently', () => {
		const document = withRecords({
			accounts,
			transactions: [
				leg('in', 'account-2', '2025-01-25', 20000),
				leg('out', 'account-1', '2025-01-27', -20000, 2)
			]
		});

		const matching = matchInternalTransfers(document, { forwardDays: 5, backwardDays: 3 });

		expect(matching.counterparts.get('out')).toBe('in');
		expect(matching.unpaired).toHaveLength(0);
	});

	it('leaves a receiving leg further back than the backward reach unpaired', () => {
		const document = withRecords({
			accounts,
			transactions: [
				leg('in', 'account-2', '2025-01-23', 20000),
				leg('out', 'account-1', '2025-01-27', -20000, 2)
			]
		});

		expect(matchInternalTransfers(document, { forwardDays: 5, backwardDays: 3 }).unpaired).toHaveLength(2);
	});

	it('takes the later of two legs equally far either side, forwards being the direction the money runs in', () => {
		const document = withRecords({
			accounts,
			transactions: [
				leg('before', 'account-2', '2026-08-04', 200000),
				leg('out', 'account-1', '2026-08-05', -200000, 2),
				leg('after', 'account-2', '2026-08-06', 200000, 3)
			]
		});

		expect(matchInternalTransfers(document, { forwardDays: 5, backwardDays: 3 }).counterparts.get('out')).toBe('after');
	});

	it('displaces a paired leg rather than stranding one that has nowhere else to go', () => {
		const document = withRecords({
			accounts: [ ...accounts, makeAccount({ id: 'account-3', name: 'ING' }) ],
			transactions: [

				// One day, one amount, and a transfer through the middle account: account-2 → account-1 → account-3
				leg('through-out', 'account-2', '2026-08-05', -150000, 1),
				leg('end-in', 'account-3', '2026-08-05', 150000, 2),
				leg('middle-in', 'account-1', '2026-08-05', 150000, 3),
				leg('middle-out', 'account-1', '2026-08-05', -150000, 4)
			]
		});

		const matching = matchInternalTransfers(document, forwardWindow(5));

		// The first leg walked takes the nearest free counterpart, and gives it up when the leg after it can pair with nothing else
		expect(matching.counterparts.get('middle-out')).toBe('end-in');
		expect(matching.counterparts.get('through-out')).toBe('middle-in');
		expect(matching.unpaired).toHaveLength(0);
	});

	it('takes a window of zero days as the same day only', () => {
		const sameDay = withRecords({
			accounts,
			transactions: [
				leg('out', 'account-1', '2026-08-05', -200000),
				leg('in', 'account-2', '2026-08-05', 200000)
			]
		});

		const nextDay = withRecords({
			accounts,
			transactions: [
				leg('out', 'account-1', '2026-08-05', -200000),
				leg('in', 'account-2', '2026-08-06', 200000)
			]
		});

		expect(matchInternalTransfers(sameDay, forwardWindow(0)).unpaired).toHaveLength(0);
		expect(matchInternalTransfers(nextDay, forwardWindow(0)).unpaired).toHaveLength(2);
	});

	it('claims the nearest-dated receiving leg, and breaks a tie by insertion sequence', () => {
		const document = withRecords({
			accounts,
			transactions: [
				leg('out', 'account-1', '2026-08-05', -200000),
				leg('later', 'account-2', '2026-08-08', 200000, 3),
				leg('tie-b', 'account-2', '2026-08-06', 200000, 2),
				leg('tie-a', 'account-2', '2026-08-06', 200000, 1)
			]
		});

		expect(matchInternalTransfers(document, forwardWindow(5)).counterparts.get('out')).toBe('tie-a');
	});

	it('pairs in the order the sending legs are walked, so an earlier leg takes the earlier counterpart', () => {
		const document = withRecords({
			accounts,
			transactions: [
				leg('out-late', 'account-1', '2026-08-06', -200000, 2),
				leg('out-early', 'account-1', '2026-08-05', -200000, 1),
				leg('in-early', 'account-2', '2026-08-06', 200000, 3),
				leg('in-late', 'account-2', '2026-08-07', 200000, 4)
			]
		});

		const matching = matchInternalTransfers(document, forwardWindow(5));

		expect(matching.counterparts.get('out-early')).toBe('in-early');
		expect(matching.counterparts.get('out-late')).toBe('in-late');
	});

	it('pairs two legs of zero on two accounts, a zero amount being its own opposite', () => {
		const document = withRecords({
			accounts,
			transactions: [
				leg('out', 'account-1', '2026-08-05', 0),
				leg('in', 'account-2', '2026-08-05', 0, 2)
			]
		});

		const matching = matchInternalTransfers(document, forwardWindow(5));

		expect(matching.counterparts.get('out')).toBe('in');
		expect(matching.unpaired).toHaveLength(0);
	});

	it('reports a lone leg of zero once rather than twice', () => {
		const document = withRecords({ accounts, transactions: [ leg('alone', 'account-1', '2026-08-05', 0) ] });

		expect(matchInternalTransfers(document, forwardWindow(5)).unpaired.map((unpaired) => {
			return unpaired.id;
		})).toEqual([ 'alone' ]);
	});

	it('ignores a transaction that is not in a category with the internal transfer role', () => {
		const document = withRecords({
			accounts,
			transactions: [
				makeTransaction({ id: 'out', accountId: 'account-1', date: '2026-08-05', amount: -200000, categoryId: 'groceries' }),
				leg('in', 'account-2', '2026-08-05', 200000, 2)
			]
		});

		const matching = matchInternalTransfers(document, forwardWindow(5));

		expect(matching.legCount).toBe(1);
		expect(matching.unpaired.map((unpaired) => {
			return unpaired.id;
		})).toEqual([ 'in' ]);
	});
});

describe('trades against transactions', () => {
	const institutions = [ makeInstitution(), makeInstitution({ id: 'institution-2', name: 'ING' }) ];
	const accounts = [
		makeAccount(),
		makeAccount({ id: 'account-2', name: 'Titoli', type: 'brokerage', openingBalance: 0 }),
		makeAccount({ id: 'account-3', name: 'Conto Arancio', institutionId: 'institution-2' })
	];

	// 12,5 units at € 105,43 plus € 2,95 of fees. The row carries the units alone, the € 2,95 being a `bank fees` row of its own
	const purchase = makeTrade({ id: 'trade-1', date: '2026-08-06' });
	const purchaseSettlement = tradeSettlement(purchase);

	const settlement = (overrides: Partial<Transaction> = {}): Transaction => {
		return makeTransaction({
			id: 'settlement',
			accountId: 'account-1',
			date: '2026-08-07',
			amount: -purchaseSettlement,
			categoryId: 'securities-purchase',
			...overrides
		});
	};

	it('pairs a purchase with the transaction that is the negation of its gross figure', () => {
		const document = withRecords({
			institutions,
			accounts,
			securities: [ makeSecurity() ],
			trades: [ purchase ],
			transactions: [ settlement() ]
		});

		const matching = matchTradesToTransactions(document, 'purchase', 5);

		expect(matching.transactionByTrade.get('trade-1')).toBe('settlement');
		expect(matching.unmatchedTrades).toHaveLength(0);
		expect(matching.unmatchedTransactions).toHaveLength(0);
	});

	it('refuses a transaction of the same sign as the purchase figure', () => {
		const document = withRecords({
			institutions,
			accounts,
			securities: [ makeSecurity() ],
			trades: [ purchase ],
			transactions: [ settlement({ amount: purchaseSettlement }) ]
		});

		expect(matchTradesToTransactions(document, 'purchase', 5).unmatchedTrades).toHaveLength(1);
	});

	it('refuses a transaction that carries the commission, the fee being a row of its own', () => {
		const document = withRecords({
			institutions,
			accounts,
			securities: [ makeSecurity() ],
			trades: [ purchase ],
			transactions: [ settlement({ amount: -tradeTotal(purchase) }) ]
		});

		const matching = matchTradesToTransactions(document, 'purchase', 5);

		expect(matching.unmatchedTrades).toHaveLength(1);
		expect(matching.unmatchedTransactions).toHaveLength(1);
	});

	it('pairs a purchase with a transaction carrying the tax charged on it, and not with one that leaves it out', () => {
		const taxed = { ...purchase, taxes: 132 };
		const pairedWith = (amount: number): string | undefined => {
			const document = withRecords({
				institutions,
				accounts,
				securities: [ makeSecurity() ],
				trades: [ taxed ],
				transactions: [ settlement({ amount }) ]
			});

			return matchTradesToTransactions(document, 'purchase', 5).transactionByTrade.get('trade-1');
		};

		expect(pairedWith(-purchaseSettlement - 132)).toBe('settlement');
		expect(pairedWith(-purchaseSettlement)).toBeUndefined();
	});

	it('pairs a sale with a transaction carrying the tax but not the commission', () => {
		// The same units, with € 100,00 of tax withheld out of the proceeds and € 2,95 of fees debited separately
		const sale = makeTrade({ id: 'trade-2', kind: 'sale', date: '2026-08-06', taxes: 10000 });

		const document = withRecords({
			institutions,
			accounts,
			securities: [ makeSecurity() ],
			trades: [ sale ],
			transactions: [ settlement({ id: 'proceeds', amount: tradeSettlement(sale), categoryId: 'securities-sale' }) ]
		});

		expect(matchTradesToTransactions(document, 'sale', 5).transactionByTrade.get('trade-2')).toBe('proceeds');
	});

	it('pairs only inside the institution the two accounts share', () => {
		const document = withRecords({
			institutions,
			accounts,
			securities: [ makeSecurity() ],
			trades: [ purchase ],
			transactions: [ settlement({ accountId: 'account-3' }) ]
		});

		const matching = matchTradesToTransactions(document, 'purchase', 5);

		expect(matching.unmatchedTrades).toHaveLength(1);
		expect(matching.unmatchedTransactions).toHaveLength(1);
	});

	it('never pairs a cash account that has no institution, which is what physical cash is', () => {
		const document = withRecords({
			institutions,
			accounts: [ ...accounts, makeAccount({ id: 'account-4', name: 'Contanti', type: 'cash', institutionId: null }) ],
			securities: [ makeSecurity() ],
			trades: [ purchase ],
			transactions: [ settlement({ accountId: 'account-4' }) ]
		});

		expect(matchTradesToTransactions(document, 'purchase', 5).unmatchedTrades).toHaveLength(1);
	});

	it('leads with the trade, so a transaction dated before it does not settle it', () => {
		const document = withRecords({
			institutions,
			accounts,
			securities: [ makeSecurity() ],
			trades: [ purchase ],
			transactions: [ settlement({ date: '2026-08-05' }) ]
		});

		expect(matchTradesToTransactions(document, 'purchase', 5).unmatchedTrades).toHaveLength(1);
	});

	it('walks the trades in their own table order and gives each the nearest transaction left', () => {
		const document = withRecords({
			institutions,
			accounts,
			securities: [ makeSecurity() ],
			trades: [
				makeTrade({ id: 'later', date: '2026-08-07', insertionSeq: 2 }),
				makeTrade({ id: 'earlier', date: '2026-08-06', insertionSeq: 1 })
			],
			transactions: [
				settlement({ id: 'second', date: '2026-08-09', insertionSeq: 2 }),
				settlement({ id: 'first', date: '2026-08-08', insertionSeq: 1 })
			]
		});

		const matching = matchTradesToTransactions(document, 'purchase', 5);

		expect(matching.transactionByTrade.get('earlier')).toBe('first');
		expect(matching.transactionByTrade.get('later')).toBe('second');
	});
});

describe('commissions against transactions', () => {
	const institutions = [ makeInstitution(), makeInstitution({ id: 'institution-2', name: 'ING' }) ];
	const accounts = [
		makeAccount(),
		makeAccount({ id: 'account-2', name: 'Titoli', type: 'brokerage', openingBalance: 0 }),
		makeAccount({ id: 'account-3', name: 'Conto Arancio', institutionId: 'institution-2' })
	];

	// Each charged € 2,95
	const purchase = makeTrade({ id: 'bought', date: '2026-08-06' });
	const sale = makeTrade({ id: 'sold', kind: 'sale', date: '2026-08-06', insertionSeq: 2 });

	const commission = (overrides: Partial<Transaction> = {}): Transaction => {
		return makeTransaction({ id: 'commission', accountId: 'account-1', date: '2026-08-07', amount: -295, categoryId: 'bank-fees', ...overrides });
	};

	const matchWith = (trades: Trade[], transactions: Transaction[]) => {
		return matchCommissionsToTransactions(withRecords({ institutions, accounts, securities: [ makeSecurity() ], trades, transactions }), 5);
	};

	it('pairs a trade of either kind with the bank fee that is the negation of its fees', () => {
		expect(matchWith([ purchase ], [ commission() ]).tradeByTransaction.get('commission')).toBe('bought');
		expect(matchWith([ sale ], [ commission() ]).tradeByTransaction.get('commission')).toBe('sold');
	});

	it('gives one row to one trade, a purchase and a sale charged alike looking among the same rows', () => {
		const alone = matchWith([ purchase, sale ], [ commission() ]);

		expect(alone.tradeByTransaction.size).toBe(1);
		expect(alone.unmatchedTrades).toStrictEqual([ sale ]);
		expect(matchWith([ purchase, sale ], [ commission(), commission({ id: 'other', insertionSeq: 2 }) ]).unmatchedTrades).toHaveLength(0);
	});

	it('expects nothing of a trade that was charged nothing, and leaves it out of the count', () => {
		const matching = matchWith([ purchase, { ...sale, fees: 0 } ], [ commission() ]);

		expect(matching.unmatchedTrades).toHaveLength(0);
		expect(matching.tradeCount).toBe(1);
	});

	it('refuses the same sign, another amount, another category, another institution and a day outside the window', () => {
		const refused = [
			commission({ amount: 295 }),
			commission({ amount: -300 }),
			commission({ categoryId: 'other-expense' }),
			commission({ accountId: 'account-3' }),
			commission({ date: '2026-08-05' }),
			commission({ date: '2026-08-12' })
		];

		for(const transaction of refused) {
			expect(matchWith([ purchase ], [ transaction ]).unmatchedTrades).toHaveLength(1);
		}
	});
});

describe('dividends against transactions', () => {
	const institutions = [ makeInstitution(), makeInstitution({ id: 'institution-2', name: 'ING' }) ];
	const accounts = [
		makeAccount(),
		makeAccount({ id: 'account-2', name: 'Titoli', type: 'brokerage', openingBalance: 0 }),
		makeAccount({ id: 'account-3', name: 'Conto Arancio', institutionId: 'institution-2' })
	];

	// € 22,00 gross with € 8,00 withheld, paid on 15/09/2026
	const dividend = makeDividend();

	const credit = (overrides: Partial<Transaction> = {}): Transaction => {
		return makeTransaction({ id: 'credit', accountId: 'account-1', date: '2026-09-16', amount: 1400, categoryId: 'dividends', ...overrides });
	};

	const matchWith = (transactions: Transaction[], windowDays = 5) => {
		return matchDividendsToTransactions(withRecords({ institutions, accounts, securities: [ makeSecurity() ], dividends: [ dividend ], transactions }), windowDays);
	};

	it('pairs a dividend with the transaction that credited its net', () => {
		const matching = matchWith([ credit() ]);

		expect(matching.transactionByDividend.get('dividend-1')).toBe('credit');
		expect(matching.dividendByTransaction.get('credit')).toBe('dividend-1');
		expect(matching.unmatchedDividends).toHaveLength(0);
	});

	it('refuses the gross, a transaction before the dividend, one past the window and one at another institution', () => {
		expect(matchWith([ credit({ amount: 2200 }) ]).unmatchedDividends).toHaveLength(1);
		expect(matchWith([ credit({ date: '2026-09-14' }) ]).unmatchedDividends).toHaveLength(1);
		expect(matchWith([ credit({ date: '2026-09-21' }) ]).unmatchedDividends).toHaveLength(1);
		expect(matchWith([ credit({ accountId: 'account-3' }) ]).unmatchedDividends).toHaveLength(1);
	});

	it('reads only the transactions whose category carries the dividends role', () => {
		const matching = matchWith([ credit({ categoryId: 'interest' }) ]);

		expect(matching.unmatchedDividends).toHaveLength(1);
		expect(matching.unmatchedTransactions).toHaveLength(0);
	});

	it('is what the Matched column of the Dividends tab names', () => {
		const document = withRecords({ institutions, accounts, securities: [ makeSecurity() ], dividends: [ dividend ], transactions: [ credit() ] });
		const matching = deriveMatching({ document, preferences: DEFAULT_PREFERENCES });

		expect(matchedDividendDates(document, matching).get('dividend-1')).toBe('2026-09-16');
	});
});

describe('payslips against salary transactions', () => {
	const salary = (overrides: Partial<Transaction> = {}): Transaction => {
		return makeTransaction({
			id: 'pay',
			date: '2026-08-01',
			amount: 210000,
			categoryId: 'salary',
			...overrides
		});
	};

	it('pairs a payslip with a payment in the month after its own', () => {
		const document = withRecords({
			accounts: [ makeAccount() ],
			contracts: [ makeContract() ],
			payslips: [ makePayslip() ],
			transactions: [ salary() ]
		});

		const matching = matchPayslipsToSalaries(document);

		expect(matching.transactionByPayslip.get('payslip-1')).toBe('pay');
		expect(matching.payslipByTransaction.get('pay')?.id).toBe('payslip-1');
	});

	it('pairs a payslip with a payment in its own month', () => {
		const document = withRecords({
			accounts: [ makeAccount() ],
			contracts: [ makeContract() ],
			payslips: [ makePayslip() ],
			transactions: [ salary({ date: '2026-07-27' }) ]
		});

		expect(matchPayslipsToSalaries(document).unmatchedPayslips).toHaveLength(0);
	});

	it('leaves a payment two months later unpaired, the window being a whole month and not a number of days', () => {
		const document = withRecords({
			accounts: [ makeAccount() ],
			contracts: [ makeContract() ],
			payslips: [ makePayslip() ],
			transactions: [ salary({ date: '2026-09-01' }) ]
		});

		const matching = matchPayslipsToSalaries(document);

		expect(matching.unmatchedPayslips).toHaveLength(1);
		expect(matching.unmatchedTransactions).toHaveLength(1);
	});

	it('pairs a negative net payment against a debit of the same amount, nothing here special-casing a sign', () => {
		const document = withRecords({
			accounts: [ makeAccount() ],
			contracts: [ makeContract() ],
			payslips: [ makePayslip({ netPayment: -12500 }) ],
			transactions: [ salary({ amount: -12500 }) ]
		});

		expect(matchPayslipsToSalaries(document).unmatchedPayslips).toHaveLength(0);
	});

	it('measures nearest from the first day of the payslip’s month, so the earlier of two payments is taken', () => {
		const document = withRecords({
			accounts: [ makeAccount() ],
			contracts: [ makeContract() ],
			payslips: [ makePayslip() ],
			transactions: [
				salary({ id: 'late', date: '2026-08-01', insertionSeq: 2 }),
				salary({ id: 'early', date: '2026-07-31', insertionSeq: 1 })
			]
		});

		expect(matchPayslipsToSalaries(document).transactionByPayslip.get('payslip-1')).toBe('early');
	});

	it('walks the payslips of every contract together, a transaction carrying no employer', () => {
		const payslips: Payslip[] = [
			makePayslip({ id: 'second-employer', contractId: 'contract-2' }),
			makePayslip({ id: 'first-employer' })
		];

		const document = withRecords({
			accounts: [ makeAccount() ],
			contracts: [ makeContract(), makeContract({ id: 'contract-2', name: 'Another employer' }) ],
			payslips,
			transactions: [
				salary({ id: 'later', date: '2026-08-02', insertionSeq: 2 }),
				salary({ id: 'earlier', date: '2026-08-01', insertionSeq: 1 })
			]
		});

		const matching = matchPayslipsToSalaries(document);

		// "Another employer" sorts before "Employer", so its payslip is walked first and takes the earlier payment
		expect(matching.transactionByPayslip.get('second-employer')).toBe('earlier');
		expect(matching.transactionByPayslip.get('first-employer')).toBe('later');
		expect(matching.unmatchedPayslips).toHaveLength(0);
	});

	it('orders the walk by year, then month, then label with the unlabelled payslip first', () => {
		const ordered = sortPayslipsForMatching([
			makePayslip({ id: 'december-thirteenth', month: 12, label: '13th' }),
			makePayslip({ id: 'next-january', year: 2027, month: 1 }),
			makePayslip({ id: 'december', month: 12, label: null }),
			makePayslip({ id: 'november', month: 11 })
		], [ makeContract() ]);

		expect(ordered.map((payslip) => {
			return payslip.id;
		})).toEqual([ 'november', 'december', 'december-thirteenth', 'next-january' ]);
	});
});

describe('pension credits against the figures of a contribution period', () => {
	const credit = (id: string, amount: number, date = '2026-08-07', insertionSeq = 1): Transaction => {
		return makeTransaction({ id, accountId: 'account-1', date, amount, categoryId: 'pension-fund-contribution', insertionSeq });
	};

	// The key a period is claimed under reads its contract, its year and its first month, so the payslips need not be repeated here
	const period = (startMonth = 7, year = 2026, contractId = 'contract-1'): PensionPeriod => {
		return { contractId, year, startMonth, endMonth: startMonth, payslips: [] };
	};

	it('pairs each of the three figures with its own credit', () => {
		const document = withRecords({
			accounts: [ makeAccount() ],
			contracts: [ makeContract() ],
			payslips: [ makePayslip() ],
			transactions: [ credit('employee', 5000), credit('employer', 5000, '2026-08-07', 2), credit('tfr', 20000, '2026-08-07', 3) ]
		});

		const matching = matchPensionContributions(document, 1, 1);

		expect(matching.transactionByFigure.get(pensionFigureKey(period(), 'employee'))).toBe('employee');
		expect(matching.transactionByFigure.get(pensionFigureKey(period(), 'employer'))).toBe('employer');
		expect(matching.transactionByFigure.get(pensionFigureKey(period(), 'severance'))).toBe('tfr');
		expect(matching.unmatchedFigures).toHaveLength(0);
		expect(matching.unmatchedTransactions).toHaveLength(0);
	});

	it('takes no part for a sum of zero, and does not report it', () => {
		const document = withRecords({
			accounts: [ makeAccount() ],
			contracts: [ makeContract() ],
			payslips: [ makePayslip({ employeeContribution: 0, employerContribution: 0, severanceContribution: 20000 }) ],
			transactions: [ credit('tfr', 20000) ]
		});

		const matching = matchPensionContributions(document, 1, 1);

		expect(matching.unmatchedFigures).toHaveLength(0);
		expect(matching.unmatchedTransactions).toHaveLength(0);
	});

	it('walks employee, then employer, then severance within one period', () => {
		const document = withRecords({
			accounts: [ makeAccount() ],
			contracts: [ makeContract() ],
			payslips: [ makePayslip({ employeeContribution: 5000, employerContribution: 5000, severanceContribution: 0 }) ],
			transactions: [ credit('later', 5000, '2026-08-08', 2), credit('earlier', 5000, '2026-08-07', 1) ]
		});

		const matching = matchPensionContributions(document, 1, 1);

		expect(matching.transactionByFigure.get(pensionFigureKey(period(), 'employee'))).toBe('earlier');
		expect(matching.transactionByFigure.get(pensionFigureKey(period(), 'employer'))).toBe('later');
	});

	it('reports a figure with no credit and a credit no figure claimed, each on its own side', () => {
		const document = withRecords({
			accounts: [ makeAccount() ],
			contracts: [ makeContract() ],
			payslips: [ makePayslip({ employeeContribution: 5000, employerContribution: 0, severanceContribution: 0 }) ],
			transactions: [ credit('stray', 9999) ]
		});

		const matching = matchPensionContributions(document, 1, 1);

		expect(matching.unmatchedFigures.map((figure) => {
			return figure.figure;
		})).toEqual([ 'employee' ]);
		expect(matching.unmatchedTransactions.map((transaction) => {
			return transaction.id;
		})).toEqual([ 'stray' ]);
	});

	// The quarter of §11.6: one credit per heading in April, carrying January, February and March together
	const quarter = (): Payslip[] => {
		return [ 1, 2, 3 ].map((month) => {
			return makePayslip({
				id: `payslip-${month}`,
				month,
				employeeContribution: 5000,
				employerContribution: 4100,
				severanceContribution: 20000
			});
		});
	};

	it('pairs one quarterly credit per heading with the three months it was paid on', () => {
		const document = withRecords({
			accounts: [ makeAccount() ],
			contracts: [ makeContract() ],
			payslips: quarter(),
			transactions: [
				credit('employee', 15000, '2026-04-07'),
				credit('employer', 12300, '2026-04-07', 2),
				credit('tfr', 60000, '2026-04-07', 3)
			]
		});

		const matching = matchPensionContributions(document, 3, 1);

		expect(matching.transactionByFigure.get(pensionFigureKey(period(1), 'employee'))).toBe('employee');
		expect(matching.transactionByFigure.get(pensionFigureKey(period(1), 'employer'))).toBe('employer');
		expect(matching.transactionByFigure.get(pensionFigureKey(period(1), 'severance'))).toBe('tfr');
		expect(matching.unmatchedFigures).toHaveLength(0);
		expect(matching.unmatchedTransactions).toHaveLength(0);
	});

	it('leaves the same file unmatched on both sides when the period is a month', () => {
		const document = withRecords({
			accounts: [ makeAccount() ],
			contracts: [ makeContract() ],
			payslips: quarter(),
			transactions: [ credit('employee', 15000, '2026-04-07') ]
		});

		const matching = matchPensionContributions(document, 1, 1);

		// Three months of three headings, none of which carries the quarter's own figure
		expect(matching.unmatchedFigures).toHaveLength(9);
		expect(matching.unmatchedTransactions).toHaveLength(1);
	});

	it('reports the whole quarter, once, when its credit never arrived', () => {
		const document = withRecords({
			accounts: [ makeAccount() ],
			contracts: [ makeContract() ],
			payslips: quarter(),
			transactions: [ credit('employer', 12300, '2026-04-07'), credit('tfr', 60000, '2026-04-07', 2) ]
		});

		const matching = matchPensionContributions(document, 3, 1);

		expect(matching.unmatchedFigures).toHaveLength(1);
		expect(matching.unmatchedFigures[0].figure).toBe('employee');
		expect(matching.unmatchedFigures[0].amount).toBe(15000);
		expect(matching.unmatchedFigures[0].period.startMonth).toBe(1);
		expect(matching.unmatchedFigures[0].period.endMonth).toBe(3);
	});

	it('opens the window on the period and closes it at the end of the month after it', () => {
		const payslips = [ 10, 11, 12 ].map((month) => {
			return makePayslip({ id: `payslip-${month}`, month, employeeContribution: 5000, employerContribution: 0, severanceContribution: 0 });
		});

		const document = withRecords({
			accounts: [ makeAccount() ],
			contracts: [ makeContract() ],
			payslips,
			transactions: [ credit('january', 15000, '2027-01-31') ]
		});

		expect(matchPensionContributions(document, 3, 1).unmatchedFigures).toHaveLength(0);

		const late = withRecords({
			accounts: [ makeAccount() ],
			contracts: [ makeContract() ],
			payslips,
			transactions: [ credit('february', 15000, '2027-02-01') ]
		});

		expect(matchPensionContributions(late, 3, 1).unmatchedFigures).toHaveLength(1);

		// A fund allowed two months has until the end of February, and not a day of March
		expect(matchPensionContributions(late, 3, 2).unmatchedFigures).toHaveLength(0);

		const later = withRecords({
			accounts: [ makeAccount() ],
			contracts: [ makeContract() ],
			payslips,
			transactions: [ credit('march', 15000, '2027-03-01') ]
		});

		expect(matchPensionContributions(later, 3, 2).unmatchedFigures).toHaveLength(1);
	});

	it('keeps each quarter on its own credit when a longer delay makes two windows overlap on equal figures', () => {
		const document = withRecords({
			accounts: [ makeAccount() ],
			contracts: [ makeContract() ],
			payslips: [ 1, 2, 3, 4, 5, 6 ].map((month) => {
				return makePayslip({ id: `payslip-${month}`, month, employeeContribution: 5000, employerContribution: 0, severanceContribution: 0 });
			}),
			transactions: [ credit('first', 15000, '2026-05-20'), credit('second', 15000, '2026-06-30', 2) ]
		});

		const matching = matchPensionContributions(document, 3, 3);

		expect(matching.transactionByFigure.get(pensionFigureKey(period(1), 'employee'))).toBe('first');
		expect(matching.transactionByFigure.get(pensionFigureKey(period(4), 'employee'))).toBe('second');
	});

	it('pays a period on as a whole, a thirteenth month included', () => {
		const document = withRecords({
			accounts: [ makeAccount() ],
			contracts: [ makeContract() ],
			payslips: [
				makePayslip({ id: 'december', month: 12, employeeContribution: 5000, employerContribution: 0, severanceContribution: 0 }),
				makePayslip({ id: 'thirteenth', month: 12, label: '13th', employeeContribution: 2000, employerContribution: 0, severanceContribution: 0 })
			],
			transactions: [ credit('together', 7000, '2027-01-07') ]
		});

		const matching = matchPensionContributions(document, 1, 1);

		expect(matching.transactionByFigure.get(pensionFigureKey(period(12), 'employee'))).toBe('together');
		expect(matching.unmatchedFigures).toHaveLength(0);
	});

	it('groups by contract, by year and by block of months anchored to the start of the year', () => {
		const periods = groupPayslipsIntoPeriods([
			makePayslip({ id: 'march', month: 3 }),
			makePayslip({ id: 'april', month: 4 }),
			makePayslip({ id: 'february', month: 2 }),
			makePayslip({ id: 'other-contract', month: 2, contractId: 'contract-2' }),
			makePayslip({ id: 'next-year', year: 2027, month: 2 })
		], 3);

		expect(periods.map((one) => {
			return [ one.contractId, one.year, one.startMonth, one.endMonth, one.payslips.map((payslip) => {
				return payslip.id;
			}) ];
		})).toEqual([
			[ 'contract-1', 2026, 1, 3, [ 'march', 'february' ] ],
			[ 'contract-1', 2026, 4, 6, [ 'april' ] ],
			[ 'contract-2', 2026, 1, 3, [ 'other-contract' ] ],
			[ 'contract-1', 2027, 1, 3, [ 'next-year' ] ]
		]);
	});
});

describe('what the Matched column names', () => {
	it('names the counterpart account, the security and the payslip, each on the row that paired', () => {
		const trade: Trade = makeTrade({ id: 'trade-1', date: '2026-08-06' });

		const document = withRecords({
			institutions: [ makeInstitution() ],
			accounts: [
				makeAccount(),
				makeAccount({ id: 'account-2', name: 'Titoli', type: 'brokerage', openingBalance: 0 }),
				makeAccount({ id: 'account-3', name: 'Conto Arancio' })
			],
			securities: [ makeSecurity() ],
			trades: [ trade ],
			contracts: [ makeContract() ],
			payslips: [ makePayslip({ label: '13th' }) ],
			transactions: [
				leg('out', 'account-1', '2026-08-05', -200000),
				leg('in', 'account-3', '2026-08-05', 200000, 2),
				makeTransaction({
					id: 'settlement',
					accountId: 'account-1',
					date: '2026-08-07',
					amount: -tradeSettlement(trade),
					categoryId: 'securities-purchase',
					insertionSeq: 3
				}),
				makeTransaction({
					id: 'pay',
					accountId: 'account-1',
					date: '2026-08-01',
					amount: 210000,
					categoryId: 'salary',
					insertionSeq: 4
				}),
				makeTransaction({
					id: 'commission',
					accountId: 'account-1',
					date: '2026-08-09',
					amount: -trade.fees,
					categoryId: 'bank-fees',
					insertionSeq: 5
				})
			]
		});

		const matching = deriveMatching({ document, preferences: DEFAULT_PREFERENCES });
		const names = describeMatchedTransactions({ document, matching, translator });

		expect(names.get('out')).toBe('Fineco · Conto Arancio');
		expect(names.get('in')).toBe('Fineco · Conto Corrente');
		expect(names.get('settlement')).toBe('SWDA');
		expect(names.get('commission')).toBe('SWDA');
		expect(names.get('pay')).toBe('07/2026 · 13th');

		// The trade names the transaction that settled it, never the one its commission is
		expect(matchedTradeDates(document, matching).get('trade-1')).toBe('2026-08-07');
	});

	it('names nothing on a row nothing paired with', () => {
		const document = withRecords({
			accounts: [ makeAccount() ],
			transactions: [ leg('alone', 'account-1', '2026-08-05', -200000) ]
		});

		const matching = deriveMatching({ document, preferences: DEFAULT_PREFERENCES });

		expect(describeMatchedTransactions({ document, matching, translator }).get('alone')).toBeUndefined();
	});
});
