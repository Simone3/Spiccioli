import { screen } from '@testing-library/react';
import { beforeAll } from 'vitest';
import { renderWithProviders, stubChartLayout, stubLedgerBridge } from '../testUtils';
import { BarChart, type BarChartPoint, type BarChartSeries } from 'src/components/common/BarChart';

/**
 * The bar chart, asserted on what can be without a browser: that every series is stacked in the colour the theme fixes, that a
 * figure below zero is drawn below the axis rather than on top of the others, and that the selected bar is the one drawn in full.
 */

const SERIES: readonly BarChartSeries[] = [
	{ key: 'interest', label: 'interest', tone: 1 },
	{ key: 'costs', label: 'costs and taxes', tone: 5 }
];

const POINTS: readonly BarChartPoint[] = [
	{ label: '2024', values: { interest: 20000, costs: -3000 } },
	{ label: '2025', values: { interest: 30000, costs: -4000 } }
];

beforeAll(stubChartLayout);

const renderChart = async(selectedIndex?: number): Promise<void> => {
	stubLedgerBridge();
	renderWithProviders(
		<BarChart
			points={POINTS}
			series={SERIES}
			label='Gain by source'
			selectedIndex={selectedIndex}
			formatValue={(value) => {
				return `€ ${value / 100}`;
			}}/>
	);
	await screen.findByRole('img', { name: 'Gain by source' });
};

const rectanglesOf = (tone: number): Element[] => {
	return [ ...document.querySelectorAll('path.recharts-rectangle') ].filter((rectangle) => {
		return rectangle.getAttribute('fill') === `var(--colors-chart-series-${tone})`;
	});
};

// The vertical extent of a drawn bar, which is enough to say which side of the axis it stands on
const topOf = (rectangle: Element): number => {
	return Number(rectangle.getAttribute('y'));
};

describe('the bar chart', () => {
	test('stacks one rectangle per series and point, in the colours the theme fixes', async() => {
		await renderChart();

		expect(rectanglesOf(1)).toHaveLength(2);
		expect(rectanglesOf(5)).toHaveLength(2);
	});

	test('draws a figure below zero under the axis, below the figures above it', async() => {
		await renderChart();

		const [ interest ] = rectanglesOf(1);
		const [ costs ] = rectanglesOf(5);

		expect(topOf(costs)).toBeGreaterThan(topOf(interest));
	});

	test('draws no bar for a figure that is not there', async() => {
		stubLedgerBridge();
		renderWithProviders(
			<BarChart
				points={[ { label: '2024', values: { interest: null } }, { label: '2025', values: { interest: 30000 } } ]}
				series={[ SERIES[0] ]}
				label='Rates'
				formatValue={String}/>
		);
		await screen.findByRole('img', { name: 'Rates' });

		expect(rectanglesOf(1)).toHaveLength(1);
	});

	test('draws the selected bar in full and the others quieter', async() => {
		await renderChart(1);

		const [ first, second ] = rectanglesOf(1);

		expect(Number(first.getAttribute('fill-opacity'))).toBeLessThan(1);
		expect(Number(second.getAttribute('fill-opacity'))).toBe(1);
	});
});
