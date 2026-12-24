import type { PayslipTemplate } from 'src/logic/import/PayslipTemplate';
import { ITALIAN_MONTHS } from 'src/logic/import/PrintedLines';

/**
 * The payslip templates the application ships, which are the whole of what *Import payslip* offers.
 *
 * **A template is code and not configuration** ([§15](../../../docs/functional/specs/15-out-of-scope.md)), the same as the account
 * templates beside it: there is no editor, no mapping screen and no template file on disk, and the way a new one arrives is a
 * new version of the application. A payroll provider prints the same document every month for years and then changes it
 * without saying so, and a template that can be edited is a template that gets pointed at the wrong line.
 *
 * **What a template is named is not here.** Every string a user reads lives in the translation bundle, so a template carries an
 * id and the screen looks its name up by it.
 */

/**
 * What the period box says on the payslip of a *tredicesima*, which the form names after the payment and not after the month.
 *
 * **It is December and it is not a thirteenth month** ([§8.1](../../../docs/functional/specs/08-salaries.md#81-payslips)): the
 * payslip is a second December one carrying a label, so this says which month it lands in and the label below says what the
 * document called it.
 */
const THIRTEENTH_MONTH = { name: '13a MENS.', month: 12 };

// Which month each name the period box can carry is: the twelve, and the one name that is a payment rather than a month
const PERIOD_MONTHS: Readonly<Record<string, number>> = {
	...Object.fromEntries(ITALIAN_MONTHS.map((name, index) => {
		return [ name, index + 1 ];
	})),
	[THIRTEENTH_MONTH.name]: THIRTEENTH_MONTH.month
};

// The one character in those names that a pattern would otherwise read as "any character at all"
const PATTERN_DOT = /\./gu;

/**
 * The names above as one alternation, which is what the period line is looked for by.
 *
 * **Reading it off the same object the months are resolved from** is what keeps a name the pattern matches from being a name
 * nothing can say the month of.
 */
const PERIOD_NAMES = Object.keys(PERIOD_MONTHS).map((name) => {
	return name.replace(PATTERN_DOT, '\\.');
}).join('|');

/**
 * Reply's Italian payslip, which is the `Mod. Cedolino TS` form TeamSystem's payroll prints.
 *
 * **The form is a grid of boxes and not a list of figures.** A band of headings is printed across the page and the figures sit
 * in a row underneath it, each under the heading it belongs to — so the three figures the form states outright are found by
 * their headings: the monthly contract pay under `RETRIBUZIONE DI FATTO`, the gross under `TOTALE LORDO`, and what was actually
 * paid under `NETTO BUSTA`.
 *
 * **The other five are lines of the entry table**, the one headed `DESCRIZIONE VOCE`, where every movement of the month is
 * printed one to a line under a label of its own. **Which of that table's three money columns a line's figure sits in is the
 * whole of what it means**: `COMPETENZE` is paid to the employee, `TRATTENUTE` is withheld from them, and `DATI STATISTICI` is
 * what the employer paid elsewhere on their behalf. The three are printed identically and are told apart by position alone,
 * which is why the column each one is read from is declared here.
 *
 * **Expenses** are claimed a month in arrears, so the line names the month they were spent in: `NOTA SPESE SETTEMBRE` on an
 * October payslip. It is money paid over, so it is a `COMPETENZE` line.
 *
 * **Or they are paid before the claim is processed**, and then they take two payslips: the first prints `ANTICIPO SPESE
 * SETTEMBRE`, which is the money, and the next prints the `NOTA SPESE SETTEMBRE` it was for beside a `STORNO ANTICIPO SPESE SET`
 * among the `TRATTENUTE`, which takes the advance back. So the advance is a refund in the month it was paid, and the claim and
 * the reversal come to nothing in the month they are registered. **The reversal's month is not read**, the form cutting the
 * label off part way through it.
 *
 * **The car is withheld under two labels**: the standing charge for having one, and a fine that was paid for the employee and
 * is being taken back. Both are the same field and a month may print either or both, so every line that matches is summed.
 *
 * **The pension fund is credited from two sides.** The employee's share is withheld from the pay and is a `TRATTENUTE` line;
 * the employer's share never passes through the pay at all, so it is printed among the `DATI STATISTICI` — as is the severance
 * credited into the fund the same month. **Each side is printed under either of two labels**: the standing contribution, and
 * the fee for joining the fund, which is charged on top of it in the month somebody joins. Both are that side's money into
 * that fund, so a month printing both has them summed, exactly as the two car lines are.
 *
 * **The label comes out of the period box too.** A *tredicesima* is the one payslip this form does not name after a month: its
 * `MESE RETRIBUITO` box says `13a MENS.` instead, which files the payslip into December and marks it as the one of that
 * month's two that is the thirteenth month's pay ([§8.1](../../../docs/functional/specs/08-salaries.md#81-payslips)). **What
 * that label then reads is the application's word and not the form's**: `13a MENS.` is a payroll's shorthand and says nothing
 * to anybody reading the Payslips table. An ordinary month names itself and carries no label at all.
 */
