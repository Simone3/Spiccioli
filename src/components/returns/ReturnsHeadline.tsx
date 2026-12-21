import type { ReactElement } from 'react';
import { Link } from 'react-router';
import { HintNote } from 'src/components/common/HintNote';
import { ReturnRate } from 'src/components/returns/ReturnRate';
import { sinceLabel } from 'src/components/returns/ReturnsFormat';
import { APP_ROUTES } from 'src/components/shell/AppRoutes';
import { useFormatter } from 'src/contexts/PreferencesContext';
import { useTranslator } from 'src/i18n/TranslationContext';
import { MONEY_SCALES, narrowFromWorkingScale } from 'src/logic/money/Money';
import type { PortfolioReturns } from 'src/logic/portfolio/Returns';

/**
 * The headline, and the line that says what everything under it is measured on.
 *
 * **The rate is what the screen exists to state, and the gain is what it was earned on**, so the two stand side by side and the
 * month the file starts in sits under both. **While the file is under a year old the rate is not annualised**, and the label, the
 * line under it and the note all say so. **The basis line is the screen's one statement of its basis**: every figure on the
 * screen is after every tax, those still to come included — Portfolio's own basis ([§16.1]).
 */

export interface ReturnsHeadlineProps {
	returns: PortfolioReturns;
}

/**
 * The headline.
 * @param props The headline's props.
 * @param props.returns The returns.
 * @returns The card.
 */
export const ReturnsHeadline = ({ returns }: ReturnsHeadlineProps): ReactElement => {
	const translator = useTranslator();
	const { t } = translator;
	const formatter = useFormatter();

	const { rate, gain, annualised } = returns.lifetimeTotal;
	const gainCents = narrowFromWorkingScale(gain, MONEY_SCALES.amount);

	return (
		<section className='returns-screen-card'>
			<div className='returns-screen-headline'>
				<div className='returns-screen-hero'>
					<span className='returns-screen-hero-label'>
						{annualised ? t('returns.headline') : t('returns.headlineShort')}
						<HintNote align='left'>{annualised ? t('returns.headlineNote') : t('returns.headlineNoteShort')}</HintNote>
					</span>
					<span className='returns-screen-hero-value'>
						<ReturnRate rate={rate} measure={annualised ? 'lifetime' : 'period'} align='left'/>
					</span>
				</div>
				<div className='returns-screen-hero'>
					<span className='returns-screen-hero-label'>{t('returns.headlineGain')}</span>
					<span className={`returns-screen-hero-amount ${gainCents < 0 ? 'returns-screen-negative' : 'returns-screen-positive'}`}>
						{formatter.amount(gainCents, true)}
					</span>
				</div>
			</div>
			<p className='returns-screen-since'>{sinceLabel(translator, returns.start, annualised)}</p>
			<hr className='returns-screen-rule'/>
			<p className='returns-screen-basis'>
				{t('returns.basis')}
				<HintNote align='left'>{t('returns.basisNote')}</HintNote>
			</p>
			{returns.omittedPositions > 0 && (
				<p className='returns-screen-note'>
					{t('returns.omitted', { count: returns.omittedPositions })}
					{' '}
					<Link className='returns-screen-link' to={APP_ROUTES.checks}>{t('returns.omittedLink')}</Link>
				</p>
			)}
		</section>
	);
};
