import 'src/components/common/BarChart.css';
import type { ReactElement } from 'react';
import {
	Bar,
	BarChart as RechartsBarChart,
	CartesianGrid,
	Rectangle,
	ReferenceLine,
	ResponsiveContainer,
	Tooltip,
	XAxis,
	YAxis,
	type RectangleProps
} from 'recharts';
import type { ChartSeriesTone } from 'src/components/common/LineChart';

/**
 * The one bar chart, and the third of the three files in the application that import the charting library: a stack of figures per point, **what is positive stacked above the axis and what is negative below it**, so
 * a bar is as tall as everything that happened at its point and the difference between its two ends is their sum.
 *
 * It is the line chart's sibling and keeps its rules: every colour is a variable of `src/index.css` named by a tone, a caller hands
 * over points, series and the function that writes a figure and never sees the library, and the series are named on hover and
 * never in a key.
 *
 * **A bar can be selected**, which is what makes it more than a picture: the caller holds which point is selected and is told
 * when one is clicked or pointed at, so the table beside it can follow. The chart is not the only way to make that choice — a
 * pointer is the only thing that reaches a bar — so a caller always offers the same choice on a real control as well.
 */

export interface BarChartSeries {

	// What this series' figure is keyed by on every point
	key: string;

	label: string;
	tone: ChartSeriesTone;
}

export interface BarChartPoint {

	// What the horizontal axis reads under this bar: a year
	label: string;

	// One figure per series, in the minor units the caller's own formatter writes, positive or negative
	values: Readonly<Record<string, number>>;
}

export interface BarChartProps {
	points: readonly BarChartPoint[];
	series: readonly BarChartSeries[];

	// What the chart is called, for whoever is not looking at the heading above it
	label: string;

	formatValue: (value: number) => string;
	formatAxisValue?: (value: number) => string;

	// What the sum of a bar's figures is called in its tooltip, where the sum is worth naming: a year's gain
	totalLabel?: string;

	// Which bar is selected, by its position among the points
	selectedIndex?: number;

	onSelect?: (index: number) => void;

	// Which bar the pointer is over, or undefined once it has left the chart
	onPoint?: (index: number | undefined) => void;
}

interface ChartTooltipEntry {
	dataKey?: string | number;
	value?: number | string | null;
}

interface ChartTooltipProps {
	active?: boolean;
	label?: string | number;
	payload?: readonly ChartTooltipEntry[];
	series: readonly BarChartSeries[];
	formatValue: (value: number) => string;
	totalLabel?: string;
}

// The same room for the value axis and the same margins as the line chart, so the two read alike on a screen that has both
const VALUE_AXIS_WIDTH = 68;

const CHART_MARGIN = { top: 12, right: 8, bottom: 0, left: 0 };

const LABEL_AXIS_TICK_MARGIN = 8;

// A bar that is not the selected one is drawn quieter, which is the whole of how the selection shows on the chart
const UNSELECTED_OPACITY = 0.45;

const STACK_ID = 'stack';

const toneVariable = (tone: ChartSeriesTone): string => {
	return `var(--colors-chart-series-${tone})`;
};

// The library hands the index of the point under the pointer as a number or as the text of one, depending on the event
const pointIndexOf = (state: { activeTooltipIndex?: number | string | null } | null | undefined): number | undefined => {
	const index = Number(state?.activeTooltipIndex);

	return state?.activeTooltipIndex === undefined || state.activeTooltipIndex === null || Number.isNaN(index) ? undefined : index;
};

/**
 * What one bar reads: every series that is not zero there, and their sum where the caller names it.
 * @param props The tooltip's props.
 * @param props.active Whether a bar is being pointed at.
 * @param props.label Which bar it is.
 * @param props.payload The figures of that bar, as the library hands them over.
 * @param props.series The series, which is what names a figure and orders the rows.
 * @param props.formatValue How a figure is written.
 * @param props.totalLabel What the sum is called, where there is one.
 * @returns The tooltip, or nothing while no bar is being pointed at.
 */
