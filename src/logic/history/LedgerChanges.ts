import { LEDGER_ENTITY_KEYS, type LedgerDocument, type LedgerEntityKey } from 'src/types/LedgerTypes';

/**
 * What one change did to the file, read off the file as it was and the file as it became.
 *
 * **Nothing that writes says what it wrote.** Every screen hands over a document and nothing else, so what happened is found by
 * comparing the two: a new screen is on the list without knowing the list exists, and no description can disagree with what was
 * actually written.
 *
 * **The comparison is by value and not by reference.** Saving a form that was opened and left alone rebuilds its record with the
 * same figures in it, and that is not a change.
 */

// Every entity a change can reach. A category is seeded with the file and nothing at runtime writes one ([§6.3]).
export type ChangeableEntityKey = Exclude<LedgerEntityKey, 'categories'>;

const CHANGEABLE_ENTITY_KEYS = LEDGER_ENTITY_KEYS.filter((key): key is ChangeableEntityKey => {
	return key !== 'categories';
});

export type LedgerRecordAction = 'added' | 'edited' | 'deleted';

// The records of one entity that one change did one thing to. A deleted record is as it last was, and the others are as they became.
export type LedgerRecordChange = {
	[TKey in ChangeableEntityKey]: {
		entity: TKey;
		action: LedgerRecordAction;
		records: readonly LedgerDocument[TKey][number][];
	};
}[ChangeableEntityKey];

type LedgerRecord = LedgerDocument[ChangeableEntityKey][number];

// Two entities have no id of their own and are named by the pair the file keys them by ([§9])
const identityOf = (record: LedgerRecord): string => {
	if('id' in record) {
		return record.id;
	}

	return 'date' in record ? `${record.securityId} ${record.date}` : `${record.contractId} ${record.year}`;
};

// Every field of every record is a plain value, so comparing them one by one is comparing the whole record
const isSameRecord = (first: LedgerRecord, second: LedgerRecord): boolean => {
	if(first === second) {
		return true;
	}

	const secondFields = new Map<string, unknown>(Object.entries(second));

	return Object.entries(first).every(([ field, value ]) => {
		return secondFields.get(field) === value;
	});
};

const compareEntity = (entity: ChangeableEntityKey, before: readonly LedgerRecord[], after: readonly LedgerRecord[]): LedgerRecordChange[] => {
	// An entity a change did not touch is the very same array, which is every entity but one or two of them
	if(before === after) {
		return [];
	}

	const remaining = new Map(before.map((record) => {
		return [ identityOf(record), record ];
	}));
	const added: LedgerRecord[] = [];
	const edited: LedgerRecord[] = [];

	for(const record of after) {
		const identity = identityOf(record);
		const previous = remaining.get(identity);

		remaining.delete(identity);

		if(!previous) {
			added.push(record);
		}
		else if(!isSameRecord(previous, record)) {
			edited.push(record);
		}
	}

	const found: [ LedgerRecordAction, LedgerRecord[] ][] = [
		[ 'added', added ],
		[ 'edited', edited ],
		[ 'deleted', [ ...remaining.values() ] ]
	];

	return found.filter(([ , records ]) => {
		return records.length > 0;
	}).map(([ action, records ]) => {
		// The records came out of this entity's own array, which is more than the compiler can follow through a loop over the keys
		return { entity, action, records } as LedgerRecordChange;
	});
};

/**
 * Finds what changed between two states of one file.
 * @param before The file as it was.
 * @param after The file as it became.
 * @returns One entry per entity and action, in the order the file lists the entities. Empty where the two hold the same records.
 */
export const findLedgerChanges = (before: LedgerDocument, after: LedgerDocument): LedgerRecordChange[] => {
	return CHANGEABLE_ENTITY_KEYS.flatMap((entity) => {
		return compareEntity(entity, before[entity], after[entity]);
	});
};