const REPLY_ITALY: PayslipTemplate = {
	id: 'reply-italy',
	source: { kind: 'pdf' },

	/**
	 * The band under `MESE RETRIBUITO`, which opens the line the month and the year are the first two things on.
	 *
	 * **Case is not held to**, no two of the names differing by it and the form printing `13a` with a small letter in the middle
	 * of a box of capitals.
	 */
	period: {
		pattern: new RegExp(`^(${PERIOD_NAMES})\\s+(\\d{4})\\b`, 'iu'),
		monthGroup: 1,
		yearGroup: 2,
		monthNames: PERIOD_MONTHS
	},

	// The same box, read for which payment it says this is: an ordinary month names itself and carries no label at all
	label: {
		pattern: new RegExp(`^${THIRTEENTH_MONTH.name.replace(PATTERN_DOT, '\\.')}\\s+\\d{4}\\b`, 'iu'),
		name: 'thirteenth'
	},
	table: /^DESCRIZIONE VOCE$/u,
	figures: {
		contractGross: { in: 'box', heading: /^RETRIBUZIONE DI FATTO$/u },
		gross: { in: 'box', heading: /^TOTALE LORDO$/u },
		netPayment: { in: 'box', heading: /^NETTO BUSTA$/u },
		refunds: {
			in: 'table',
			label: new RegExp(`(?<!\\bSTORNO )\\b(?:NOTA|ANTICIPO) SPESE (?:${ITALIAN_MONTHS.join('|')})\\b`, 'u'),
			column: /^COMPETENZE$/u,
			reversal: {
				label: /\bSTORNO ANTICIPO SPESE\b/u,
				column: /^TRATTENUTE$/u
			}
		},
		carPayment: {
			in: 'table',
			label: /\b(?:TRATTENUTA USO AUTO|ADDEBITO MULTE)/u,
			column: /^TRATTENUTE$/u
		},
		employeeContribution: {
			in: 'table',
			label: /\b(?:FONDO C\/DIPE|QUOTA ISCR\.\s*FONDO DIPEND)/u,
			column: /^TRATTENUTE$/u
		},
		employerContribution: {
			in: 'table',
			label: /\b(?:FONDO C\/AZIENDA|QUOTA ISCR\.\s*FONDO AZIENDA)/u,
			column: /^DATI STATISTICI$/u
		},
		severanceContribution: {
			in: 'table',
			label: /\bCONTRIBUZIONE TFR/u,
			column: /^DATI STATISTICI$/u
		}
	},
	format: { decimalSeparator: 'comma', thousandsSeparator: 'dot' }
};

export const PAYSLIP_TEMPLATES: readonly PayslipTemplate[] = [ REPLY_ITALY ];

/**
 * Finds a template by the id a picker hands back.
 * @param id The id.
 * @returns The template, or undefined where nothing ships under that id.
 */
export const findPayslipTemplate = (id: string): PayslipTemplate | undefined => {
	return PAYSLIP_TEMPLATES.find((template) => {
		return template.id === id;
	});
};
