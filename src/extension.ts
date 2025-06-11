import * as vscode from 'vscode';
import { run } from './wiz-commands';

export function activate(context: vscode.ExtensionContext) {

	let filename = '';
	let text = '';

	vscode.workspace.onDidChangeTextDocument(function (event) {
		filename = event.document.fileName;
		text = event.document.getText();
	});


	let panel: vscode.WebviewPanel | undefined = undefined;


	function openCommand() {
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

	function runCommand() {
		if (!panel) {
			return;
		}
		const response = run(getActiveEditorContent(), 1, '');
		updateWebviewContent(response);
	}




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



	const openCommandHandler = vscode.commands.registerCommand('whileStar.openInterpreter', () => {
		openCommand();
	});

	const runCommandHandler = vscode.commands.registerCommand('whileStar.run', () => {
		if (!panel) {
			console.log('Panel not found, opening interpreter...');
			vscode.commands.executeCommand('whileStar.openInterpreter');
		}
		runCommand();
	});


	context.subscriptions.push(openCommandHandler, runCommandHandler);
}



function getWebviewContent(output: string): string {
	return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Cat Coding</title>
</head>
<style>
	button {
		background-color: var(--vscode-button-background);
		color: var(--vscode-button-foreground);
		border: none;
		border-radius: 8px;
		padding: 12px;
		cursor: pointer;
	}
</style>
<script>
	const vscode = acquireVsCodeApi();
	function run() {
		vscode.postMessage({
			command: 'run',
		});
	}



	// Handle the message inside the webview
	window.addEventListener('message', event => {

		const message = event.data; // The JSON data our extension sent

		switch (message.command) {
			case 'run':
				run();
				break;
		}
	});
</script>
<body>
    <h1>While* visual interpreter</h1>
	<div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px;">
		<button onclick="run()">Run</button>
		<button>Debug</button>
		<button>Types</button>
		<button>Check</button>
	</div>
	<hr>
	<h3>Output:</h3>
	<pre>${output}</pre>
</body>
</html>`;
}