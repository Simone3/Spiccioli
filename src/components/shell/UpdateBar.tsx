import 'src/components/shell/UpdateBar.css';
import type { ReactElement } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { AppButton } from 'src/components/common/AppButton';
import { APP_ROUTES } from 'src/components/shell/AppRoutes';
import { useFormatter } from 'src/contexts/PreferencesContext';
import { useUnsavedDraftGuard } from 'src/contexts/UnsavedDraftContext';
import { useUpdateRun } from 'src/contexts/UpdateRunContext';
import { useTranslator } from 'src/i18n/TranslationContext';
import { findStep, measureUpdate, nextStepToDo, type UpdateStep } from 'src/logic/update/UpdateSteps';
import { describeUpdateStep, nameUpdateStep } from 'src/logic/update/UpdateWording';

/**
 * The bar a running update shows at the top of every screen but its own ([§17.4]).
 *
 * **It is a recap and a way back, and holds no other control**: a step is worked through on the list and on the screen it leads
 * to, and a second copy of its controls here would be a third place. *Back to update* leaves the way the sidebar does, so a
 * paste nobody imported asks first.
 */

/**
 * The bar.
 * @returns The bar, or nothing where no update is running or its list is the screen being looked at.
 */
export const UpdateBar = (): ReactElement | undefined => {
	const translator = useTranslator();
	const { t } = translator;
	const formatter = useFormatter();
	const { steps, openStepId, justCompletedStepId } = useUpdateRun();
	const { requestDeparture } = useUnsavedDraftGuard();
	const { pathname } = useLocation();
	const navigate = useNavigate();

	if(!steps || pathname === APP_ROUTES.update) {
		return undefined;
	}

	const { handled, total, toGo } = measureUpdate(steps);
	const next = findStep(steps, openStepId) ?? nextStepToDo(steps);
	const justCompleted = findStep(steps, justCompletedStepId);

	const describe = (step: UpdateStep): ReactElement => {
		return (
			<>
				<strong className='update-bar-step'>{nameUpdateStep(step, translator)}</strong>
				<span className={step.state === 'mismatch' ? 'update-bar-line update-bar-line-mismatch' : 'update-bar-line'}>
					{describeUpdateStep(step, translator, formatter)}
				</span>
			</>
		);
	};

	const recap = (): ReactElement | undefined => {
		if(toGo === 0 || !next) {
			return <span className='update-bar-line'>{t('update.bar.finished')}</span>;
		}

		// Said only while it is still so: the file can stop bearing out a step that was completed a moment ago
		if(justCompleted?.state === 'done') {
			return (
				<>
					<strong className='update-bar-step update-bar-step-done'>
						<span role='img' aria-label={t('update.states.done')}>✓</span>
						{' '}
						{nameUpdateStep(justCompleted, translator)}
					</strong>
					<span className='update-bar-line'>{t('update.bar.next', { step: nameUpdateStep(next, translator) })}</span>
				</>
			);
		}

		return describe(next);
	};

	return (
		<section className='update-bar' aria-label={t('update.bar.label')}>
			<span className='update-bar-progress'>{t('update.bar.progress', { handled, total })}</span>
			<p className='update-bar-recap'>{recap()}</p>
			<AppButton
				onClick={() => {
					requestDeparture(() => {
						void navigate(APP_ROUTES.update);
					});
				}}>
				{t('update.backToUpdate')}
			</AppButton>
		</section>
	);
};
