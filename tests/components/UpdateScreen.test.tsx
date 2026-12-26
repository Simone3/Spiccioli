import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
	makeAccount,
	makeContract,
	makeInstitution,
	makeSeededDocument,
	makeSecurity,
	makeTrade,
	makeTransaction,
	renderOpenLedger
} from '../testUtils';
import { writeLedgerDocument } from 'src/logic/ledger/LedgerWriter';
import type { LedgerDocument } from 'src/types/LedgerTypes';
import type { LedgerMenuCommand } from 'src/types/LedgerIpcTypes';

/**
 * An update worked through from the list: the balance that completes an account, the screens a step leads to and arrives on, the
 * bar that is the way back, and what ends it.
 */

// One current account whose transactions give 957,50, a brokerage account beside it and a wallet
const ledger = (records: Partial<LedgerDocument> = {}): LedgerDocument => {
	return {
		...makeSeededDocument(),
		institutions: [ makeInstitution() ],
		accounts: [
			makeAccount(),
			makeAccount({ id: 'account-2', name: 'Dossier titoli', type: 'brokerage', openingBalance: 0, actualBalance: 0 }),
			makeAccount({ id: 'wallet', name: 'Portafoglio', institutionId: null, type: 'cash', openingBalance: 5000, actualBalance: 0 })
		],
		transactions: [ makeTransaction() ],
		...records
	};
};

const goTo = async(name: string): Promise<void> => {
	await userEvent.click(screen.getByRole('link', { name: new RegExp(`^${name}`) }));
};

const press = async(name: string): Promise<void> => {
	await userEvent.click(screen.getByRole('button', { name }));
};

const startUpdate = async(document: LedgerDocument = ledger()): Promise<void> => {
	await renderOpenLedger(document);
	await goTo('Update');
	await press('Start update');
};

// A step's heading, whose name is its mark, its own name and the line saying where it stands. The three run together here,
// jsdom applying none of the layout that sets them apart.
const heading = (name: RegExp): HTMLElement => {
	return screen.getByRole('button', { name });
};

const expectOpen = async(name: RegExp): Promise<void> => {
	await waitFor(() => {
		expect(heading(name)).toHaveAttribute('aria-expanded', 'true');
	}, { timeout: 3000 });
};

const bar = (): HTMLElement => {
	return screen.getByRole('region', { name: 'Update in progress' });
};

describe('starting an update', () => {
	test('is done from the screen, which opens the first step and counts them all in the sidebar', async() => {
		await renderOpenLedger(ledger());

		expect(screen.queryByRole('region', { name: 'Update in progress' })).not.toBeInTheDocument();

		await goTo('Update');

		expect(screen.getByText(/The latest transaction in the file is dated 08\/08\/2026/)).toBeInTheDocument();

		await press('Start update');

		expect(screen.getByText('0 done · 6 to go')).toBeInTheDocument();
		expect(heading(/Fineco · Conto Corrente/)).toHaveAttribute('aria-expanded', 'true');
		expect(screen.getByText(/from 08\/08\/2026 onwards/)).toBeInTheDocument();
		expect(screen.getByRole('link', { name: /^Update/ })).toHaveTextContent('0/6');

		// The list is where the update is, so the bar that leads to it is not on it
		expect(screen.queryByRole('region', { name: 'Update in progress' })).not.toBeInTheDocument();
	});

	test('sends a file with no account to Accounts instead', async() => {
		await renderOpenLedger();
		await goTo('Update');

		expect(screen.getByRole('link', { name: 'Go to Accounts' })).toBeInTheDocument();
		expect(screen.queryByRole('button', { name: 'Start update' })).not.toBeInTheDocument();
	});
});

describe('the balance', () => {
	test('is saved with Enter, completes the account when it matches, and opens the next step', async() => {
		await startUpdate();

		expect(screen.getByRole('button', { name: 'Save balance' })).toBeDisabled();
		expect(screen.getByRole('textbox', { name: 'Balance now' })).toHaveValue('');

		await userEvent.type(screen.getByRole('textbox', { name: 'Balance now' }), '957,50{Enter}');

		await expectOpen(/Dossier titoli/);

		expect(heading(/Conto Corrente/)).toHaveAccessibleName(/^Done.*Balance matches$/);
	});

	test('says what it is off by, stays open, and is what the account form then shows', async() => {
		await startUpdate();
		await userEvent.type(screen.getByRole('textbox', { name: 'Balance now' }), '900');
		await press('Save balance');

		expect(screen.getByRole('status')).toHaveTextContent(/Off by .*57,50\. Your transactions give .*957,50\./);
		expect(heading(/Conto Corrente/)).toHaveAttribute('aria-expanded', 'true');
		expect(screen.getByRole('button', { name: 'Open bulk import' })).toBeInTheDocument();

		await press('Show its transactions');

		expect(await screen.findByRole('heading', { name: 'Transactions', level: 1 })).toBeInTheDocument();
		expect(screen.getByRole('combobox', { name: 'Account' })).toHaveValue('account-1');
		expect(bar()).toHaveTextContent(/Conto CorrenteBalance off by .*57,50/);
	});
});

