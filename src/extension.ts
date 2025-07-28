import * as vscode from 'vscode';
import * as path from 'path';
import { LanguageClient, LanguageClientOptions, ServerOptions, TransportKind } from 'vscode-languageclient/node';
import { startServer, stopServer } from './serverController';
import { WebviewManager } from './webviewManager';

export type ServerLocation = 'remote' | 'local';
export type ServerType = 'binary' | 'jar';

const serverLocation: ServerLocation = 'remote';
const serverType: ServerType = 'binary';

let languageClient: LanguageClient;

export function activate(context: vscode.ExtensionContext) {

	// Start Wiz server if local
	if (serverLocation === 'local') {
		startServer(context.extensionPath, serverType);
	}

	// Start Language Server for WhileStar files
	languageClient = startLanguageClient(context);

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
		webviewManager,
		languageClient
	);
}

export function deactivate(): Thenable<void> | undefined {
	if (languageClient) {
		return languageClient.stop();
	}
	return undefined;
}

function startLanguageClient(context: vscode.ExtensionContext): LanguageClient {
	const serverModule = context.asAbsolutePath(path.join('out', 'language-server', 'main.js'));
	
	// The debug options for the server
	const debugOptions = { 
		execArgv: ['--nolazy', `--inspect${process.env.DEBUG_BREAK ? '-brk' : ''}=${process.env.DEBUG_SOCKET || '6009'}`] 
	};

	// If the extension is launched in debug mode then the debug server options are used
	// Otherwise the run options are used
	const serverOptions: ServerOptions = {
		run: { module: serverModule, transport: TransportKind.ipc },
		debug: { module: serverModule, transport: TransportKind.ipc, options: debugOptions }
	};

	// Options to control the language client
	const clientOptions: LanguageClientOptions = {
		// Register the server for WhileStar documents
		documentSelector: [{ scheme: 'file', language: 'while-star' }],
		synchronize: {
			// Notify the server about file changes to '.wstar' files contained in the workspace
			fileEvents: vscode.workspace.createFileSystemWatcher('**/*.wstar')
		}
	};

	// Create the language client and start the client.
	const client = new LanguageClient(
		'whileStarLanguageServer',
		'WhileStar Language Server',
		serverOptions,
		clientOptions
	);

	// Start the client. This will also launch the server
	client.start();
	return client;
}