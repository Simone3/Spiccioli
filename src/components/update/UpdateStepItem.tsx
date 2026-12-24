import { useId, type ReactElement, type Ref } from 'react';
import { AppButton } from 'src/components/common/AppButton';
import { LinkedText } from 'src/components/common/LinkedText';
import { useUpdateDepartures } from 'src/components/shell/ScreenHandoff';
import { CashAccountWork } from 'src/components/update/CashAccountWork';
import { UpdateWorkRow } from 'src/components/update/UpdateWorkRow';
import { useFormatter } from 'src/contexts/PreferencesContext';
import { useUpdateRun } from 'src/contexts/UpdateRunContext';
import { useTranslator } from 'src/i18n/TranslationContext';
import { UNCATEGORISED_FILTER } from 'src/logic/transactions/Transactions';
import {
	isAccountStep,
	isStepHandled,
	type BrokerageAccountStep,
	type FollowingStep,
	type FollowingStepKind,
	type UpdateStep,
	type UpdateStepState
} from 'src/logic/update/UpdateSteps';
import { describeUpdateStep, nameUpdateStep } from 'src/logic/update/UpdateWording';

/**
 * One step of an update: a heading that opens onto its work.
 *
 * **The work is always a screen that already exists.** What is here says what is wanted of it and takes the user there with the
 * account chosen or the filter set, and the one figure entered in place is the balance, which no other screen compares.
 *
 * **An account's step starts with the account's own notes**, which is where the user keeps how that institution's export is reached.
 *
 * **Every step that is not done can be skipped**, and a skipped one stays usable: completing it makes it done.
 */

const MARKS: Record<UpdateStepState, string> = {
	done: '✓',
	skipped: '–',
	mismatch: '!',
	'to-do': '○'
};

const STATE_KEYS = {
	done: 'update.states.done',
	skipped: 'update.states.skipped',
	mismatch: 'update.states.mismatch',
	'to-do': 'update.states.toDo'
} as const satisfies Record<UpdateStepState, string>;

export interface UpdateStepItemProps {
	step: UpdateStep;
	isOpen: boolean;

	// Called with the heading, which is where the keyboard goes when the step before this one closes under it
	headingRef?: Ref<HTMLButtonElement>;

	onAddTransaction: () => void;
}

/**
 * A step.
 * @param props The step's props.
 * @param props.step The step.
 * @param props.isOpen Whether its work is on screen.
 * @param props.headingRef Where the heading is put.
 * @param props.onAddTransaction What adding a row by hand to its account does.
 * @returns The step.
 */
export const UpdateStepItem = ({ step, isOpen, headingRef, onAddTransaction }: UpdateStepItemProps): ReactElement => {
	const translator = useTranslator();
	const { t } = translator;
	const formatter = useFormatter();
	const { openStep, skipStep, undoSkip } = useUpdateRun();
	const { toChecks, toPayslipImport, toTradeImport, toTransactions, toUpdatePrices } = useUpdateDepartures();
	const bodyId = useId();
	const line = describeUpdateStep(step, translator, formatter);

	const renderNotes = (): ReactElement | undefined => {
		if(!isAccountStep(step) || step.account.notes === '') {
			return undefined;
		}

		return (
			<div className='update-screen-notes'>
				<h3 className='update-screen-group-label'>{t('update.notes')}</h3>
				<p><LinkedText text={step.account.notes}/></p>
			</div>
		);
	};

	const renderBrokerageWork = (brokerage: BrokerageAccountStep): ReactElement => {
		const institution = brokerage.institution?.name ?? brokerage.account.name;

		const describe = (): string => {
			if(brokerage.outstanding > 0) {
				return t('update.trades.waiting', { institution, count: brokerage.outstanding });
			}

			if(brokerage.addedCount > 0) {
				return t('update.sentence', { line });
			}

			return brokerage.latestDate === undefined ?
				t('update.trades.promptNone', { institution }) :
				t('update.trades.prompt', { institution, date: formatter.storedDate(brokerage.latestDate) });
		};

		return (
			<UpdateWorkRow
				title={t('update.trades.title')}
				actions={
					<AppButton
						variant='primary'
						onClick={() => {
							toTradeImport(brokerage.account.id);
						}}>
						{t('update.trades.action')}
					</AppButton>
				}>
				<p>{describe()}</p>
			</UpdateWorkRow>
		);
	};

	const departures: Record<FollowingStepKind, () => void> = {
		prices: toUpdatePrices,
		payslips: toPayslipImport,
		categories: () => {
			toTransactions({ category: UNCATEGORISED_FILTER });
		},
		receipts: () => {
			toTransactions({ receipt: 'naMissing' });
		},
		checks: toChecks
	};

	const renderFollowingWork = (following: FollowingStep): ReactElement => {
		const { kind, outstanding, isWaitingForAccounts } = following;

		// A filter that selects nothing is not worth going to, where the other three do something with nothing outstanding too
		const leadsNowhere = outstanding === 0 && (kind === 'categories' || kind === 'receipts');

		return (
			<UpdateWorkRow
				title={t(`update.following.${kind}.title`)}
				actions={
					<AppButton variant='primary' disabled={leadsNowhere} onClick={departures[kind]}>
						{t(`update.following.${kind}.action`)}
					</AppButton>
				}>
				<p>{leadsNowhere && isWaitingForAccounts ? t('update.following.afterAccounts') : t('update.sentence', { line })}</p>
			</UpdateWorkRow>
		);
	};

	const renderWork = (): ReactElement => {
		switch(step.kind) {
			case 'cash':
				return <CashAccountWork step={step} onAddTransaction={onAddTransaction}/>;
			case 'brokerage':
				return renderBrokerageWork(step);
			default:
				return renderFollowingWork(step);
		}
	};

	const renderSkip = (): ReactElement | undefined => {
		if(step.state === 'done') {
			return undefined;
		}

		return (
			<div className='update-screen-skip'>
				{step.state === 'skipped' ?
					<>
						<span>{t('update.skip.skipped')}</span>
						<AppButton
							variant='ghost'
							onClick={() => {
								undoSkip(step.id);
							}}>
							{t('update.skip.undo')}
						</AppButton>
					</> :
					<AppButton
						variant='ghost'
						onClick={() => {
							skipStep(step);
						}}>
						{step.isUntouched ? t('update.skip.nothing') : t('update.skip.anyway')}
					</AppButton>}
			</div>
		);
	};

	return (
		<li className={`update-screen-step${isOpen ? ' update-screen-step-open' : ''}${isStepHandled(step) ? ' update-screen-step-handled' : ''}`}>
			<h2 className='update-screen-step-title'>
				<button
					ref={headingRef}
					type='button'
					className='update-screen-step-heading'
					aria-expanded={isOpen}
					aria-controls={isOpen ? bodyId : undefined}
					onClick={() => {
						openStep(isOpen ? undefined : step);
					}}>
					<span className={`update-screen-mark update-screen-mark-${step.state}`} role='img' aria-label={t(STATE_KEYS[step.state])}>
						{MARKS[step.state]}
					</span>
					<span className='update-screen-step-name'>{nameUpdateStep(step, translator)}</span>
					<span className={`update-screen-step-line${step.state === 'mismatch' ? ' update-screen-mismatch' : ''}`}>{line}</span>
				</button>
			</h2>
			{isOpen && (
				<div className='update-screen-step-body' id={bodyId}>
					{renderNotes()}
					{renderWork()}
					{renderSkip()}
				</div>
			)}
		</li>
	);
};
