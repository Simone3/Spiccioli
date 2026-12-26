import { compareNames, indexInstitutions, isAccountClosed, isCashAccountType } from 'src/logic/accounts/Accounts';
import { sumAccountBalances, type CheckId, type CheckResult } from 'src/logic/checks/Checks';
import type { DerivedMatching } from 'src/logic/checks/Matching';
import { walkPositions } from 'src/logic/investments/Holdings';
import type { Account, Cents, Institution, IsoDate, LedgerDocument, LedgerId, Price } from 'src/types/LedgerTypes';

/**
 * What an update is made of, and where each part of it stands ([§17]).
 *
 * **Everything a step says is read from the file**, against the file as it was when the update started: what was added, what a
 * balance is off by, what is still missing. The two things the file cannot say — that a balance was read today, and that there
 * was nothing to do — are what the run holds, along with the step that is open. **None of it is ever stored** ([§17.1]).
 *
 * **Done is derived and never ticked**, so a step stops being done the moment the file stops bearing it out.
 *
 * The counts of the last five steps are the checks' own, handed in rather than worked out a second time here.
 */

// The five steps that follow the accounts, in the order they are listed in
export const FOLLOWING_STEP_KINDS = [ 'prices', 'payslips', 'categories', 'receipts', 'checks' ] as const;

export type FollowingStepKind = typeof FOLLOWING_STEP_KINDS[number];

/**
 * Where a step stands. **The first that applies**: a skipped step that was completed is done, and a skipped account whose
 * balance is off is skipped.
 */
export type UpdateStepState = 'done' | 'skipped' | 'mismatch' | 'to-do';

interface UpdateStepBase {
	id: string;
	state: UpdateStepState;

	// How much the step finds left to do, which is what a skip is measured against. Always 0 on a cash account.
	outstanding: number;

	// Whether the step has nothing to show for itself, which is what its skip button is worded by
	isUntouched: boolean;
}

export interface CashAccountStep extends UpdateStepBase {
	kind: 'cash';
	account: Account;

	// Undefined on a "cash" account, which is held by nobody
	institution: Institution | undefined;

	// How many transactions the account holds that it did not hold when the update started
	addedCount: number;

	// The day of its latest transaction, or undefined where it has none
	latestDate: IsoDate | undefined;

	isBalanceSaved: boolean;

	// What the opening balance and the transactions come to, which is what check 16 compares
	derivedBalance: Cents;

	// The balance last saved less the derived one, carrying the sign of the money the transactions are missing
	difference: Cents;
}

export interface BrokerageAccountStep extends UpdateStepBase {
	kind: 'brokerage';
	account: Account;
	institution: Institution | undefined;

	// How many trades and dividends the account holds that it did not hold when the update started
	addedCount: number;

	// The day of its latest trade, or undefined where it has none
	latestDate: IsoDate | undefined;
}

export interface FollowingStep extends UpdateStepBase {
	kind: FollowingStepKind;

	// Whether a cash account is still to be dealt with, which keeps a count of zero from meaning anything yet
	isWaitingForAccounts: boolean;
}

export type UpdateStep = CashAccountStep | BrokerageAccountStep | FollowingStep;

/** An update in progress. It lives in memory, is replaced and never mutated, and ends with the file. */
export interface UpdateRun {

	// The file as it was when the update started, which every count of what was added is taken against
	startedFrom: LedgerDocument;

	// What was saved from the update itself as each account's balance. It counts for as long as the account still holds it, which
	// is what has undoing one on History take it back from the update as well ([§17.2]).
	savedBalances: ReadonlyMap<LedgerId, Cents>;

	// What each skipped step had outstanding when it was skipped, by step
	skips: ReadonlyMap<string, number>;

	// The step that is open, with the state it was last seen in: completing it is a change of that state and not the state itself,
	// so a step that was already done when it was opened stays open
	open: { stepId: string; seen: UpdateStepState } | undefined;

	// The open step that has just been completed, until the list has been seen again
	justCompletedStepId: string | undefined;
}

export interface UpdateStepsOptions {
	run: UpdateRun;
	document: LedgerDocument;
	results: readonly CheckResult[];
	matching: DerivedMatching;
}

/** What an update brought into the file, which is what the screen says once it is over. */
export interface UpdateSummary {
	transactions: number;
	trades: number;
	dividends: number;
	prices: number;
	payslips: number;
}

/** How far an update has got. */
export interface UpdateProgress {
	done: number;
	skipped: number;
	toGo: number;

