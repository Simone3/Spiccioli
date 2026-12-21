import type { ReactElement } from 'react';
import { DataTable, type DataTableColumn } from 'src/components/common/DataTable';
import { HintNote } from 'src/components/common/HintNote';
import { useFormatter } from 'src/contexts/PreferencesContext';
import { useTranslator } from 'src/i18n/TranslationContext';
import { MONEY_SCALES, narrowFromWorkingScale, narrowPartsFromWorkingScale } from 'src/logic/money/Money';
import type { LifetimeReturn, PortfolioReturns, ReturnKind } from 'src/logic/portfolio/Returns';
import type { Cents, TenThousandths } from 'src/types/LedgerTypes';

/**
 * The four kinds of money over the life of the file: what each is worth today, what it gained and the rate it gained it at.
 *
 * **The order is fixed and never by amount** — from the money that does nothing to the money locked away longest — and a kind
 * the file holds no account of has no row. **The values and the gains are narrowed against their totals** rather than each on
 * its own, so each column reads as the sum it is; the total's rate is the headline's. **A rate over less than a year of history
 * is marked**, being what those months earned rather than a yearly rate.
 */

export interface ReturnKindsTableProps {
	returns: PortfolioReturns;
}

interface KindRow {
	kind: ReturnKind;
	value: Cents;
	gain: Cents;
	lifetime: LifetimeReturn;
}

/**
 * The kinds table.
 * @param props The table's props.
 * @param props.returns The returns.
 * @returns The card.
 */
export const ReturnKindsTable = ({ returns }: ReturnKindsTableProps): ReactElement => {
	const { t } = useTranslator();
	const formatter = useFormatter();

	const values = narrowPartsFromWorkingScale(returns.kinds.map((kind) => {
		return returns.lifetime[kind].value;
	}), MONEY_SCALES.amount);
	const gains = narrowPartsFromWorkingScale(returns.kinds.map((kind) => {
		return returns.lifetime[kind].gain;
	}), MONEY_SCALES.amount);

	const rows: KindRow[] = returns.kinds.map((kind, index) => {
		return { kind, value: values[index], gain: gains[index], lifetime: returns.lifetime[kind] };
	});

	const totalValue = values.reduce((running, value) => {
		return running + value;
	}, 0);
	const totalGain = narrowFromWorkingScale(returns.lifetimeTotal.gain, MONEY_SCALES.amount);

	const signedAmount = (cents: Cents): ReactElement => {
		return <span className={cents < 0 ? 'returns-screen-negative' : undefined}>{formatter.amount(cents, true)}</span>;
	};

	const rateText = (rate: TenThousandths | undefined): string => {
		return rate === undefined ? t('table.undefined') : formatter.percentage(rate);
	};

	// What fewer than a year's days earned is not a yearly rate, and the mark is what tells it apart in a column of them
	const rateCell = ({ rate, annualised }: LifetimeReturn): ReactElement | string => {
		if(annualised) {
			return rateText(rate);
		}

		return (
			<span className='returns-screen-kind'>
				<HintNote>{t('returns.kindsTable.notAnnualised')}</HintNote>
				{rateText(rate)}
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
				return rateCell(row.lifetime);
			},
			total: rateCell(returns.lifetimeTotal)
		}
	];

	return (
		<section className='returns-screen-card'>
			<h2 className='returns-screen-card-title'>{t('returns.kindsTable.title')}</h2>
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
