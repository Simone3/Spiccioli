import type { ReactElement } from 'react';
import { BarChart, type BarChartPoint, type BarChartSeries } from 'src/components/common/BarChart';
import { yearBarLabel } from 'src/components/returns/ReturnsFormat';
import { useFormatter } from 'src/contexts/PreferencesContext';
import { useTranslator } from 'src/i18n/TranslationContext';
import type { ReturnYear } from 'src/logic/portfolio/Returns';

/**
 * The total rate of each year, one bar per year, oldest on the left: the *Total* column of the table under it.
 *
 * **It stands beside the gain by source and is never drawn over it**: the amounts grow with the money and the rate does not, which
 * is what the two side by side show, and one chart with two scales would hide. **A year's rate is not annualised**, a partial
 * year being labelled with the months it covers, and **a year whose rate is withheld has no bar** rather than one at zero.
 */

export interface ReturnRatesChartProps {

	// Ascending, which is the order the axis reads them in
	years: readonly ReturnYear[];

	selectedYear: number;
	onSelect: (year: number) => void;
	onPoint: (year: number | undefined) => void;
}

const RATE = 'rate';

/**
 * The chart card.
 * @param props The chart's props.
 * @param props.years The years, oldest first.
 * @param props.selectedYear The year shown in detail.
 * @param props.onSelect What clicking a bar does.
 * @param props.onPoint What pointing at a bar does.
 * @returns The card.
 */
export const ReturnRatesChart = ({ years, selectedYear, onSelect, onPoint }: ReturnRatesChartProps): ReactElement => {
	const translator = useTranslator();
	const { t } = translator;
	const formatter = useFormatter();

	const series: BarChartSeries[] = [ { key: RATE, label: t('returns.ratesChart.rate'), tone: 1 } ];

	const points: BarChartPoint[] = years.map((year) => {
		return { ...yearBarLabel(translator, year), values: { [RATE]: year.total.rate ?? null } };
	});

	const selectedIndex = years.findIndex((year) => {
		return year.year === selectedYear;
	});

	return (
		<section className='returns-screen-card'>
			<h2 className='returns-screen-card-title'>{t('returns.ratesChart.title')}</h2>
			<BarChart
				points={points}
				series={series}
				label={t('returns.ratesChart.label')}
				absentLabel={t('table.undefined')}
				formatValue={formatter.percentage}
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