	// Done and skipped together, out of every step there is
	handled: number;
	total: number;
}

/**
 * The step of one account.
 * @param accountId The account.
 * @returns What its step is called by.
 */
export const accountStepId = (accountId: LedgerId): string => {
	return `account:${accountId}`;
};

/**
 * Says whether a step needs nothing more from the user.
 * @param step The step.
 * @returns Whether it is done or skipped.
 */
export const isStepHandled = (step: UpdateStep): boolean => {
	return step.state === 'done' || step.state === 'skipped';
};

/**
 * Says whether a step belongs to an account rather than being one of the five that follow.
 * @param step The step.
 * @returns Whether it does.
 */
export const isAccountStep = (step: UpdateStep): step is CashAccountStep | BrokerageAccountStep => {
	return step.kind === 'cash' || step.kind === 'brokerage';
};

/**
 * Orders the open accounts the way they are worked through: institution by institution, the cash side of each before its
 * brokerage side, and the accounts nobody holds last ([§17.2]).
 * @param document The ledger.
 * @returns The open accounts, ordered.
 */
const orderAccounts = (document: LedgerDocument): Account[] => {
	const institutions = indexInstitutions(document.institutions);

	const nameOf = (account: Account): string | undefined => {
		return account.institutionId === null ? undefined : institutions.get(account.institutionId)?.name;
	};

	return document.accounts.filter((account) => {
		return !isAccountClosed(account);
	}).sort((first, second) => {
		const firstName = nameOf(first);
		const secondName = nameOf(second);

		if(firstName === undefined || secondName === undefined) {
			if(firstName !== secondName) {
				return firstName === undefined ? 1 : -1;
			}
		}
		else {
			const byInstitution = compareNames(firstName, secondName);

			if(byInstitution !== 0) {
				return byInstitution;
			}
		}

		if(isCashAccountType(first.type) !== isCashAccountType(second.type)) {
			return isCashAccountType(first.type) ? -1 : 1;
		}

		if(first.openingDate !== second.openingDate) {
			return first.openingDate < second.openingDate ? -1 : 1;
		}

		return compareNames(first.name, second.name);
	});
};

interface AccountRecord {
	id: LedgerId;
	accountId: LedgerId;
	date: IsoDate;
}

// What one account holds that it did not hold before. A record moved here from another account counts, the account not having held it.
const countAdded = (accountId: LedgerId, records: readonly AccountRecord[], before: readonly AccountRecord[]): number => {
	const held = new Set(before.filter((record) => {
		return record.accountId === accountId;
	}).map((record) => {
		return record.id;
	}));

	return records.filter((record) => {
		return record.accountId === accountId && !held.has(record.id);
	}).length;
};

const latestDateOf = (accountId: LedgerId, records: readonly AccountRecord[]): IsoDate | undefined => {
	let latest: IsoDate | undefined;

	for(const record of records) {
		if(record.accountId === accountId && (latest === undefined || record.date > latest)) {
			latest = record.date;
		}
	}

	return latest;
};

// A skip lapses once the step finds more to do than when it was skipped ([§17.3])
const stateWithSkip = (run: UpdateRun, id: string, outstanding: number, otherwise: 'mismatch' | 'to-do'): UpdateStepState => {
	const skippedAt = run.skips.get(id);

	return skippedAt !== undefined && outstanding <= skippedAt ? 'skipped' : otherwise;
};

/**
 * The payments at one institution that no trade and no dividend accounts for, which is what checks 6, 7 and 15 leave over on
 * their transaction side. The pairing is by institution, so two brokerage accounts at one see the same count.
 * @param account The brokerage account.
 * @param document The ledger.
 * @param matching The pairings.
 * @returns How many there are.
 */
const countWaitingPayments = (account: Account, document: LedgerDocument, matching: DerivedMatching): number => {
	const atInstitution = new Set(document.accounts.filter((candidate) => {
		return candidate.institutionId === account.institutionId;
	}).map((candidate) => {
		return candidate.id;
	}));

	return [ matching.purchases, matching.sales, matching.dividends ].reduce((running, side) => {
		return running + side.unmatchedTransactions.filter((transaction) => {
			return atInstitution.has(transaction.accountId);
		}).length;
	}, 0);
};

// How many records one check names in all, which is zero when it passes
const countNamed = (results: readonly CheckResult[], id: CheckId): number => {
	return results.find((result) => {
		return result.id === id;
	})?.sides.reduce((running, side) => {
		return running + side.total;
	}, 0) ?? 0;
};

