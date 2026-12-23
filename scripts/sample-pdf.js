// Writes the plainest PDF the format admits: one standard font, an uncompressed content stream per page, and text placed at the points it is
// given. It is what the sample payslips and the sample account export that is a printed document are both written by, and it is enough to
// exercise the application's reader, which asks the library for the text a document prints and never for anything drawn.

// The page, in the points a PDF measures everything in
const PAGE_SIZE = { width: 595, height: 842 };

// A PDF's own encoding for the bytes below: every character these samples use is one byte in it
const PDF_ENCODING = 'latin1';

// The euro sign's place in the encoding the font declares, which is the one character here that Latin-1 has no byte for
const EURO_SIGN_ESCAPE = '\\200';

// The objects every document starts with: the catalogue, the page list and the font. Each page then takes two of its own.
const SHARED_OBJECT_COUNT = 3;

/**
 * Escapes the characters a PDF string cannot carry as they are.
 * @param text The text.
 * @returns The text as a PDF string's contents.
 */
const escaped = (text) => {
	return text.replace(/[\\()]/gu, (character) => {
		return `\\${character}`;
	}).replace(/€/gu, () => {
		return EURO_SIGN_ESCAPE;
	});
};

/**
 * Writes pages of lines out as the PDF that prints them.
 * @param pages The pages, each a list of lines: a baseline, and the pieces printed along it as [x, text] pairs.
 * @param fontSize The size everything is set at.
 * @returns The file's bytes.
 */
const buildPdf = (pages, fontSize) => {
	const pageNumberOf = (index) => {
		return SHARED_OBJECT_COUNT + index * 2 + 1;
	};
	const kids = pages.map((_page, index) => {
		return `${pageNumberOf(index)} 0 R`;
	}).join(' ');
	const objects = [
		'<< /Type /Catalog /Pages 2 0 R >>',
		`<< /Type /Pages /Kids [${kids}] /Count ${pages.length} >>`,
		'<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>',
		...pages.flatMap((lines, index) => {
			const content = [
				'BT',
				`/F1 ${fontSize} Tf`,
				...lines.flatMap((line) => {
					return line.pieces.flatMap(([ x, text ]) => {
						return [ `1 0 0 1 ${x} ${line.y} Tm`, `(${escaped(text)}) Tj` ];
					});
				}),
				'ET'
			].join('\n');

			return [
				`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_SIZE.width} ${PAGE_SIZE.height}] ` +
					`/Resources << /Font << /F1 3 0 R >> >> /Contents ${pageNumberOf(index) + 1} 0 R >>`,
				`<< /Length ${Buffer.byteLength(content, PDF_ENCODING)} >>\nstream\n${content}\nendstream`
			];
		})
	];

	let file = '%PDF-1.4\n';
	const offsets = [];

	objects.forEach((body, index) => {
		offsets.push(Buffer.byteLength(file, PDF_ENCODING));
		file += `${index + 1} 0 obj\n${body}\nendobj\n`;
	});

	// The table of where each object starts, which is what a reader opens the file by, and the trailer that points at it
	const tableOffset = Buffer.byteLength(file, PDF_ENCODING);

	file += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;

	offsets.forEach((offset) => {
		file += `${String(offset).padStart(10, '0')} 00000 n \n`;
	});

	file += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${tableOffset}\n%%EOF\n`;

	return Buffer.from(file, PDF_ENCODING);
};

module.exports = { buildPdf };
