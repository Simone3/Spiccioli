import 'src/components/common/DataTable.css';
import type { ReactElement, ReactNode } from 'react';
import { nextTableSort, type SortDirection, type TableSorting } from 'src/logic/sorting/TableSort';

/**
 * The one table, the totals row a table that sums its columns ends on, and the footer under the rule.
 *
 * A column says how it is read rather than how it is drawn: a numeric column is set in the mono in tabular figures, so a column
 * of amounts is a column of one digit width. **Every column starts at the same edge**, a figure included. **A zero is not an
 * empty state** and renders like any other figure; a screen with nothing to put in the table shows the empty state instead of
 * the table's own headers.
 *
 * **A total belongs in the column it totals**, so a column that has one states it in `total` and the table ends on a row of
 * them, under the figures they are the sum of. The row is drawn as soon as any column carries one, and the columns that carry
 * none — a name, a type, the place a thing is held — are spanned by the label the table is given. **The footer is what is left
 * over**: prose about how the table is built, which is a sentence and not a figure.
 *
 * **A table that can be sorted is given its sorting and its headings become buttons**, one for each column the sorting names.
 * The table draws which column is in force and says which was pressed, and **it never reorders a row**: the rows arrive in the
 * order they are shown in, a paged table having to be ordered before it is cut into pages.
 */

const SORT_GLYPHS: Readonly<Record<SortDirection, string>> = {
	ascending: '↑',
	descending: '↓'
};

export interface DataTableColumn<TRow> {
	key: string;

	// What the column is called. A control rather than a word where the column holds one, which today is the selection checkbox.
	header: ReactNode;

	// Set in the mono in tabular figures: every amount, quantity, price and count
	numeric?: boolean;

	render: (row: TRow) => ReactNode;

	// What the last row of the table reads in this column. A column with nothing to total leaves it out.
	total?: ReactNode;
}

export interface DataTableProps<TRow> {
	columns: readonly DataTableColumn<TRow>[];
	rows: readonly TRow[];
	getRowKey: (row: TRow) => string;

	// What the table is called, for whoever is not looking at the heading above it
	label: string;

	// What a row that is stated more quietly than the others is called: a closed account, dimmed and last
	getRowClassName?: (row: TRow) => string | undefined;

	// What the leading columns of the totals row read, spanning every column up to the first that carries a total
	totalLabel?: ReactNode;

	// The line under the rule: what the screen's own specification says goes there
	footer?: ReactNode;

	// What the table is sorted by and what pressing a heading does. A table whose order is fixed leaves it out.
	sorting?: TableSorting<TRow>;
}

const cellClassName = (column: DataTableColumn<unknown>): string | undefined => {
	return column.numeric ? 'data-table-numeric' : undefined;
};

/**
 * The one table.
 * @param props The table's props.
 * @param props.columns The columns, in the order they are shown.
 * @param props.rows The rows, already in the order they are shown in.
 * @param props.getRowKey What tells two rows apart.
 * @param props.label What the table is called.
 * @param props.getRowClassName What a row is called, where the screen states one more quietly than the others.
 * @param props.totalLabel What the columns before the first total read, where the table has any.
 * @param props.footer What goes under the rule, where there is anything.
 * @param props.sorting What the table is sorted by, where it can be.
 * @returns The table.
 */
export const DataTable = <TRow,>({
	columns,
	rows,
	getRowKey,
	label,
	getRowClassName,
	totalLabel,
	footer,
	sorting
}: DataTableProps<TRow>): ReactElement => {
	const firstTotal = columns.findIndex((column) => {
		return column.total !== undefined;
	});

	const headerCell = (column: DataTableColumn<TRow>): ReactElement => {
		const className = cellClassName(column as DataTableColumn<unknown>);

		if(!sorting?.keys[column.key]) {
			return <th key={column.key} scope='col' className={className}>{column.header}</th>;
		}

		const { sort, keys, onChange } = sorting;
		const isInForce = sort.column === column.key;
		const next = nextTableSort(sort, column.key, keys);

		// A column that is not in force shows where a press would start it, and only while it is pointed at or focused
		return (
			<th key={column.key} scope='col' className={className} aria-sort={isInForce ? sort.direction : undefined}>
				<button
					type='button'
					className={`data-table-sort${isInForce ? ' data-table-sort-in-force' : ''}`}
					onClick={() => {
						onChange(next);
					}}>
					{column.header}
					<span className='data-table-sort-glyph' aria-hidden='true'>
						{SORT_GLYPHS[isInForce ? sort.direction : next.direction]}
					</span>
				</button>
			</th>
		);
	};

	return (
		<div className='data-table-scroll'>
			<table className='data-table' aria-label={label}>
				<thead>
					<tr>
						{columns.map(headerCell)}
					</tr>
				</thead>
				<tbody>
					{rows.map((row) => {
						return (
							<tr key={getRowKey(row)} className={getRowClassName?.(row)}>
								{columns.map((column) => {
									return (
										<td key={column.key} className={cellClassName(column as DataTableColumn<unknown>)}>
											{column.render(row)}
										</td>
									);
								})}
							</tr>
						);
					})}
				</tbody>
				{(firstTotal >= 0 || footer) && (
					<tfoot>
						{firstTotal >= 0 && (
							<tr className='data-table-total'>
								{firstTotal > 0 && (
									<td className='data-table-total-label' colSpan={firstTotal}>{totalLabel}</td>
								)}
								{columns.slice(firstTotal).map((column) => {
									return (
										<td key={column.key} className={cellClassName(column as DataTableColumn<unknown>)}>
											{column.total}
										</td>
									);
								})}
							</tr>
						)}
						{footer && (
							<tr>
								<td colSpan={columns.length}>{footer}</td>
							</tr>
						)}
					</tfoot>
				)}
			</table>
		</div>
	);
};
