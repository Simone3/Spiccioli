import { nextTableSort, sortTableRows, type SortKeys, type TableSort } from 'src/logic/sorting/TableSort';

interface Row {
	id: string;
	date: string;
	name: string | undefined;
	amount: number | undefined;
}

const keys: SortKeys<Row> = {
	date: {
		kind: 'date',
		valueOf: (row) => {
			return row.date;
		}
	},
	name: {
		kind: 'text',
		valueOf: (row) => {
			return row.name;
		}
	},
	amount: {
		kind: 'figure',
		valueOf: (row) => {
			return row.amount;
		}
	}
};

const openingSort: TableSort = { column: 'date', direction: 'descending' };

// Newest first, the two of 2 August being in the order the table opens in
const rows: readonly Row[] = [
	{ id: 'a', date: '2026-08-03', name: 'enel', amount: -5000 },
	{ id: 'b', date: '2026-08-02', name: undefined, amount: 1000 },
	{ id: 'c', date: '2026-08-02', name: 'Édenred', amount: undefined },
	{ id: 'd', date: '2026-08-01', name: 'ENEL', amount: 20000 }
];

const sorted = (sort: TableSort): string => {
	return sortTableRows({ rows, sort, openingSort, keys }).map((row) => {
		return row.id;
	}).join('');
};

describe('what pressing a heading sorts by', () => {
	test('starts a text at A, and a date or a figure at the newest or the largest', () => {
		expect(nextTableSort(openingSort, 'name', keys)).toEqual({ column: 'name', direction: 'ascending' });
		expect(nextTableSort(openingSort, 'amount', keys)).toEqual({ column: 'amount', direction: 'descending' });
		expect(nextTableSort({ column: 'name', direction: 'ascending' }, 'date', keys)).toEqual(openingSort);
	});

	test('reverses the column already in force', () => {
		expect(nextTableSort(openingSort, 'date', keys)).toEqual({ column: 'date', direction: 'ascending' });
		expect(nextTableSort({ column: 'date', direction: 'ascending' }, 'date', keys)).toEqual(openingSort);
	});
});

describe('the rows of a sorted table', () => {
	test('are left as they are by the sort the table opens on, and turned round whole by its reverse', () => {
		expect(sorted(openingSort)).toBe('abcd');
		expect(sorted({ column: 'date', direction: 'ascending' })).toBe('dcba');
	});

	test('compare a text ignoring case and accents, ties staying in the order the table opens in both ways', () => {
		expect(sorted({ column: 'name', direction: 'ascending' })).toBe('cadb');
		expect(sorted({ column: 'name', direction: 'descending' })).toBe('adcb');
	});

	test('compare a figure by its signed value, a row that states none coming last both ways', () => {
		expect(sorted({ column: 'amount', direction: 'descending' })).toBe('dbac');
		expect(sorted({ column: 'amount', direction: 'ascending' })).toBe('abdc');
	});

	test('never touch the list they were given', () => {
		const before = [ ...rows ];

		sorted({ column: 'amount', direction: 'ascending' });
		sorted({ column: 'date', direction: 'ascending' });

		expect(rows).toEqual(before);
	});
});
