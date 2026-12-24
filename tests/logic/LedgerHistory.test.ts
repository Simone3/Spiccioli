import { describe, expect, it } from 'vitest';
import {
	makeContractYear,
	makeFullDocument,
	makePayslip,
	makePrice,
	makeRule,
	makeTransaction
} from '../testUtils';
import { createSpiccioliTranslator } from 'src/i18n/Translations';
import { createFormatter } from 'src/logic/format/Formatter';
import { describeLedgerChange } from 'src/logic/history/ChangeWording';
import { findLedgerChanges } from 'src/logic/history/LedgerChanges';
import { ledgerAtPosition, moveLedgerHistory, recordLedgerChange, startLedgerHistory, type LedgerHistory } from 'src/logic/history/LedgerHistory';
import { DEFAULT_PREFERENCES } from 'src/logic/preferences/Preferences';
import type { LedgerDocument } from 'src/types/LedgerTypes';

/** What a change is found to have done to the file, what it is called, and the way back and forth through a session of them. */

const OPENED_AT = new Date(2026, 7, 8, 14, 0);
const CHANGED_AT = new Date(2026, 7, 8, 14, 32);

const describeAll = (before: LedgerDocument, after: LedgerDocument): string[] => {
	return findLedgerChanges(before, after).map((change) => {
		return describeLedgerChange({
			change,
			before,
			after,
			translator: createSpiccioliTranslator('en'),
			formatter: createFormatter(DEFAULT_PREFERENCES)
		});
	});
};

const withNotes = (notes: string): LedgerDocument => {
	return { ...makeFullDocument(), transactions: [ makeTransaction({ notes }) ] };
};

const record = (history: LedgerHistory, document: LedgerDocument, limit = 10): LedgerHistory => {
	return recordLedgerChange({ history, document, madeAt: CHANGED_AT, limit });
};

describe('what a change did', () => {
	it('is nothing where the records are rebuilt or reordered with the same figures in them', () => {
		const before = { ...makeFullDocument(), transactions: [ makeTransaction(), makeTransaction({ id: 'two' }) ] };
		const after = { ...makeFullDocument(), transactions: [ makeTransaction({ id: 'two' }), makeTransaction() ] };

		expect(findLedgerChanges(before, after)).toEqual([]);
	});

	it('names a single record and counts several', () => {
		const before = makeFullDocument();

		expect(describeAll(before, { ...before, transactions: [] })).toEqual([
			expect.stringMatching(/^Deleted transaction ESSELUNGA MILANO, .*42,50/)
		]);
		expect(describeAll(before, {
			...before,
			transactions: [ ...before.transactions, makeTransaction({ id: 'two' }), makeTransaction({ id: 'three' }) ]
		})).toEqual([ 'Added 2 transactions' ]);
	});

	it('says so for each kind of record, and names a deleted one by what went with it', () => {
		const before = makeFullDocument();

		expect(describeAll(before, { ...before, securities: [], prices: [] })).toEqual([
			'Deleted security SWDA',
			'Deleted price SWDA of 08/08/2026'
		]);
	});

	it('tells the records with no id of their own apart by what the file keys them by', () => {
		const before = makeFullDocument();

		expect(describeAll(before, {
			...before,
			prices: [ makePrice({ value: 1 }), makePrice({ date: '2026-08-09' }) ],
			contractYears: [ makeContractYear({ workingDays: 250 }) ]
		})).toEqual([
			'Added price SWDA of 09/08/2026',
			'Edited price SWDA of 08/08/2026',
			'Edited working days for 2026, Employer'
		]);
	});

	it('names every kind of record there is', () => {
		const full = makeFullDocument();
		const empty: LedgerDocument = {
			...full,
			institutions: [],
			accounts: [],
			securities: [],
			prices: [],
			transactions: [],
			trades: [],
			dividends: [],
			contracts: [],
			contractYears: [],
			payslips: [],
			rules: []
		};

		expect(describeAll(empty, { ...full, payslips: [ makePayslip() ], rules: [ makeRule() ] })).toEqual([
			'Added institution Fineco',
			'Added 2 accounts',
			'Added security SWDA',
			'Added price SWDA of 08/08/2026',
			expect.stringMatching(/^Added transaction ESSELUNGA MILANO/),
			'Added trade SWDA, purchase of 08/08/2026',
			'Added dividend SWDA of 15/09/2026',
			'Added contract Employer',
			'Added working days for 2026, Employer',
			expect.stringMatching(/^Added payslip 07.2026, Employer$/),
			'Added rule ESSELUNGA'
		]);
	});
});

describe('the history of a session', () => {
	const opened = withNotes('');
	const first = withNotes('first');
	const second = withNotes('second');

	it('goes back and forth to the very documents that were open', () => {
		const history = record(record(startLedgerHistory(opened, OPENED_AT), first), second);

		expect(history.position).toBe(2);
		expect(ledgerAtPosition(history, 2)).toBe(second);
		expect(ledgerAtPosition(history, 1)).toBe(first);
		expect(ledgerAtPosition(history, 0)).toBe(opened);
		expect(moveLedgerHistory(moveLedgerHistory(history, 0), 2)).toEqual(history);
	});

	it('does not move past either end', () => {
		const history = record(startLedgerHistory(opened, OPENED_AT), first);

		expect(moveLedgerHistory(history, -1)).toBe(history);
		expect(moveLedgerHistory(history, 2)).toBe(history);
	});

	it('discards what was undone when something new is changed, and not when a save changed nothing', () => {
		const undone = moveLedgerHistory(record(startLedgerHistory(opened, OPENED_AT), first), 0);

		expect(record(undone, withNotes(''))).toBe(undone);

		const changed = record(undone, second);

		expect(changed.entries).toHaveLength(1);
		expect(ledgerAtPosition(changed, 1)).toBe(second);
	});

	it('drops the oldest change past the limit, and starts from the file as that one left it', () => {
		const history = [ first, second, withNotes('third') ].reduce((running, document) => {
			return record(running, document, 2);
		}, startLedgerHistory(opened, OPENED_AT));

		expect(history.entries).toHaveLength(2);
		expect(history.position).toBe(2);
		expect(history.start).toEqual({ document: first, at: CHANGED_AT, isAsOpened: false });
		expect(ledgerAtPosition(history, 0)).toBe(first);
	});
});
