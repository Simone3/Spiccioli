import 'src/components/history/HistoryScreen.css';
import type { ReactElement } from 'react';
import { AppButton } from 'src/components/common/AppButton';
import { EmptyState } from 'src/components/common/EmptyState';
import { ScreenLayout } from 'src/components/shell/ScreenLayout';
import { useLedger } from 'src/contexts/LedgerContext';
import { useFormatter } from 'src/contexts/PreferencesContext';
import { useTranslator } from 'src/i18n/TranslationContext';
import { describeLedgerChange } from 'src/logic/history/ChangeWording';
import { ledgerAtPosition, type LedgerHistory } from 'src/logic/history/LedgerHistory';

/**
 * History: every change made to the file since it was opened, newest first, and the way back through them ([§12.3]).
 *
 * **A row is a point the file has been at and not only a change**, which is why each one has a single button that goes there:
 * back to an older one, or up to one that was undone. Changes are undone in order and never one out of the middle, so going to a
 * row takes everything after it with it, and the list says so by dimming what is no longer in the file.
 *
 * **Nothing here confirms**, whatever is undone being redone from the same place.
 */

interface HistoryRow {

	// How many of the changes are in the file at this point, the bottom row being none of them
	position: number;
	at: Date;
	description: string;
}

/**
 * The History screen.
 * @returns The screen.
 */
export const HistoryScreen = (): ReactElement => {
	const translator = useTranslator();
	const formatter = useFormatter();
	const { history, goToHistoryPosition } = useLedger();
	const { t } = translator;

	if(!history || history.entries.length === 0) {
		return (
			<ScreenLayout title={t('screens.history')}>
				<EmptyState message={t('history.empty')}/>
			</ScreenLayout>
		);
	}

	const { entries, position, start } = history;
	const undoneCount = entries.length - position;

	const summarise = (): string => {
		const changes = t(start.isAsOpened ? 'history.summary' : 'history.summaryTrimmed', { count: entries.length });

		return undoneCount === 0 ? changes : t('history.summaryUndone', { changes, undone: undoneCount });
	};

	const listRows = ({ entries: changes }: LedgerHistory): HistoryRow[] => {
		const rows = changes.map((entry, index): HistoryRow => {
			return {
				position: index + 1,
				at: entry.madeAt,
				description: entry.changes.map((change) => {
					return describeLedgerChange({
						change,
						before: ledgerAtPosition(history, index),
						after: entry.document,
						translator,
						formatter
					});
				}).reduce((described, change) => {
					return t('history.alsoChanged', { changes: described, change });
				})
			};
		});

		return [
			{ position: 0, at: start.at, description: t(start.isAsOpened ? 'history.opened' : 'history.earliest') },
			...rows
		].reverse();
	};

	const renderMove = (row: HistoryRow): ReactElement => {
		if(row.position === position) {
			return <span className='history-screen-current'>{t('history.current')}</span>;
		}

		const isUndone = row.position > position;

		return (
			<>
				{isUndone && <span className='history-screen-undone'>{t('history.undone')}</span>}
				<AppButton
					variant='ghost'
					label={t(isUndone ? 'history.redoUpToChange' : 'history.goBackTo', { change: row.description })}
					onClick={() => {
						goToHistoryPosition(row.position);
					}}>
					{t(isUndone ? 'history.redoUpTo' : 'history.goBack')}
				</AppButton>
			</>
		);
	};

	return (
		<ScreenLayout
			title={t('screens.history')}
			subtitle={summarise()}
			actions={(
				<>
					<AppButton
						disabled={position === 0}
						onClick={() => {
							goToHistoryPosition(position - 1);
						}}>
						{t('history.undo')}
					</AppButton>
					<AppButton
						disabled={undoneCount === 0}
						onClick={() => {
							goToHistoryPosition(position + 1);
						}}>
						{t('history.redo')}
					</AppButton>
				</>
			)}>
			<ol className='history-screen-list' aria-label={t('screens.history')}>
				{listRows(history).map((row) => {
					return (
						<li
							key={row.position}
							className={row.position > position ? 'history-screen-row history-screen-row-undone' : 'history-screen-row'}
							aria-current={row.position === position ? 'step' : undefined}>
							<span className='history-screen-time'>{formatter.timeOfDay(row.at)}</span>
							<span className='history-screen-description'>{row.description}</span>
							<span className='history-screen-move'>{renderMove(row)}</span>
						</li>
					);
				})}
			</ol>
		</ScreenLayout>
	);
};
