import type { LedgerCategoryRetirement, LedgerUpgradeStep } from 'src/logic/ledger/LedgerUpgrade';
import type { SpiccioliTranslationKey } from 'src/i18n/Translations';
import type { CategoryRole, LedgerId } from 'src/types/LedgerTypes';

/**
 * Schema 1 to schema 2: *Interest, dividends & bonuses* is split into *Interest*, *Dividends* and *Bonuses & cashback*, and
 * the file gains the dividend records and the actual balance of an account, neither of which it had room for.
 *
 * **Two of the three carry a role of their own** — `interest` and `dividends` — where the retired category carried one role,
 * `interest-and-dividends`, that schema 2 no longer has. **Bonuses & cashback carries none**: a cashback is a discount on spending
 * and a sign-up bonus a payment for opening an account, so neither is something the money earned by being kept, and nothing reads
 * the category by role. `dividends` is the one a check reads: check 15 pairs every
 * transaction under it with a dividend record. **The file arrives with no dividend records at all**, an empty `dividends` list
 * being the only thing schema 1 could have held.
 *
 * **Everything that pointed at the retired category moves to *Bonuses & cashback***, transactions and rules alike and whatever
 * their category source, and the two other categories arrive empty: the file cannot say which of its rows were interest and
 * which were dividends, so it says none were and leaves the user to move them.
 *
 * **Every account arrives with an actual balance of zero**, a schema 1 file having recorded none, so check 16 fails on each one
 * whose derived balance is not zero until the real figure is typed.
 *
 * **The step is written against schema 2 and nothing later.** It carries its own copy of the report order that version reads
 * rather than the seed's, so that a schema 3 renumbering the categories again does not change what this step writes; the
 * three new categories take their names from the translation bundle like every other seeded name.
 */

const RETIRED_CATEGORY_ID = 'interest-dividends-and-bonuses';

const RETIREMENT: LedgerCategoryRetirement = {
	categoryId: RETIRED_CATEGORY_ID,
	replacementCategoryId: 'bonuses-and-cashback',
	replacementNameKey: 'categories.bonusesAndCashback'
};

interface AddedCategory {
	id: LedgerId;
	nameKey: SpiccioliTranslationKey;
	role: CategoryRole | null;
}

// The three that take the retired one's place, all of them income and each carrying a role of its own
const ADDED_CATEGORIES: readonly AddedCategory[] = [
	{ id: 'interest', nameKey: 'categories.interest', role: 'interest' },
	{ id: 'dividends', nameKey: 'categories.dividends', role: 'dividends' },
	{ id: 'bonuses-and-cashback', nameKey: 'categories.bonusesAndCashback', role: null }
];

// The report order of schema 2, which every category the file keeps is renumbered to
const SCHEMA_2_ORDER: Readonly<Record<LedgerId, number>> = {
	salary: 1,
	'pension-fund-contribution': 2,
	reimbursement: 3,
	'gift-received': 4,
	'other-income': 5,
	interest: 6,
	dividends: 7,
	'bonuses-and-cashback': 8,
	'voucher-top-up': 9,
	'restaurants-and-bars': 10,
	groceries: 11,
	travel: 12,
	'home-and-household': 13,
	'rent-and-condominium-fees': 14,
	electricity: 15,
	'home-internet': 16,
	'mobile-and-phone': 17,
	entertainment: 18,
	'other-expense': 19,
	'bank-fees': 20,
	'income-and-other-taxes': 21,
	'wealth-tax': 22,
	'culture-and-education': 23,
	'health-and-personal-care': 24,
	'technology-and-devices': 25,
	'internal-transfer': 26,
	'securities-purchase': 27,
	'securities-sale': 28,
	'value-adjustment': 29
};

const isRecord = (value: unknown): value is Record<string, unknown> => {
	return typeof value === 'object' && value !== null && !Array.isArray(value);
};

/**
 * Repoints every record of one entity that pointed at the retired category.
 * Anything that is not a record is passed through as it is, for the validation after the upgrade to refuse.
 * @param records The entity's array, as the file holds it.
 * @returns The records, and how many of them were repointed.
 */
const repoint = (records: unknown): { records: unknown; moved: number } => {
	if(!Array.isArray(records)) {
		return { records, moved: 0 };
	}

	let moved = 0;

	const repointed = records.map((record: unknown) => {
		if(!isRecord(record) || record.categoryId !== RETIRED_CATEGORY_ID) {
			return record;
		}

		moved += 1;

		return { ...record, categoryId: RETIREMENT.replacementCategoryId };
	});

	return { records: repointed, moved };
};

/**
 * Gives every account the actual balance schema 2 added, which starts at zero.
 * An account that somehow holds the key keeps what it holds, for the validation after the upgrade to judge.
 * @param accounts The accounts, as the file holds them.
 * @returns The accounts, each carrying the key.
 */
const addActualBalances = (accounts: unknown): unknown => {
	if(!Array.isArray(accounts)) {
		return accounts;
	}

	return accounts.map((account: unknown) => {
		return isRecord(account) ? { actualBalance: 0, ...account } : account;
	});
};

export const UPGRADE_TO_SCHEMA_VERSION_2: LedgerUpgradeStep = {
	fromSchemaVersion: 1,
	toSchemaVersion: 2,
	retirements: [ RETIREMENT ],

	upgrade: (rawDocument, translator) => {
		if(!isRecord(rawDocument)) {
			return { rawDocument, counts: {} };
		}

		const categories = Array.isArray(rawDocument.categories) ? rawDocument.categories : [];
		const kept: unknown[] = [];
		let categoriesRetired = 0;

		for(const category of categories) {
			if(!isRecord(category)) {
				kept.push(category);
				continue;
			}

			if(category.id === RETIRED_CATEGORY_ID) {
				categoriesRetired += 1;
				continue;
			}

			const order = typeof category.id === 'string' ? SCHEMA_2_ORDER[category.id] : undefined;
			kept.push(order === undefined ? category : { ...category, order });
		}

		const keptIds = new Set(kept.filter(isRecord).map((category) => {
			return category.id;
		}));

		for(const added of ADDED_CATEGORIES) {
			if(keptIds.has(added.id)) {
				continue;
			}

			kept.push({
				id: added.id,
				name: translator.t(added.nameKey),
				type: 'income',
				role: added.role,
				receiptTracked: false,
				order: SCHEMA_2_ORDER[added.id]
			});
		}

		// The seed writes the categories in the report's order, and so does this
		kept.sort((left, right) => {
			const leftOrder = isRecord(left) && typeof left.order === 'number' ? left.order : Number.MAX_SAFE_INTEGER;
			const rightOrder = isRecord(right) && typeof right.order === 'number' ? right.order : Number.MAX_SAFE_INTEGER;

			return leftOrder - rightOrder;
		});

		const transactions = repoint(rawDocument.transactions);
		const rules = repoint(rawDocument.rules);

		return {
			rawDocument: {
				...rawDocument,
				schemaVersion: 2,
				accounts: addActualBalances(rawDocument.accounts),
				categories: Array.isArray(rawDocument.categories) ? kept : rawDocument.categories,
				transactions: transactions.records,
				rules: rules.records,

				// Schema 1 has no dividend records to carry. A file that somehow holds the key keeps what it holds, for the
				// validation after the upgrade to judge rather than for this step to throw away.
				dividends: 'dividends' in rawDocument ? rawDocument.dividends : []
			},
			counts: {
				transactionsRecategorised: transactions.moved,
				rulesRepointed: rules.moved,
				categoriesRetired
			}
		};
	}
};
