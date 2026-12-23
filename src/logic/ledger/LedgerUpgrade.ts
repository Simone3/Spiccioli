import { recategoriseTransactions } from 'src/logic/categories/Categorisation';
import { LEDGER_SCHEMA_VERSION } from 'src/logic/ledger/LedgerDocument';
import { validateLedgerDocument } from 'src/logic/ledger/LedgerReader';
import { isLedgerRefusalError, type LedgerRefusal } from 'src/logic/ledger/LedgerRefusal';
import { UPGRADE_TO_SCHEMA_VERSION_2 } from 'src/logic/ledger/UpgradeToSchemaVersion2';
import type { SpiccioliTranslationKey, SpiccioliTranslator } from 'src/i18n/Translations';
import type { LedgerDocument, LedgerId } from 'src/types/LedgerTypes';

/**
 * Taking a file written by an older version up to this one.
 *
 * **One step is registered**, schema 1 to schema 2, which splits *Interest, dividends & bonuses* into three categories, two of
 * them with a role, and adds the dividend records and the actual balance of an account ("UpgradeToSchemaVersion2.ts"). A new
 * schema version adds one step of its own and nothing else about this module changes.
 *
 * Three rules hold whatever a step does, and they are the reason an upgrade is a piece of code rather than a conversion script.
 *
 * **It is never silent and never automatic.** The user is asked, having been told which version wrote the file and which it will
 * become, and a pre-upgrade copy is written first — a copy that cannot be written stops the upgrade entirely.
 *
 * **It may not leave a dangling reference.** A transaction pointing at a category the upgrade retired, or a rule pointing at
 * one, would make the very next open refuse the file the upgrade had just written. That is why the result is validated here
 * before it is offered back: an upgrade that produced an unreadable document fails as an upgrade, not as the next open.
 *
 * **It re-applies the rule list as part of itself.** Retired categories are settled first, by the steps, so the pass runs over
 * the rules the file is going to keep and produces the categories those rules produce. It runs once, after the last step, on the
 * document the steps produced, and a `manual` row is left exactly as it was.
 */

export interface LedgerUpgradeCounts {

	// The four figures the upgrade dialog shows and the log records
	transactionsRecategorised: number;
	rulesRepointed: number;
	rulesDeleted: number;
	categoriesRetired: number;
}

// A category a step takes out of the file, and the one every transaction and rule that pointed at it is moved to
export interface LedgerCategoryRetirement {
	categoryId: LedgerId;
	replacementCategoryId: LedgerId;
	replacementNameKey: SpiccioliTranslationKey;
}

export interface LedgerUpgradeStep {
	fromSchemaVersion: number;
	toSchemaVersion: number;

	// What the step retires, declared rather than discovered so the dialog can say it before anything has run
	retirements: readonly LedgerCategoryRetirement[];

	// Takes the file as the older version wrote it and hands back the shape the next version reads, plus what it had to move. It
	// never changes what it was given: the dialog runs it once to describe the upgrade and the confirmation runs it again
	upgrade: (rawDocument: unknown, translator: SpiccioliTranslator) => { rawDocument: unknown; counts: Partial<LedgerUpgradeCounts> };
}

/**
 * Every step, in order, each taking a file one version further.
 * A new schema version adds exactly one entry here and nothing else about this module changes.
 */
export const LEDGER_UPGRADE_STEPS: readonly LedgerUpgradeStep[] = [ UPGRADE_TO_SCHEMA_VERSION_2 ];

// What the dialog says about one retired category: its name as the file holds it, where it goes, and how much goes with it
export interface LedgerRetirementDescription {
	retiredName: string;
	replacementName: string;
	transactions: number;
	rules: number;
}

export type LedgerUpgradeResult = {
	outcome: 'upgraded';
	document: LedgerDocument;
	fromSchemaVersion: number;
	toSchemaVersion: number;
	counts: LedgerUpgradeCounts;
} | {
	outcome: 'refused';
	refusal: LedgerRefusal;
};

const EMPTY_COUNTS: LedgerUpgradeCounts = {
	transactionsRecategorised: 0,
	rulesRepointed: 0,
	rulesDeleted: 0,
	categoriesRetired: 0
};

export interface UpgradeLedgerDocumentOptions {
	rawDocument: unknown;
	fromSchemaVersion: number;

	// Where the names of the categories a step adds come from, as the seed takes them
	translator: SpiccioliTranslator;
	steps?: readonly LedgerUpgradeStep[];
	toSchemaVersion?: number;
}

const isRecord = (value: unknown): value is Record<string, unknown> => {
	return typeof value === 'object' && value !== null && !Array.isArray(value);
};

// How many records of one entity, as the file holds it, point at a category
const countPointingAt = (records: unknown, categoryId: LedgerId): number => {
	if(!Array.isArray(records)) {
		return 0;
	}

	return records.filter((record: unknown) => {
		return isRecord(record) && record.categoryId === categoryId;
	}).length;
};