describe('the notes of an account', () => {
	test('are on its step as they were typed with their addresses as links, cash and brokerage alike, and take no room where there are none', async() => {
		const [ current, dossier, wallet ] = ledger().accounts;

		await startUpdate(ledger({
			accounts: [
				{ ...current, notes: 'Movements, then Export: https://bank.example/export' },
				{ ...dossier, notes: 'Pick the CSV\nand not the PDF' },
				wallet
			]
		}));

		const open = vi.spyOn(window.spiccioliExternalLinks, 'open');

		expect(screen.getByText(/^Movements, then Export:/)).toHaveTextContent('Movements, then Export: https://bank.example/export');

		await userEvent.click(screen.getByRole('link', { name: 'https://bank.example/export' }));

		expect(open).toHaveBeenCalledExactlyOnceWith('https://bank.example/export');

		await userEvent.click(heading(/Dossier titoli/));

		expect(screen.getByText(/^Pick the CSV/).textContent).toBe('Pick the CSV\nand not the PDF');
		expect(screen.queryByText(/bank\.example/)).not.toBeInTheDocument();

		await userEvent.click(heading(/Portafoglio/));

		expect(screen.queryByRole('heading', { name: 'Notes' })).not.toBeInTheDocument();
	});
});

describe('leaving the list', () => {
	test('arrives on the import with the account chosen, asks before the bar drops a paste, and counts what was imported', async() => {
		await startUpdate();
		await press('Open bulk import');

		expect(await screen.findByRole('heading', { name: 'Import transactions', level: 1 })).toBeInTheDocument();
		expect(screen.getByRole('combobox', { name: 'Account' })).toHaveValue('account-1');

		await userEvent.click(screen.getByRole('textbox', { name: 'Pasted rows' }));
		await userEvent.paste('01/09/2026\tADDEBITO ENEL\t-57,50');
		await press('Back to update');

		// The rows are nowhere else, so the bar leaves the way the sidebar does
		await userEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Stay' }));

		expect(screen.getByRole('textbox', { name: 'Pasted rows' })).toHaveValue('01/09/2026\tADDEBITO ENEL\t-57,50');

		await userEvent.click(screen.getByRole('button', { name: /^Import 1/ }));

		expect(await screen.findByRole('heading', { name: 'Transactions', level: 1 })).toBeInTheDocument();
		expect(bar()).toHaveTextContent('1 transaction added, balance still to check');

		await press('Back to update');

		expect(screen.getByRole('button', { name: 'Import more' })).toBeInTheDocument();
	});

	test('completes the step from another screen, and the bar says so until the list has been seen', async() => {
		await startUpdate(ledger({ transactions: [ makeTransaction(), makeTransaction({ id: 'twice', insertionSeq: 2 }) ] }));
		await userEvent.type(screen.getByRole('textbox', { name: 'Balance now' }), '957,50');
		await press('Save balance');
		await press('Show its transactions');

		// One of the two rows was never real, and deleting it is what makes the balance match
		await userEvent.click((await screen.findAllByRole('button', { name: /^What can be done to / }))[0]);
		await userEvent.click(screen.getByRole('menuitem', { name: /^Delete/ }));
		await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: /^Delete/ }));

		await waitFor(() => {
			expect(bar()).toHaveTextContent(/✓ Fineco · Conto CorrenteNext: Fineco · Dossier titoli/);
		}, { timeout: 3000 });

		await press('Back to update');
		await expectOpen(/Dossier titoli/);
		await goTo('Settings');

		expect(bar()).not.toHaveTextContent('Next:');
	});

	test('opens the broker import on the account, the payslip import and the uncategorised rows', async() => {
		await startUpdate(ledger({ contracts: [ makeContract() ], transactions: [ makeTransaction({ categoryId: null }) ] }));
		await userEvent.click(heading(/Dossier titoli/));
		await press('Import from broker');

		expect(await screen.findByRole('heading', { name: 'Investments', level: 1 })).toBeInTheDocument();
		expect(within(screen.getByRole('dialog')).getByRole('combobox', { name: 'Account' })).toHaveValue('account-2');

		await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Cancel' }));
		await press('Back to update');
		await userEvent.click(heading(/To do ?Payslips/));
		await press('Import payslip');

		expect(await screen.findByRole('heading', { name: 'Salaries', level: 1 })).toBeInTheDocument();

		await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Cancel' }));
		await press('Back to update');
		await userEvent.click(heading(/To do ?Categories/));
		await press('Show them');

		expect(await screen.findByRole('combobox', { name: 'Category' })).toHaveValue('uncategorised');
	});

	test('opens the price modal and sends nothing by doing so', async() => {
		await startUpdate(ledger({ securities: [ makeSecurity() ], trades: [ makeTrade() ] }));

		const updatePrices = vi.spyOn(window.spiccioliPrices, 'updatePrices');

		await userEvent.click(heading(/To do ?Prices/));
		await press('Update prices');

		expect(await screen.findByRole('heading', { name: 'Investments', level: 1 })).toBeInTheDocument();
		expect(screen.getByRole('dialog')).toBeInTheDocument();
		expect(updatePrices).not.toHaveBeenCalled();
	});
});

