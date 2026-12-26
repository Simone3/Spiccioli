import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterAll, beforeAll } from 'vitest';
import { makeAccount, makeInstitution, makePrice, makeSecurity, makeSeededDocument, makeTrade, makeTransaction, renderOpenLedger, stubChartLayout } from '../testUtils';
import type { LedgerDocument } from 'src/types/LedgerTypes';

/**
 * The Returns screen: reached second from the sidebar, headed by the lifetime rate, and opening on the current year.
 *
 * The arithmetic is asserted in `Returns.test.ts` and the bars in `BarChart.test.tsx`; what is asserted here is that **the
 * screen states the figures it was handed in the places the specification puts them**, and that **choosing a year in the table
 * is what the detail follows**, as **choosing a window is what the headline and the kinds follow**. The day is fixed because which
 * year is the current one, and where a window starts, depend on it.
 */

const TODAY = new Date('2026-08-20T09:00:00');

beforeAll(stubChartLayout);

beforeAll(() => {
	vi.useFakeTimers({ toFake: [ 'Date' ], now: TODAY });
});

afterAll(() => {
	vi.useRealTimers();
});

// A deposit opened at the end of 2023 and paid two per cent at the end of each year after, and a current account doing nothing
const returnsDocument = (overrides: Partial<LedgerDocument> = {}): LedgerDocument => {
	return {
		...makeSeededDocument(),
		institutions: [ makeInstitution({ id: 'bank', name: 'Banca', defaultSellFee: 0 }) ],
		accounts: [
			makeAccount({ id: 'current', name: 'Conto', institutionId: 'bank', type: 'current-account', openingBalance: 200000, openingDate: '2023-12-31' }),
			makeAccount({ id: 'deposit', name: 'Deposito', institutionId: 'bank', type: 'deposit-account', openingBalance: 1000000, openingDate: '2023-12-31' })
		],
		transactions: [
			makeTransaction({ id: 'first', accountId: 'deposit', categoryId: 'interest', date: '2024-12-31', amount: 20000 }),
			makeTransaction({ id: 'second', accountId: 'deposit', categoryId: 'interest', date: '2025-12-31', amount: 20400 })
		],
		...overrides
	};
};

const openReturns = async(document: LedgerDocument): Promise<void> => {
	await renderOpenLedger(document);
	await userEvent.click(screen.getByRole('link', { name: 'Returns' }));
	await screen.findByRole('heading', { name: 'Returns', level: 1 });
};

