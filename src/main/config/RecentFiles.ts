import { constants } from 'node:fs';
import { access } from 'node:fs/promises';
import { RECENT_FILES_CONFIG } from 'src/config/AppConfig';
import type { SpiccioliConfigStore } from 'src/main/config/SpiccioliConfigStore';
import type { RecentLedgerFile } from 'src/types/PreferencesTypes';

/**
 * The recent list as the launch screen and File › Open Recent both show it: what the configuration file holds, and whether each
 * file is there right now.
 *
 * **Reading the list never touches the disk it is about.** A ledger on a network share that has stopped answering keeps whoever
 * asks about it waiting, for minutes in the worst case, and the main process cannot be the one that waits. So the answer is the
 * last one that was found, and "refresh()" is what looks again: in the background, for no longer than a fixed time per file.
 *
 * **A file nobody has looked at yet is taken as there**, which lasts from the start of the application to the end of its first
 * check. Opening one that turns out not to be there is refused like any other file that cannot be read.
 */

export interface RecentFiles {

	// Most recent first, each entry saying whether its file was there the last time anybody looked
	read: () => RecentLedgerFile[];

	// Looks for every file again and answers with the list that comes out. Asking while a check is running joins that one.
	refresh: () => Promise<RecentLedgerFile[]>;

	remember: (filePath: string) => void;
	dismiss: (filePath: string) => RecentLedgerFile[];

	// Whether the list holds that file and it can be opened, which is what a path arriving from the window is checked against
	offers: (filePath: string) => boolean;
}

export interface CreateRecentFilesOptions {
	configStore: Pick<SpiccioliConfigStore, 'readRecentFiles' | 'rememberRecentFile' | 'dismissRecentFile'>;

	// The entries themselves are different: one was added, moved to the top or dismissed
	onListChanged: () => void;

	// The entries are the same, and a check found that one of them came back or went away
	onAvailabilityChanged: (recentFiles: RecentLedgerFile[]) => void;

	fileExists?: (filePath: string) => Promise<boolean>;
	checkTimeoutMs?: number;
}

const checkFileExists = async(filePath: string): Promise<boolean> => {
	try {
		await access(filePath, constants.F_OK);

		return true;
	}
	catch {
		return false;
	}
};

export const createRecentFiles = ({
	configStore,
	onListChanged,
	onAvailabilityChanged,
	fileExists = checkFileExists,
	checkTimeoutMs = RECENT_FILES_CONFIG.checkTimeoutMs
}: CreateRecentFilesOptions): RecentFiles => {
	const missingPaths = new Set<string>();

	// The files being looked for, which between two checks are the ones whose last check ran out of time and has still not come
	// back. The operating system cannot be told to give up on one, and each of them holds a thread of the small pool every
	// asynchronous file operation shares, the saves included. So none of them is asked about twice at once, and the number of them
	// is bounded.
	const unansweredPaths = new Set<string>();

	let runningRefresh: Promise<RecentLedgerFile[]> | undefined;

	const read = (): RecentLedgerFile[] => {
		return configStore.readRecentFiles().map((recentFile) => {
			return { ...recentFile, missing: missingPaths.has(recentFile.filePath) };
		});
	};

	const setMissing = (filePath: string, missing: boolean): void => {
		if(missing) {
			missingPaths.add(filePath);
		}
		else {
			missingPaths.delete(filePath);
		}
	};

	/**
	 * Looks for one file, for no longer than the time a check is given.
	 * @param filePath The file.
	 * @returns Whether an answer came in time. One that did not leaves the file missing.
	 */
	const checkFile = async(filePath: string): Promise<boolean> => {
		let timer: ReturnType<typeof setTimeout> | undefined;

		unansweredPaths.add(filePath);

		const answer = fileExists(filePath).finally(() => {
			unansweredPaths.delete(filePath);
		});
		const timeout = new Promise<undefined>((resolve) => {
			timer = setTimeout(() => {
				resolve(undefined);
			}, checkTimeoutMs);
		});
		const exists = await Promise.race([ answer, timeout ]);

		clearTimeout(timer);
		setMissing(filePath, exists !== true);

		return exists !== undefined;
	};

	const checkEveryFile = async(): Promise<void> => {
		const pathsToCheck = configStore.readRecentFiles().map((recentFile) => {
			return recentFile.filePath;
		}).filter((filePath) => {
			return !unansweredPaths.has(filePath);
		});

		// A lane whose file never answered has lost its thread, so it stops there. What nobody got to keeps the answer it had.
		const runLane = async(): Promise<void> => {
			for(let filePath = pathsToCheck.shift(); filePath !== undefined; filePath = pathsToCheck.shift()) {
				if(!await checkFile(filePath)) {
					return;
				}
			}
		};
		const laneCount = Math.max(RECENT_FILES_CONFIG.maximumConcurrentChecks - unansweredPaths.size, 0);

		await Promise.all(Array.from({ length: laneCount }, runLane));
	};

	const describeAvailability = (): string => {
		return JSON.stringify(read().map(({ filePath, missing }) => {
			return [ filePath, missing ];
		}));
	};

	const runRefresh = async(): Promise<RecentLedgerFile[]> => {
		const before = describeAvailability();

		await checkEveryFile();

		const recentFiles = read();

		if(describeAvailability() !== before) {
			onAvailabilityChanged(recentFiles);
		}

		return recentFiles;
	};

	return {
		read,
		refresh: () => {
			runningRefresh ??= runRefresh().finally(() => {
				runningRefresh = undefined;
			});

			return runningRefresh;
		},
		remember: (filePath) => {
			// It has just been opened or written, so it is there
			setMissing(filePath, false);
			configStore.rememberRecentFile(filePath);
			onListChanged();
		},
		dismiss: (filePath) => {
			configStore.dismissRecentFile(filePath);
			onListChanged();

			return read();
		},
		offers: (filePath) => {
			return read().some((recentFile) => {
				return recentFile.filePath === filePath && !recentFile.missing;
			});
		}
	};
};
