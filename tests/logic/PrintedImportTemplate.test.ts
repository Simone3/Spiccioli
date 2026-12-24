import { findImportTemplate, isPrintedImportTemplate } from 'src/logic/import/ImportTemplates';
import { applyPrintedImportTemplate, type PrintedImportTemplate } from 'src/logic/import/PrintedImportTemplate';
import type { PrintedLine } from 'src/logic/import/PrintedLines';

/**
 * What a template does to a printed list of movements: which day each is given, where one ends, and what is not one at all.
 *
 * Every line here is invented. `tests/main/SampleImports.test.ts` takes the shipped template the whole way, from the bytes of a
 * document to rows the box accepts.
 */

const TODAY = '2026-03-15';

const buddy = (): PrintedImportTemplate => {
	const template = findImportTemplate('unicredit-buddy');

	if(!template || !isPrintedImportTemplate(template)) {
		throw new Error('The printed account template is not in the registry');
	}

	return template;
};

// A line against the margin, with a figure at the other edge where it carries one
const line = (text: string, ...figure: string[]): PrintedLine => {
	return [ { text, x: 15 }, ...figure.map((piece, index) => {
		return { text: piece, x: 505 + index * 20 };
	}) ];
};

const rowsOf = (lines: readonly PrintedLine[]): string[][] => {
	const applied = applyPrintedImportTemplate(lines, buddy(), TODAY);

	expect(applied.outcome).toBe('rows');

	return (applied.outcome === 'rows' ? applied.text.split('\n') : []).map((row) => {
		return row.split('\t');
	});
};

const datesOf = (...headings: string[]): string[] => {
	return rowsOf(headings.flatMap((heading) => {
		return [ line(heading), line('MOVIMENTO', '-1,00', '€') ];
	})).map((row) => {
		return row[0];
	});
};

describe('the day a movement is given', () => {
	test('is the heading it is printed under, for every movement under it', () => {
		expect(rowsOf([
			line('2 marzo'),
			line('SPESA', '-10,00', '€'),
			line('RIMBORSO', '4,00', '€'),
			line('1 marzo'),
			line('CANONE', '-2,00', '€')
		])).toEqual([
			[ '02/03/2026', 'SPESA', '-10,00 €' ],
			[ '02/03/2026', 'RIMBORSO', '4,00 €' ],
			[ '01/03/2026', 'CANONE', '-2,00 €' ]
		]);
	});

	test('takes the latest year that keeps the list newest first, across more than one New Year', () => {
		expect(datesOf('15 marzo', '2 gennaio', '30 dicembre', '3 febbraio', '28 dicembre')).toEqual([
			'15/03/2026', '02/01/2026', '30/12/2025', '03/02/2025', '28/12/2024'
		]);
	});

	test('is last year at the top of the list where this year has not reached it', () => {
		expect(datesOf('16 marzo')).toEqual([ '16/03/2025' ]);
	});

	test('takes a year the heading prints as it stands, and reads the ones below back from it', () => {
		expect(datesOf('2 marzo', '31 Dicembre 2023', '5 dicembre')).toEqual([ '02/03/2026', '31/12/2023', '05/12/2023' ]);
	});

	test('finds the last 29 February, and leaves a day that never existed as it is printed', () => {
		expect(datesOf('29 febbraio', '31 febbraio', '31 aprile 2025')).toEqual([ '29/02/2024', '31 febbraio', '31 aprile 2025' ]);
	});
});

describe('where a movement ends', () => {
	test('joins a description over several lines, and leaves an amount named inside one where it is', () => {
		expect(rowsOf([ line('1 marzo'), line('BONIFICO DI 5,00 €'), line('DA:  Mario'), line('COMM: 1,50 €', '-6,50 €') ])).toEqual([
			[ '01/03/2026', 'BONIFICO DI 5,00 € DA: Mario COMM: 1,50 €', '-6,50 €' ]
		]);
	});

	test('keeps a sign printed as a piece of its own', () => {
		expect(rowsOf([ line('1 marzo'), line('SPESA', '-', '3,00', '€') ])).toEqual([ [ '01/03/2026', 'SPESA', '- 3,00 €' ] ]);
	});

	test('hands over a movement whose figure never came without one, rather than losing it', () => {
		expect(rowsOf([ line('2 marzo'), line('SPESA'), line('1 marzo'), line('CANONE', '-2,00', '€') ])).toEqual([
			[ '02/03/2026', 'SPESA', '' ],
			[ '1 marzo', 'CANONE', '-2,00 €' ]
		]);
	});

	test('makes no day of one named inside a movement, and dates the headings below as if it were not there', () => {
		expect(rowsOf([
			line('2 marzo'),
			line('ADDEBITO CANONE DEL'),
			line('28 febbraio'),
			line('RATA 3', '-10,00', '€'),
			line('SPESA', '-5,00', '€'),
			line('1 marzo'),
			line('BAR', '-2,00', '€')
		])).toEqual([
			[ '02/03/2026', 'ADDEBITO CANONE DEL', '' ],
			[ '28 febbraio', 'RATA 3', '-10,00 €' ],
			[ '28 febbraio', 'SPESA', '-5,00 €' ],
			[ '01/03/2026', 'BAR', '-2,00 €' ]
		]);
	});

	test('does not take the year of a day named inside a movement either', () => {
		expect(rowsOf([
			line('2 marzo'),
			line('SALDO FATTURA DEL'),
			line('28 febbraio 2024'),
			line('RATA 3', '-10,00', '€'),
			line('1 marzo'),
			line('BAR', '-2,00', '€')
		])).toEqual([
			[ '02/03/2026', 'SALDO FATTURA DEL', '' ],
			[ '28 febbraio 2024', 'RATA 3', '-10,00 €' ],
			[ '01/03/2026', 'BAR', '-2,00 €' ]
		]);
	});
});

describe('what is not a movement', () => {
	test('leaves out what is above the first day, a page number and the total', () => {
		expect(rowsOf([
			line('Conto Corrente:', '0000'),
			line('1 marzo'),
			line('CANONE DI'),
			[ { text: '1', x: 560 } ],
			line('MARZO', '-2,00', '€'),
			[ { text: 'TOTALE:', x: 497 } ],
			[ { text: '-2,00', x: 505 }, { text: '€', x: 546 } ],
			[ { text: '2', x: 560 } ]
		])).toEqual([ [ '01/03/2026', 'CANONE DI MARZO', '-2,00 €' ] ]);
	});

	test('refuses a document with no day in it, and one with days and nothing under them', () => {
		expect(applyPrintedImportTemplate([ line('Gentile cliente', '2,00', '€') ], buddy(), TODAY)).toEqual({
			outcome: 'refused',
			refusal: { reason: 'header-missing', labels: [] }
		});
		expect(applyPrintedImportTemplate([ line('1 marzo') ], buddy(), TODAY)).toEqual({ outcome: 'refused', refusal: { reason: 'no-rows' } });
	});
});