describe('the Returns screen', () => {
	test('says what fills it when there is no account to measure', async() => {
		await openReturns(makeSeededDocument());

		expect(screen.getByText(/There is nothing to measure yet/)).toBeInTheDocument();
		expect(screen.getByRole('link', { name: 'Go to Accounts' })).toBeInTheDocument();
	});

	test('states the basis once and lists only the kinds the file holds, in the fixed order', async() => {
		await openReturns(returnsDocument());

		expect(screen.getByText('After every tax, including those still to come.')).toBeInTheDocument();
		expect(screen.getByText('since December 2023')).toBeInTheDocument();

		const kinds = screen.getByRole('table', { name: 'Returns by kind of money' });
		const rows = within(kinds).getAllByRole('row');

		expect(rows[1]).toHaveTextContent(/^Idle cash/);
		expect(rows[2]).toHaveTextContent(/^Deposits/);
		expect(within(kinds).queryByText('Securities')).not.toBeInTheDocument();
		expect(rows[2]).toHaveTextContent('+ € 404,00');
		expect(screen.queryByText(/not annualised/)).not.toBeInTheDocument();
	});

	test('states a file younger than a year as what its months earned, not as a yearly rate', async() => {
		await openReturns(returnsDocument({
			accounts: [ makeAccount({ id: 'deposit', name: 'Deposito', institutionId: 'bank', type: 'deposit-account', openingBalance: 1000000, openingDate: '2026-03-31' }) ],
			transactions: [ makeTransaction({ id: 'interest', accountId: 'deposit', categoryId: 'interest', date: '2026-06-30', amount: 10000 }) ]
		}));

		expect(screen.getByText('Return')).toBeInTheDocument();
		expect(screen.getByText('since March 2026 · not annualised')).toBeInTheDocument();
	});

	test('lists every year newest first and opens on the current one', async() => {
		await openReturns(returnsDocument());

		const years = screen.getByRole('table', { name: 'Returns in each year' });
		const rows = within(years).getAllByRole('row');

		expect(rows[1]).toHaveTextContent(/^2026 · Jan – Aug 20/);
		expect(rows[2]).toHaveTextContent(/^2025/);
		expect(rows[4]).toHaveTextContent(/^2023 · Dec 31 – Dec/);
		expect(screen.getByRole('heading', { name: 'In detail: 2026 · Jan – Aug 20' })).toBeInTheDocument();
	});

	test('draws the gain and the rate of every year on a chart each', async() => {
		await openReturns(returnsDocument());

		expect(screen.getByRole('img', { name: 'Gain by source in each year' })).toBeInTheDocument();
		expect(screen.getByRole('img', { name: 'Total return in each year' })).toBeInTheDocument();
	});

	test('measures the headline and the kinds over the window chosen on either card, and finds it again on the way back', async() => {
		await openReturns(returnsDocument({
			accounts: [ makeAccount({ id: 'deposit', name: 'Deposito', institutionId: 'bank', type: 'deposit-account', openingBalance: 1000000, openingDate: '2020-12-31' }) ],
			transactions: [
				makeTransaction({ id: 'early', accountId: 'deposit', categoryId: 'interest', date: '2021-12-31', amount: 50000 }),
				makeTransaction({ id: 'late', accountId: 'deposit', categoryId: 'interest', date: '2025-12-31', amount: 20000 })
			]
		}));

		const depositsRow = (): HTMLElement => {
			return within(screen.getByRole('table', { name: 'Returns by kind of money' })).getByRole('row', { name: /^Deposits/ });
		};

		expect(screen.getByText('since December 2020')).toBeInTheDocument();
		expect(depositsRow()).toHaveTextContent('+ € 700,00');

		const switches = screen.getAllByRole('group', { name: 'Period measured' });

		expect(switches).toHaveLength(2);

		await userEvent.click(within(switches[1]).getByRole('button', { name: '3 years' }));

		expect(screen.getByText('since 20/08/2023')).toBeInTheDocument();
		expect(depositsRow()).toHaveTextContent('+ € 200,00');
		expect(within(switches[0]).getByRole('button', { name: '3 years' })).toHaveAttribute('aria-pressed', 'true');

		await userEvent.click(screen.getByRole('link', { name: 'Portfolio' }));
		await userEvent.click(screen.getByRole('link', { name: 'Returns' }));

		expect(screen.getByText('since 20/08/2023')).toBeInTheDocument();
	});

	test('marks a window that starts from a value without a recent price, and names what is behind it', async() => {
		await openReturns(returnsDocument({
			accounts: [ makeAccount({ id: 'dossier', name: 'Dossier', institutionId: 'bank', type: 'brokerage', openingBalance: 0, openingDate: '2020-12-31' }) ],
			securities: [ makeSecurity({ id: 'swda', ticker: 'SWDA' }) ],
			prices: [ makePrice({ securityId: 'swda', date: '2026-08-14', value: 1000000 }) ],
			transactions: [],
			trades: [ makeTrade({ id: 'buy', kind: 'purchase', securityId: 'swda', accountId: 'dossier', date: '2021-02-01', quantity: 1000000, unitPrice: 1000000 }) ]
		}));

		const mark = { name: /^Part of this period’s movement may belong to the time before it.*At the start \(20\/08\/2023\), valued at cost, having no price yet: SWDA\.$/s };

		expect(screen.queryByRole('button', mark)).not.toBeInTheDocument();

		await userEvent.click(screen.getAllByRole('button', { name: '3 years' })[0]);

		expect(screen.getByRole('button', mark)).toBeInTheDocument();
	});

	test('shows the year chosen in the table in detail', async() => {
		await openReturns(returnsDocument());
		await userEvent.click(screen.getByRole('button', { name: 'Show 2024 in detail' }));

		expect(screen.getByRole('heading', { name: 'In detail: 2024' })).toBeInTheDocument();

		const detail = screen.getByRole('table', { name: 'The year in detail' });

		expect(within(detail).getByRole('row', { name: /^Interest/ })).toHaveTextContent('+ € 200,00');
	});

	test('says on a year valued without a recent price what is wrong with it and which securities are behind it', async() => {
		const buy = { kind: 'purchase', accountId: 'dossier', date: '2024-02-01', quantity: 1000000, unitPrice: 1000000 } as const;

		await openReturns(returnsDocument({
			accounts: [ makeAccount({ id: 'dossier', name: 'Dossier', institutionId: 'bank', type: 'brokerage', openingBalance: 0, openingDate: '2023-12-31' }) ],
			securities: [ makeSecurity({ id: 'swda', ticker: 'SWDA' }), makeSecurity({ id: 'eimi', ticker: 'EIMI' }) ],
			prices: [
				makePrice({ securityId: 'eimi', date: '2024-03-15', value: 1000000 }),
				makePrice({ securityId: 'swda', date: '2025-12-20', value: 1000000 }),
				makePrice({ securityId: 'eimi', date: '2025-12-20', value: 1000000 }),
				makePrice({ securityId: 'swda', date: '2026-08-14', value: 1000000 }),
				makePrice({ securityId: 'eimi', date: '2026-08-14', value: 1000000 })
			],
			transactions: [],
			trades: [ makeTrade({ ...buy, id: 'swda', securityId: 'swda' }), makeTrade({ ...buy, id: 'eimi', securityId: 'eimi' }) ]
		}));

		const rows = within(screen.getByRole('table', { name: 'Returns in each year' })).getAllByRole('row');
		const noteOf = (row: HTMLElement): string | null | undefined => {
			return within(row).queryByRole('button', { name: /^Part of this year/ })?.getAttribute('aria-label');
		};

		const meaning = 'Part of this year’s movement may belong to the years around it, some holdings having had no recent price to be valued at.';

		expect(noteOf(rows[1])).toBeUndefined();
		expect(noteOf(rows[2])).toBe([
			meaning,
			'At the start (31/12/2024), valued at cost, having no price yet: SWDA.',
			'At the start (31/12/2024), valued at a price more than 30 days old: EIMI (from 15/03/2024).'
		].join('\n\n'));
		expect(noteOf(rows[3])).toBe([
			meaning,
			'At the end (31/12/2024), valued at cost, having no price yet: SWDA.',
			'At the end (31/12/2024), valued at a price more than 30 days old: EIMI (from 15/03/2024).'
		].join('\n\n'));
		expect(noteOf(rows[4])).toBeUndefined();
	});
});
