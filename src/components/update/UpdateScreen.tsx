import 'src/components/update/UpdateScreen.css';
import { useEffect, useRef, useState, type ReactElement } from 'react';
import { AppButton, AppLinkButton } from 'src/components/common/AppButton';
import { ConfirmDialog } from 'src/components/common/ConfirmDialog';
import { EmptyState } from 'src/components/common/EmptyState';
import { APP_ROUTES } from 'src/components/shell/AppRoutes';
import { ScreenLayout } from 'src/components/shell/ScreenLayout';
import { TransactionForm } from 'src/components/transactions/TransactionForm';
import { UpdateStepItem } from 'src/components/update/UpdateStepItem';
import { useChecks } from 'src/contexts/ChecksContext';
import { useLedger } from 'src/contexts/LedgerContext';
import { useFormatter } from 'src/contexts/PreferencesContext';
import { useUpdateRun } from 'src/contexts/UpdateRunContext';
import { useTranslator } from 'src/i18n/TranslationContext';
import { DateUtils } from 'src/framework/utils/DateUtils';
import { daysBetweenIsoDates } from 'src/logic/checks/CheckDates';
import { createTransaction } from 'src/logic/transactions/Transactions';
import { isAccountStep, measureUpdate, type UpdateStep, type UpdateSummary } from 'src/logic/update/UpdateSteps';
import type { IsoDate, LedgerId, Transaction } from 'src/types/LedgerTypes';

/**
 * Update: bringing the file up to date, one account at a time ([§17]).
 *
 * **It is a list that leads to the screens and not a wizard that contains them.** Nothing on it does a second time what another
 * screen already does, and leaving it is the ordinary case: the update lives above the screens, so the list is found where it
 * was left and a step completed elsewhere is found completed.
 *
 * **The transaction form belongs to the screen and not to the step it was opened from**: the row it writes can be the one that
 * makes the balance match, and the step closing must not take a form with *Save and add another* pressed on it along.
 */

const latestTransactionDate = (transactions: readonly Transaction[]): IsoDate | undefined => {
	return transactions.reduce<IsoDate | undefined>((latest, transaction) => {
		return latest === undefined || transaction.date > latest ? transaction.date : latest;
	}, undefined);
};

/**
 * The Update screen.
 * @returns The screen.
 */
