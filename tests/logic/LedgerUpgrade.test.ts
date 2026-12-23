import { makeRawDocument, makeTranslator } from '../testUtils';
import { LEDGER_SCHEMA_VERSION } from 'src/logic/ledger/LedgerDocument';
import { describeLedgerUpgrade, LEDGER_UPGRADE_STEPS, upgradeLedgerDocument, type LedgerUpgradeStep } from 'src/logic/ledger/LedgerUpgrade';
import { createSeededCategories } from 'src/logic/ledger/SeededCategories';

const translator = makeTranslator();

// A step that takes a file one version further, so that the machinery can be exercised while no real step exists yet
const makeStep = (fromSchemaVersion: number, mutate: (raw: Record<string, unknown>) => void = () => {
	return undefined;
}): LedgerUpgradeStep => {
	return {
		fromSchemaVersion,
		toSchemaVersion: fromSchemaVersion + 1,
		retirements: [],
		upgrade: (rawDocument) => {
			const raw = rawDocument as Record<string, unknown>;
			raw.schemaVersion = fromSchemaVersion + 1;
			mutate(raw);

			return {
				rawDocument: raw,
				counts: { transactionsRecategorised: 1 }
			};
		}
	};
};

describe('the upgrade path', () => {
	test('has a route from every earlier version to the one this build reads', () => {
		expect(LEDGER_UPGRADE_STEPS.map((step) => {
			return [ step.fromSchemaVersion, step.toSchemaVersion ];
		})).toEqual(Array.from({ length: LEDGER_SCHEMA_VERSION - 1 }, (_, index) => {
			return [ index + 1, index + 2 ];
		}));
	});

	test('runs every step between the version that wrote the file and the one this build reads', () => {
		const result = upgradeLedgerDocument({
			rawDocument: makeRawDocument(),
			fromSchemaVersion: LEDGER_SCHEMA_VERSION,
			translator,
			toSchemaVersion: LEDGER_SCHEMA_VERSION + 2,
			steps: [ makeStep(LEDGER_SCHEMA_VERSION), makeStep(LEDGER_SCHEMA_VERSION + 1) ]
		});

		expect(result.outcome).toBe('upgraded');

		if(result.outcome === 'upgraded') {
			expect(result.document.schemaVersion).toBe(LEDGER_SCHEMA_VERSION + 2);
			expect(result.counts.transactionsRecategorised).toBe(2);
			expect(result.counts.rulesDeleted).toBe(0);
		}
	});

	test('refuses a version it has no route from', () => {
		const result = upgradeLedgerDocument({
			rawDocument: makeRawDocument(),
			fromSchemaVersion: LEDGER_SCHEMA_VERSION,
			translator,
			toSchemaVersion: LEDGER_SCHEMA_VERSION + 1,
			steps: []
		});

		expect(result.outcome).toBe('refused');

		if(result.outcome === 'refused') {
			expect(result.refusal.reason).toBe('unsupported-schema-version');
		}
	});

	test('refuses its own result rather than writing a file the next open would refuse', () => {
		const result = upgradeLedgerDocument({
			rawDocument: makeRawDocument(),
			fromSchemaVersion: LEDGER_SCHEMA_VERSION,
			translator,
			toSchemaVersion: LEDGER_SCHEMA_VERSION + 1,

			// A step that retires a category and leaves the transactions pointing at it is exactly what the rule exists against
			steps: [ makeStep(LEDGER_SCHEMA_VERSION, (raw) => {
				raw.categories = (raw.categories as Record<string, unknown>[]).filter((category) => {
					return category.id !== 'groceries';
				});
			}) ]
		});

		expect(result.outcome).toBe('refused');

		if(result.outcome === 'refused') {
			expect(result.refusal.reason).toBe('dangling-reference');
			expect(result.refusal.field).toBe('categoryId');
		}
	});

	test('does nothing at all when the file is already at the version this build reads', () => {
		const result = upgradeLedgerDocument({
			rawDocument: makeRawDocument(),
			fromSchemaVersion: LEDGER_SCHEMA_VERSION,
			translator
		});

		expect(result.outcome).toBe('upgraded');

		if(result.outcome === 'upgraded') {
			expect(result.counts).toEqual({
				transactionsRecategorised: 0,
				rulesRepointed: 0,
				rulesDeleted: 0,
				categoriesRetired: 0
			});
		}
	});
});

// A file as schema 1 wrote it: the one combined category at 6, everything after it two places higher than schema 2 has it, and no dividends
const makeSchema1Document = (mutate: (raw: Record<string, unknown>) => void = () => {
	return undefined;
}): Record<string, unknown> => {
	return makeRawDocument((raw) => {
		const added = [ 'interest', 'dividends', 'bonuses-and-cashback' ];
		const categories = (raw.categories as Record<string, unknown>[]).filter((category) => {
			return !added.includes(category.id as string);
		}).map((category) => {
			return (category.order as number) > 8 ? { ...category, order: (category.order as number) - 2 } : category;
		});

		categories.splice(5, 0, {
			id: 'interest-dividends-and-bonuses',
			name: 'Interest, dividends & bonuses',
			type: 'income',
			role: 'interest-and-dividends',
			receiptTracked: false,
			order: 6
		});

		raw.schemaVersion = 1;
		raw.categories = categories;
		delete raw.dividends;

		for(const account of raw.accounts as Record<string, unknown>[]) {
			delete account.actualBalance;
		}

		mutate(raw);
	});
};

