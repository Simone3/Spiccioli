import { findLedgerChanges, type LedgerRecordChange } from 'src/logic/history/LedgerChanges';
import type { LedgerDocument } from 'src/types/LedgerTypes';

/**
 * Every state the open file has been in since it was opened, and which of them it is in now ([§12.3]).
 *
 * **It keeps whole documents and not the steps between them.** A change replaces the arrays it touches and shares every other
 * one, and every untouched record with them, so a state costs little to keep — and undoing is putting back a document that has
 * already been the open one, which leaves nothing to compute and nothing that can come out inconsistent.
 *
 * It is replaced and never mutated, lives in memory and ends with the file.
 */

export interface LedgerHistoryEntry {

	// What the entry is told apart by for as long as the file is open
	id: number;
	madeAt: Date;
	changes: readonly LedgerRecordChange[];

	// The file as it was just after the change
	document: LedgerDocument;
}

export interface LedgerHistory {

	// The furthest back there is to go: the file as it was opened, until the oldest changes have had to be dropped
	start: {
		document: LedgerDocument;
		at: Date;
		isAsOpened: boolean;
	};

	// Oldest first
	entries: readonly LedgerHistoryEntry[];

	// How many of the entries are in the file. The ones after them have been undone.
	position: number;
}

export interface RecordLedgerChangeOptions {
	history: LedgerHistory;
	document: LedgerDocument;
	madeAt: Date;

	// How many changes are kept before the oldest is dropped
	limit: number;
}

/**
 * Starts the history of a file that has just been opened.
 * @param document The file as it was opened.
 * @param at When it was.
 * @returns A history with nothing in it.
 */
export const startLedgerHistory = (document: LedgerDocument, at: Date): LedgerHistory => {
	return { start: { document, at, isAsOpened: true }, entries: [], position: 0 };
};

/**
 * The file as it was at one point of its history.
 * @param history The history.
 * @param position How many of its changes are in the file at that point.
 * @returns The document.
 */
export const ledgerAtPosition = (history: LedgerHistory, position: number): LedgerDocument => {
	return history.entries[position - 1]?.document ?? history.start.document;
};

/**
 * Adds a change to the history, which discards whatever had been undone.
 * @param options What was changed.
 * @param options.history The history.
 * @param options.document The file as it is after the change.
 * @param options.madeAt When the change was made.
 * @param options.limit How many changes are kept.
 * @returns The history, and the same one where nothing in the file is any different.
 */
export const recordLedgerChange = ({ history, document, madeAt, limit }: RecordLedgerChangeOptions): LedgerHistory => {
	const changes = findLedgerChanges(ledgerAtPosition(history, history.position), document);

	if(changes.length === 0) {
		return history;
	}

	const applied = history.entries.slice(0, history.position);
	const id = (applied[applied.length - 1]?.id ?? 0) + 1;
	const entries = [ ...applied, { id, madeAt, changes, document } ];
	const dropped = entries.slice(0, Math.max(0, entries.length - limit));
	const newStart = dropped[dropped.length - 1];
	const kept = entries.slice(dropped.length);

	return {
		start: newStart ? { document: newStart.document, at: newStart.madeAt, isAsOpened: false } : history.start,
		entries: kept,
		position: kept.length
	};
};

/**
 * Moves the file to another point of its history, undoing or redoing whatever lies between.
 * @param history The history.
 * @param position How many of its changes are to be in the file.
 * @returns The history, and the same one where that is where the file already stands or there is no such point.
 */
export const moveLedgerHistory = (history: LedgerHistory, position: number): LedgerHistory => {
	if(position === history.position || position < 0 || position > history.entries.length) {
		return history;
	}

	return { ...history, position };
};
