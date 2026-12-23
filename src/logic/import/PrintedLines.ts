/**
 * The lines a printed document is read out as, which is what every template that reads a PDF is applied to.
 *
 * **A printed document has no cells.** What crosses the bridge is the text of each line, piece by piece, and the point each
 * piece starts at across the page ([`PdfText.ts`](../../main/import/PdfText.ts)); the two are put back together here, for the
 * payslip templates of [`PayslipTemplate.ts`](PayslipTemplate.ts) and the printed account export of
 * [`PrintedImportTemplate.ts`](PrintedImportTemplate.ts) alike.
 */

/**
 * One piece of text along a printed line: what it says, and where it starts across the page.
 *
 * **The point is in the points a PDF measures in**, which is the unit it crossed the bridge in. Nothing compares one against a
 * constant: a column is measured off the document itself, so one printed at another size is read by the same template.
 */
export interface PrintedPiece {
	text: string;
	x: number;
}

// One printed line, as its pieces from left to right
export type PrintedLine = readonly PrintedPiece[];

const WHITESPACE_RUN = /\s+/gu;

/**
 * The twelve months in the order of the year, as an Italian document names them.
 *
 * **They are written once**, so no two templates can come to disagree about what the twelve are. A document that prints them in
 * another case is compared without regard to it.
 */
export const ITALIAN_MONTHS = [
	'GENNAIO',
	'FEBBRAIO',
	'MARZO',
	'APRILE',
	'MAGGIO',
	'GIUGNO',
	'LUGLIO',
	'AGOSTO',
	'SETTEMBRE',
	'OTTOBRE',
	'NOVEMBRE',
	'DICEMBRE'
] as const;

/**
 * Puts one printed line back together as the text a pattern matches against.
 *
 * **The pieces are joined with one space and the whitespace is collapsed**, because where a document breaks a line into pieces
 * is a fact about how it was typeset and not about what it says: a heading printed as three pieces and one printed whole have
 * to match the same pattern.
 * @param line The pieces of text along the line, left to right.
 * @returns The line as one string.
 */
export const printedLineText = (line: PrintedLine): string => {
	return line.map((piece) => {
		return piece.text;
	}).join(' ').trim().replace(WHITESPACE_RUN, ' ');
};

/**
 * Puts the two arrays a read hands back together into the lines a template is applied to.
 *
 * **A row with no positions beside it is a row of a grid and not a printed line**, and it comes through with every piece at the
 * start of the page: nothing is invented, and a template looking for a column finds nothing rather than something.
 * @param rows The text of each line, piece by piece.
 * @param positions Where each of those pieces starts across the page.
 * @returns The lines.
 */
export const printedLinesOf = (rows: readonly string[][], positions: readonly number[][] | undefined): PrintedLine[] => {
	return rows.map((row, index) => {
		return row.map((text, piece) => {
			return { text, x: positions?.[index]?.[piece] ?? 0 };
		});
	});
};