// The step that takes a file on from a version, or nothing when there is no route from it
const findStep = (steps: readonly LedgerUpgradeStep[], fromSchemaVersion: number): LedgerUpgradeStep | undefined => {
	return steps.find((candidate) => {
		return candidate.fromSchemaVersion === fromSchemaVersion;
	});
};

/**
 * Says, before anything is written, which categories the upgrade retires and what moves with each one — the sentence the
 * dialog carries. Each step is described against the file as the steps before it left it, and a retired category the file does
 * not hold is not mentioned, nothing in the file pointing at it.
 * @param options The parsed file, the version it is at, and the steps to describe.
 * @param options.rawDocument The parsed file, in the shape the older version wrote it.
 * @param options.fromSchemaVersion The version that wrote it.
 * @param options.translator Where the names of the replacement categories come from.
 * @param options.steps The steps to describe, in order.
 * @param options.toSchemaVersion The version to land on.
 * @returns One description per retired category the file holds, in the order the steps retire them.
 */
export const describeLedgerUpgrade = ({
	rawDocument,
	fromSchemaVersion,
	translator,
	steps = LEDGER_UPGRADE_STEPS,
	toSchemaVersion = LEDGER_SCHEMA_VERSION
}: UpgradeLedgerDocumentOptions): LedgerRetirementDescription[] => {
	const descriptions: LedgerRetirementDescription[] = [];
	let current = rawDocument;
	let version = fromSchemaVersion;

	while(version < toSchemaVersion) {
		const step = findStep(steps, version);

		if(!step || !isRecord(current)) {
			break;
		}

		const categories = Array.isArray(current.categories) ? current.categories : [];

		for(const retirement of step.retirements) {
			const retired = categories.find((category: unknown) => {
				return isRecord(category) && category.id === retirement.categoryId;
			}) as Record<string, unknown> | undefined;

			if(!retired) {
				continue;
			}

			descriptions.push({
				retiredName: typeof retired.name === 'string' ? retired.name : retirement.categoryId,
				replacementName: translator.t(retirement.replacementNameKey),
				transactions: countPointingAt(current.transactions, retirement.categoryId),
				rules: countPointingAt(current.rules, retirement.categoryId)
			});
		}

		current = step.upgrade(current, translator).rawDocument;
		version = step.toSchemaVersion;
	}

	return descriptions;
};

/**
 * Runs every step between the version that wrote the file and the one this build reads, and validates what comes out.
 * @param options The parsed file, the version it is at, and the steps to run.
 * @param options.rawDocument The parsed file, in the shape the older version wrote it.
 * @param options.fromSchemaVersion The version that wrote it.
 * @param options.translator Where the names of the categories a step adds come from.
 * @param options.steps The steps to run, in order.
 * @param options.toSchemaVersion The version to land on.
 * @returns The upgraded document with what the upgrade had to move, or what made the result unreadable.
 */
export const upgradeLedgerDocument = ({
	rawDocument,
	fromSchemaVersion,
	translator,
	steps = LEDGER_UPGRADE_STEPS,
	toSchemaVersion = LEDGER_SCHEMA_VERSION
}: UpgradeLedgerDocumentOptions): LedgerUpgradeResult => {
	let upgraded = rawDocument;
	let version = fromSchemaVersion;
	const counts: LedgerUpgradeCounts = { ...EMPTY_COUNTS };

	while(version < toSchemaVersion) {
		const versionToLeave = version;
		const step = findStep(steps, versionToLeave);

		// No step from the version the file is at is the same situation as a version this build has never heard of: there is no
		// route from that shape to this one, so the file is not opened
		if(!step) {
			return {
				outcome: 'refused',
				refusal: {
					reason: 'unsupported-schema-version',
					foundSchemaVersion: versionToLeave,
					supportedSchemaVersion: toSchemaVersion
				}
			};
		}

		const result = step.upgrade(upgraded, translator);

		upgraded = result.rawDocument;
		version = step.toSchemaVersion;
		counts.transactionsRecategorised += result.counts.transactionsRecategorised ?? 0;
		counts.rulesRepointed += result.counts.rulesRepointed ?? 0;
		counts.rulesDeleted += result.counts.rulesDeleted ?? 0;
		counts.categoriesRetired += result.counts.categoriesRetired ?? 0;
	}

	try {
		const validated = validateLedgerDocument(upgraded);

		// The rule list re-applied to every automatic row, which is the pass the Rules tab runs; a file already at this version has
		// been through no step and is handed back as it came
		const transactions = fromSchemaVersion < toSchemaVersion ?
			recategoriseTransactions(validated.transactions, validated.rules) :
			validated.transactions;

		counts.transactionsRecategorised += transactions.filter((transaction, index) => {
			return transaction !== validated.transactions[index];
		}).length;

		return {
			outcome: 'upgraded',
			document: { ...validated, transactions },
			fromSchemaVersion,
			toSchemaVersion,
			counts
		};
	}
	catch(error) {
		if(isLedgerRefusalError(error)) {
			return {
				outcome: 'refused',
				refusal: error.refusal
			};
		}

		throw error;
	}
};
