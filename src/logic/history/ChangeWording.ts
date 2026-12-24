import type { SpiccioliTranslator } from 'src/i18n/Translations';
import { formatAccountName, indexInstitutions } from 'src/logic/accounts/Accounts';
import type { Formatter } from 'src/logic/format/Formatter';
import type { ChangeableEntityKey, LedgerRecordChange } from 'src/logic/history/LedgerChanges';
import { formatPayslipPeriod } from 'src/logic/salaries/Payslips';
import type { LedgerDocument, LedgerId } from 'src/types/LedgerTypes';

/**
 * What a change is called on the History screen ([§12.3]): a single record by name, several by how many there were.
 */

export interface DescribeChangeOptions {
	change: LedgerRecordChange;

	// The file on either side of the change. A deleted record is named out of the first, what it points at having perhaps gone with it.
	before: LedgerDocument;
	after: LedgerDocument;
	translator: SpiccioliTranslator;
	formatter: Formatter;
}

interface NamingContext {
	document: LedgerDocument;
	translator: SpiccioliTranslator;
	formatter: Formatter;
}

const tickerOf = (securityId: LedgerId, document: LedgerDocument): string => {
	return document.securities.find((security) => {
		return security.id === securityId;
	})?.ticker ?? '';
};

const contractNameOf = (contractId: LedgerId, document: LedgerDocument): string => {
	return document.contracts.find((contract) => {
		return contract.id === contractId;
	})?.name ?? '';
};

const RECORD_NAMES: { [TKey in ChangeableEntityKey]: (record: LedgerDocument[TKey][number], context: NamingContext) => string } = {
	institutions: (institution) => {
		return institution.name;
	},
	accounts: (account, { document, translator }) => {
		return formatAccountName(account, indexInstitutions(document.institutions), translator);
	},
	securities: (security) => {
		return security.ticker;
	},
	prices: (price, { document, translator, formatter }) => {
		return translator.t('history.names.price', { security: tickerOf(price.securityId, document), date: formatter.storedDate(price.date) });
	},
	transactions: (transaction, { translator, formatter }) => {
		return translator.t('history.names.transaction', {
			description: transaction.description,
			amount: formatter.amount(transaction.amount, true)
		});
	},
	trades: (trade, { document, translator, formatter }) => {
		return translator.t(`history.names.${trade.kind}`, {
			security: tickerOf(trade.securityId, document),
			date: formatter.storedDate(trade.date)
		});
	},
	dividends: (dividend, { document, translator, formatter }) => {
		return translator.t('history.names.dividend', { security: tickerOf(dividend.securityId, document), date: formatter.storedDate(dividend.date) });
	},
	contracts: (contract) => {
		return contract.name;
	},
	contractYears: (contractYear, { document, translator }) => {
		return translator.t('history.names.contractYear', {
			year: String(contractYear.year),
			contract: contractNameOf(contractYear.contractId, document)
		});
	},
	payslips: (payslip, { document, translator }) => {
		return translator.t('history.names.payslip', {
			period: formatPayslipPeriod(payslip, translator),
			contract: contractNameOf(payslip.contractId, document)
		});
	},
	rules: (rule) => {
		return rule.substring;
	}
};

/**
 * Says what a change did to one kind of record.
 * @param options What there is to describe.
 * @param options.change The records and what was done to them.
 * @param options.before The file before the change.
 * @param options.after The file after it.
 * @param options.translator The wording.
 * @param options.formatter How an amount and a day are written.
 * @returns The description.
 */
export const describeLedgerChange = ({ change, before, after, translator, formatter }: DescribeChangeOptions): string => {
	// Which entity the records belong to and which naming goes with it are the same key, which a union of the two cannot say
	const nameRecord = RECORD_NAMES[change.entity] as (record: unknown, context: NamingContext) => string;
	const document = change.action === 'deleted' ? before : after;

	return translator.t(`history.changes.${change.entity}.${change.action}`, {
		count: change.records.length,
		name: nameRecord(change.records[0], { document, translator, formatter })
	});
};
