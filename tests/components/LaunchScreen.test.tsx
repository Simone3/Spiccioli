import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { makeSeededDocument, renderApp, stubLedgerBridge } from '../testUtils';
import { LEDGER_SCHEMA_VERSION } from 'src/logic/ledger/LedgerDocument';
import { writeLedgerDocument } from 'src/logic/ledger/LedgerWriter';
import type { LedgerWriteResult, UpgradeLedgerRequest } from 'src/types/LedgerIpcTypes';
import type { RecentLedgerFile } from 'src/types/PreferencesTypes';

describe('the launch screen', () => {
	test('is what the application opens with, and never reopens the last file on its own', async() => {
		stubLedgerBridge({
			getRecentFiles: () => {
				return Promise.resolve([ { filePath: '/Documents/finances.spiccioli', lastOpenedAt: new Date(2026, 7, 7, 18, 4).toISOString(), missing: false } ]);
			}
		});

		renderApp();

		expect(await screen.findByText('Choose a file to open')).toBeInTheDocument();
		expect(await screen.findByText('finances.spiccioli')).toBeInTheDocument();
	});

	test('offers only the two actions when nothing has been opened yet', async() => {
		stubLedgerBridge();
		renderApp();

		expect(await screen.findByRole('button', { name: 'Open…' })).toBeInTheDocument();
		expect(screen.getByRole('button', { name: 'New file…' })).toBeInTheDocument();
	});

	test('shows a recent entry whose file has moved struck through, and keeps it openable by nothing', async() => {
		stubLedgerBridge({
			getRecentFiles: () => {
				return Promise.resolve([ { filePath: '/Desktop/test.spiccioli', lastOpenedAt: new Date(2026, 7, 7).toISOString(), missing: true } ]);
			}
		});

		renderApp();

		const entry = await screen.findByRole('button', { name: /test\.spiccioli/ });

		expect(entry).toBeDisabled();
		expect(screen.getByText(/not found — moved, deleted or not connected/)).toBeInTheDocument();
	});

	// A ledger on a share that was not connected yet: the file comes back while the screen is up, and nothing is restarted
	test.each([
		{
			what: 'the window regains the focus',
			lookAgain: () => {
				fireEvent.focus(window);
			}
		},
		{
			what: 'Refresh is pressed',
			lookAgain: () => {
				fireEvent.click(screen.getByRole('button', { name: 'Refresh' }));
			}
		}
	])('looks for the files again when $what, with Refresh disabled meanwhile', async({ lookAgain }) => {
		const missingFile: RecentLedgerFile = { filePath: '/Volumes/share/finances.spiccioli', lastOpenedAt: new Date(2026, 7, 7).toISOString(), missing: true };
		const refreshRecentFiles = vi.fn<() => Promise<RecentLedgerFile[]>>(() => {
			return Promise.resolve([ missingFile ]);
		});

		stubLedgerBridge({
			getRecentFiles: () => {
				return Promise.resolve([ missingFile ]);
			},
			refreshRecentFiles
		});
		renderApp();

		// The check the screen makes as it appears
		await waitFor(() => {
			expect(refreshRecentFiles).toHaveBeenCalledTimes(1);
			expect(screen.getByRole('button', { name: 'Refresh' })).toBeEnabled();
		});
		expect(screen.getByRole('button', { name: /finances\.spiccioli/ })).toBeDisabled();

		let finishCheck: ((files: RecentLedgerFile[]) => void) | undefined;

		refreshRecentFiles.mockImplementationOnce(() => {
			return new Promise((resolve) => {
				finishCheck = resolve;
			});
		});
		lookAgain();

		expect(screen.getByRole('button', { name: 'Refresh' })).toBeDisabled();

		await act(async() => {
			finishCheck?.([ { ...missingFile, missing: false } ]);
			await Promise.resolve();
		});

		expect(screen.getByRole('button', { name: 'Refresh' })).toBeEnabled();
		expect(screen.getByRole('button', { name: /finances\.spiccioli/ })).toBeEnabled();
	});

	test('opens a file the reader understands and lands on Portfolio', async() => {
		const document = makeSeededDocument();
		stubLedgerBridge({
			getRecentFiles: () => {
				return Promise.resolve([ { filePath: '/Documents/finances.spiccioli', lastOpenedAt: new Date(2026, 7, 7).toISOString(), missing: false } ]);
			},
			readFile: () => {
				return Promise.resolve({
					outcome: 'read',
					filePath: '/Documents/finances.spiccioli',
					contents: writeLedgerDocument(document),
					sizeBytes: 100
				});
			}
		});

		renderApp();
		await userEvent.click(await screen.findByRole('button', { name: /finances\.spiccioli/ }));

		await waitFor(() => {
			expect(screen.getByRole('heading', { name: 'Portfolio', level: 1 })).toBeInTheDocument();
		});
		expect(screen.queryByText('Choose a file to open')).not.toBeInTheDocument();
	});

	test('names the category a schema 1 file loses before upgrading it, and opens the result', async() => {
		const completeUpgrade = vi.fn<(request: UpgradeLedgerRequest) => Promise<LedgerWriteResult>>(() => {
			return Promise.resolve({ ok: true, savedAt: '2026-08-08T10:00:00.000Z' });
		});
		const raw = JSON.parse(writeLedgerDocument(makeSeededDocument())) as Record<string, unknown>;
		const categories = (raw.categories as Record<string, unknown>[]).filter((category) => {
			return ![ 'interest', 'dividends', 'bonuses-and-cashback' ].includes(category.id as string);
		});

		categories.push({ id: 'interest-dividends-and-bonuses', name: 'Interest, dividends & bonuses', type: 'income', role: 'interest-and-dividends', receiptTracked: false, order: 6 });
		raw.schemaVersion = 1;
		raw.categories = categories;
		raw.rules = [ { id: 'rule-1', order: 1, substring: 'CASHBACK', categoryId: 'interest-dividends-and-bonuses' } ];

		stubLedgerBridge({
			getRecentFiles: () => {
				return Promise.resolve([ { filePath: '/Documents/finances.spiccioli', lastOpenedAt: new Date(2026, 7, 7).toISOString(), missing: false } ]);
			},
			readFile: () => {
				return Promise.resolve({
					outcome: 'read',
					filePath: '/Documents/finances.spiccioli',
					contents: JSON.stringify(raw),
					sizeBytes: 100
				});
			},
			completeUpgrade
		});

		renderApp();
		await userEvent.click(await screen.findByRole('button', { name: /finances\.spiccioli/ }));

		expect(await screen.findByText('This file must be upgraded')).toBeInTheDocument();
		expect(screen.getByText(/“Interest, dividends & bonuses” is retired\. Nothing is filed under it\. The 1 rule pointing at it now points at “Bonuses & cashback”\./)).toBeInTheDocument();

		await userEvent.click(screen.getByRole('button', { name: 'Back up and upgrade' }));

		await waitFor(() => {
			expect(screen.getByRole('heading', { name: 'Portfolio', level: 1 })).toBeInTheDocument();
		});
		expect(completeUpgrade).toHaveBeenCalledWith(expect.objectContaining({ fromSchemaVersion: 1, toSchemaVersion: 2, rulesRepointed: 1, categoriesRetired: 1 }));
	});

	// A ledger handed over by the operating system reaches the window through the main process holding it and this side taking it,
	// and from there it is an open like any other
	test('opens the file a launch handed over rather than waiting to be asked', async() => {
		const document = makeSeededDocument();
		const takes = { count: 0 };

		stubLedgerBridge({
			takeFileWaitingToOpen: () => {
				takes.count += 1;

				// Taking is what clears it, so only the first ask is answered with a file
				return Promise.resolve(takes.count === 1 ? '/Documents/finances.spiccioli' : undefined);
			},
			readFile: () => {
				return Promise.resolve({
					outcome: 'read',
					filePath: '/Documents/finances.spiccioli',
					contents: writeLedgerDocument(document),
					sizeBytes: 100
				});
			}
		});

		renderApp();

		await waitFor(() => {
			expect(screen.getByRole('heading', { name: 'Portfolio', level: 1 })).toBeInTheDocument();
		});
		expect(screen.queryByText('Choose a file to open')).not.toBeInTheDocument();
	});

	test('stays where it is when a launch handed nothing over', async() => {
		stubLedgerBridge();
		renderApp();

		expect(await screen.findByText('Choose a file to open')).toBeInTheDocument();
	});

	test('states what was not understood about a file, with the other files still openable', async() => {
		stubLedgerBridge({
			getRecentFiles: () => {
				return Promise.resolve([
					{ filePath: '/Documents/broken.spiccioli', lastOpenedAt: new Date(2026, 7, 7).toISOString(), missing: false },
					{ filePath: '/Documents/finances.spiccioli', lastOpenedAt: new Date(2026, 7, 6).toISOString(), missing: false }
				]);
			},
			readFile: () => {
				return Promise.resolve({
					outcome: 'read',
					filePath: '/Documents/broken.spiccioli',
					contents: JSON.stringify({ schemaVersion: LEDGER_SCHEMA_VERSION + 1 }),
					sizeBytes: 20
				});
			}
		});

		renderApp();
		await userEvent.click(await screen.findByRole('button', { name: /broken\.spiccioli/ }));

		expect(await screen.findByRole('alert')).toHaveTextContent(/schema version/);
		expect(screen.getByRole('button', { name: /finances\.spiccioli/ })).toBeEnabled();
	});

	test('lets the refusal be dismissed, leaving the launch screen as it was', async() => {
		stubLedgerBridge({
			getRecentFiles: () => {
				return Promise.resolve([ { filePath: '/Documents/broken.spiccioli', lastOpenedAt: new Date(2026, 7, 7).toISOString(), missing: false } ]);
			},
			readFile: () => {
				return Promise.resolve({
					outcome: 'read',
					filePath: '/Documents/broken.spiccioli',
					contents: '{ not json',
					sizeBytes: 10
				});
			}
		});

		renderApp();
		await userEvent.click(await screen.findByRole('button', { name: /broken\.spiccioli/ }));

		expect(await screen.findByRole('alert')).toHaveTextContent(/not valid JSON/);

		await userEvent.click(screen.getByRole('button', { name: 'Dismiss' }));

		expect(screen.queryByRole('alert')).not.toBeInTheDocument();
		expect(screen.getByText('Choose a file to open')).toBeInTheDocument();
	});
});
