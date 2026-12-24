import { describe, expect, it } from 'vitest';
import {
	makeAccount,
	makeContract,
	makeDividend,
	makeInstitution,
	makePrice,
	makeSeededDocument,
	makeSecurity,
	makeTrade,
	makeTransaction
} from '../testUtils';
import { createSpiccioliTranslator } from 'src/i18n/Translations';
import { runChecks } from 'src/logic/checks/Checks';
import { deriveMatching } from 'src/logic/checks/Matching';
import { createFormatter } from 'src/logic/format/Formatter';
import { DEFAULT_PREFERENCES } from 'src/logic/preferences/Preferences';
import {
	accountStepId,
	deriveUpdateSteps,
	findStep,
	measureUpdate,
	nextStepToDo,
	openUpdateStep,
	settleUpdateRun,
	skipUpdateStep,
	startUpdateRun,
	summariseUpdate,
	undoStepSkip,
	type UpdateRun,
	type UpdateStep
} from 'src/logic/update/UpdateSteps';
import type { LedgerDocument, Transaction } from 'src/types/LedgerTypes';

/**
 * The steps of an update, read through the real checks and pairings rather than through counts made up for them: what a step
 * says is only right if it is what the Checks screen says too.
 */

const TODAY = '2026-08-18';
const CASH = accountStepId('account-1');
const BROKERAGE = accountStepId('account-2');

const ledger = (records: Partial<LedgerDocument> = {}): LedgerDocument => {
	return {
		...makeSeededDocument(),
		institutions: [ makeInstitution() ],
		accounts: [ makeAccount(), makeAccount({ id: 'account-2', name: 'Dossier titoli', type: 'brokerage', openingBalance: 0, actualBalance: 0 }) ],
		...records
	};
};

const stepsOf = (run: UpdateRun, document: LedgerDocument): UpdateStep[] => {
	const preferences = DEFAULT_PREFERENCES;
	const matching = deriveMatching({ document, preferences });

	return deriveUpdateSteps({
		run,
		document,
		matching,
		results: runChecks({
			document,
			preferences,
			matching,
			translator: createSpiccioliTranslator('en'),
			formatter: createFormatter(preferences),
			today: TODAY
		})
	});
};

const step = (run: UpdateRun, document: LedgerDocument, id: string): UpdateStep => {
	const found = findStep(stepsOf(run, document), id);

	if(!found) {
		throw Error(`No step called ${id}`);
	}

	return found;
};

// A balance counts for as long as the account still holds it, so what was saved is what the account in these tests is given
const withSavedBalance = (run: UpdateRun, balance = 100000): UpdateRun => {
	return { ...run, savedBalances: new Map(run.savedBalances).set('account-1', balance) };
};

const purchasePayment = (overrides: Partial<Transaction> = {}): Transaction => {
	return makeTransaction({ id: 'payment', categoryId: 'securities-purchase', description: 'ACQUISTO TITOLI', amount: -50000, ...overrides });
};

describe('the list', () => {
	it('works through institutions by name, cash before brokerage, and leaves the money nobody holds for last', () => {
		const document = ledger({
			institutions: [ makeInstitution({ id: 'z', name: 'Zeta' }), makeInstitution({ id: 'a', name: 'Alfa' }) ],
			accounts: [
				makeAccount({ id: 'wallet', institutionId: null, type: 'cash', openingDate: '2000-01-01' }),
				makeAccount({ id: 'zeta', institutionId: 'z' }),
				makeAccount({ id: 'alfa-titoli', institutionId: 'a', type: 'brokerage', openingDate: '2001-01-01' }),
				makeAccount({ id: 'alfa-new', institutionId: 'a', openingDate: '2020-01-01' }),
				makeAccount({ id: 'alfa-old', institutionId: 'a', openingDate: '2010-01-01' }),
				makeAccount({ id: 'alfa-closed', institutionId: 'a', closingDate: '2020-01-01' })
			]
		});

		expect(stepsOf(startUpdateRun(document), document).map((entry) => {
			return entry.id;
		})).toEqual([
			...[ 'alfa-old', 'alfa-new', 'alfa-titoli', 'zeta', 'wallet' ].map(accountStepId),
			'categories',
			'receipts',
			'checks'
		]);
	});

	it('has prices only while something is held and payslips only while there is a contract', () => {
		const holding = ledger({ securities: [ makeSecurity() ], trades: [ makeTrade() ], contracts: [ makeContract() ] });
		const sold = ledger({
			securities: [ makeSecurity() ],
			trades: [ makeTrade(), makeTrade({ id: 'trade-2', kind: 'sale', insertionSeq: 2 }) ]
		});
		const idsIn = (document: LedgerDocument): string[] => {
			return stepsOf(startUpdateRun(document), document).map((entry) => {
				return entry.id;
			});
		};

		expect(idsIn(holding)).toEqual([ CASH, BROKERAGE, 'prices', 'payslips', 'categories', 'receipts', 'checks' ]);
		expect(idsIn(sold)).not.toContain('prices');
	});
});

