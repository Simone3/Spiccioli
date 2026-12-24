import type { ReactElement, ReactNode } from 'react';
import { DataTable, type DataTableColumn } from 'src/components/common/DataTable';
import { RowMenu } from 'src/components/common/RowMenu';
import { useFormatter } from 'src/contexts/PreferencesContext';
import { useTranslator } from 'src/i18n/TranslationContext';
import { formatAccountName } from 'src/logic/accounts/Accounts';
import { dividendNet } from 'src/logic/investments/Dividends';
import type { TableSorting } from 'src/logic/sorting/TableSort';
import type { Account, Dividend, Institution, IsoDate, LedgerId, Security } from 'src/types/LedgerTypes';

/**
 * The dividends themselves ([§7.8](../../../docs/functional/specs/07-investments.md#78-dividends)).
 *
 * **Gross and taxes are what was entered, and net is derived** — what the institution credited once the tax was withheld, which is the
 * figure check 15 pairs with the institution's *Dividends* transaction. ***Matched* shows the date of that transaction**, and an em dash
 * is what check 15 reports.
 *
 * **A row is corrected in the form the row menu opens**, which is the form it was recorded on.
 */

export interface DividendsTableProps {

	// The dividends the filters match, already ordered
	dividends: readonly Dividend[];

	securities: ReadonlyMap<LedgerId, Security>;
	accounts: ReadonlyMap<LedgerId, Account>;
	institutions: ReadonlyMap<LedgerId, Institution>;

	// The day the transaction each dividend paired with is dated, and no entry at all where nothing paired with it
	matchedDates: ReadonlyMap<LedgerId, IsoDate>;

	footer: ReactNode;

	// What the table is sorted by, which the rows above are already in the order of
	sorting: TableSorting<Dividend>;

	onEdit: (dividend: Dividend) => void;
	onDelete: (dividend: Dividend) => void;
}

/**
 * The dividends table.
 * @param props The table's props.
 * @param props.dividends The rows.
 * @param props.securities The securities, by id.
 * @param props.accounts The accounts, by id.
 * @param props.institutions The institutions, by id.
 * @param props.matchedDates The day the transaction each dividend paired with is dated.
 * @param props.footer What goes under the rule.
 * @param props.sorting What the table is sorted by.
 * @param props.onEdit What correcting a row does.
 * @param props.onDelete What deleting a row does.
 * @returns The table.
 */
export const DividendsTable = ({
	dividends,
	securities,
	accounts,
	institutions,
	matchedDates,
	footer,
	sorting,
	onEdit,
	onDelete
}: DividendsTableProps): ReactElement => {
	const translator = useTranslator();
	const { t } = translator;
	const formatter = useFormatter();

	const tickerOf = (dividend: Dividend): string => {
		return securities.get(dividend.securityId)?.ticker ?? '';
	};

	const columns: readonly DataTableColumn<Dividend>[] = [
		{
			key: 'date',
			header: t('dividends.columns.date'),
			numeric: true,
			render: (dividend) => {
				return formatter.storedDate(dividend.date);
			}
		},
		{
			key: 'security',
			header: t('dividends.columns.security'),
			render: tickerOf
		},
		{
			key: 'account',
			header: t('dividends.columns.account'),
			render: (dividend) => {
				const account = accounts.get(dividend.accountId);

				return (
					<span className='investments-screen-quiet'>
						{account ? formatAccountName(account, institutions, translator) : ''}
					</span>
				);
			}
		},
		{
			key: 'amount',
			header: t('dividends.columns.amount'),
			numeric: true,
			render: (dividend) => {
				return formatter.amount(dividend.amount);
			}
		},
		{
			key: 'taxes',
			header: t('dividends.columns.taxes'),
			numeric: true,
			render: (dividend) => {
				return formatter.amount(dividend.taxes);
			}
		},
		{
			key: 'net',
			header: t('dividends.columns.net'),
			numeric: true,
			render: (dividend) => {
				return formatter.amount(dividendNet(dividend));
			}
		},
		{
			key: 'matched',
			header: t('dividends.columns.matched'),
			render: (dividend) => {
				const date = matchedDates.get(dividend.id);

				if(date === undefined) {
					return (
						<span className='investments-screen-quiet' aria-label={t('dividends.matched.noneLabel')}>
							{t('trades.matched.none')}
						</span>
					);
				}

				return t('trades.matched.date', { date: formatter.storedDate(date) });
			}
		},
		{
			key: 'actions',
			header: '',
			render: (dividend) => {
				return (
					<RowMenu
						label={t('dividends.rowMenu', { security: tickerOf(dividend), date: formatter.storedDate(dividend.date) })}
						actions={[
							{
								key: 'edit',
								label: t('rowMenu.edit'),
								onSelect: () => {
									onEdit(dividend);
								}
							},
							{
								key: 'delete',
								label: t('rowMenu.delete'),
								danger: true,
								onSelect: () => {
									onDelete(dividend);
								}
							}
						]}/>
				);
			}
		}
	];

	return (
		<DataTable
			columns={columns}
			rows={dividends}
			label={t('dividends.table')}
			footer={footer}
			sorting={sorting}
			getRowKey={(dividend) => {
				return dividend.id;
			}}/>
	);
};
