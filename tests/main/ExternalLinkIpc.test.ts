import type { IpcMain, IpcMainInvokeEvent } from 'electron';
import { appLogger } from 'src/framework/main/logging/AppLogger';
import { registerExternalLinkIpcHandlers } from 'src/main/ipc/ExternalLinkIpc';
import { SPICCIOLI_EXTERNAL_LINK_IPC_CHANNELS } from 'src/types/ExternalLinkIpcChannels';

/**
 * What the main process hands to the operating system when the renderer asks for an address to be opened.
 */

type RegisteredIpcHandler = (event: IpcMainInvokeEvent, ...args: unknown[]) => unknown;

const register = (openExternal: (url: string) => Promise<void>): (value: unknown) => Promise<void> => {
	const handlers = new Map<string, RegisteredIpcHandler>();

	const ipcMain = {
		handle: (channel: string, handler: RegisteredIpcHandler) => {
			handlers.set(channel, handler);
		}
	} as Pick<IpcMain, 'handle'>;

	registerExternalLinkIpcHandlers({ ipcMain, shell: { openExternal } });

	return async(value) => {
		await handlers.get(SPICCIOLI_EXTERNAL_LINK_IPC_CHANNELS.open)?.({} as IpcMainInvokeEvent, value);
	};
};

describe('ExternalLinkIpc', () => {
	afterEach(() => {
		vi.restoreAllMocks();
	});

	test('opens a web address', async() => {
		const openExternal = vi.fn(() => {
			return Promise.resolve();
		});

		await register(openExternal)('https://bank.example/export');

		expect(openExternal).toHaveBeenCalledExactlyOnceWith('https://bank.example/export');
	});

	test('opens nothing else, whatever the renderer sends', async() => {
		const warn = vi.spyOn(appLogger, 'warn').mockImplementation(() => {
			return undefined;
		});
		const openExternal = vi.fn(() => {
			return Promise.resolve();
		});
		const open = register(openExternal);

		for(const value of [ 'file:///Applications/Calculator.app', 'data:text/html,hello', 'ms-settings:privacy', { href: 'https://bank.example' }, undefined ]) {
			await open(value);
		}

		expect(openExternal).not.toHaveBeenCalled();
		expect(warn).toHaveBeenCalledTimes(5);
		expect(JSON.stringify(warn.mock.calls)).not.toContain('Calculator');
	});

	test('logs that an address could not be opened, and not the address', async() => {
		const error = vi.spyOn(appLogger, 'error').mockImplementation(() => {
			return undefined;
		});

		await register(() => {
			return Promise.reject(new Error('No application for https://bank.example/export'));
		})('https://bank.example/export');

		expect(error).toHaveBeenCalledOnce();
		expect(JSON.stringify(error.mock.calls)).not.toContain('bank.example');
	});
});
