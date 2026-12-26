import type { ReactElement } from 'react';
import { Link } from 'react-router';
import { HintNote } from 'src/components/common/HintNote';
import { ReturnRate } from 'src/components/returns/ReturnRate';
import { sinceLabel, windowGapsNote } from 'src/components/returns/ReturnsFormat';
import { ReturnWindowSwitch } from 'src/components/returns/ReturnWindowSwitch';
import { APP_ROUTES } from 'src/components/shell/AppRoutes';
import { useFormatter } from 'src/contexts/PreferencesContext';
import { useTranslator } from 'src/i18n/TranslationContext';
import { MONEY_SCALES, narrowFromWorkingScale } from 'src/logic/money/Money';
import type { ReturnWindow, WindowReturns } from 'src/logic/portfolio/Returns';

/**
 * The headline, and the line that says what everything under it is measured on.
 *
 * **The rate is what the screen exists to state, and the gain is what it was earned on**, so the two stand side by side, over the
 * same window, and what they are measured since sits under both. **A window whose first day had no recent price for some holding is
 * marked there**, starting as it does from a value nobody measured. **While the file is under a year old the rate is not
 * annualised**, and the label, the line under it and the note all say so. **The basis line is the screen's one statement of its basis**: every figure on the
 * screen is after every tax, those still to come included — Portfolio's own basis ([§16.1]).
 */

export interface ReturnsHeadlineProps {

	// The returns over the window chosen
	returns: WindowReturns;

	omittedPositions: number;

	// How old a price may be before the value it gives is marked, which the mark's note names
	priceStalenessDays: number;

	window: ReturnWindow;
	onWindowChange: (window: ReturnWindow) => void;
}

/**
 * The headline.
 * @param props The headline's props.
 * @param props.returns The returns over the window chosen.
 * @param props.omittedPositions How many positions are left out of them.
 * @param props.priceStalenessDays How old a price may be before the value it gives is marked.
 * @param props.window The window chosen.
 * @param props.onWindowChange What choosing another does.
 * @returns The card.
 */
export const ReturnsHeadline = ({ returns, omittedPositions, priceStalenessDays, window, onWindowChange }: ReturnsHeadlineProps): ReactElement => {
	const translator = useTranslator();
	const { t } = translator;
	const formatter = useFormatter();

	const { rate, gain, annualised } = returns.total;
	const gainCents = narrowFromWorkingScale(gain, MONEY_SCALES.amount);
	const gapsNote = windowGapsNote(translator, formatter, returns, priceStalenessDays);
	const annualisedNote = returns.wholeFile ? t('returns.headlineNote') : t('returns.headlineNoteWindow');

	return (
		<section className='returns-screen-card'>
			<div className='returns-screen-headline'>
				<div className='returns-screen-hero'>
					<span className='returns-screen-hero-label'>
						{annualised ? t('returns.headline') : t('returns.headlineShort')}
						<HintNote align='left'>{annualised ? annualisedNote : t('returns.headlineNoteShort')}</HintNote>
					</span>
					<span className='returns-screen-hero-value'>
						<ReturnRate rate={rate} measure={annualised ? 'annualised' : 'period'} align='left'/>
					</span>
				</div>
				<div className='returns-screen-hero'>
					<span className='returns-screen-hero-label'>{t('returns.headlineGain')}</span>
					<span className={`returns-screen-hero-amount ${gainCents < 0 ? 'returns-screen-negative' : 'returns-screen-positive'}`}>
						{formatter.amount(gainCents, true)}
					</span>
				</div>
				<div className='returns-screen-headline-window'>
					<ReturnWindowSwitch window={window} onChange={onWindowChange}/>
				</div>
			</div>
			<p className='returns-screen-since'>
				{sinceLabel(translator, formatter, returns)}
				{gapsNote !== undefined && <HintNote align='left'>{gapsNote}</HintNote>}
			</p>
			<hr className='returns-screen-rule'/>
			<p className='returns-screen-basis'>
				{t('returns.basis')}
				<HintNote align='left'>{t('returns.basisNote')}</HintNote>
			</p>
			{omittedPositions > 0 && (
				<p className='returns-screen-note'>
					{t('returns.omitted', { count: omittedPositions })}
					{' '}
					<Link className='returns-screen-link' to={APP_ROUTES.checks}>{t('returns.omittedLink')}</Link>
				</p>
			)}
		</section>
	);
};
