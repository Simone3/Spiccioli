import type { ReactElement } from 'react';
import { DataTable, type DataTableColumn } from 'src/components/common/DataTable';
import { HintNote } from 'src/components/common/HintNote';
import { ReturnRate } from 'src/components/returns/ReturnRate';
import { ReturnWindowSwitch } from 'src/components/returns/ReturnWindowSwitch';
import { useFormatter } from 'src/contexts/PreferencesContext';
import { useTranslator } from 'src/i18n/TranslationContext';
import { MONEY_SCALES, narrowFromWorkingScale, narrowPartsFromWorkingScale } from 'src/logic/money/Money';
import type { ReturnKind, ReturnWindow, WindowReturn, WindowReturns } from 'src/logic/portfolio/Returns';
import type { Cents } from 'src/types/LedgerTypes';

/**
 * The four kinds of money over the window chosen: what each is worth today, what it gained and the rate it gained it at.
 *
 * **The order is fixed and never by amount** — from the money that does nothing to the money locked away longest — and a kind
 * the file holds no account of has no row. **The values and the gains are narrowed against their totals** rather than each on
 * its own, so each column reads as the sum it is; the total's rate is the headline's. **A rate over less than a year of history
 * is marked**, being what those months earned rather than a yearly rate, and a kind with nothing in the window is an em dash.
 */

export interface ReturnKindsTableProps {

	// The returns over the window chosen
	returns: WindowReturns;

	kinds: readonly ReturnKind[];
	window: ReturnWindow;
	onWindowChange: (window: ReturnWindow) => void;
}

interface KindRow {
	kind: ReturnKind;
	value: Cents;
	gain: Cents;
	figures: WindowReturn;
}

/**
 * The kinds table.
 * @param props The table's props.
 * @param props.returns The returns over the window chosen.
 * @param props.kinds The kinds the file holds.
 * @param props.window The window chosen.
 * @param props.onWindowChange What choosing another does.
 * @returns The card.
 */
export const ReturnKindsTable = ({ returns, kinds, window, onWindowChange }: ReturnKindsTableProps): ReactElement => {
	const { t } = useTranslator();
	const formatter = useFormatter();

	const values = narrowPartsFromWorkingScale(kinds.map((kind) => {
		return returns.kinds[kind].value;
	}), MONEY_SCALES.amount);
	const gains = narrowPartsFromWorkingScale(kinds.map((kind) => {
		return returns.kinds[kind].gain;
	}), MONEY_SCALES.amount);

	const rows: KindRow[] = kinds.map((kind, index) => {
		return { kind, value: values[index], gain: gains[index], figures: returns.kinds[kind] };
	});

	const totalValue = values.reduce((running, value) => {
		return running + value;
	}, 0);
	const totalGain = narrowFromWorkingScale(returns.total.gain, MONEY_SCALES.amount);

	const signedAmount = (cents: Cents): ReactElement => {
		return <span className={cents < 0 ? 'returns-screen-negative' : undefined}>{formatter.amount(cents, true)}</span>;
	};

	// What fewer than a year's days earned is not a yearly rate, and the mark is what tells it apart in a column of them
	const rateCell = ({ rate, annualised, empty }: WindowReturn): ReactElement => {
		if(empty) {
			return <span className='returns-screen-quiet'>{t('table.notApplicable')}</span>;
		}

		if(annualised) {
			return <ReturnRate rate={rate} measure='annualised'/>;
		}

		return (
			<span className='returns-screen-kind'>
				<HintNote align='right'>{t('returns.kindsTable.notAnnualised')}</HintNote>
				<ReturnRate rate={rate} measure='period'/>
			</span>
		);
	};

	const columns: DataTableColumn<KindRow>[] = [
		{
			key: 'kind',
			header: t('returns.kindsTable.columns.kind'),
			render: (row) => {
				return (
					<span className='returns-screen-kind'>
						{t(`returns.kinds.${row.kind}`)}
						<HintNote align='left'>{t(`returns.kindNotes.${row.kind}`)}</HintNote>
					</span>
				);
			}
		},
		{
			key: 'value',
			header: (
				<span className='returns-screen-kind'>
					{t('returns.kindsTable.columns.value')}
					<HintNote>{t('returns.kindsTable.valueNote')}</HintNote>
				</span>
			),
			numeric: true,
			render: (row) => {
				return formatter.amount(row.value);
			},
			total: formatter.amount(totalValue)
		},
		{
			key: 'gain',
			header: t('returns.kindsTable.columns.gain'),
			numeric: true,
			render: (row) => {
				return signedAmount(row.gain);
			},
			total: signedAmount(totalGain)
		},
		{
			key: 'rate',
			header: t('returns.kindsTable.columns.rate'),
			numeric: true,
			render: (row) => {
				return rateCell(row.figures);
			},
			total: rateCell(returns.total)
		}
	];

	return (
		<section className='returns-screen-card'>
			<div className='returns-screen-card-heading'>
				<h2 className='returns-screen-card-title'>{t('returns.kindsTable.title')}</h2>
				<ReturnWindowSwitch window={window} onChange={onWindowChange}/>
			</div>
			<DataTable
				columns={columns}
				rows={rows}
				label={t('returns.kindsTable.table')}
				totalLabel={t('returns.kindsTable.total')}
				getRowKey={(row) => {
					return row.kind;
				}}/>
		</section>
	);
};