describe('the upgrade to schema 2', () => {
	const schema1Document = (): Record<string, unknown> => {
		return makeSchema1Document((raw) => {
			raw.transactions = [
				...(raw.transactions as Record<string, unknown>[]),
				{ ...(raw.transactions as Record<string, unknown>[])[0], id: 'by-rule', description: 'INTERESSI CONTO', amount: 120, categoryId: 'interest-dividends-and-bonuses', categorySource: 'automatic', insertionSeq: 2 },
				{ ...(raw.transactions as Record<string, unknown>[])[0], id: 'by-hand', description: 'CEDOLA', amount: 4500, categoryId: 'interest-dividends-and-bonuses', categorySource: 'manual', insertionSeq: 3 }
			];
			raw.rules = [
				...(raw.rules as Record<string, unknown>[]),
				{ id: 'rule-2', order: 2, substring: 'INTERESSI', categoryId: 'interest-dividends-and-bonuses' }
			];
		});
	};

	test('splits the combined category into the three the seed now writes, in its order and with its roles', () => {
		const result = upgradeLedgerDocument({ rawDocument: schema1Document(), fromSchemaVersion: 1, translator });

		expect(result.outcome).toBe('upgraded');

		if(result.outcome === 'upgraded') {
			expect(result.document.schemaVersion).toBe(2);
			expect(result.document.categories).toEqual(createSeededCategories(translator));
		}
	});

	test('starts every account on an actual balance of zero, a schema 1 file having recorded none', () => {
		const result = upgradeLedgerDocument({ rawDocument: schema1Document(), fromSchemaVersion: 1, translator });

		expect(result.outcome).toBe('upgraded');

		if(result.outcome === 'upgraded') {
			expect(result.document.accounts.length).toBeGreaterThan(0);
			expect(result.document.accounts.every((account) => {
				return account.actualBalance === 0;
			})).toBe(true);
		}
	});

	test('adds the dividends, empty, a schema 1 file having recorded none', () => {
		const result = upgradeLedgerDocument({ rawDocument: schema1Document(), fromSchemaVersion: 1, translator });

		expect(result.outcome === 'upgraded' && result.document.dividends).toEqual([]);
	});

	test('moves every transaction and rule that pointed at it to bonuses and cashback, manual ones included', () => {
		const result = upgradeLedgerDocument({ rawDocument: schema1Document(), fromSchemaVersion: 1, translator });

		expect(result.outcome).toBe('upgraded');

		if(result.outcome === 'upgraded') {
			const byId = new Map(result.document.transactions.map((transaction) => {
				return [ transaction.id, transaction ];
			}));

			expect(byId.get('by-rule')).toMatchObject({ categoryId: 'bonuses-and-cashback', categorySource: 'automatic' });
			expect(byId.get('by-hand')).toMatchObject({ categoryId: 'bonuses-and-cashback', categorySource: 'manual' });
			expect(byId.get('transaction-1')?.categoryId).toBe('groceries');
			expect(result.document.rules.find((rule) => {
				return rule.id === 'rule-2';
			})?.categoryId).toBe('bonuses-and-cashback');
			expect(result.counts).toEqual({
				transactionsRecategorised: 2,
				rulesRepointed: 1,
				rulesDeleted: 0,
				categoriesRetired: 1
			});
		}
	});

	test('re-applies the rule list to the automatic rows once the categories are settled', () => {
		// An automatic row no rule claims, which the pass clears so that check 2 lists it
		const rawDocument = makeSchema1Document((raw) => {
			raw.transactions = [
				...(raw.transactions as Record<string, unknown>[]),
				{ ...(raw.transactions as Record<string, unknown>[])[0], id: 'stray', description: 'BONIFICO', categoryId: 'interest-dividends-and-bonuses', insertionSeq: 2 }
			];
		});
		const result = upgradeLedgerDocument({ rawDocument, fromSchemaVersion: 1, translator });

		expect(result.outcome).toBe('upgraded');

		if(result.outcome === 'upgraded') {
			expect(result.document.transactions.find((transaction) => {
				return transaction.id === 'stray';
			})?.categoryId).toBeNull();
		}
	});

	test('says what it retires and what moves with it before anything runs', () => {
		const rawDocument = schema1Document();
		const before = JSON.stringify(rawDocument);

		expect(describeLedgerUpgrade({ rawDocument, fromSchemaVersion: 1, translator })).toEqual([ {
			retiredName: 'Interest, dividends & bonuses',
			replacementName: 'Bonuses & cashback',
			transactions: 2,
			rules: 1
		} ]);
		expect(JSON.stringify(rawDocument)).toBe(before);
	});

	test('says nothing about a retired category the file never held', () => {
		const rawDocument = makeSchema1Document((raw) => {
			raw.categories = (raw.categories as Record<string, unknown>[]).filter((category) => {
				return category.id !== 'interest-dividends-and-bonuses';
			});
		});

		expect(describeLedgerUpgrade({ rawDocument, fromSchemaVersion: 1, translator })).toEqual([]);
	});
});
