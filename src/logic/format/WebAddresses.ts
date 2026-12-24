/**
 * The web addresses in a text the user wrote, and what counts as one.
 *
 * **An address is `http://` or `https://` and nothing else.** Whatever is recognised here is handed to the operating system to be
 * opened, and the same call opens a file, a mail or any program that registered a scheme of its own. The main process therefore
 * asks this module again before it opens anything ([§17.2]).
 */

const WEB_PROTOCOLS: readonly string[] = [ 'http:', 'https:' ];

const ADDRESS_PATTERN = /\bhttps?:\/\/[^\s<>"]+/gi;

// What ends the sentence an address was written in rather than the address
const TRAILING_PUNCTUATION = /[.,;:!?'”’»]$/;

const CLOSING_BRACKETS: Record<string, string> = { ')': '(', ']': '[' };

export interface TextSegment {
	text: string;

	// Set where the segment is an address: what is opened when it is pressed
	address?: string;
}

/**
 * Reads a value as a web address.
 * @param value What may be one.
 * @returns The address as it is to be opened, or undefined when it is not one.
 */
export const parseWebAddress = (value: unknown): string | undefined => {
	if(typeof value !== 'string' || !URL.canParse(value)) {
		return undefined;
	}

	const url = new URL(value);

	return WEB_PROTOCOLS.includes(url.protocol) ? url.href : undefined;
};

// A closing bracket belongs to the address only where the address opened it, "(see https://bank.example/a)" being the usual case
const endsOutsideAddress = (candidate: string): boolean => {
	const last = candidate.slice(-1);
	const opening = CLOSING_BRACKETS[last] as string | undefined;

	if(opening !== undefined) {
		return candidate.split(last).length > candidate.split(opening).length;
	}

	return TRAILING_PUNCTUATION.test(candidate);
};

const trimAddress = (candidate: string): string => {
	let address = candidate;

	while(endsOutsideAddress(address)) {
		address = address.slice(0, -1);
	}

	return address;
};

/**
 * Splits a text at the web addresses in it. The segments put back together are the text, character for character.
 * @param text The text.
 * @returns Its segments, in order, with none that is empty.
 */
export const splitAtWebAddresses = (text: string): TextSegment[] => {
	const segments: TextSegment[] = [];
	let position = 0;

	for(const match of text.matchAll(ADDRESS_PATTERN)) {
		const written = trimAddress(match[0]);
		const address = parseWebAddress(written);

		if(address === undefined) {
			continue;
		}

		if(match.index > position) {
			segments.push({ text: text.slice(position, match.index) });
		}

		segments.push({ text: written, address });
		position = match.index + written.length;
	}

	if(position < text.length) {
		segments.push({ text: text.slice(position) });
	}

	return segments;
};
