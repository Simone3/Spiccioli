import { compareNames } from 'src/logic/accounts/Accounts';

/**
 * Sorting a table by the column the user pressed ([§5.2](../../../docs/functional/specs/05-transactions.md#52-ordering-and-paging)).
 *
 * **There is always exactly one column in force**, the order a table opens in being a sort by one of its columns like any other:
 * pressing another heading replaces it, and pressing the one in force reverses it.
 *
 * **The rows arrive in the order the table opens in**, and that order is what settles every tie: the sort is stable and compares
 * the one column, so whatever it leaves equal stays where it was. **A row with nothing in the column comes last in both
 * directions**, being the absence of an answer rather than the smallest one.
 */

export type SortDirection = 'ascending' | 'descending';

export interface TableSort {

	// The key of the column in force, as the table's own column list has it
	column: string;

	direction: SortDirection;
}

/**
 * How one column is compared. The kind says how two values are ordered and which end a first press starts at; the value is what
 * the cell states, and undefined where it states nothing.
 */
export type SortKey<TRow> =
	{ kind: 'text' | 'date'; valueOf: (row: TRow) => string | undefined } |
	{ kind: 'figure'; valueOf: (row: TRow) => number | undefined };

// Every column of a table that can be sorted by, by its key. A column that is not here is not sortable.
export type SortKeys<TRow> = Readonly<Partial<Record<string, SortKey<TRow>>>>;

// What a table's headings need to be pressed: the sort in force, the columns that take one, and what choosing another does
export interface TableSorting<TRow> {
	sort: TableSort;
	keys: SortKeys<TRow>;
	onChange: (sort: TableSort) => void;
}

export interface SortRowsOptions<TRow> {

	// The rows, in the order the table opens in
	rows: readonly TRow[];

	sort: TableSort;

	// The sort the table opens on, which is the one the rows are already in
	openingSort: TableSort;

	keys: SortKeys<TRow>;
}

/**
 * Says what pressing a heading sorts by: the column in force is reversed, and any other starts at the end it is usually looked
 * for from — a text at A, a date at the newest and a figure at the largest.
 * @param current The sort in force.
 * @param column The column whose heading was pressed.
 * @param keys The columns the table sorts by.
 * @returns The sort to put in force.
 */
export const nextTableSort = <TRow>(current: TableSort, column: string, keys: SortKeys<TRow>): TableSort => {
	if(current.column === column) {
		return { column, direction: current.direction === 'ascending' ? 'descending' : 'ascending' };
	}

	return { column, direction: keys[column]?.kind === 'text' ? 'ascending' : 'descending' };
};

const isStated = (value: string | number | undefined): value is string | number => {
	return value !== undefined && value !== '';
};

const compareValues = (kind: SortKey<unknown>['kind'], first: string | number, second: string | number): number => {
	if(kind === 'text') {
		return compareNames(String(first), String(second));
	}

	// A stored day is written year first, so two of them compare as the text they are
	if(first === second) {
		return 0;
	}

	return first < second ? -1 : 1;
};

/**
 * Orders a table's rows by the sort in force.
 *
 * **The column the table opens on is the whole opening order or the whole of it reversed**, rather than that one column compared
 * on its own: a list turned oldest first reads two rows of one day in the order they arrived in.
 * @param options What is sorted, and by what.
 * @param options.rows The rows, in the order the table opens in.
 * @param options.sort The sort in force.
 * @param options.openingSort The sort the table opens on.
 * @param options.keys The columns the table sorts by.
 * @returns The rows, ordered.
 */
export const sortTableRows = <TRow>({ rows, sort, openingSort, keys }: SortRowsOptions<TRow>): readonly TRow[] => {
	if(sort.column === openingSort.column) {
		return sort.direction === openingSort.direction ? rows : [ ...rows ].reverse();
	}

	const key = keys[sort.column];

	if(!key) {
		return rows;
	}

	// Each value is read once, rather than once per comparison: an account's name is put together every time it is asked for
	const stated: { row: TRow; value: string | number }[] = [];
	const unstated: TRow[] = [];

	for(const row of rows) {
		const value = key.valueOf(row);

		if(isStated(value)) {
			stated.push({ row, value });
		}
		else {
			unstated.push(row);
		}
	}

	const sign = sort.direction === 'ascending' ? 1 : -1;

	stated.sort((first, second) => {
		return sign * compareValues(key.kind, first.value, second.value);
	});

	return [
		...stated.map(({ row }) => {
			return row;
		}),
		...unstated
	];
};
