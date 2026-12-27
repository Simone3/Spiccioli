import type { ReactElement } from 'react';
import { HintNote, type HintNoteAlignment } from 'src/components/common/HintNote';
import { useFormatter } from 'src/contexts/PreferencesContext';
import { useTranslator } from 'src/i18n/TranslationContext';
import { fractionToPercentageTenths } from 'src/logic/format/NumberFormat';
import type { IsoDate, TenThousandths } from 'src/types/LedgerTypes';

/**
 * A rate on the Returns screen, or the mark that stands in for one that is not meaningful.
 *
 * **A rate that cannot be stated says why**, because on this screen it is withheld for reasons a reader cannot guess from the
 * table: a period whose money was hardly there, or movements no yearly rate reconciles. The two have different notes, and which
 * one applies is the caller's to say — a year, or a window with under a year of history in it, is a period; any other window is a
 * rate over the movements.
 *
 * **A rate measured from later than the figures around it says from when**: a kind that held nothing when the year began is measured
 * from the day its first money arrived, and the average capital beside it is not.
 */

// Why a rate was withheld: a period measured the way a year is, or the money-weighted search over a window's movements
export type ReturnRateMeasure = 'period' | 'annualised';

export interface ReturnRateProps {
	rate: TenThousandths | undefined;
	measure: ReturnRateMeasure;

	// The day it is measured from, where that is later than the figures around it are
	since?: IsoDate | undefined;

	// Which edge the note is hung from, the rates sitting in right-aligned columns everywhere but the headline
	align?: HintNoteAlignment;
}

/**
 * A rate, or *n/m* with the reason beside it.
 * @param props The rate's props.
 * @param props.rate The rate as a fraction in ten-thousandths, or undefined where it is not meaningful.
 * @param props.measure Whether it was measured as a period or is a yearly rate over a window.
 * @param props.since The day it is measured from, where that is worth saying.
 * @param props.align Which edge of the mark the note is hung from.
 * @returns The rate.
 */
export const ReturnRate = ({ rate, measure, since, align = 'right' }: ReturnRateProps): ReactElement => {
	const { t } = useTranslator();
	const formatter = useFormatter();

	if(rate === undefined) {
		return (
			<span className='returns-screen-kind'>
				<HintNote align={align}>{t(`returns.notMeaningful.${measure}`)}</HintNote>
				<span className='returns-screen-quiet'>{t('table.undefined')}</span>
			</span>
		);
	}

	// Read off the figure as it is printed, so that a loss too small to show is not a red zero
	const isNegative = fractionToPercentageTenths(rate) < 0;

	const figure = <span className={isNegative ? 'returns-screen-negative' : undefined}>{formatter.percentage(rate)}</span>;

	if(since === undefined) {
		return figure;
	}

	return (
		<span className='returns-screen-kind'>
			<HintNote align={align}>{t('returns.rateSince', { date: formatter.storedDate(since) })}</HintNote>
			{figure}
		</span>
	);
};
