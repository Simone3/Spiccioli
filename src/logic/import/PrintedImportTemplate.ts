import { PDF_TEXT_CONFIG } from 'src/config/AppConfig';
import { cleanImportCell, writeImportDate, type ApplyImportTemplateResult, type ImportTemplateId } from 'src/logic/import/ImportTemplate';
import { printedLineText, type PrintedLine, type PrintedPiece } from 'src/logic/import/PrintedLines';
import { readImportDate, type ImportFormat } from 'src/logic/transactions/TransactionImport';
import type { ImportSource } from 'src/types/ImportIpcTypes';
import type { IsoDate } from 'src/types/LedgerTypes';

/**
 * An account export that is a printed list of movements rather than a grid of them, and what applying a template to one does.
 *
 * **There are no columns to name.** Such a list prints each day once, as a heading, with the movements of that day under it: a
 * description that may run over several lines, and the figure at the end of the last of them. So the template states what a
 * heading and a figure look like, and every movement is given the day it is printed under.
 *
 * **What it produces is what every account template produces** — text for the paste box, three columns separated by tabs — and a
 * movement that cannot be made sense of is in that text like any other, for the preview to mark
 * ([`ImportTemplate.ts`](ImportTemplate.ts)).
 *
 * **What is not a movement is told apart by where it is printed.** Everything a movement says starts at the margin its day's
 * heading starts at, so a page number or a total set against the other edge of the page is never taken for part of a
 * description — and what stands above the first heading, the account's own details, is never read at all.
 *
 * **A day named while a movement still has no figure can be read two ways**, as the next heading or as a line of the description
 * that happens to say no more than a day, and nothing in the lines says which. It is not guessed at: the day goes into the box as
 * it is printed, so every row under it is marked, and it says nothing about the year of the headings below it.
 */
export interface PrintedImportTemplate {
	id: ImportTemplateId;

	source: Extract<ImportSource, { kind: 'pdf' }>;

	// The twelve months as a heading names them, in the order of the year and compared without regard to case
	months: readonly string[];

	// What is printed over the total, which closes the day above it: nothing under it is a movement until another day begins
	totalLabel: string;

	// What the three controls become when this template is chosen, exactly as on a template over a grid
	format: ImportFormat;
}

// "26 agosto", and "26 agosto 2025" from an export that names the year
const DAY_HEADING = /^(\d{1,2}) (\p{L}+)(?: (\d{4}))?$/u;

// What a piece belonging to a figure is made of. The minus sign proper is here so that a figure printed with one reaches the box
// whole, where it is marked, rather than being read without it.
const FIGURE_PIECE = /^[-+−\d.,\s]*€?$/u;

const FIGURE = /^[-+−]?\s?\d[\d.,]*\s?€$/u;

// How far back a day is looked for, which is the longest there can be between one 29 February and the next
const MAXIMUM_YEARS_BACK = 8;

const COLUMN_SEPARATOR = '\t';

const LINE_SEPARATOR = '\n';

interface DayHeading {

	// The heading as it is printed, which is what goes into the box where it names no real day or may not be a heading at all
	text: string;

	day: string;
	month: number;
	year: string | undefined;

	// Where the heading starts, which is the margin everything under it is read against
	margin: number;
}

const isAtMargin = (piece: PrintedPiece, margin: number): boolean => {
	return Math.abs(piece.x - margin) <= PDF_TEXT_CONFIG.marginTolerancePoints;
};

/**
 * Reads a line as the heading a day is printed as.
 * @param line The line.
 * @param months The months as the template names them.
 * @returns The day it names, or undefined where the line is anything else.
 */
const readHeading = (line: PrintedLine, months: readonly string[]): DayHeading | undefined => {
	const text = printedLineText(line);
	const match = DAY_HEADING.exec(text);

	if(!match) {
		return undefined;
	}

	const month = months.findIndex((name) => {
		return name.toLowerCase() === match[2].toLowerCase();
	}) + 1;

	return month === 0 ? undefined : { text, day: match[1], month, year: match[3], margin: line[0].x };
};

