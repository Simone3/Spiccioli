import {
	applyPayslipTemplate,
	type PayslipLabels,
	type PayslipTemplate
} from 'src/logic/import/PayslipTemplate';
import { findPayslipTemplate, PAYSLIP_TEMPLATES } from 'src/logic/import/PayslipTemplates';
import { printedLinesOf, printedLineText, type PrintedLine, type PrintedPiece } from 'src/logic/import/PrintedLines';

/**
 * Reading a payslip document under a template: what is found, what is missing, and what is refused.
 *
 * **The document here is a form of boxes and not a list of figures**, because that is what a payslip is: a band of headings
 * with a row of figures under it, and an entry table whose three money columns are the whole of what its lines mean. So the
 * lines below carry the point each piece is printed at, and the tests that matter are the ones a template gets wrong when it
 * reads the text and ignores where it sits — a withholding read as a credit, a heading's second line read as the row of values.
 *
 * **The refusals here are about the document.** A period line that is not there says this template does not describe this
 * document; a figure that is not there says the payslip printed none, and that is an empty field on the form rather than a
 * refusal of anything.
 */

const REPLY_ITALY = PAYSLIP_TEMPLATES[0];

// Where a figure in each of the entry table's three money columns is printed, which is the whole of what it says the figure is
const TABLE_COLUMNS = { competenze: 382, trattenute: 463, statistici: 534 };

/**
 * One printed line, as the pieces along it and the point each of them starts at.
 * @param printed Each piece as the point it starts at and what it says.
 * @returns The line.
 */
const line = (...printed: readonly (readonly [ number, string ])[]): PrintedLine => {
	return printed.map(([ x, text ]): PrintedPiece => {
		return { text, x };
	});
};

/**
 * One line of the entry table.
 * @param label The code and the description, run together into one piece the way the form prints them.
 * @param column Which money column the figure is in.
 * @param amount The figure.
 * @returns The line.
 */
const entry = (label: string, column: keyof typeof TABLE_COLUMNS, amount: string): PrintedLine => {
	return line([ 43, label ], [ TABLE_COLUMNS[column], amount ]);
};

const ENTRIES = [
	entry('715 NOTA SPESE GIUGNO', 'competenze', '85,20'),
	entry('820 TRATTENUTA USO AUTO', 'trattenute', '95,00'),
	entry('821 ADDEBITO MULTE', 'trattenute', '25,00'),
	entry('930 FONDO C/DIPE', 'trattenute', '60,00'),
	entry('931 FONDO C/AZIENDA', 'statistici', '110,50'),
	entry('935 CONTRIBUZIONE TFR', 'statistici', '190,75')
];

/**
 * A payslip as the reader hands it over, with the entry table's lines put in.
 *
 * The three boxes are each a band of headings and a row of figures, and two of the three bands break their headings over a
 * second line that carries no figure at all — which is what the form does and what a template has to step over.
 * @param entries The lines of the entry table.
 * @returns The document.
 */
const documentOf = (entries: readonly PrintedLine[] = ENTRIES): PrintedLine[] => {
	return [
		line([ 27, 'MESE RETRIBUITO' ], [ 113, 'COD.' ], [ 336, 'COGNOME E NOME' ]),
		line([ 25, 'OTTOBRE' ], [ 85, '2026' ], [ 121, '000' ], [ 313, '000 ESEMPIO ESEMPI' ]),
		line([ 27, 'RETRIBUZIONE DI FATTO' ], [ 140, 'QUAL.' ], [ 180, 'QUALIFICA' ], [ 420, 'COD.' ]),
		line([ 420, 'LIV' ]),
		line([ 49, '2.500,00 40 IMP. TECNICO' ], [ 289, '50' ], [ 463, '173,00 26' ]),
		line([ 20, 'CODICE' ], [ 70, 'DESCRIZIONE VOCE' ], [ 344, 'COMPETENZE' ], [ 423, 'TRATTENUTE' ], [ 502, 'DATI STATISTICI' ]),
		...entries,
		line([ 27, 'TOTALE LORDO' ], [ 120, 'IMPON. CONTR. SOC.' ], [ 470, 'TOTALE CONTRIBUTI SOCIALI' ]),
		line([ 55, '3.120,45' ], [ 133, '3.120,00' ], [ 500, '295,91' ]),
		line([ 27, 'IRPEF ERARIO' ], [ 400, 'ARROTONDAMENTO' ], [ 500, 'NETTO BUSTA' ]),
		line([ 442, 'ATTUALE' ]),
		line([ 430, '0,45' ], [ 523, '2.010,33' ])
	];
};

/**
 * What the application calls each payslip a document says carries a name.
 *
 * **Nothing here is what the bundle says**, deliberately: a label that came out of this object is a label the reader did not
 * invent, and one that came out of the document would be the form's own shorthand showing up in the Payslips table.
 */