export const UpdateScreen = (): ReactElement => {
	const { t } = useTranslator();
	const formatter = useFormatter();
	const { document: ledger, updateDocument } = useLedger();
	const { failingCount } = useChecks();
	const { steps, openStepId, justCompletedStepId, summary, start, end, acknowledgeCompletion } = useUpdateRun();
	const [ isEnding, setIsEnding ] = useState(false);
	const [ addingTo, setAddingTo ] = useState<LedgerId | undefined>(undefined);
	const openHeadingRef = useRef<HTMLButtonElement>(null);
	const shownStepIdRef = useRef(openStepId);

	// What was completed is only news to somebody who was looking at another screen
	useEffect(() => {
		if(justCompletedStepId !== undefined) {
			acknowledgeCompletion();
		}
	}, [ acknowledgeCompletion, justCompletedStepId ]);

	// A step that completes takes the control it was completed with off the screen, which would drop the keyboard at the top of the
	// page. It goes to the heading that opened instead, and only when nothing else holds it.
	useEffect(() => {
		if(shownStepIdRef.current !== openStepId && window.document.activeElement === window.document.body) {
			openHeadingRef.current?.focus();
		}

		shownStepIdRef.current = openStepId;
	}, [ openStepId ]);

	const describeSummary = (added: UpdateSummary): string => {
		const total = Object.values(added).reduce<number>((running, count: number) => {
			return running + count;
		}, 0);

		return total === 0 ?
			t('update.summary.nothingAdded') :
			t('update.summary.added', {
				transactions: t('update.summary.transactions', { count: added.transactions }),
				trades: t('update.summary.trades', { count: added.trades }),
				dividends: t('update.summary.dividends', { count: added.dividends }),
				prices: t('update.summary.prices', { count: added.prices }),
				payslips: t('update.summary.payslips', { count: added.payslips })
			});
	};

	const describeAge = (): string => {
		const latest = latestTransactionDate(ledger?.transactions ?? []);

		if(latest === undefined) {
			return t('update.idle.noTransactions');
		}

		const age = daysBetweenIsoDates(latest, DateUtils.toStandardYearMonthDay(DateUtils.startOfToday()));
		const date = formatter.storedDate(latest);

		return age > 0 ? t('update.idle.latestAge', { date, count: age }) : t('update.idle.latest', { date });
	};

	if(!ledger || ledger.accounts.length === 0) {
		return (
			<ScreenLayout title={t('screens.update')}>
				<EmptyState message={t('emptyState.portfolio')}>
					<AppLinkButton to={APP_ROUTES.accounts} variant='primary'>{t('emptyState.goToAccounts')}</AppLinkButton>
				</EmptyState>
			</ScreenLayout>
		);
	}

	if(!steps) {
		return (
			<ScreenLayout title={t('screens.update')}>
				<div className='update-screen-idle'>
					{summary && (
						<div className='update-screen-summary' role='status'>
							<h2 className='update-screen-summary-title'>{t('update.summary.title')}</h2>
							<p>{describeSummary(summary)}</p>
							<p>
								{failingCount === 0 ?
									t('update.summary.checksPassing') :
									t('update.summary.checksFailing', { count: failingCount })}
							</p>
						</div>
					)}
					<p>{describeAge()}</p>
					<p>{t('update.idle.explanation')}</p>
					<AppButton variant='primary' onClick={start}>{summary ? t('update.startAnother') : t('update.start')}</AppButton>
				</div>
			</ScreenLayout>
		);
	}

	const progress = measureUpdate(steps);
	const isFinished = progress.toGo === 0;

	// A count of nothing skipped and nothing left is not worth stating, where nothing done yet is
	const subtitle = [
		t('update.heading.done', { count: progress.done }),
		progress.skipped > 0 ? t('update.heading.skipped', { count: progress.skipped }) : undefined,
		isFinished ? undefined : t('update.heading.toGo', { count: progress.toGo })
	].filter((part) => {
		return part !== undefined;
	}).join(' · ');

	const saveTransaction = (values: Omit<Transaction, 'id' | 'insertionSeq'>, addAnother: boolean): void => {
		updateDocument((current) => {
			return {
				...current,
				transactions: [ ...current.transactions, createTransaction({ values, transactions: current.transactions, rules: current.rules }) ]
			};
		});

		if(!addAnother) {
			setAddingTo(undefined);
		}
	};

	const renderGroup = (label: string, group: readonly UpdateStep[]): ReactElement | undefined => {
		if(group.length === 0) {
			return undefined;
		}

		return (
			<section className='update-screen-group' aria-label={label}>
				<p className='update-screen-group-label'>{label}</p>
				<ol className='update-screen-steps'>
					{group.map((step) => {
						const isOpen = step.id === openStepId;

						return (
							<UpdateStepItem
								key={step.id}
								step={step}
								isOpen={isOpen}
								headingRef={isOpen ? openHeadingRef : undefined}
								onAddTransaction={() => {
									setAddingTo(isAccountStep(step) ? step.account.id : undefined);
								}}/>
						);
					})}
				</ol>
			</section>
		);
	};

	return (
		<ScreenLayout
			title={t('screens.update')}
			subtitle={subtitle}
			actions={
				<AppButton
					variant={isFinished ? 'primary' : 'ghost'}
					onClick={() => {
						if(isFinished) {
							end();
						}
						else {
							setIsEnding(true);
						}
					}}>
					{isFinished ? t('update.finish') : t('update.end')}
				</AppButton>
			}>
			<progress
				className='update-screen-progress'
				aria-label={t('update.heading.progressLabel')}
				value={progress.handled}
				max={progress.total}/>

			{renderGroup(t('update.groups.accounts'), steps.filter(isAccountStep))}
			{renderGroup(t('update.groups.following'), steps.filter((step) => {
				return !isAccountStep(step);
			}))}

			{addingTo !== undefined && (
				<TransactionForm
					transaction={undefined}
					initialAccountId={addingTo}
					onSave={saveTransaction}
					onCancel={() => {
						setAddingTo(undefined);
					}}/>
			)}

			{isEnding && (
				<ConfirmDialog
					title={t('update.endConfirmation.title')}
					message={t('update.endConfirmation.message', { count: progress.toGo })}
					confirmLabel={t('update.end')}
					cancelLabel={t('update.endConfirmation.stay')}
					onConfirm={() => {
						setIsEnding(false);
						end();
					}}
					onCancel={() => {
						setIsEnding(false);
					}}/>
			)}
		</ScreenLayout>
	);
};
