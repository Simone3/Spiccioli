import type { LoggableLedgerRefusal } from 'src/logic/ledger/LedgerRefusal';
import type { LedgerEntityKey } from 'src/types/LedgerTypes';
import type { Preferences, RecentLedgerFile } from 'src/types/PreferencesTypes';

/**
 * What crosses the bridge for storage.
 *
 * The split is the one the implementation plan fixes: **the main process owns the file and nothing else**, so everything here
 * carries text and paths, and never a parsed document. The renderer holds the model, reads it and writes it — which is what
 * keeps the reader and the writer pure and keeps the shape of a ledger out of the process that moves its bytes.
 *
 * The one thing that travels the other way is what only the renderer knows: the schema version it read, the record counts and
 * how long parsing took, sent back so that the main process can write them into the operational log.
 */

export type ChooseLedgerFileResult = {
	cancelled: true;
} | {
	cancelled: false;
	filePath: string;
};

export type ReadLedgerFileResult = {
	outcome: 'read';
	filePath: string;
	contents: string;
	sizeBytes: number;
} | {
	outcome: 'unreadable';
	filePath: string;

	// What the operating system said. Reported to the user and written to the log; it is about the file, never about its contents.
	message: string;
};

// Sent once the renderer has parsed and validated what it was handed, and what makes that file the open one
export interface AcceptLedgerFileRequest {
	filePath: string;
	schemaVersion: number;
	recordCounts: Record<LedgerEntityKey, number>;
	parseDurationMs: number;
}

export interface RejectLedgerFileRequest {
	filePath: string;

	// Without the value it was raised on: what crosses to the main process is what the log may carry, so nothing else can end
	// up written to disk beside it
	refusal: LoggableLedgerRefusal;
}

export interface CreateLedgerFileRequest {
	filePath: string;
	contents: string;
	schemaVersion: number;
}

export type LedgerWriteResult = {
	ok: true;

	// Local time, as an ISO instant. The sidebar's "Saved 14:32" is this.
	savedAt: string;
} | {
	ok: false;
	filePath: string;

	// What the system said, after the last attempt
	message: string;
};

export interface LedgerBackupResult {
	written: boolean;
	backupFileName?: string;

	// How many copies the folder holds now, which is what the sentence about rotation interpolates
	retainedCount?: number;
	message?: string;
}

export interface UpgradeLedgerRequest {
	contents: string;
	fromSchemaVersion: number;
	toSchemaVersion: number;

	// The counts the dialog showed, written to the log with the upgrade
	transactionsRecategorised: number;
	rulesRepointed: number;
	rulesDeleted: number;
	categoriesRetired: number;
}

// However the open file stops being the open file, that is a close, and all four doors take the closing copy
export const LEDGER_CLOSE_DOORS = [ 'quit', 'window-closed', 'new-file', 'open-file' ] as const;

export type LedgerCloseDoor = typeof LEDGER_CLOSE_DOORS[number];

export interface CloseLedgerSessionRequest {
	door: LedgerCloseDoor;
}

export interface LedgerWriteAttemptFailedEvent {
	attempt: number;
	maximumAttempts: number;
	filePath: string;
	message: string;
}

export interface LedgerExternalModificationEvent {
	filePath: string;
	backup: LedgerBackupResult;
}

// What the File menu asks the renderer to do. The renderer drives it, because it is the side that has to finish saving first.
export type LedgerMenuCommand = {
	command: 'new-file';
} | {
	command: 'open-file';
} | {
	command: 'open-recent-file';
	filePath: string;
};

/**
 * What the preload publishes on "window.spiccioliLedger".
 * Every subscription returns the function that cancels it, so a component can clean up after itself.
 */
export interface SpiccioliLedgerApi {
	chooseFileToOpen: () => Promise<ChooseLedgerFileResult>;
	chooseFileToCreate: () => Promise<ChooseLedgerFileResult>;
	readFile: (filePath: string) => Promise<ReadLedgerFileResult>;
	acceptFile: (request: AcceptLedgerFileRequest) => Promise<void>;
	rejectFile: (request: RejectLedgerFileRequest) => Promise<void>;
	createFile: (request: CreateLedgerFileRequest) => Promise<LedgerWriteResult>;
	save: (contents: string) => Promise<LedgerWriteResult>;
	writePreUpgradeBackup: () => Promise<LedgerBackupResult>;
	completeUpgrade: (request: UpgradeLedgerRequest) => Promise<LedgerWriteResult>;
	closeSession: (request: CloseLedgerSessionRequest) => Promise<LedgerBackupResult>;

	// The one answer to "prepare for close" that is not a close: the renderer is holding something unwritten and the user chose
	// to stay with it. The quit that was asked for is abandoned, and asking again starts it over.
	cancelClose: () => Promise<void>;

	// The third answer, which is not yet either of the other two: the close cannot go on until the user has answered for changes
	// that never reached the file, so the wait stops running out while they do. The close is still the one that was asked for and
	// still finishes on its own once the session closes — this only says that a renderer waiting on a person is not a renderer
	// that has stopped answering.
	pauseClose: () => Promise<void>;

	// Where the open ledger's copies live. Derived from the ledger and never chosen, so the main process is what answers it.
	getBackupDirectory: () => Promise<string | undefined>;

	/**
	 * The ledger a launch handed over, taken from the main process rather than pushed by it.
	 *
	 * A launch that started Spiccioli left one here before this window existed, and one that arrived while it was running says
	 * so on "onFileWaitingToOpen" — so both are taken through this one call, and it clears what it returns. Nothing that races
	 * with it can therefore open the same file twice.
	 */
	takeFileWaitingToOpen: () => Promise<string | undefined>;

	// The list with the last answer about each file, which is immediate
	getRecentFiles: () => Promise<RecentLedgerFile[]>;

	// The same list once every file has been looked for again, which takes as long as the slowest drive is allowed to
	refreshRecentFiles: () => Promise<RecentLedgerFile[]>;
	dismissRecentFile: (filePath: string) => Promise<RecentLedgerFile[]>;
	getPreferences: () => Promise<Preferences>;
	setPreferences: (preferences: Preferences) => Promise<void>;
	onWriteAttemptFailed: (listener: (event: LedgerWriteAttemptFailedEvent) => void) => () => void;
	onExternalModification: (listener: (event: LedgerExternalModificationEvent) => void) => () => void;
	onMenuCommand: (listener: (command: LedgerMenuCommand) => void) => () => void;
	onPrepareForClose: (listener: (door: LedgerCloseDoor) => void) => () => void;

	// Said when a launch has left a ledger waiting and the window is already up. It carries no path: the path is taken.
	onFileWaitingToOpen: (listener: () => void) => () => void;
}

export interface RenderErrorReport {
	message: string;
	stack?: string;
	componentStack?: string;
}

export interface SpiccioliDiagnosticsApi {
	reportRenderError: (report: RenderErrorReport) => Promise<void>;
}
