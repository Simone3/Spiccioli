import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { makeAccount, makeInstitution, makeSeededDocument, makeTransaction, renderOpenLedger } from '../testUtils';
import { writeLedgerDocument } from 'src/logic/ledger/LedgerWriter';
import type { LedgerDocument } from 'src/types/LedgerTypes';
import type { LedgerMenuCommand } from 'src/types/LedgerIpcTypes';

/**
 * The changes of a session, made on the screens that make them and taken back on the one that lists them, with the file
 * following each of the two.
 */

const ledger = (records: Partial<LedgerDocument> = {}): LedgerDocument => {
	return {
		...makeSeededDocument(),
		institutions: [ makeInstitution() ],
		accounts: [ makeAccount() ],
		transactions: [
			makeTransaction({ id: 'one', description: 'ESSELUNGA' }),
			makeTransaction({ id: 'two', description: 'ENEL', insertionSeq: 2 })
		],
		...records
	};
};

const goTo = async(name: string): Promise<void> => {
	await userEvent.click(screen.getByRole('link', { name: new RegExp(`^${name}`) }));
};

const press = async(name: string | RegExp): Promise<void> => {
	await userEvent.click(screen.getByRole('button', { name }));
};

const deleteEveryTransaction = async(): Promise<void> => {
	await goTo('Transactions');
	await userEvent.click(screen.getByRole('checkbox', { name: 'Select every transaction these filters match' }));
	await press(/^Delete \d+ selected$/);
	await press(/^Delete transactions?$/);
};

const addInstitution = async(name: string): Promise<void> => {
	await goTo('Accounts');
	await userEvent.click(screen.getByRole('tab', { name: /Institutions/ }));
	await press('Add institution');
	await userEvent.type(within(screen.getByRole('dialog')).getByRole('textbox', { name: /^Name/ }), name);
	await press('Save');
};

const rows = (): string[] => {
	return within(screen.getByRole('list', { name: 'History' })).getAllByRole('listitem').map((row) => {
		return row.textContent ?? '';
	});
};

describe('the History screen', () => {
	test('says that nothing has been changed until something has', async() => {
		await renderOpenLedger(ledger());
		await goTo('History');

		expect(screen.getByText(/^Nothing has been changed since this file was opened/)).toBeInTheDocument();
		expect(screen.queryByRole('button', { name: 'Undo' })).not.toBeInTheDocument();
	});

	test('takes a bulk delete back in one step, redoes it, and has the file follow', async() => {
		const saved: string[] = [];
		const opened = ledger();

		await renderOpenLedger(opened, {
			save: (contents) => {
				saved.push(contents);

				return Promise.resolve({ ok: true, savedAt: new Date(2026, 7, 8, 14, 32).toISOString() });
			}
		});
		await deleteEveryTransaction();
		await goTo('History');

		expect(rows()).toEqual([
			expect.stringMatching(/Deleted 2 transactionsNow$/),
			expect.stringMatching(/The file as it was openedGo back to here$/)
		]);
		expect(screen.getByRole('button', { name: 'Redo' })).toBeDisabled();

		await press('Undo');

		expect(rows()[0]).toMatch(/Deleted 2 transactionsUndoneRedo up to here$/);
		expect(screen.getByRole('button', { name: 'Undo' })).toBeDisabled();

		await waitFor(() => {
			expect(saved[saved.length - 1]).toBe(writeLedgerDocument(opened));
		}, { timeout: 4000 });

		await goTo('Transactions');

		expect(screen.getByRole('table', { name: 'Transactions' })).toHaveTextContent('ESSELUNGA');

		await goTo('History');
		await press('Redo');
		await goTo('Transactions');

		expect(screen.queryByRole('table', { name: 'Transactions' })).not.toBeInTheDocument();
	});

	test('goes straight to a point, and forgets what was undone once something else is changed', async() => {
		await renderOpenLedger(ledger());
		await addInstitution('Alfa');
		await addInstitution('Beta');
		await goTo('History');
		await press('Go back to: The file as it was opened');

		expect(screen.getByText('2 changes since the file was opened · 2 undone')).toBeInTheDocument();

		await press('Redo up to: Added institution Alfa');

		expect(rows()[1]).toMatch(/Added institution AlfaNow$/);

		await addInstitution('Gamma');
		await goTo('History');

		expect(rows()).toHaveLength(3);
		expect(rows()[0]).toMatch(/Added institution GammaNow$/);
		expect(screen.queryByText('Added institution Beta')).not.toBeInTheDocument();
	});

	test('ends with the file', async() => {
		const menu: { open?: (request: LedgerMenuCommand) => void } = {};

		await renderOpenLedger(ledger(), {
			onMenuCommand: (listener) => {
				menu.open = listener;

				return () => {
					menu.open = undefined;
				};
			},
			readFile: (filePath: string) => {
				return Promise.resolve({ outcome: 'read' as const, filePath, contents: writeLedgerDocument(ledger()), sizeBytes: 100 });
			}
		});
		await addInstitution('Alfa');
		menu.open?.({ command: 'open-recent-file', filePath: '/Documents/other.spiccioli' });
		await screen.findByRole('heading', { name: 'Portfolio', level: 1 });
		await goTo('History');

		expect(screen.getByText(/^Nothing has been changed since this file was opened/)).toBeInTheDocument();
	});
});

describe('a balance saved in an update', () => {
	test('is to be checked again once it is undone', async() => {
		await renderOpenLedger(ledger({ transactions: [], accounts: [ makeAccount({ actualBalance: 0 }) ] }));
		await goTo('Update');
		await press('Start update');
		await userEvent.type(screen.getByRole('textbox', { name: 'Balance now' }), '1000{Enter}');
		await waitFor(() => {
			expect(screen.getByRole('button', { name: /Conto Corrente/ })).toHaveAccessibleName(/^Done/);
		}, { timeout: 3000 });
		await goTo('History');
		await press('Undo');
		await goTo('Update');

		await waitFor(() => {
			expect(screen.getByRole('button', { name: /Conto Corrente/ })).not.toHaveAccessibleName(/^Done/);
		}, { timeout: 3000 });
	});
});
