import { createRecentFiles, type RecentFiles } from 'src/main/config/RecentFiles';
import type { RecentLedgerFile, StoredRecentLedgerFile } from 'src/types/PreferencesTypes';

const CHECK_TIMEOUT_MS = 20;

interface RecentFilesHarness {
	recentFiles: RecentFiles;

	// What each file answers, by path. A path that is not here is not there, and "never" is a drive that has stopped answering.
	answers: Map<string, boolean | 'never'>;
	checkedPaths: string[];
	listChanges: { count: number };
	availabilityChanges: RecentLedgerFile[][];
}

const makeRecentFiles = (paths: string[]): RecentFilesHarness => {
	let stored: StoredRecentLedgerFile[] = paths.map((filePath) => {
		return { filePath, lastOpenedAt: '2026-08-08T14:32:00.000Z' };
	});
	const answers: RecentFilesHarness['answers'] = new Map();
	const checkedPaths: string[] = [];
	const listChanges = { count: 0 };
	const availabilityChanges: RecentLedgerFile[][] = [];
	const without = (filePath: string): StoredRecentLedgerFile[] => {
		return stored.filter((recentFile) => {
			return recentFile.filePath !== filePath;
		});
	};

	return {
		answers,
		checkedPaths,
		listChanges,
		availabilityChanges,
		recentFiles: createRecentFiles({
			configStore: {
				readRecentFiles: () => {
					return stored;
				},
				rememberRecentFile: (filePath) => {
					stored = [ { filePath, lastOpenedAt: '2026-08-09T10:00:00.000Z' }, ...without(filePath) ];
				},
				dismissRecentFile: (filePath) => {
					stored = without(filePath);
				}
			},
			onListChanged: () => {
				listChanges.count += 1;
			},
			onAvailabilityChanged: (recentFiles) => {
				availabilityChanges.push(recentFiles);
			},
			fileExists: (filePath) => {
				const answer = answers.get(filePath) ?? false;

				checkedPaths.push(filePath);

				return answer === 'never' ?
					new Promise(() => {
						return undefined;
					}) :
					Promise.resolve(answer);
			},
			checkTimeoutMs: CHECK_TIMEOUT_MS
		})
	};
};

const getMissingPaths = (recentFiles: RecentLedgerFile[]): string[] => {
	return recentFiles.filter((recentFile) => {
		return recentFile.missing;
	}).map((recentFile) => {
		return recentFile.filePath;
	});
};

describe('the recent files', () => {
	// Reading is what a menu and a screen do while they are being drawn, so it can never be what waits for a drive
	test('are read without looking for any of them', () => {
		const { recentFiles, checkedPaths } = makeRecentFiles([ '/a' ]);

		expect(getMissingPaths(recentFiles.read())).toEqual([]);
		expect(checkedPaths).toEqual([]);
	});

	test('follow a file that goes away and comes back, and say so only when something changed', async() => {
		const { recentFiles, answers, availabilityChanges } = makeRecentFiles([ '/share/a', '/b' ]);
		answers.set('/b', true);

		expect(getMissingPaths(await recentFiles.refresh())).toEqual([ '/share/a' ]);
		expect(recentFiles.offers('/share/a')).toBe(false);
		expect(availabilityChanges).toHaveLength(1);

		await recentFiles.refresh();
		expect(availabilityChanges).toHaveLength(1);

		answers.set('/share/a', true);
		expect(getMissingPaths(await recentFiles.refresh())).toEqual([]);
		expect(recentFiles.offers('/share/a')).toBe(true);
		expect(availabilityChanges).toHaveLength(2);
	});

	test('are looked for once when two checks are asked for together', async() => {
		const { recentFiles, checkedPaths } = makeRecentFiles([ '/a' ]);

		await Promise.all([ recentFiles.refresh(), recentFiles.refresh() ]);

		expect(checkedPaths).toEqual([ '/a' ]);
	});

	test('take a file that does not answer in time as missing, and still look for the others', async() => {
		const { recentFiles, answers, checkedPaths } = makeRecentFiles([ '/hung', '/b', '/c' ]);
		answers.set('/hung', 'never');
		answers.set('/b', true);

		expect(getMissingPaths(await recentFiles.refresh())).toEqual([ '/hung', '/c' ]);

		// It is still holding a thread, so it is not asked a second time on top of the first
		await recentFiles.refresh();
		expect(checkedPaths.filter((filePath) => {
			return filePath === '/hung';
		})).toHaveLength(1);
	});

	// Every check that never answers keeps a thread the saves need, so only so many are ever started
	test('stop looking once every thread they may use is held, and leave the rest as they were', async() => {
		const { recentFiles, answers, checkedPaths } = makeRecentFiles([ '/hung-1', '/hung-2', '/hung-3', '/local' ]);
		answers.set('/hung-1', 'never');
		answers.set('/hung-2', 'never');
		answers.set('/hung-3', 'never');

		expect(getMissingPaths(await recentFiles.refresh())).toEqual([ '/hung-1', '/hung-2' ]);
		await recentFiles.refresh();

		expect(checkedPaths).toEqual([ '/hung-1', '/hung-2' ]);
	});

	test('are told when the list itself changes, by an open or a dismissal', async() => {
		const { recentFiles, listChanges } = makeRecentFiles([ '/a' ]);
		await recentFiles.refresh();

		// A file that has just been opened is there, whatever the last check found
		recentFiles.remember('/a');
		expect(getMissingPaths(recentFiles.read())).toEqual([]);

		expect(recentFiles.dismiss('/a')).toEqual([]);
		expect(listChanges.count).toBe(2);
	});
});
