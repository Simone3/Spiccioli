import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactElement, type ReactNode } from 'react';
import { useChecks } from 'src/contexts/ChecksContext';
import { useLedger } from 'src/contexts/LedgerContext';
import {
	deriveUpdateSteps,
	nextStepToDo,
	openUpdateStep,
	settleUpdateRun,
	skipUpdateStep,
	startUpdateRun,
	summariseUpdate,
	undoStepSkip,
	type UpdateRun,
	type UpdateStep,
	type UpdateSummary
} from 'src/logic/update/UpdateSteps';
import type { Cents, LedgerId } from 'src/types/LedgerTypes';

/**
 * The update in progress, which outlives the screen it is worked through on.
 *
 * **It sits above the screens because leaving the list is the ordinary case**: the work of a step is done on another screen, and
 * the bar at the top of that one and the count in the sidebar both read what is here.
 *
 * **It lives in memory and nowhere else** ([§17.1]): it ends with the file, asks nothing about being ended by it, and nothing of
 * it is written to the file or to the preferences. What a step writes goes into the file like anything else does.
 *
 * **The list moves on only once the checks have caught up with the file.** The last steps are counted by the checks, whose run is
 * debounced, and a count of nothing left over from before an import would otherwise complete a step the import has just filled.
 */

export interface UpdateRunContextValue {

	// The steps of the update, or undefined while none is running
	steps: readonly UpdateStep[] | undefined;

	openStepId: string | undefined;

	// The open step that has just been completed, until the list has been seen again
	justCompletedStepId: string | undefined;

	// What the last update added, until another is started
	summary: UpdateSummary | undefined;

	start: () => void;
	end: () => void;

	// Opens a step, which closes whichever was open. Undefined closes it and opens none.
	openStep: (step: UpdateStep | undefined) => void;

	skipStep: (step: UpdateStep) => void;
	undoSkip: (stepId: string) => void;

	// Writes the balance the user read today, which is what lets it complete the account's step
	saveBalance: (accountId: LedgerId, balance: Cents) => void;

	// Called by the list while it is on screen, there being nothing to announce to somebody looking at it
	acknowledgeCompletion: () => void;
}

const UpdateRunContext = createContext<UpdateRunContextValue | undefined>(undefined);

/**
 * Provides the update in progress.
 * @param props The provider's props.
 * @param props.children The tree that reads it.
 * @returns The provider.
 */
export const UpdateRunProvider = ({ children }: { children: ReactNode }): ReactElement => {
	const { document, filePath, updateDocument } = useLedger();
	const { results, matching, checkedDocument } = useChecks();
	const [ run, setRun ] = useState<UpdateRun | undefined>(undefined);
	const [ summary, setSummary ] = useState<UpdateSummary | undefined>(undefined);

	// The update describes the open file, so it ends where that file does
	useEffect(() => {
		setRun(undefined);
		setSummary(undefined);
	}, [ filePath ]);

	const steps = useMemo(() => {
		return run && document && results && matching ? deriveUpdateSteps({ run, document, results, matching }) : undefined;
	}, [ document, matching, results, run ]);

	useEffect(() => {
		if(run && steps && document === checkedDocument) {
			setRun(settleUpdateRun(run, steps));
		}
	}, [ checkedDocument, document, run, steps ]);

	const start = useCallback((): void => {
		if(!document || !results || !matching) {
			return;
		}

		const started = startUpdateRun(document);

		setSummary(undefined);
		setRun(openUpdateStep(started, nextStepToDo(deriveUpdateSteps({ run: started, document, results, matching }))));
	}, [ document, matching, results ]);

	const end = useCallback((): void => {
		if(run && document) {
			setSummary(summariseUpdate(run.startedFrom, document));
			setRun(undefined);
		}
	}, [ document, run ]);

	// Every change below is to an update in progress, and there is nothing to change once it has ended
	const change = useCallback((next: (current: UpdateRun) => UpdateRun): void => {
		setRun((current) => {
			return current && next(current);
		});
	}, []);

	const saveBalance = useCallback((accountId: LedgerId, balance: Cents): void => {
		updateDocument((current) => {
			return {
				...current,
				accounts: current.accounts.map((account) => {
					return account.id === accountId ? { ...account, actualBalance: balance } : account;
				})
			};
		});
		change((current) => {
			return { ...current, savedBalances: new Map(current.savedBalances).set(accountId, balance) };
		});
	}, [ change, updateDocument ]);

	const value = useMemo((): UpdateRunContextValue => {
		return {
			steps,
			openStepId: run?.open?.stepId,
			justCompletedStepId: run?.justCompletedStepId,
			summary,
			start,
			end,
			openStep: (step) => {
				change((current) => {
					return openUpdateStep(current, step);
				});
			},
			skipStep: (step) => {
				change((current) => {
					return skipUpdateStep(current, step);
				});
			},
			undoSkip: (stepId) => {
				change((current) => {
					return undoStepSkip(current, stepId);
				});
			},
			saveBalance,
			acknowledgeCompletion: () => {
				change((current) => {
					return { ...current, justCompletedStepId: undefined };
				});
			}
		};
	}, [ change, end, run, saveBalance, start, steps, summary ]);

	return <UpdateRunContext.Provider value={value}>{children}</UpdateRunContext.Provider>;
};

/**
 * Reads the update in progress.
 * @returns The update, and what can be done to it.
 */
export const useUpdateRun = (): UpdateRunContextValue => {
	const value = useContext(UpdateRunContext);

	if(!value) {
		throw new Error('useUpdateRun was called outside the UpdateRunProvider.');
	}

	return value;
};
