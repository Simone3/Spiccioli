import type { ReactElement, ReactNode } from 'react';
import { DataTable, type DataTableColumn } from 'src/components/common/DataTable';
import { ReturnRate } from 'src/components/returns/ReturnRate';
import { yearLabel } from 'src/components/returns/ReturnsFormat';
import { useFormatter } from 'src/contexts/PreferencesContext';
import { useTranslator } from 'src/i18n/TranslationContext';
import { MONEY_SCALES, narrowFromWorkingScale } from 'src/logic/money/Money';
import { RETURN_SOURCES, type ReturnFigures, type ReturnKind, type ReturnSource, type ReturnYear } from 'src/logic/portfolio/Returns';
import type { TenThousandths } from 'src/types/LedgerTypes';

/**
 * The selected year in detail: a column for each kind and one for the total, read down in three blocks.
 *
 * **The money** — start, what came in and went out, end, the average capital and its share — **reconciles with the gain below
 * it**, start plus flows plus gain being the end. **Where the gain came from** is the one place the costs are split into their
 * three. **How well** is the rate and the contribution, and the contributions add up to the total rate, which is the reading the
 * block exists for. **A source with nothing in it is an em dash**, a source a kind cannot have among them.
 */

export interface ReturnYearDetailProps {
	year: ReturnYear;
	kinds: readonly ReturnKind[];
}

type DetailLineKey = 'startValue' | 'flows' | 'endValue' | 'averageCapital' | 'share' | ReturnSource | 'gain' | 'rate' | 'contribution';

interface DetailLine {
	key: DetailLineKey;

	// The first line of a block draws the rule above it
	opensBlock: boolean;
}

// The three blocks, read down: the money, where the gain came from, and how well
const LINES: readonly DetailLine[] = [
	{ key: 'startValue', opensBlock: false },
	{ key: 'flows', opensBlock: false },
	{ key: 'endValue', opensBlock: false },
	{ key: 'averageCapital', opensBlock: false },
	{ key: 'share', opensBlock: false },
	...RETURN_SOURCES.map((key, index): DetailLine => {
		return { key, opensBlock: index === 0 };
	}),
	{ key: 'gain', opensBlock: false },
	{ key: 'rate', opensBlock: true },
	{ key: 'contribution', opensBlock: false }
];

/**
 * The year's detail.
 * @param props The detail's props.
 * @param props.year The selected year.
 * @param props.kinds The kinds the file holds.
 * @returns The card.
 */
export const ReturnYearDetail = ({ year, kinds }: ReturnYearDetailProps): ReactElement => {
	const translator = useTranslator();
	const { t } = translator;
	const formatter = useFormatter();

	const dash = <span className='returns-screen-quiet'>{t('table.notApplicable')}</span>;

	const amount = (working: number, signed: boolean): ReactNode => {
		const cents = narrowFromWorkingScale(working, MONEY_SCALES.amount);

		return <span className={signed && cents < 0 ? 'returns-screen-negative' : undefined}>{formatter.amount(cents, signed)}</span>;
	};

	// A source with nothing in it reads as a dash, a zero there saying nothing a dash does not
	const source = (working: number): ReactNode => {
		return narrowFromWorkingScale(working, MONEY_SCALES.amount) === 0 ? dash : amount(working, true);
	};

	const fraction = (value: TenThousandths | undefined): ReactNode => {
		return value === undefined ? t('table.undefined') : formatter.percentage(value);
	};

	const figureOf = (key: DetailLineKey, figures: ReturnFigures): ReactNode => {
		switch(key) {
			case 'startValue':
				return amount(figures.startValue, false);
			case 'flows':
				return amount(figures.flows, true);
			case 'endValue':
				return amount(figures.endValue, false);
			case 'averageCapital':
				return amount(figures.averageCapital, false);
			case 'share':
				return fraction(figures.share);
			case 'gain':
				return amount(figures.gain, true);
			case 'rate':
				return <ReturnRate rate={figures.rate} measure='period' since={figures.rateSince}/>;
			case 'contribution':
				return fraction(figures.contribution);
			default:
				return source(figures.sources[key]);
		}
	};

	// A kind that held nothing and saw nothing move that year has nothing to state in any line
	const cell = (figures: ReturnFigures, line: DetailLine): ReactNode => {
		return figures.empty ? dash : figureOf(line.key, figures);
	};

	const columns: DataTableColumn<DetailLine>[] = [
		{
			key: 'line',
			header: t('returns.detail.line'),
			render: (line) => {
				return t(`returns.detail.lines.${line.key}`);
			}
		},
		...kinds.map((kind): DataTableColumn<DetailLine> => {
			return {
				key: kind,
				header: t(`returns.kinds.${kind}`),
				numeric: true,
				render: (line) => {
					return cell(year.kinds[kind], line);
				}
			};
		}),
		{
			key: 'total',
			header: t('returns.detail.total'),
			numeric: true,
			render: (line) => {
				return cell(year.total, line);
			}
		}
	];

	return (
		<section className='returns-screen-card'>
			<h2 className='returns-screen-card-title'>{t('returns.detail.title', { year: yearLabel(translator, year) })}</h2>
			<DataTable
				columns={columns}
				rows={LINES}
				label={t('returns.detail.table')}
				getRowKey={(line) => {
					return line.key;
				}}
				getRowClassName={(line) => {
					if(line.key === 'gain') {
						return 'returns-screen-row-sum';
					}

					return line.opensBlock ? 'returns-screen-row-block' : undefined;
				}}/>
		</section>
	);
};