const holdsAnySecurity = (document: LedgerDocument): boolean => {
	return [ ...walkPositions(document.trades).positions.values() ].some((position) => {
		return !position.oversold && position.quantity > 0;
	});
};

/**
 * The steps of an update, in the order the screen lists them ([§17.2]).
 * @param options What they are read from.
 * @param options.run The update.
 * @param options.document The ledger as it stands.
 * @param options.results The seventeen checks over it.
 * @param options.matching The pairings the checks were computed from.
 * @returns One step per open account, then the ones that follow.
 */
export const deriveUpdateSteps = ({ run, document, results, matching }: UpdateStepsOptions): UpdateStep[] => {
	const institutions = indexInstitutions(document.institutions);
	const balances = sumAccountBalances(document);

	const accountSteps = orderAccounts(document).map((account): CashAccountStep | BrokerageAccountStep => {
		const id = accountStepId(account.id);
		const institution = account.institutionId === null ? undefined : institutions.get(account.institutionId);

		if(!isCashAccountType(account.type)) {
			const outstanding = countWaitingPayments(account, document, matching);
			const addedCount = countAdded(account.id, document.trades, run.startedFrom.trades) +
				countAdded(account.id, document.dividends, run.startedFrom.dividends);

			return {
				id,
				kind: 'brokerage',
				account,
				institution,
				addedCount,
				latestDate: latestDateOf(account.id, document.trades),
				outstanding,
				isUntouched: outstanding === 0,
				state: addedCount > 0 && outstanding === 0 ? 'done' : stateWithSkip(run, id, outstanding, 'to-do')
			};
		}

		const derivedBalance = balances.get(account.id) ?? 0;
		const difference = account.actualBalance - derivedBalance;
		const isBalanceSaved = run.savedBalances.get(account.id) === account.actualBalance;
		const addedCount = countAdded(account.id, document.transactions, run.startedFrom.transactions);

		return {
			id,
			kind: 'cash',
			account,
			institution,
			addedCount,
			latestDate: latestDateOf(account.id, document.transactions),
			isBalanceSaved,
			derivedBalance,
			difference,
			outstanding: 0,
			isUntouched: addedCount === 0 && !isBalanceSaved,
			state: isBalanceSaved && difference === 0 ? 'done' : stateWithSkip(run, id, 0, isBalanceSaved ? 'mismatch' : 'to-do')
		};
	});

	// Dealt with is a balance saved, matching or not, or the account skipped: one euro nobody can find does not hold the rest open
	const isWaitingForAccounts = accountSteps.some((step) => {
		return step.kind === 'cash' && !step.isBalanceSaved && step.state !== 'skipped';
	});

	const outstandingOf: Record<FollowingStepKind, number> = {
		prices: countNamed(results, 'pricesRecent'),
		payslips: matching.salaries.unmatchedTransactions.length,
		categories: countNamed(results, 'transactionsCategorised'),
		receipts: countNamed(results, 'receiptTrackedHaveState'),
		checks: results.filter((result) => {
			return !result.passed;
		}).length
	};

	const followingSteps = FOLLOWING_STEP_KINDS.filter((kind) => {
		if(kind === 'prices') {
			return holdsAnySecurity(document);
		}

		return kind !== 'payslips' || document.contracts.length > 0;
	}).map((kind): FollowingStep => {
		const outstanding = outstandingOf[kind];

		// A price depends on no account, and is the one of the five that can be done from the start
		const isWaiting = kind !== 'prices' && isWaitingForAccounts;

		return {
			id: kind,
			kind,
			outstanding,
			isWaitingForAccounts: isWaiting,
			isUntouched: outstanding === 0,
			state: outstanding === 0 && !isWaiting ? 'done' : stateWithSkip(run, kind, outstanding, 'to-do')
		};
	});

	return [ ...accountSteps, ...followingSteps ];
};

/**
 * Finds a step by what it is called by.
 * @param steps The steps.
 * @param id The step.
 * @returns It, or undefined where the list no longer has it.
 */
export const findStep = (steps: readonly UpdateStep[], id: string | undefined): UpdateStep | undefined => {
	return steps.find((step) => {
		return step.id === id;
	});
};

/**
 * The step that comes up next: the first still to do after the one given, then round from the top.
 * @param steps The steps.
 * @param afterId The step to look after, or undefined to look from the top.
 * @returns The step, or undefined where there is nothing left to do.
 */
