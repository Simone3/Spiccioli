import { screen } from '@testing-library/react';
import { renderWithTranslations } from '../testUtils';
import { ReturnRate } from 'src/components/returns/ReturnRate';

/**
 * A rate on the Returns screen: **its color is the printed figure's and not the stored one's**, so a loss that rounds away is not
 * drawn as one.
 */

describe('a rate', () => {
	test('is drawn as a loss where the figure printed is one', () => {
		renderWithTranslations(<ReturnRate rate={-70} measure='period'/>);

		expect(screen.getByText('− 0,7%')).toHaveClass('returns-screen-negative');
	});

	test('is a plain zero where the loss is too small to print', () => {
		renderWithTranslations(<ReturnRate rate={-4} measure='period'/>);

		expect(screen.getByText('0,0%')).not.toHaveClass('returns-screen-negative');
	});
});
