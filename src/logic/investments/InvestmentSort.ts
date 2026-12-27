import type { SpiccioliTranslator } from 'src/i18n/Translations';
import { formatAccountName } from 'src/logic/accounts/Accounts';
import type { MeasuredReturn } from 'src/logic/investments/AnnualisedReturn';
import { dividendNet } from 'src/logic/investments/Dividends';
import { positionKey, type Holding, type SecurityPosition } from 'src/logic/investments/Holdings';
import type { SecurityUsage } from 'src/logic/investments/Securities';
import { tradeTotal, type WorkingAmount } from 'src/logic/investments/Trades';
import type { SortKeys, TableSort } from 'src/logic/sorting/TableSort';
import type {
	Account,
	Dividend,
	Institution,
	IsoDate,
	LedgerId,
	Price,
	Security,
	Trade
} from 'src/types/LedgerTypes';

/**
 * What each column of the five Investments tables is sorted by, which is what its cell states
 * ([§7](../../../docs/functional/specs/07-investments.md)), on the rules every sortable table follows
 * ([§5.2](../../../docs/functional/specs/05-transactions.md#52-ordering-and-paging)).
 */

// What a row of any of the four that name a security and an account reads those two through
interface PositionSortSources {
	securities: ReadonlyMap<LedgerId, Security>;
	accounts: ReadonlyMap<LedgerId, Account>;
	institutions: ReadonlyMap<LedgerId, Institution>;
	translator: SpiccioliTranslator;
}

export interface TradeSortSources extends PositionSortSources {

	// The realised gain per sale, and no entry at all where there is none to state
	realisedGains: ReadonlyMap<LedgerId, WorkingAmount>;

	// The day the transaction each trade paired with is dated, and no entry at all where nothing paired with it
	matchedDates: ReadonlyMap<LedgerId, IsoDate>;
}

export interface DividendSortSources extends PositionSortSources {

	// The day the transaction each dividend paired with is dated, and no entry at all where nothing paired with it
	matchedDates: ReadonlyMap<LedgerId, IsoDate>;
}

export interface HoldingSortSources extends PositionSortSources {

	// What each position has earned, by position key, with no rate where there is none to state
	returns: ReadonlyMap<string, MeasuredReturn>;
}

export interface SecuritySortSources {
	usage: ReadonlyMap<LedgerId, SecurityUsage>;
	positions: ReadonlyMap<LedgerId, SecurityPosition>;
	latestPrices: ReadonlyMap<LedgerId, Price>;
	translator: SpiccioliTranslator;
}

// The sort Purchases, Sales and Dividends open on, which is their newest-first ordering
export const RECORD_OPENING_SORT: TableSort = { column: 'date', direction: 'descending' };

// The sort Holdings opens on, which is the ordering `deriveHoldings` returns
export const HOLDING_OPENING_SORT: TableSort = { column: 'security', direction: 'ascending' };

// The sort Securities opens on, which is the ordering of `sortSecurities`
export const SECURITY_OPENING_SORT: TableSort = { column: 'ticker', direction: 'ascending' };

const accountNameOf = (accountId: LedgerId, { accounts, institutions, translator }: PositionSortSources): string | undefined => {
	const account = accounts.get(accountId);

	return account && formatAccountName(account, institutions, translator);
};

/**
 * Builds the columns Purchases and Sales sort by, the realised gain being a column only Sales has.
 * @param sources What the cells are read through.
 * @returns The columns, by key.
 */
export const tradeSortKeys = (sources: TradeSortSources): SortKeys<Trade> => {
	return {
		date: {
			kind: 'date',
			valueOf: (trade) => {
				return trade.date;
			}
		},
		security: {
			kind: 'text',
			valueOf: (trade) => {
				return sources.securities.get(trade.securityId)?.ticker;
			}
		},
		account: {
			kind: 'text',
			valueOf: (trade) => {
				return accountNameOf(trade.accountId, sources);
			}
		},
		quantity: {
			kind: 'figure',
			valueOf: (trade) => {
				return trade.quantity;
			}
		},
		unitPrice: {
			kind: 'figure',
			valueOf: (trade) => {
				return trade.unitPrice;
			}
		},
		fees: {
			kind: 'figure',
			valueOf: (trade) => {
				return trade.fees;
			}
		},
		taxes: {
			kind: 'figure',
			valueOf: (trade) => {
				return trade.taxes;
			}
		},
		total: {
			kind: 'figure',
			valueOf: (trade) => {
				return tradeTotal(trade);
			}
		},
		realisedGain: {
			kind: 'figure',
			valueOf: (trade) => {
				return sources.realisedGains.get(trade.id);
			}
		},
		matched: {
			kind: 'date',
			valueOf: (trade) => {
				return sources.matchedDates.get(trade.id);
			}
		},
		notes: {
			kind: 'text',
			valueOf: (trade) => {
				return trade.notes;
			}
		}
	};
};

