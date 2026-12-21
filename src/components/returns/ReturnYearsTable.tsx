import type { ReactElement } from 'react';
import { DataTable, type DataTableColumn } from 'src/components/common/DataTable';
import { HintNote } from 'src/components/common/HintNote';
import { yearLabel } from 'src/components/returns/ReturnsFormat';
import { useFormatter } from 'src/contexts/PreferencesContext';
import { useTranslator } from 'src/i18n/TranslationContext';
import { MONEY_SCALES, narrowFromWorkingScale } from 'src/logic/money/Money';
import type { ReturnFigures, ReturnKind, ReturnYear } from 'src/logic/portfolio/Returns';

/**
 * Every year of the file, newest first: a rate for each kind, the total rate and the total gain.
 *
 * **No rate is annualised**: a full year's rate is its rate, and a partial year states what it earned over the months it covers,
 * which its label names. **A kind with nothing in it that year is an em dash and a rate that cannot be computed is *undefined***,
 * the two being different facts. **The year is the control that selects its row** — a real button, the way the salary tables
 * select theirs — and the row the pointer is over on the chart lights up with it.
 */

export interface ReturnYearsTableProps {

	// Newest first, which is the order the table reads in
	years: readonly ReturnYear[];

	kinds: readonly ReturnKind[];
	selectedYear: number;

	// The year whose bar the pointer is over, if any
	pointedYear: number | undefined;

	// How old a price may be before a year end it values is marked, which the mark's note names
	priceStalenessDays: number;

	onSelect: (year: number) => void;
}

/**
 * The years table.
 * @param props The table's props.
 * @param props.years The years, newest first.
 * @param props.kinds The kinds the file holds.
 * @param props.selectedYear The year shown in detail.
 * @param props.pointedYear The year the chart is being pointed at.
 * @param props.priceStalenessDays How old a price may be before a year end it values is marked.
 * @param props.onSelect What choosing a year does.
 * @returns The card.
 */
export const ReturnYearsTable = ({ years, kinds, selectedYear, pointedYear, priceStalenessDays, onSelect }: ReturnYearsTableProps): ReactElement => {
	const translator = useTranslator();
	const { t } = translator;
	const formatter = useFormatter();

	const rateCell = (figures: ReturnFigures): ReactElement | string => {
		if(figures.empty) {
			return <span className='returns-screen-quiet'>{t('table.notApplicable')}</span>;
		}

		if(figures.rate === undefined) {
			return t('table.undefined');
		}

		return <span className={figures.rate < 0 ? 'returns-screen-negative' : undefined}>{formatter.percentage(figures.rate)}</span>;
	};

	const columns: DataTableColumn<ReturnYear>[] = [
		{
			key: 'year',
			header: t('returns.years.columns.year'),
			render: (year) => {
				const label = yearLabel(translator, year);

				return (
					<span className='returns-screen-kind'>
						<button
							type='button'
							className='returns-screen-select'
							aria-label={t('returns.years.select', { year: label })}
							aria-pressed={year.year === selectedYear}
							onClick={() => {
								onSelect(year.year);
							}}>
							{label}
						</button>
						{year.withoutRecentPrice && <HintNote align='left'>{t('returns.years.withoutRecentPrice', { count: priceStalenessDays })}</HintNote>}
					</span>
				);
			}
		},
		...kinds.map((kind): DataTableColumn<ReturnYear> => {
			return {
				key: kind,
				header: t(`returns.kinds.${kind}`),
				numeric: true,
				render: (year) => {
					return rateCell(year.kinds[kind]);
				}
			};
		}),
		{
			key: 'total',
			header: t('returns.years.columns.total'),
			numeric: true,
			render: (year) => {
				return rateCell(year.total);
			}
		},
		{
			key: 'gain',
			header: t('returns.years.columns.gain'),
			numeric: true,
			render: (year) => {
				const cents = narrowFromWorkingScale(year.total.gain, MONEY_SCALES.amount);

				return <span className={cents < 0 ? 'returns-screen-negative' : undefined}>{formatter.amount(cents, true)}</span>;
			}
		}
	];

	return (
		<section className='returns-screen-card'>
			<h2 className='returns-screen-card-title'>{t('returns.years.title')}</h2>
			<DataTable
				columns={columns}
				rows={years}
				label={t('returns.years.table')}
				getRowKey={(year) => {
					return String(year.year);
				}}
				getRowClassName={(year) => {
					if(year.year === selectedYear) {
						return 'returns-screen-row-selected';
					}

					return year.year === pointedYear ? 'returns-screen-row-pointed' : undefined;
				}}/>
		</section>
	);
};