describe('a cash account', () => {
	it('is not done by a balance that already matched before the update', () => {
		const document = ledger();

		expect(step(startUpdateRun(document), document, CASH)).toMatchObject({ state: 'to-do', isUntouched: true, difference: 0 });
	});

	it('is done once a balance saved in the update matches, with nothing imported at all', () => {
		const document = ledger();

		expect(step(withSavedBalance(startUpdateRun(document)), document, CASH).state).toBe('done');
	});

	it('states what it is off by, and completes itself when the missing row arrives', () => {
		const before = ledger({ accounts: [ makeAccount({ actualBalance: 95750 }) ] });
		const run = withSavedBalance(startUpdateRun(before), 95750);

		expect(step(run, before, CASH)).toMatchObject({ state: 'mismatch', difference: -4250, derivedBalance: 100000 });

		const after = { ...before, transactions: [ makeTransaction() ] };

		expect(step(run, after, CASH)).toMatchObject({ state: 'done', addedCount: 1, latestDate: '2026-08-08' });

		// Done is read from the file, so it goes back the moment the file stops bearing it out
		expect(step(run, before, CASH).state).toBe('mismatch');
	});

	it('is to do again once the balance is no longer the one that was saved, and done again when it comes back', () => {
		const saved = ledger();
		const run = withSavedBalance(startUpdateRun(saved));
		const undone = ledger({ accounts: [ makeAccount({ actualBalance: 0 }) ] });

		expect(step(run, undone, CASH)).toMatchObject({ state: 'to-do', isBalanceSaved: false });
		expect(step(run, saved, CASH).state).toBe('done');
	});

	it('goes on saying what it is off by while it is skipped, and completing it makes it done', () => {
		const before = ledger({ accounts: [ makeAccount({ actualBalance: 95750 }) ] });
		const saved = withSavedBalance(startUpdateRun(before), 95750);
		const run = skipUpdateStep(saved, step(saved, before, CASH));

		expect(step(run, before, CASH)).toMatchObject({ state: 'skipped', difference: -4250 });
		expect(step(run, { ...before, transactions: [ makeTransaction() ] }, CASH).state).toBe('done');
		expect(step(undoStepSkip(run, CASH), before, CASH).state).toBe('mismatch');
	});

	it('keeps its skip when transactions arrive, the file having no sign that the bank holds more', () => {
		const before = ledger();
		const started = startUpdateRun(before);
		const run = skipUpdateStep(started, step(started, before, CASH));

		expect(step(run, { ...before, transactions: [ makeTransaction() ] }, CASH).state).toBe('skipped');
	});
});

describe('a brokerage account', () => {
	it('counts the payments at its institution that nothing accounts for, and is done when they are', () => {
		const before = ledger({ securities: [ makeSecurity() ], transactions: [ purchasePayment() ] });
		const run = startUpdateRun(before);

		expect(step(run, before, BROKERAGE)).toMatchObject({ state: 'to-do', outstanding: 1, isUntouched: false });

		// One share at 500,00, the fee being no part of what the payment is paired against
		const after = { ...before, trades: [ makeTrade({ quantity: 1000000, unitPrice: 5000000 }) ] };

		expect(step(run, after, BROKERAGE)).toMatchObject({ state: 'done', outstanding: 0, addedCount: 1 });
	});

	it('does not count a payment made at another institution', () => {
		const document = ledger({
			institutions: [ makeInstitution(), makeInstitution({ id: 'other', name: 'Directa' }) ],
			accounts: [ makeAccount({ institutionId: 'other' }), makeAccount({ id: 'account-2', type: 'brokerage' }) ],
			transactions: [ purchasePayment() ]
		});

		expect(step(startUpdateRun(document), document, BROKERAGE)).toMatchObject({ outstanding: 0, isUntouched: true, state: 'to-do' });
	});

	it('lapses its skip when a payment arrives after it was skipped', () => {
		const before = ledger();
		const started = startUpdateRun(before);
		const run = skipUpdateStep(started, step(started, before, BROKERAGE));

		expect(step(run, before, BROKERAGE).state).toBe('skipped');
		expect(step(run, { ...before, transactions: [ purchasePayment() ] }, BROKERAGE).state).toBe('to-do');
	});
});

