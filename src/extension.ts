import * as vscode from 'vscode';
import { run, debug, tc, proof } from './wiz-commands';
import { startServer, stopServer } from './serverController';
import path from 'path';
import fs from 'fs';


export type ServerLocation = 'remote' | 'local';
export type ServerType = 'binary' | 'jar';

const serverLocation: ServerLocation = 'remote';
const serverType: ServerType = 'binary';



export function activate(context: vscode.ExtensionContext) {

	if (serverLocation === 'local') {
		startServer(context.extensionPath, serverType);
	}

	let panel: vscode.WebviewPanel | undefined = undefined;

	let steps = 50; // Default steps
	let inputs = ''; // Default inputs
	let debugStep = 1; // Default debug step


	async function openCommand() {

		if (panel && panel.visible) {
			panel.reveal(vscode.ViewColumn.Beside);
			return;
		}

		panel = vscode.window.createWebviewPanel(
			'whileStarInterpreter',
			'While Star Interpreter',
			vscode.ViewColumn.Beside,
			{ enableScripts: true }
		);

		updateWebviewContent('', 'empty');


		panel.webview.onDidReceiveMessage(
			message => {
				switch (message.command) {
					case 'run':
						runCommand();
						return;
					case 'debug':
						debugCommand();
						return;
					case 'tc':
						tcCommand();
						return;
					case 'proof':
						proofCommand();
						return;
					case 'updateSteps':
						steps = parseInt(message.value);
						return;
					case 'updateInputs':
						inputs = message.value;
						return;
					case 'debugPrev':
						if (debugStep > 1) {
							debugStep--;
							debugCommand();
						}
						return;
					case 'debugNext':
						debugStep++;
						debugCommand();
						return;

				}
			},
			undefined,
			context.subscriptions
		);

		panel.onDidDispose(() => {
			panel = undefined;
		}
		);
	}


	async function runCommand() {
		const response = await run(getActiveEditorContent(), steps, inputs);
		updateWebviewContent(response, 'run');
	}

	async function debugCommand() {
		const response = await debug(getActiveEditorContent(), steps, inputs, debugStep);
		updateWebviewContent(response, 'debug');
	}

	async function tcCommand() {
		const response = await tc(getActiveEditorContent(), steps, inputs);
		updateWebviewContent(response, 'tc');
	}

	async function proofCommand() {
		const response = await proof(getActiveEditorContent(), steps, inputs);
		updateWebviewContent(response, 'proof');
	}



	// Helper functions

	function getActiveEditorContent(): string {
		if (!vscode.window.visibleTextEditors[0]) {
			return '';
		}
		return vscode.window.visibleTextEditors[0].document.getText();
	}


	function updateWebviewContent(output: string = '', page: WebviewPage) {
		if (!panel) { return; }
		panel.webview.html = getWebviewContent(output, page);
	}


	type WebviewPage = 'run' | 'debug' | 'tc' | 'proof' | 'empty';

	function getWebviewContent(output: string, page: WebviewPage): string {
		const htmlPath = path.join(context.extensionPath, 'src', 'resources', 'webview.html');
		const outputHtmlPath = path.join(context.extensionPath, 'src', 'resources', `${page}.html`);

		let htmlContent = fs.readFileSync(htmlPath, 'utf8');


		const pageContent = fs.readFileSync(outputHtmlPath, 'utf8').replace('{{OUTPUT_PLACEHOLDER}}', output);

		const replaceObject = {
			'{{STEPS_PLACEHOLDER}}': steps.toString(),
			'{{INPUTS_PLACEHOLDER}}': inputs,
			'{{PAGE_PLACEHOLDER}}': pageContent,
		};

		for (const [placeholder, value] of Object.entries(replaceObject)) {
			htmlContent = htmlContent.replace(placeholder, value);
		}
		return htmlContent;
	}



	// Register commands

	const openCommandHandler = vscode.commands.registerCommand('whileStar.openInterpreter', () => {
		openCommand().catch(error => {
			console.error('Error opening interpreter:', error);
		});
	});

	const runCommandHandler = vscode.commands.registerCommand('whileStar.run', () => {
		if (!panel) {
			console.log('Panel not found, opening interpreter...');
			openCommand();
		}
		runCommand();
	});

	const debugCommandHandler = vscode.commands.registerCommand('whileStar.debug', () => {
		if (!panel) {
			console.log('Panel not found, opening interpreter...');
			openCommand();
		}
		debugCommand();
	});

	const tcCommandHandler = vscode.commands.registerCommand('whileStar.tc', () => {
		if (!panel) {
			console.log('Panel not found, opening interpreter...');
			openCommand();
		}
		tcCommand();
	});
	const proofCommandHandler = vscode.commands.registerCommand('whileStar.proof', () => {
		if (!panel) {
			console.log('Panel not found, opening interpreter...');
			openCommand();
		}
		proofCommand();
	});


	context.subscriptions.push(openCommandHandler, runCommandHandler, debugCommandHandler, tcCommandHandler, proofCommandHandler);
}