const LABELS: PayslipLabels = { thirteenth: 'the thirteenth month' };

const read = (lines: readonly PrintedLine[] = documentOf(), template: PayslipTemplate = REPLY_ITALY): ReturnType<typeof applyPayslipTemplate> => {
	return applyPayslipTemplate(lines, template, LABELS);
};

describe('printedLineText', () => {
	it('joins the pieces of a line with one space and collapses what is between them', () => {
		expect(printedLineText(line([ 27, '  NETTO BUSTA ' ], [ 100, '' ], [ 200, '  2.010,33  ' ]))).toBe('NETTO BUSTA 2.010,33');
	});
});

describe('printedLinesOf', () => {
	it('puts the text and the points it was printed at back together', () => {
		expect(printedLinesOf([ [ 'NETTO BUSTA', '2.010,33' ] ], [ [ 488, 523 ] ])).toEqual([
			[ { text: 'NETTO BUSTA', x: 488 }, { text: '2.010,33', x: 523 } ]
		]);
	});

	// A row of a grid was never printed anywhere, so nothing is invented for it: a template looking for a column finds nothing
	it('puts a row that was never printed at the start of the page', () => {
		expect(printedLinesOf([ [ 'Città', '12' ] ], undefined)).toEqual([ [ { text: 'Città', x: 0 }, { text: '12', x: 0 } ] ]);
	});
});