describe('a wallet', () => {
	test('is filled in by hand over the list, and the row that makes it match completes it', async() => {
		await startUpdate();
		await userEvent.click(heading(/Portafoglio/));
		await userEvent.type(screen.getByRole('textbox', { name: 'Balance now' }), '30{Enter}');
		await press('Add transaction');

		const form = within(screen.getByRole('dialog'));

		expect(form.getByRole('combobox', { name: 'Account' })).toHaveValue('wallet');

		await userEvent.type(form.getByRole('textbox', { name: 'Description' }), 'Mercato');
		await userEvent.type(form.getByRole('textbox', { name: 'Amount' }), '-20');
		await userEvent.click(form.getByRole('button', { name: 'Save' }));

		await waitFor(() => {
			expect(heading(/Portafoglio/)).toHaveAccessibleName(/^Done.*1 transaction added, balance matches$/);
			expect(heading(/Portafoglio/)).toHaveAttribute('aria-expanded', 'false');
		}, { timeout: 3000 });
	});
});

describe('skipping and ending', () => {
	test('moves on from a skip, takes it back, and finishes without asking once nothing is left', async() => {
		await startUpdate(ledger({ transactions: [] }));
		await press('Nothing to update, skip');
		await expectOpen(/Dossier titoli/);

		expect(heading(/Conto Corrente/)).toHaveAccessibleName(/^Skipped.*Skipped · No transactions yet$/);

		await userEvent.click(heading(/Conto Corrente/));
		await press('Undo skip');

		expect(heading(/Conto Corrente/)).toHaveAccessibleName(/^To do/);

		await press('Nothing to update, skip');
		await expectOpen(/Dossier titoli/);
		await press('Nothing to update, skip');
		await expectOpen(/Portafoglio/);
		await press('Nothing to update, skip');

		// The accounts dealt with, what follows them has nothing outstanding but a wallet whose stored balance was never right
		await expectOpen(/To do ?Checks/);
		await press('Skip for this update');

		expect(await screen.findByText('2 done · 4 skipped')).toBeInTheDocument();

		await press('Finish update');

		expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
		expect(screen.getByText('It added nothing to the file.')).toBeInTheDocument();
		expect(screen.getByText('1 check is still failing.')).toBeInTheDocument();
		expect(screen.getByRole('button', { name: 'Start another update' })).toBeInTheDocument();
	});

	test('asks before ending with steps open, saying how many', async() => {
		await startUpdate();
		await press('End update');

		const dialog = within(screen.getByRole('dialog'));

		expect(dialog.getByText(/^6 steps are still open/)).toBeInTheDocument();

		await userEvent.click(dialog.getByRole('button', { name: 'Keep going' }));

		expect(heading(/Conto Corrente/)).toBeInTheDocument();

		await press('End update');
		await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'End update' }));

		expect(screen.getByRole('button', { name: 'Start another update' })).toBeInTheDocument();
	});

	test('is ended by another file, with nothing asked about it', async() => {
		const menu: { send?: (request: LedgerMenuCommand) => void } = {};
		const contents = writeLedgerDocument(ledger());

		await renderOpenLedger(ledger(), {
			onMenuCommand: (listener) => {
				menu.send = listener;

				return () => {
					menu.send = undefined;
				};
			},
			readFile: (filePath) => {
				return Promise.resolve({ outcome: 'read', filePath, contents, sizeBytes: 100 });
			}
		});
		await goTo('Update');
		await press('Start update');
		menu.send?.({ command: 'open-recent-file', filePath: '/Documents/other.spiccioli' });

		expect(await screen.findByRole('heading', { name: 'Portfolio', level: 1 })).toBeInTheDocument();
		expect(screen.queryByRole('region', { name: 'Update in progress' })).not.toBeInTheDocument();

		await goTo('Update');

		expect(screen.getByRole('button', { name: 'Start update' })).toBeInTheDocument();
	});
});
