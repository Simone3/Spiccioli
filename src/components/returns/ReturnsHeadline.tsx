import type { ReactElement } from 'react';
import { Link } from 'react-router';
import { HintNote } from 'src/components/common/HintNote';
import { sinceLabel } from 'src/components/returns/ReturnsFormat';
import { APP_ROUTES } from 'src/components/shell/AppRoutes';
import { useFormatter } from 'src/contexts/PreferencesContext';
import { useTranslator } from 'src/i18n/TranslationContext';
import { MONEY_SCALES, narrowFromWorkingScale } from 'src/logic/money/Money';
import type { PortfolioReturns } from 'src/logic/portfolio/Returns';
import type { Cents } from 'src/types/LedgerTypes';

/**
 * The headline, and the line that says what everything under it is measured on.
 *
 * **The rate is what the screen exists to state, and the gain is what it was earned on**, so the two stand side by side and the
 * month the file starts in sits under both. **The basis line is the screen's one statement of its basis**: every figure on the
 * screen is after the taxes already paid and before the ones still to come, and its note names the amount that separates the
 * two — Portfolio's net worth from its gross total, today ([§16.1]).
 */

export interface ReturnsHeadlineProps {
	returns: PortfolioReturns;

	// What Portfolio takes off and this screen does not: the gross total less the net worth, today
	notTakenOff: Cents;
}

/**
 * The headline.
 * @param props The headline's props.
 * @param props.returns The returns.
 * @param props.notTakenOff The taxes and fees still to come, in cents.
 * @returns The card.
 */
export const ReturnsHeadline = ({ returns, notTakenOff }: ReturnsHeadlineProps): ReactElement => {
	const translator = useTranslator();
	const { t } = translator;
	const formatter = useFormatter();

	const { rate, gain } = returns.lifetimeTotal;
	const gainCents = narrowFromWorkingScale(gain, MONEY_SCALES.amount);

	return (
		<section className='returns-screen-card'>
			<div className='returns-screen-headline'>
				<div className='returns-screen-hero'>
					<span className='returns-screen-hero-label'>
						{t('returns.headline')}
						<HintNote align='left'>{t('returns.headlineNote')}</HintNote>
					</span>
					<span className='returns-screen-hero-value'>
						{rate === undefined ? t('table.undefined') : formatter.percentage(rate)}
					</span>
				</div>
				<div className='returns-screen-hero'>
					<span className='returns-screen-hero-label'>{t('returns.headlineGain')}</span>
					<span className={`returns-screen-hero-amount ${gainCents < 0 ? 'returns-screen-negative' : 'returns-screen-positive'}`}>
						{formatter.amount(gainCents, true)}
					</span>
				</div>
			</div>
			<p className='returns-screen-since'>{sinceLabel(translator, returns.start)}</p>
			<hr className='returns-screen-rule'/>
			<p className='returns-screen-basis'>
				{t('returns.basis')}
				<HintNote align='left'>{t('returns.basisNote', { amount: formatter.amount(notTakenOff) })}</HintNote>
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