const ChartTooltip = ({ active, label, payload, series, formatValue, totalLabel }: ChartTooltipProps): ReactElement | null => {
	if(!active || !payload || payload.length === 0) {
		return null;
	}

	const rows = series.map((bar) => {
		const entry = payload.find((candidate) => {
			return candidate.dataKey === bar.key;
		});

		return { bar, value: typeof entry?.value === 'number' ? entry.value : 0 };
	});

	const total = rows.reduce((running, row) => {
		return running + row.value;
	}, 0);

	return (
		<div className='bar-chart-tooltip'>
			<p className='bar-chart-tooltip-label'>{label}</p>
			<dl className='bar-chart-tooltip-figures'>
				{rows.filter((row) => {
					return row.value !== 0;
				}).map((row) => {
					return (
						<div key={row.bar.key} className='bar-chart-tooltip-figure'>
							<dt>
								<span className={`bar-chart-mark bar-chart-mark-${row.bar.tone}`}/>
								{row.bar.label}
							</dt>
							<dd>{formatValue(row.value)}</dd>
						</div>
					);
				})}
				{totalLabel !== undefined && (
					<div className='bar-chart-tooltip-figure bar-chart-tooltip-total'>
						<dt>{totalLabel}</dt>
						<dd>{formatValue(total)}</dd>
					</div>
				)}
			</dl>
		</div>
	);
};

/**
 * The one bar chart.
 * @param props The chart's props.
 * @param props.points The bars, in the order the horizontal axis reads them.
 * @param props.series The figures each bar is stacked from, in the order they are stacked and named.
 * @param props.label What the chart is called.
 * @param props.formatValue How a figure is written.
 * @param props.formatAxisValue How the value axis writes one, the figure in full by default.
 * @param props.totalLabel What the sum of a bar is called in its tooltip, where it is stated.
 * @param props.selectedIndex Which bar is selected, where one is.
 * @param props.onSelect What a click on a bar does.
 * @param props.onPoint What pointing at a bar, and leaving the chart, does.
 * @returns The chart.
 */
export const BarChart = ({
	points,
	series,
	label,
	formatValue,
	formatAxisValue = formatValue,
	totalLabel,
	selectedIndex,
	onSelect,
	onPoint
}: BarChartProps): ReactElement => {
	const rows = points.map((point) => {
		return { label: point.label, ...point.values };
	});

	return (
		<div className={onSelect ? 'bar-chart bar-chart-selectable' : 'bar-chart'}>
			<div className='bar-chart-plot' role='img' aria-label={label}>
				<ResponsiveContainer width='100%' height='100%'>
					<RechartsBarChart
						data={rows}
						margin={CHART_MARGIN}
						stackOffset='sign'
						onClick={(state) => {
							const index = pointIndexOf(state);

							if(index !== undefined) {
								onSelect?.(index);
							}
						}}
						onMouseMove={(state) => {
							onPoint?.(pointIndexOf(state));
						}}
						onMouseLeave={() => {
							onPoint?.(undefined);
						}}>
						<CartesianGrid stroke='var(--colors-chart-grid)' vertical={false}/>
						<XAxis
							dataKey='label'
							stroke='var(--colors-chart-axis)'
							tickLine={false}
							tickMargin={LABEL_AXIS_TICK_MARGIN}
							fontSize={11}/>
						<YAxis
							stroke='var(--colors-chart-axis)'
							tickLine={false}
							width={VALUE_AXIS_WIDTH}
							fontSize={11}
							tickFormatter={(value: number) => {
								return formatAxisValue(value);
							}}/>
						<ReferenceLine y={0} stroke='var(--colors-chart-axis)'/>
						<Tooltip
							cursor={{ fill: 'var(--colors-interactive-hover-background)' }}
							content={<ChartTooltip series={series} formatValue={formatValue} totalLabel={totalLabel}/>}/>
						{series.map((bar) => {
							return (
								<Bar
									key={bar.key}
									dataKey={bar.key}
									stackId={STACK_ID}
									fill={toneVariable(bar.tone)}
									isAnimationActive={false}
									shape={(props: RectangleProps & { index?: number }) => {
										const isQuiet = selectedIndex !== undefined && props.index !== selectedIndex;

										return <Rectangle {...props} fillOpacity={isQuiet ? UNSELECTED_OPACITY : 1}/>;
									}}/>
							);
						})}
					</RechartsBarChart>
				</ResponsiveContainer>
			</div>
		</div>
	);
};