/**
 * Works out which day a heading means.
 *
 * **A year the heading prints is the year.** Where it prints none the list says it, being printed newest first: the day is the
 * latest one of that name that is not after the day above it, and for the first heading not after today. A January above a
 * December is therefore a year crossed, however many times the list crosses one
 * ([§5.7](../../../docs/functional/specs/05-transactions.md#57-bulk-import)).
 * @param heading The heading.
 * @param limit The latest the day may be.
 * @returns The day, or undefined where there is no such day.
 */
const resolveDay = (heading: DayHeading, limit: IsoDate): IsoDate | undefined => {
	const dayIn = (year: string): IsoDate | undefined => {
		return readImportDate(`${year}-${heading.month}-${heading.day}`, 'YYYY-MM-DD');
	};

	if(heading.year !== undefined) {
		return dayIn(heading.year);
	}

	const latestYear = Number(limit.slice(0, 4));

	for(let year = latestYear; year >= latestYear - MAXIMUM_YEARS_BACK; year--) {
		const day = dayIn(String(year));

		if(day !== undefined && day <= limit) {
			return day;
		}
	}

	return undefined;
};

/**
 * Takes the figure off the end of a line, where the line carries one.
 *
 * **A figure is pieces of its own and never the end of a description**: an amount named inside a description is part of the
 * piece that says it, so it is left where it is. Pieces that look like a figure and do not make one up are left in the
 * description too, which leaves the movement without an amount and the preview marking it.
 * @param line The line.
 * @param margin Where a description starts.
 * @returns The figure as it is printed, if there is one, and the pieces before it.
 */
const splitFigure = (line: PrintedLine, margin: number): { figure?: string; rest: PrintedLine } => {
	let start = line.length;

	while(start > 0 && FIGURE_PIECE.test(line[start - 1].text) && !isAtMargin(line[start - 1], margin)) {
		start -= 1;
	}

	const figure = printedLineText(line.slice(start));

	return FIGURE.test(figure) ? { figure, rest: line.slice(0, start) } : { rest: line };
};

/**
 * Applies a template to the lines a document prints.
 * @param lines The lines, top to bottom, the pages one after another.
 * @param template The template the user chose.
 * @param today The day a list naming no year is read back from.
 * @returns The box's text, or why this file is not the export the template describes.
 */
export const applyPrintedImportTemplate = (lines: readonly PrintedLine[], template: PrintedImportTemplate, today: IsoDate): ApplyImportTemplateResult => {
	const rows: string[] = [];
	let headingFound = false;
	let limit = today;

	// The day the lines are being read under, and what has been read of the movement whose figure has not been reached yet
	let current: { date: string; margin: number } | undefined;
	let description: string[] = [];

	const closeMovement = (amount: string): void => {
		if(current) {
			rows.push([ current.date, cleanImportCell(description.join(' ')), amount ].join(COLUMN_SEPARATOR));
		}

		description = [];
	};

	// A description whose figure never came is a movement all the same, and it goes into the box without one to be marked there
	const closeDay = (): void => {
		if(description.length > 0) {
			closeMovement('');
		}

		current = undefined;
	};

	for(const line of lines) {
		const heading = readHeading(line, template.months);

		if(heading) {
			// Inside a movement this may be a line of its description, so no day is made of it and the limit stays where it was
			const day = description.length > 0 ? undefined : resolveDay(heading, limit);

			closeDay();
			headingFound = true;
			limit = day ?? limit;
			current = {
				date: day === undefined ? heading.text : writeImportDate(new Date(`${day}T00:00:00Z`), template.format.dateFormat),
				margin: heading.margin
			};

			continue;
		}

		if(!current || line.length === 0) {
			continue;
		}

		const { margin } = current;

		if(!isAtMargin(line[0], margin) && printedLineText(line).startsWith(template.totalLabel)) {
			closeDay();

			continue;
		}

		const { figure, rest } = splitFigure(line, margin);

		if(rest.length > 0 && isAtMargin(rest[0], margin)) {
			description.push(printedLineText(rest));
		}

		if(figure !== undefined) {
			closeMovement(figure);
		}
	}

	closeDay();

	if(!headingFound) {
		return { outcome: 'refused', refusal: { reason: 'header-missing', labels: [] } };
	}

	if(rows.length === 0) {
		return { outcome: 'refused', refusal: { reason: 'no-rows' } };
	}

	return { outcome: 'rows', text: rows.join(LINE_SEPARATOR), rowCount: rows.length };
};
