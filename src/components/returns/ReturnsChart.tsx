import type { ReactElement } from 'react';
import { BarChart, type BarChartPoint, type BarChartSeries } from 'src/components/common/BarChart';
import { useAmountAxisFormatter } from 'src/components/common/ChartAxisFormat';
import { yearBarLabel } from 'src/components/returns/ReturnsFormat';
import { useFormatter } from 'src/contexts/PreferencesContext';
import { useTranslator } from 'src/i18n/TranslationContext';
import { MONEY_SCALES, narrowPartsFromWorkingScale } from 'src/logic/money/Money';
import type { ReturnSource, ReturnYear } from 'src/logic/portfolio/Returns';

/**
 * The gain by source, one bar per year, oldest on the left.
 *
 * **What was gained stacks above the axis and what was taken below it**, so the bar is everything that happened to the money that
 * year and its gain is the difference between the two ends. **The chart answers where and the one beside it answers how well**:
 * it draws amounts and never a rate. The three costs are one series here and three lines in the year's detail.
 *
 * **There is no window**: every year the file has is a bar, a partial one included, labelled with the months it covers.
 */

export interface ReturnsChartProps {

	// Ascending, which is the order the axis reads them in
	years: readonly ReturnYear[];

	selectedYear: number;
	onSelect: (year: number) => void;
	onPoint: (year: number | undefined) => void;
}

type ChartStack = 'interest' | 'dividends' | 'revaluations' | 'price-movement' | 'costs';

// The five series, in the order they stack and are named, and the sources each one sums
const STACKS: readonly { key: ChartStack; tone: BarChartSeries['tone']; sources: readonly ReturnSource[] }[] = [
	{ key: 'interest', tone: 1, sources: [ 'interest' ] },
	{ key: 'dividends', tone: 2, sources: [ 'dividends' ] },
	{ key: 'revaluations', tone: 3, sources: [ 'revaluations' ] },
	{ key: 'price-movement', tone: 4, sources: [ 'price-movement' ] },
	{ key: 'costs', tone: 5, sources: [ 'bank-fees', 'wealth-tax', 'tax-on-gains' ] }
];

/**
 * The chart card.
 * @param props The chart's props.
 * @param props.years The years, oldest first.
 * @param props.selectedYear The year shown in detail.
 * @param props.onSelect What clicking a bar does.
 * @param props.onPoint What pointing at a bar does.
 * @returns The card.
 */
export const ReturnsChart = ({ years, selectedYear, onSelect, onPoint }: ReturnsChartProps): ReactElement => {
	const translator = useTranslator();
	const { t } = translator;
	const formatter = useFormatter();
	const formatAxisValue = useAmountAxisFormatter();

	const series: BarChartSeries[] = STACKS.map((stack) => {
		return { key: stack.key, label: t(`returns.chart.series.${stack.key}`), tone: stack.tone };
	});

	// Each bar is narrowed against its own gain, so the tooltip's sum is the year's gain in the table to the cent
	const points: BarChartPoint[] = years.map((year) => {
		const sources = year.total.sources;
		const amounts = narrowPartsFromWorkingScale(STACKS.map((stack) => {
			return stack.sources.reduce((running, source) => {
				return running + sources[source];
			}, 0);
		}), MONEY_SCALES.amount);

		return {
			...yearBarLabel(translator, year),
			values: Object.fromEntries(STACKS.map((stack, index) => {
				return [ stack.key, amounts[index] ];
			}))
		};
	});

	const selectedIndex = years.findIndex((year) => {
		return year.year === selectedYear;
	});

	return (
		<section className='returns-screen-card'>
			<h2 className='returns-screen-card-title'>{t('returns.chart.title')}</h2>
			<BarChart
				points={points}
				series={series}
				label={t('returns.chart.label')}
				totalLabel={t('returns.chart.gain')}
				formatValue={(cents) => {
					return formatter.amount(cents, true);
				}}
				formatAxisValue={formatAxisValue}
				selectedIndex={selectedIndex < 0 ? undefined : selectedIndex}
				onSelect={(index) => {
					onSelect(years[index].year);
				}}
				onPoint={(index) => {
					onPoint(index === undefined ? undefined : years[index]?.year);
				}}/>
		</section>
	);
};