export const nextStepToDo = (steps: readonly UpdateStep[], afterId?: string): UpdateStep | undefined => {
	const position = steps.findIndex((step) => {
		return step.id === afterId;
	});

	return [ ...steps.slice(position + 1), ...steps.slice(0, position + 1) ].find((step) => {
		return !isStepHandled(step);
	});
};

/**
 * Counts how far an update has got.
 * @param steps The steps.
 * @returns The counts.
 */
export const measureUpdate = (steps: readonly UpdateStep[]): UpdateProgress => {
	const countOf = (state: UpdateStepState): number => {
		return steps.filter((step) => {
			return step.state === state;
		}).length;
	};

	const done = countOf('done');
	const skipped = countOf('skipped');

	return { done, skipped, toGo: steps.length - done - skipped, handled: done + skipped, total: steps.length };
};

/**
 * Starts an update over the file as it stands, with no step open yet.
 * @param document The ledger.
 * @returns The update.
 */
export const startUpdateRun = (document: LedgerDocument): UpdateRun => {
	return { startedFrom: document, savedBalances: new Map(), skips: new Map(), open: undefined, justCompletedStepId: undefined };
};

/**
 * Opens one step, which closes whichever was open.
 * @param run The update.
 * @param step The step to open, or undefined to close the one that is.
 * @returns The update.
 */
export const openUpdateStep = (run: UpdateRun, step: UpdateStep | undefined): UpdateRun => {
	return { ...run, open: step && { stepId: step.id, seen: step.state } };
};

/**
 * Skips a step, against how much it has outstanding right now.
 * @param run The update.
 * @param step The step.
 * @returns The update.
 */
export const skipUpdateStep = (run: UpdateRun, step: UpdateStep): UpdateRun => {
	return { ...run, skips: new Map(run.skips).set(step.id, step.outstanding) };
};

/**
 * Takes a skip back.
 * @param run The update.
 * @param stepId The step that was skipped.
 * @returns The update.
 */
export const undoStepSkip = (run: UpdateRun, stepId: string): UpdateRun => {
	const skips = new Map(run.skips);

	skips.delete(stepId);

	return { ...run, skips };
};

/**
 * Moves an update on after the file or the run has changed.
 *
 * **The step that is open closes when it becomes done or is skipped, and the next one to do opens** ([§17.2]). Becoming is what
 * matters and not being: a done step opened by hand stays open, and one that was undone and completed again moves on.
 * @param run The update.
 * @param steps Its steps as they now stand.
 * @returns The update, and the same one where nothing moved.
 */
export const settleUpdateRun = (run: UpdateRun, steps: readonly UpdateStep[]): UpdateRun => {
	if(!run.open) {
		return run;
	}

	const { stepId, seen } = run.open;
	const step = findStep(steps, stepId);

	// The account behind it was closed or deleted, so there is nothing to have completed
	if(!step) {
		return openUpdateStep(run, nextStepToDo(steps));
	}

	if(step.state === seen) {
		return run;
	}

	const wasCompleted = step.state === 'done';
	const wasSkipped = step.state === 'skipped' && seen !== 'done';

	if(!wasCompleted && !wasSkipped) {
		return openUpdateStep(run, step);
	}

	return {
		...openUpdateStep(run, nextStepToDo(steps, stepId)),
		justCompletedStepId: wasCompleted ? stepId : undefined
	};
};

// A price has no id of its own: a security has one price per day, and that pair is what names it
const priceKey = (price: Price): string => {
	return `${price.securityId} ${price.date}`;
};

const countNew = <TRecord>(records: readonly TRecord[], before: readonly TRecord[], keyOf: (record: TRecord) => string): number => {
	const held = new Set(before.map(keyOf));

	return records.filter((record) => {
		return !held.has(keyOf(record));
	}).length;
};

const idOf = (record: { id: LedgerId }): string => {
	return record.id;
};

/**
 * What the file holds that it did not hold when an update started.
 * @param startedFrom The file as it was then.
 * @param document The file as it is now.
 * @returns How many of each record were added.
 */
export const summariseUpdate = (startedFrom: LedgerDocument, document: LedgerDocument): UpdateSummary => {
	return {
		transactions: countNew(document.transactions, startedFrom.transactions, idOf),
		trades: countNew(document.trades, startedFrom.trades, idOf),
		dividends: countNew(document.dividends, startedFrom.dividends, idOf),
		prices: countNew(document.prices, startedFrom.prices, priceKey),
		payslips: countNew(document.payslips, startedFrom.payslips, idOf)
	};
};
