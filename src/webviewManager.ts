import * as vscode from 'vscode';
import path from 'path';
import fs from 'fs';
import { run, debug, tc, proof } from './wiz-commands';

export type WebviewMode = 'run' | 'debug' | 'tc' | 'proof' | 'empty';

export class WebviewManager implements vscode.Disposable {
    private panel: vscode.WebviewPanel | undefined;
    private context: vscode.ExtensionContext;
    private steps = 50;
    private inputs = '';
    private debugStep = 1;

    constructor(context: vscode.ExtensionContext) {
        this.context = context;
    }

    public async openWebview(): Promise<void> {
        if (this.panel && this.panel.visible) {
            this.panel.reveal(vscode.ViewColumn.Beside);
            return;
        }

        this.panel = vscode.window.createWebviewPanel(
            'whileStarInterpreter',
            'While Star Interpreter',
            vscode.ViewColumn.Beside,
            {
                enableScripts: true,
                retainContextWhenHidden: true
            }
        );

        this.panel.webview.html = this.getWebviewContent();
        this.setupMessageHandling();
        this.setupPanelEvents();

        // Initialize with empty state
        this.updateContent('empty', '');
        this.updateSettings();
    }

    private setupMessageHandling(): void {
        if (!this.panel) return;

        this.panel.webview.onDidReceiveMessage(
            async message => {
                switch (message.command) {
                    case 'run':
                        await this.handleRunCommand();
                        break;
                    case 'debug':
                        await this.handleDebugCommand(true); // Animate for initial debug command
                        break;
                    case 'tc':
                        await this.handleTcCommand();
                        break;
                    case 'proof':
                        await this.handleProofCommand();
                        break;
                    case 'updateSteps':
                        this.steps = parseInt(message.value) || 50;
                        break;
                    case 'updateInputs':
                        this.inputs = message.value || '';
                        break;
                    case 'debugPrev':
                        if (this.debugStep > 1) {
                            this.debugStep--;
                            await this.handleDebugCommand(false); // No animation for step navigation
                        }
                        break;
                    case 'debugNext':
                        this.debugStep++;
                        await this.handleDebugCommand(false); // No animation for step navigation
                        break;
                }
            },
            undefined,
            this.context.subscriptions
        );
    }

    private setupPanelEvents(): void {
        if (!this.panel) return;

        this.panel.onDidDispose(() => {
            this.panel = undefined;
        }, undefined, this.context.subscriptions);
    }

    private async handleRunCommand(): Promise<void> {
        try {
            const content = this.getActiveEditorContent();
            const response = await run(content, this.steps, this.inputs);
            this.updateContent('run', response);
        } catch (error) {
            this.updateContent('run', `Error: ${error}`);
        }
    }

    private async handleDebugCommand(animate: boolean = true): Promise<void> {
        try {
            const content = this.getActiveEditorContent();
            const response = await debug(content, this.steps, this.inputs, this.debugStep);
            this.updateContent('debug', response, animate);
        } catch (error) {
            this.updateContent('debug', `Error: ${error}`, animate);
        }
    }

    private async handleTcCommand(): Promise<void> {
        try {
            const content = this.getActiveEditorContent();
            const response = await tc(content, this.steps, this.inputs);
            this.updateContent('tc', response);
        } catch (error) {
            this.updateContent('tc', `Error: ${error}`);
        }
    }

    private async handleProofCommand(): Promise<void> {
        try {
            const content = this.getActiveEditorContent();
            const response = await proof(content, this.steps, this.inputs);
            this.updateContent('proof', response);
        } catch (error) {
            this.updateContent('proof', `Error: ${error}`);
        }
    }

    private updateContent(mode: WebviewMode, output: string, animate: boolean = true): void {
        if (!this.panel) return;

        this.panel.webview.postMessage({
            command: 'updateContent',
            mode,
            output,
            animate
        });
    }

    private updateSettings(): void {
        if (!this.panel) return;

        this.panel.webview.postMessage({
            command: 'updateSettings',
            steps: this.steps,
            inputs: this.inputs
        });
    }

    private getActiveEditorContent(): string {
        if (!vscode.window.visibleTextEditors[0]) {
            return '';
        }
        return vscode.window.visibleTextEditors[0].document.getText();
    }

    private getWebviewContent(): string {
        const htmlPath = path.join(this.context.extensionPath, 'src', 'resources', 'webview.html');
        return fs.readFileSync(htmlPath, 'utf8');
    }

    // Public methods for command handlers
    public async executeRun(): Promise<void> {
        if (!this.panel) {
            await this.openWebview();
        }
        await this.handleRunCommand();
    }

    public async executeDebug(): Promise<void> {
        if (!this.panel) {
            await this.openWebview();
        }
        this.debugStep = 1; // Reset debug step for new debug session
        await this.handleDebugCommand(true); // Animate for new debug session
    }

    public async executeTc(): Promise<void> {
        if (!this.panel) {
            await this.openWebview();
        }
        await this.handleTcCommand();
    }

    public async executeProof(): Promise<void> {
        if (!this.panel) {
            await this.openWebview();
        }
        await this.handleProofCommand();
    }

    public dispose(): void {
        if (this.panel) {
            this.panel.dispose();
        }
    }
}
