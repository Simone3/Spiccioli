import { parseWebAddress, splitAtWebAddresses } from 'src/logic/format/WebAddresses';

/**
 * What counts as a web address, and where one written in a sentence starts and ends.
 */

const addressesIn = (text: string): string[] => {
	return splitAtWebAddresses(text).filter((segment) => {
		return segment.address !== undefined;
	}).map((segment) => {
		return segment.text;
	});
};

describe('parseWebAddress', () => {
	test('takes the two web schemes', () => {
		expect(parseWebAddress('https://bank.example/export?from=1')).toBe('https://bank.example/export?from=1');
		expect(parseWebAddress('http://bank.example')).toBe('http://bank.example/');
	});

	test.each([ 'file:///etc/passwd', 'data:text/html,hello', 'mailto:a@bank.example', 'smb://server/share', 'bank.example', 'https://', '', undefined, 7 ])('refuses %s', (value) => {
		expect(parseWebAddress(value)).toBeUndefined();
	});
});

describe('splitAtWebAddresses', () => {
	test('leaves a text with no address whole', () => {
		expect(splitAtWebAddresses('Movements > Export')).toEqual([ { text: 'Movements > Export' } ]);
		expect(splitAtWebAddresses('')).toEqual([]);
	});

	test('finds every address and keeps the text around them', () => {
		expect(splitAtWebAddresses('Log in at https://a.example, then https://b.example/x?y=1 for the CSV')).toEqual([
			{ text: 'Log in at ' },
			{ text: 'https://a.example', address: 'https://a.example/' },
			{ text: ', then ' },
			{ text: 'https://b.example/x?y=1', address: 'https://b.example/x?y=1' },
			{ text: ' for the CSV' }
		]);
	});

	test('stops before what ends the sentence, and keeps a bracket the address opened itself', () => {
		expect(addressesIn('(see https://a.example/export).')).toEqual([ 'https://a.example/export' ]);
		expect(addressesIn('https://a.example/wiki/Export_(CSV)')).toEqual([ 'https://a.example/wiki/Export_(CSV)' ]);
	});

	test('makes no link of any other scheme', () => {
		expect(addressesIn('file:///Users/someone and data:text/html,hello and https://')).toEqual([]);
	});
});