/**
 * Builds the columns Dividends sorts by.
 * @param sources What the cells are read through.
 * @returns The columns, by key.
 */
export const dividendSortKeys = (sources: DividendSortSources): SortKeys<Dividend> => {
	return {
		date: {
			kind: 'date',
			valueOf: (dividend) => {
				return dividend.date;
			}
		},
		security: {
			kind: 'text',
			valueOf: (dividend) => {
				return sources.securities.get(dividend.securityId)?.ticker;
			}
		},
		account: {
			kind: 'text',
			valueOf: (dividend) => {
				return accountNameOf(dividend.accountId, sources);
			}
		},
		amount: {
			kind: 'figure',
			valueOf: (dividend) => {
				return dividend.amount;
			}
		},
		taxes: {
			kind: 'figure',
			valueOf: (dividend) => {
				return dividend.taxes;
			}
		},
		net: {
			kind: 'figure',
			valueOf: (dividend) => {
				return dividendNet(dividend);
			}
		},
		matched: {
			kind: 'date',
			valueOf: (dividend) => {
				return sources.matchedDates.get(dividend.id);
			}
		}
	};
};

/**
 * Builds the columns Holdings sorts by.
 * @param sources What the cells are read through.
 * @returns The columns, by key.
 */
export const holdingSortKeys = (sources: HoldingSortSources): SortKeys<Holding> => {
	return {
		security: {
			kind: 'text',
			valueOf: (holding) => {
				return sources.securities.get(holding.securityId)?.ticker;
			}
		},
		type: {
			kind: 'text',
			valueOf: (holding) => {
				const security = sources.securities.get(holding.securityId);

				return security && sources.translator.t(`securityTypes.${security.type}`);
			}
		},
		account: {
			kind: 'text',
			valueOf: (holding) => {
				return accountNameOf(holding.accountId, sources);
			}
		},
		value: {
			kind: 'figure',
			valueOf: (holding) => {
				return holding.marketValue;
			}
		},
		gain: {
			kind: 'figure',
			valueOf: (holding) => {
				return holding.gain;
			}
		},
		annualisedReturn: {
			kind: 'figure',
			valueOf: (holding) => {
				return sources.returns.get(positionKey(holding.securityId, holding.accountId))?.rate;
			}
		}
	};
};

/**
 * Builds the columns Securities sorts by.
 * @param sources What the cells are read through.
 * @returns The columns, by key.
 */
export const securitySortKeys = (sources: SecuritySortSources): SortKeys<Security> => {
	return {
		ticker: {
			kind: 'text',
			valueOf: (security) => {
				return security.ticker;
			}
		},
		isin: {
			kind: 'text',
			valueOf: (security) => {
				return security.isin;
			}
		},
		exchange: {
			kind: 'text',
			valueOf: (security) => {
				return sources.translator.t(`exchanges.${security.exchange}`);
			}
		},
		type: {
			kind: 'text',
			valueOf: (security) => {
				return sources.translator.t(`securityTypes.${security.type}`);
			}
		},
		taxRate: {
			kind: 'figure',
			valueOf: (security) => {
				return security.taxRate;
			}
		},
		held: {
			kind: 'figure',
			valueOf: (security) => {
				const position = sources.positions.get(security.id);

				// An em dash is no quantity, whether nothing is held or nothing can be said
				return position && !position.oversold && position.quantity > 0 ? position.quantity : undefined;
			}
		},
		trades: {
			kind: 'figure',
			valueOf: (security) => {
				return sources.usage.get(security.id)?.trades ?? 0;
			}
		},
		prices: {
			kind: 'figure',
			valueOf: (security) => {
				return sources.usage.get(security.id)?.prices ?? 0;
			}
		},
		lastPriced: {
			kind: 'date',
			valueOf: (security) => {
				return sources.latestPrices.get(security.id)?.date;
			}
		}
	};
};
