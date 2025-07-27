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

		updateWebviewContent();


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
		updateWebviewContent(response);
	}

	async function debugCommand() {
		const response = await debug(getActiveEditorContent(), steps, inputs);
		updateWebviewContent(response);
	}

	async function tcCommand() {
		const response = await tc(getActiveEditorContent(), steps, inputs);
		updateWebviewContent(response);
	}

	async function proofCommand() {
		const response = await proof(getActiveEditorContent(), steps, inputs);
		updateWebviewContent(response);
	}



	// Helper functions

	function updateWebviewContent(output: string = '') {
		if (!panel) { return; }
		panel.webview.html = getWebviewContent(output);
	}

	function getActiveEditorContent(): string {
		if (!vscode.window.visibleTextEditors[0]) {
			return '';
		}
		return vscode.window.visibleTextEditors[0].document.getText();
	}

	function getWebviewContent(output: string): string {
		const htmlPath = path.join(context.extensionPath, 'src', 'resources', 'webview.html');

		let htmlContent = fs.readFileSync(htmlPath, 'utf8');


		const replaceObject = {
			'{{STEPS_PLACEHOLDER}}': steps.toString(),
			'{{INPUTS_PLACEHOLDER}}': inputs,
			'{{OUTPUT_PLACEHOLDER}}': output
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