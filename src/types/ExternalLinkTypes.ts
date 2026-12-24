export interface SpiccioliExternalLinksApi {

	// Opens a web address in the user's own browser. Anything that is not one is refused by the main process and opens nothing.
	open: (address: string) => Promise<void>;
}
