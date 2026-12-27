import type { ReactElement } from 'react';
import { HintNote } from 'src/components/common/HintNote';
import { useFormatter } from 'src/contexts/PreferencesContext';
import { useTranslator } from 'src/i18n/TranslationContext';
import type { MeasuredReturn } from 'src/logic/investments/AnnualisedReturn';

/**
 * What a position, or every trade in the file, has earned: a yearly rate, or what it earned since its first purchase while that is
 * under a year ago ([§11.8]).
 *
 * **In the table the second kind is marked**, a column of yearly rates being where it would be read as one. The detail panel says
 * the same in its label and in the line under its figures instead.
 */

export interface HoldingReturnProps {
	figure: MeasuredReturn | undefined;

	// Whether a rate that is not a yearly one carries the note saying so
	marked?: boolean;
}

/**
 * A holding's return, or *n/m* where there is none to state.
 * @param props The figure's props.
 * @param props.figure The return, and whether it is a yearly one.
 * @param props.marked Whether one that is not carries its note.
 * @returns The figure.
 */
export const HoldingReturn = ({ figure, marked = false }: HoldingReturnProps): ReactElement => {
	const { t } = useTranslator();
	const formatter = useFormatter();

	if(figure?.rate === undefined) {
		return <span className='investments-screen-quiet'>{t('table.undefined')}</span>;
	}

	const rate = (
		<span className={figure.rate < 0 ? 'investments-screen-negative' : 'investments-screen-positive'}>
			{formatter.percentage(figure.rate)}
		</span>
	);

	if(figure.annualised || !marked) {
		return rate;
	}

	return (
		<span className='investments-screen-marked'>
			<HintNote align='right'>{t('holdings.notAnnualised')}</HintNote>
			{rate}
		</span>
	);
};
