import * as vscode from 'vscode';
import { startServer, stopServer } from './serverController';
import { WebviewManager } from './webviewManager';

export type ServerLocation = 'remote' | 'local';
export type ServerType = 'binary' | 'jar';

const serverLocation: ServerLocation = 'remote';
const serverType: ServerType = 'binary';

export function activate(context: vscode.ExtensionContext) {

	if (serverLocation === 'local') {
		startServer(context.extensionPath, serverType);
	}

	const webviewManager = new WebviewManager(context);

	// Register commands
	const openCommandHandler = vscode.commands.registerCommand('whileStar.openInterpreter', async () => {
		try {
			await webviewManager.openWebview();
		} catch (error) {
			console.error('Error opening interpreter:', error);
		}
	});

	const runCommandHandler = vscode.commands.registerCommand('whileStar.run', async () => {
		try {
			await webviewManager.executeRun();
		} catch (error) {
			console.error('Error running command:', error);
		}
	});

	const debugCommandHandler = vscode.commands.registerCommand('whileStar.debug', async () => {
		try {
			await webviewManager.executeDebug();
		} catch (error) {
			console.error('Error debugging command:', error);
		}
	});

	const tcCommandHandler = vscode.commands.registerCommand('whileStar.tc', async () => {
		try {
			await webviewManager.executeTc();
		} catch (error) {
			console.error('Error type checking:', error);
		}
	});

	const proofCommandHandler = vscode.commands.registerCommand('whileStar.proof', async () => {
		try {
			await webviewManager.executeProof();
		} catch (error) {
			console.error('Error generating proof:', error);
		}
	});

	context.subscriptions.push(
		openCommandHandler,
		runCommandHandler,
		debugCommandHandler,
		tcCommandHandler,
		proofCommandHandler,
		webviewManager
	);
}