describe('the steps that follow', () => {
	it('are not done before every cash account has been dealt with, except the prices', () => {
		const document = ledger({ securities: [ makeSecurity() ], trades: [ makeTrade() ], prices: [ makePrice() ], contracts: [ makeContract() ] });
		const started = startUpdateRun(document);

		expect(step(started, document, 'prices').state).toBe('done');

		for(const id of [ 'payslips', 'categories', 'receipts' ]) {
			expect(step(started, document, id)).toMatchObject({ state: 'to-do', outstanding: 0, isWaitingForAccounts: true });
		}

		const skipped = skipUpdateStep(started, step(started, document, CASH));

		for(const id of [ 'payslips', 'categories', 'receipts' ]) {
			expect(step(skipped, document, id).state).toBe('done');
		}
	});

	it('are let through by a balance that was saved and does not match', () => {
		const document = ledger({ accounts: [ makeAccount({ actualBalance: 1 }) ] });
		const run = withSavedBalance(startUpdateRun(document), 1);

		expect(step(run, document, 'categories').state).toBe('done');
		expect(step(run, document, 'checks')).toMatchObject({ state: 'to-do', outstanding: 1 });
	});

	it('count what the checks count, over the whole file', () => {
		const document = ledger({
			securities: [ makeSecurity() ],
			trades: [ makeTrade() ],
			contracts: [ makeContract() ],
			transactions: [
				makeTransaction({ id: 'none', categoryId: null }),
				makeTransaction({ id: 'salary', categoryId: 'salary', amount: 200000, insertionSeq: 2 })
			]
		});
		const run = startUpdateRun(document);

		expect(step(run, document, 'prices').outstanding).toBe(1);
		expect(step(run, document, 'payslips').outstanding).toBe(1);
		expect(step(run, document, 'categories').outstanding).toBe(1);
	});
});

describe('moving on', () => {
	const document = ledger();
	const started = startUpdateRun(document);
	const steps = stepsOf(started, document);
	const [ cash ] = steps;

	it('opens the next step to do when the open one is completed, and says which was', () => {
		const run = withSavedBalance(openUpdateStep(started, cash));
		const settled = settleUpdateRun(run, stepsOf(run, document));

		expect(settled.open?.stepId).toBe(BROKERAGE);
		expect(settled.justCompletedStepId).toBe(CASH);

		// Settling is idempotent, or the list would run through itself
		expect(settleUpdateRun(settled, stepsOf(settled, document))).toBe(settled);
	});

	it('moves on from a skip without calling it completed', () => {
		const run = skipUpdateStep(openUpdateStep(started, cash), cash);
		const settled = settleUpdateRun(run, stepsOf(run, document));

		expect(settled.open?.stepId).toBe(BROKERAGE);
		expect(settled.justCompletedStepId).toBeUndefined();
	});

	it('leaves a done step open when it was opened by hand, and moves on if it is undone and completed again', () => {
		const saved = withSavedBalance(started);
		const run = openUpdateStep(saved, step(saved, document, CASH));

		expect(settleUpdateRun(run, stepsOf(run, document))).toBe(run);

		const broken = { ...document, transactions: [ makeTransaction() ] };
		const undone = settleUpdateRun(run, stepsOf(run, broken));

		expect(undone.open).toEqual({ stepId: CASH, seen: 'mismatch' });
		expect(settleUpdateRun(undone, stepsOf(undone, document)).open?.stepId).toBe(BROKERAGE);
	});

	it('goes round from the top, and opens nothing once there is nothing to do', () => {
		const skipping = [ BROKERAGE, 'categories', 'receipts', 'checks' ].reduce((run, id) => {
			return skipUpdateStep(run, step(run, document, id));
		}, started);

		expect(nextStepToDo(stepsOf(skipping, document), 'checks')?.id).toBe(CASH);

		const finished = withSavedBalance(skipping);

		expect(nextStepToDo(stepsOf(finished, document))).toBeUndefined();

		// The three that were skipped with nothing outstanding are done now that the accounts are, and only the broker is a skip
		expect(measureUpdate(stepsOf(finished, document))).toEqual({ done: 4, skipped: 1, toGo: 0, handled: 5, total: 5 });
	});

	it('moves on when the account behind the open step is closed', () => {
		const run = openUpdateStep(started, cash);
		const closed = { ...document, accounts: [ makeAccount({ closingDate: '2026-08-01' }), ...document.accounts.slice(1) ] };

		expect(settleUpdateRun(run, stepsOf(run, closed)).open?.stepId).toBe(BROKERAGE);
	});
});

describe('the summary', () => {
	it('counts what was added and not what was already there or was corrected', () => {
		const before = ledger({ transactions: [ makeTransaction() ], prices: [ makePrice() ] });
		const after = {
			...before,
			transactions: [ makeTransaction({ description: 'corrected' }), makeTransaction({ id: 'new', insertionSeq: 2 }) ],
			trades: [ makeTrade() ],
			dividends: [ makeDividend() ],
			prices: [ makePrice({ value: 1 }), makePrice({ date: '2026-08-09' }) ]
		};

		expect(summariseUpdate(before, after)).toEqual({ transactions: 1, trades: 1, dividends: 1, prices: 1, payslips: 0 });
	});
});