describe('applyPayslipTemplate', () => {
	it('reads the period and every figure the document prints', () => {
		const applied = read();

		expect(applied.outcome).toBe('read');

		if(applied.outcome !== 'read') {
			return;
		}

		expect(applied.values.year).toBe(2026);
		expect(applied.values.month).toBe(10);
		expect(applied.values.label).toBeNull();
		expect(applied.missing).toEqual([]);
		expect(applied.values.figures).toEqual({
			contractGross: 250000,
			gross: 312045,
			netPayment: 201033,
			refunds: 8520,

			// The standing charge and the fine, which are two lines of the table and one field on the form
			carPayment: 12000,
			employeeContribution: 6000,
			employerContribution: 11050,
			severanceContribution: 19075
		});
	});

	// The heading and the figure are on two different lines, and what is between them is the rest of the heading
	it('steps over the second line of a heading rather than reading it as the row of figures', () => {
		const applied = read();

		expect(applied.outcome === 'read' && applied.values.figures.contractGross).toBe(250000);
		expect(applied.outcome === 'read' && applied.values.figures.netPayment).toBe(201033);
	});

	// The whole of what tells a withholding from a credit on this form is which column it is printed in
	it('reads a figure from the column the template names and not from the line it is on', () => {
		const applied = read(documentOf([ entry('930 FONDO C/DIPE', 'competenze', '60,00') ]));

		expect(applied.outcome === 'read' && applied.values.figures.employeeContribution).toBeUndefined();
		expect(applied.outcome === 'read' && applied.missing).toContain('employeeContribution');
	});

	// Each side of the fund is printed under either of two labels, and a month somebody joined in prints both of them
	it('sums a fund contribution printed under both of the labels it can carry', () => {
		const applied = read(documentOf([
			entry('930 FONDO C/DIPE', 'trattenute', '60,00'),
			entry('931 QUOTA ISCR.FONDO DIPEND.', 'trattenute', '15,00'),
			entry('940 FONDO C/AZIENDA', 'statistici', '110,50'),
			entry('941 QUOTA ISCR. FONDO AZIENDA', 'statistici', '20,00')
		]));

		expect(applied.outcome === 'read' && applied.values.figures.employeeContribution).toBe(7500);
		expect(applied.outcome === 'read' && applied.values.figures.employerContribution).toBe(13050);
	});

	// Expenses paid before the claim was processed: the money is on this payslip and the claim is on the next one
	it('reads an advance on the expenses as a refund, beside a claim of another month', () => {
		const advance = entry('716 ANTICIPO SPESE SETTEMBRE', 'competenze', '120,50');
		const alone = read(documentOf([ advance ]));
		const beside = read(documentOf([ entry('715 NOTA SPESE AGOSTO', 'competenze', '30,00'), advance ]));

		expect(alone.outcome === 'read' && alone.values.figures.refunds).toBe(12050);
		expect(beside.outcome === 'read' && beside.values.figures.refunds).toBe(15050);
	});

	// Nothing was paid over this month, and the document says so: that is a zero it printed and not a figure it left out
	it('takes the reversal of an advance off the claim it was for', () => {
		const applied = read(documentOf([
			entry('717 STORNO ANTICIPO SPESE SET', 'trattenute', '120,50'),
			entry('715 NOTA SPESE SETTEMBRE', 'competenze', '120,50')
		]));

		expect(applied.outcome === 'read' && applied.values.figures.refunds).toBe(0);
		expect(applied.outcome === 'read' && applied.missing).not.toContain('refunds');
	});

	it('counts what a claim comes to over the advance that is reversed beside it', () => {
		const applied = read(documentOf([
			entry('715 NOTA SPESE SETTEMBRE', 'competenze', '150,00'),
			entry('717 STORNO ANTICIPO SPESE SET', 'trattenute', '120,50')
		]));

		expect(applied.outcome === 'read' && applied.values.figures.refunds).toBe(2950);
	});

	// Refunds are a magnitude, so a payslip taking back more than it pays over has no figure to put in the field
	it('reports the refunds as missing when more is reversed than is printed, or the reversal cannot be read', () => {
		const claim = entry('715 NOTA SPESE SETTEMBRE', 'competenze', '100,00');
		const exceeding = read(documentOf([ claim, entry('717 STORNO ANTICIPO SPESE SET', 'trattenute', '120,50') ]));
		const unreadable = read(documentOf([ claim, entry('717 STORNO ANTICIPO SPESE SET', 'trattenute', 'vedi nota') ]));

		expect(exceeding.outcome === 'read' && exceeding.missing).toContain('refunds');
		expect(unreadable.outcome === 'read' && unreadable.missing).toContain('refunds');
	});

	// A payslip with no car in a month with no car is the ordinary case: the field is left empty and is named, never zeroed
	it('reports a figure the document does not print rather than writing a zero', () => {
		const applied = read(documentOf([ entry('930 FONDO C/DIPE', 'trattenute', '60,00') ]));

		expect(applied.outcome).toBe('read');

		if(applied.outcome !== 'read') {
			return;
		}

		expect(applied.missing).toEqual([ 'refunds', 'carPayment', 'employerContribution', 'severanceContribution' ]);
		expect(applied.values.figures.carPayment).toBeUndefined();
	});

	// A total short of one of its parts is a wrong figure, and an empty field is not
	it('reports a summed figure as missing when one of its lines carries nothing readable', () => {
		const applied = read(documentOf([
			entry('820 TRATTENUTA USO AUTO', 'trattenute', '95,00'),
			entry('821 ADDEBITO MULTE', 'trattenute', 'a carico')
		]));

		expect(applied.outcome === 'read' && applied.missing).toContain('carPayment');
	});

	it('reads a figure under the separators the template declares and not under another reading of them', () => {
		const applied = read(documentOf([ entry('930 FONDO C/DIPE', 'trattenute', '1,234.56') ]));

		expect(applied.outcome === 'read' && applied.missing).toContain('employeeContribution');
	});

	/**
	 * A *tredicesima* is the one payslip this form does not name after a month: its period box says what the payment is instead
	 * of when it was paid. It is a second December payslip with a label and never a thirteenth month, so both come out of that
	 * one box — the month it lands in and the words the document called it by.
	 */
	it('files a period the form names after the payment into the month it falls in, and labels it', () => {
		const document = documentOf();

		document[1] = line([ 25, '13a MENS.' ], [ 85, '2026' ], [ 121, '000' ]);

		const applied = read(document);

		expect(applied.outcome).toBe('read');

		if(applied.outcome !== 'read') {
			return;
		}

		expect(applied.values.month).toBe(12);

		// What the form printed there is a payroll's shorthand; what the payslip is called is the application's word for it
		expect(applied.values.label).toBe('the thirteenth month');

		// It is the period box that changed and nothing else, so every figure is still read exactly where it was
		expect(applied.values.figures.netPayment).toBe(201033);
		expect(applied.missing).toEqual([]);
	});

	it('refuses a document with no period line, which is a document this template does not describe', () => {
		const applied = read(documentOf().slice(2));

		expect(applied.outcome === 'refused' && applied.refusal.reason).toBe('period-missing');
	});

	// A line that matched the shape of a period and names no month this document could print is no better than no line at all
	it('refuses a month that is not one of the twelve the template lists', () => {
		const template = { ...REPLY_ITALY, period: { ...REPLY_ITALY.period, pattern: /^([A-Z]+)\s+(\d{4})\b/u } };
		const applied = read([ line([ 25, 'VENDEMMIAIO' ], [ 85, '2026' ]), ...documentOf().slice(2) ], template);

		expect(applied.outcome === 'refused' && applied.refusal.reason).toBe('period-missing');
	});

	it('refuses a document that prints no text at all, which is what a scan of one is', () => {
		const applied = read([ [], line([ 27, '   ' ]) ]);

		expect(applied.outcome === 'refused' && applied.refusal.reason).toBe('no-text');
	});
});

describe('findPayslipTemplate', () => {
	it('finds a template by the id a picker hands back, and nothing by an id that ships with none', () => {
		expect(findPayslipTemplate('reply-italy')).toBe(REPLY_ITALY);
		expect(findPayslipTemplate('nobody')).toBeUndefined();
	});
});
