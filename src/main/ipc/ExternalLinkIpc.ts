import type { IpcMain, Shell } from 'electron';
import { appLogger } from 'src/framework/main/logging/AppLogger';
import { parseWebAddress } from 'src/logic/format/WebAddresses';
import { SPICCIOLI_EXTERNAL_LINK_IPC_CHANNELS } from 'src/types/ExternalLinkIpcChannels';

/**
 * Hands a web address to the user's own browser.
 *
 * **It is the only caller of `shell.openExternal`, and it opens web addresses alone.** The same call starts whatever program is
 * registered for a scheme and opens a file by its path, so what the renderer sends is checked here again rather than trusted for
 * having been checked there. The window itself still goes nowhere: the navigation guard is untouched by this.
 *
 * **The address never reaches the log**, being something the user wrote in a note.
 */

export interface RegisterExternalLinkIpcHandlersOptions {
	ipcMain: Pick<IpcMain, 'handle'>;
	shell: Pick<Shell, 'openExternal'>;
}

export const registerExternalLinkIpcHandlers = ({ ipcMain, shell }: RegisterExternalLinkIpcHandlersOptions): void => {
	ipcMain.handle(SPICCIOLI_EXTERNAL_LINK_IPC_CHANNELS.open, async(_event, value: unknown) => {
		const address = parseWebAddress(value);

		if(address === undefined) {
			appLogger.warn('Refused to open something that is not a web address', { type: 'external-link.refused' });

			return;
		}

		try {
			await shell.openExternal(address);
		}
		catch {
			// What the system says about it can quote the address, so that it failed is all that is written
			appLogger.error('A web address could not be handed to the browser', { type: 'external-link.failed' });
		}
	});
};
