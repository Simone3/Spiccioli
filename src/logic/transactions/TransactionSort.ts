import type { SpiccioliTranslator } from 'src/i18n/Translations';
import { formatAccountName } from 'src/logic/accounts/Accounts';
import type { SortKeys, TableSort } from 'src/logic/sorting/TableSort';
import type { Account, Category, Institution, LedgerId, Transaction } from 'src/types/LedgerTypes';

/**
 * What each column of the Transactions list is sorted by, which is what its cell states
 * ([§5.2](../../../docs/functional/specs/05-transactions.md#52-ordering-and-paging)).
 */

export interface TransactionSortSources {
	accounts: ReadonlyMap<LedgerId, Account>;
	institutions: ReadonlyMap<LedgerId, Institution>;
	categories: ReadonlyMap<LedgerId, Category>;

	// What each paired row's counterpart is called, with no entry for a row nothing paired with
	matchedNames: ReadonlyMap<LedgerId, string>;

	translator: SpiccioliTranslator;
}

// The sort the list opens on, which is the ordering of `sortTransactionsNewestFirst`
export const TRANSACTION_OPENING_SORT: TableSort = { column: 'date', direction: 'descending' };

/**
 * Builds the columns the Transactions list sorts by.
 * @param sources What the cells are read through.
 * @param sources.accounts The accounts, by id.
 * @param sources.institutions The institutions, by id.
 * @param sources.categories The categories, by id.
 * @param sources.matchedNames What each paired row's counterpart is called.
 * @param sources.translator The wording the account and the receipt state are printed in.
 * @returns The columns, by key.
 */
export const transactionSortKeys = ({
	accounts,
	institutions,
	categories,
	matchedNames,
	translator
}: TransactionSortSources): SortKeys<Transaction> => {
	return {
		date: {
			kind: 'date',
			valueOf: (transaction) => {
				return transaction.date;
			}
		},
		account: {
			kind: 'text',
			valueOf: (transaction) => {
				const account = accounts.get(transaction.accountId);

				return account && formatAccountName(account, institutions, translator);
			}
		},
		description: {
			kind: 'text',
			valueOf: (transaction) => {
				return transaction.description;
			}
		},
		amount: {
			kind: 'figure',
			valueOf: (transaction) => {
				return transaction.amount;
			}
		},
		category: {
			kind: 'text',
			valueOf: (transaction) => {
				return transaction.categoryId === null ? undefined : categories.get(transaction.categoryId)?.name;
			}
		},
		matched: {
			kind: 'text',
			valueOf: (transaction) => {
				return matchedNames.get(transaction.id);
			}
		},
		receipt: {
			kind: 'text',
			valueOf: (transaction) => {
				return translator.t(`receiptStates.${transaction.receiptState}`);
			}
		},
		notes: {
			kind: 'text',
			valueOf: (transaction) => {
				return transaction.notes;
			}
		}
	};
};
