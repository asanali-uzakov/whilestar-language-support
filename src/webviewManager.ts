import * as vscode from 'vscode';
import path from 'path';
import fs from 'fs';
import { run, debug, debugJson, tc, proof, DebugStepResponse } from './wiz-commands';

export type WebviewMode = 'run' | 'debug' | 'tc' | 'proof' | 'empty';

export class WebviewManager implements vscode.Disposable {
    private panel: vscode.WebviewPanel | undefined;
    private context: vscode.ExtensionContext;
    private steps = 50;
    private inputs = '';
    private debugStep = 1;
    private totalDebugSteps = 0;
    private currentDebugData: DebugStepResponse | undefined;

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
                        this.debugStep = 1;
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
                        if (this.currentDebugData && this.currentDebugData.hasPrevious) {
                            this.debugStep--;
                            await this.handleDebugCommand(false); // No animation for step navigation
                        }
                        break;
                    case 'debugNext':
                        if (this.currentDebugData && this.currentDebugData.hasNext) {
                            this.debugStep++;
                            await this.handleDebugCommand(false); // No animation for step navigation
                        }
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
        // Clear debug decorations when running
        this.clearEditorDecorations();

        try {
            const content = this.getActiveEditorContent();
            const response = await run(content, this.steps, this.inputs);
            this.updateContent('run', response);
        } catch (error) {
            this.updateContent('run', `Error: ${error}`);
        }
    }

    private async handleDebugCommand(animate: boolean = true): Promise<void> {
        console.log('Starting debug command...');
        // Clear all previous decorations first
        this.clearEditorDecorations();

        try {
            const content = this.getActiveEditorContent();
            console.log('Debug: Got editor content, calling debugJson...');
            const response = await debugJson(content, this.steps, this.inputs, this.debugStep);
            console.log('Debug response:', response);

            this.currentDebugData = response;
            this.totalDebugSteps = response.totalSteps;

            if (response.error) {
                this.updateContent('debug', `Error: ${response.error}`, animate);
                return;
            }

            // Update pagination controls
            this.updateDebugNavigation(response);

            // Highlight current statement in editor
            console.log('About to highlight current statement');
            this.highlightCurrentStatement(response.stepData);

            // Display variable values inline
            this.displayVariableValues(response.stepData);

            // Generate HTML for webview
            const html = this.generateDebugHtml(response);
            this.updateContent('debug', html, animate);

        } catch (error) {
            console.error('Debug error:', error);
            this.updateContent('debug', `Error: ${error}`, animate);
        }
    }

    private async handleTcCommand(): Promise<void> {
        this.clearEditorDecorations();
        try {
            const content = this.getActiveEditorContent();
            const response = await tc(content, this.steps, this.inputs);
            this.updateContent('tc', response);
        } catch (error) {
            this.updateContent('tc', `Error: ${error}`);
        }
    }

    private async handleProofCommand(): Promise<void> {
        this.clearEditorDecorations();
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
        const htmlPath = path.join(this.context.extensionPath, 'resources', 'webview.html');
        try {
            return fs.readFileSync(htmlPath, 'utf8');
        } catch (err) {
            console.error('Failed to load webview HTML at', htmlPath, err);
            return `Error loading webview content`;
        }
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
        // Clear all editor decorations when disposing
        this.clearEditorDecorations();

        if (this.panel) {
            this.panel.dispose();
        }
    }

    private updateDebugNavigation(response: DebugStepResponse): void {
        if (!this.panel) return;

        this.panel.webview.postMessage({
            command: 'updateNavigation',
            currentStep: response.currentStep,
            totalSteps: response.totalSteps,
            hasNext: response.hasNext,
            hasPrevious: response.hasPrevious
        });
    }

    private highlightCurrentStatement(stepData: any): void {
        // Use visibleTextEditors[0] instead of activeTextEditor to avoid webview focus issues
        const editor = vscode.window.visibleTextEditors.find(e =>
            e.document.languageId === 'while-star' || e.document.fileName.endsWith('.wstar')
        ) || vscode.window.visibleTextEditors[0];

        if (!editor) {
            console.log('No active editor found for highlighting');
            return;
        }

        // Clear existing decorations
        this.clearEditorDecorations();

        const statementText = stepData.statement?.trim();
        console.log('Statement to highlight:', statementText);
        if (!statementText || statementText === 'ERROR') {
            console.log('No valid statement to highlight');
            return;
        }

        const document = editor.document;
        const text = document.getText();

        // Improved statement matching
        const cleanStatement = this.cleanStatement(statementText);
        console.log('Clean statement:', cleanStatement);
        const matchedRanges = this.findStatementInCode(document, cleanStatement);
        console.log('Found ranges:', matchedRanges.length);

        if (matchedRanges.length > 0) {
            console.log('Creating decoration for', matchedRanges.length, 'ranges');
            // Create highlighting decoration
            const decoration = vscode.window.createTextEditorDecorationType({
                backgroundColor: 'rgba(255, 193, 7, 0.3)', // Warning color
                border: '2px solid rgba(255, 193, 7, 0.8)',
                borderRadius: '3px',
                isWholeLine: true
            });

            editor.setDecorations(decoration, matchedRanges);
            console.log('Applied decorations to editor');

            // Store decoration for cleanup
            this.storeDecoration(decoration);

            // Scroll to the highlighted statement
            if (matchedRanges.length > 0) {
                editor.revealRange(matchedRanges[0], vscode.TextEditorRevealType.InCenterIfOutsideViewport);
            }
        } else {
            console.log('No matching ranges found for statement');
        }
    }

    private cleanStatement(statement: string): string {
        // Remove extra whitespace and normalize
        return statement
            .split('\n')[0] // Take only the first line for simple statements
            .trim()
            .replace(/\s+/g, ' ') // Normalize whitespace
            .replace(/[()]/g, '') // Remove parentheses for better matching
            .replace(/;$/, ''); // Remove trailing semicolon for comparison
    }

    private normalizeForMatching(statement: string): string {
        // More aggressive normalization for matching
        return statement
            .trim()
            .replace(/\s+/g, ' ')
            .replace(/[()]/g, '')
            .replace(/;$/, '')
            .toLowerCase();
    }

    private findStatementInCode(document: vscode.TextDocument, targetStatement: string): vscode.Range[] {
        const ranges: vscode.Range[] = [];
        const text = document.getText();
        const lines = text.split('\n');

        // Normalize target statement for flexible matching
        const normalizedTarget = this.normalizeForMatching(targetStatement);
        console.log('Normalized target statement:', normalizedTarget);

        // Strategy 1: Exact match (normalized) - highest priority
        for (let i = 0; i < lines.length; i++) {
            const normalizedLine = this.normalizeForMatching(lines[i]);
            if (normalizedLine === normalizedTarget && normalizedLine.length > 0) {
                console.log(`Found exact match at line ${i + 1}: "${lines[i].trim()}"`);
                ranges.push(document.lineAt(i).range);
            }
        }

        // If we found exact matches, return only the first one
        if (ranges.length > 0) {
            console.log('Found exact matches:', ranges.length);
            return [ranges[0]]; // Take only first exact match
        }

        // Strategy 2: Assignment statement matching with better precision
        if (targetStatement.includes('=') || targetStatement.includes(':=')) {
            const assignOp = targetStatement.includes(':=') ? ':=' : '=';
            const parts = targetStatement.split(assignOp);
            if (parts.length >= 2) {
                const leftSide = this.normalizeForMatching(parts[0]);
                const rightSide = this.normalizeForMatching(parts[1]);

                for (let i = 0; i < lines.length; i++) {
                    const normalizedLine = this.normalizeForMatching(lines[i]);
                    if (normalizedLine.includes(assignOp.replace(/[()]/g, '')) && normalizedLine.includes(leftSide)) {
                        // Check if right side has substantial similarity
                        if (rightSide.length > 2) {
                            // For longer expressions, check if they share significant parts
                            const rightWords = rightSide.split(/[\s\-\+\*\/]/);
                            const lineWords = normalizedLine.split(/[\s\-\+\*\/]/);
                            const commonWords = rightWords.filter(word =>
                                word.length > 0 && lineWords.some(lineWord => lineWord.includes(word))
                            );

                            if (commonWords.length > 0) {
                                console.log(`Found assignment match at line ${i + 1}: "${lines[i].trim()}"`);
                                ranges.push(document.lineAt(i).range);
                            }
                        } else {
                            // For short expressions, just check left side
                            console.log(`Found simple assignment match at line ${i + 1}: "${lines[i].trim()}"`);
                            ranges.push(document.lineAt(i).range);
                        }
                    }
                }
            }
        }

        // Return best assignment match
        if (ranges.length > 0) {
            console.log('Found assignment matches:', ranges.length);
            return [ranges[0]]; // Take only the first/best match
        }

        // Strategy 3: Keyword-based matching for control structures (only if no other matches)
        const keywords = ['if', 'while', 'print', 'extern', '{', '}'];
        const targetKeyword = keywords.find(kw => normalizedTarget.includes(kw));

        if (targetKeyword) {
            for (let i = 0; i < lines.length; i++) {
                const normalizedLine = this.normalizeForMatching(lines[i]);
                if (normalizedLine.includes(targetKeyword)) {
                    console.log(`Found keyword match at line ${i + 1}: "${lines[i].trim()}"`);
                    ranges.push(document.lineAt(i).range);
                    break; // Take only first match for control structures
                }
            }
        }

        return ranges;
    }

    private displayVariableValues(stepData: any): void {
        // Use visibleTextEditors[0] instead of activeTextEditor to avoid webview focus issues
        const editor = vscode.window.visibleTextEditors.find(e =>
            e.document.languageId === 'while-star' || e.document.fileName.endsWith('.wstar')
        ) || vscode.window.visibleTextEditors[0];

        if (!editor) return;

        const document = editor.document;
        const text = document.getText();

        // Display variable values as inline decorations
        stepData.vars.forEach((variable: any) => {
            if (variable.value !== null && variable.value !== undefined) {
                const ranges = this.findVariableInCode(document, variable.name);

                if (ranges.length > 0) {
                    const decoration = vscode.window.createTextEditorDecorationType({
                        after: {
                            contentText: ` = ${variable.value}`,
                            color: 'rgba(78, 98, 255, 0.88)', // Indigo color
                            fontStyle: 'italic',
                            margin: '0 0 0 10px'
                        }
                    });

                    // Apply decoration to the first occurrence
                    editor.setDecorations(decoration, [ranges[0]]);
                    this.storeDecoration(decoration);
                }
            }
        });
    }

    private findVariableInCode(document: vscode.TextDocument, variableName: string): vscode.Range[] {
        const ranges: vscode.Range[] = [];
        const text = document.getText();
        const lines = text.split('\n');

        // Look for variable assignments and references
        for (let i = 0; i < lines.length; i++) {
            const line = lines[i];
            const regex = new RegExp(`\\b${variableName}\\b`, 'g');
            let match;

            while ((match = regex.exec(line)) !== null) {
                const startPos = new vscode.Position(i, match.index);
                const endPos = new vscode.Position(i, match.index + variableName.length);
                ranges.push(new vscode.Range(startPos, endPos));
            }
        }

        return ranges;
    }

    private generateDebugHtml(response: DebugStepResponse): string {
        const stepData = response.stepData;

        return `
        <div class="debug-step" data-step="${response.currentStep}">
            <h6>Step ${response.currentStep} of ${response.totalSteps}</h6>
            
            <div class="configuration">
                <h6>Current Statement (S):</h6>
                <pre><code>${this.escapeHtml(stepData.statement)}</code></pre>
                <h6>Remainder (P):</h6>
                <pre><code>${this.escapeHtml(stepData.remainder)}</code></pre>
                <h6>After (R):</h6>
                <pre><code>${this.escapeHtml(stepData.sPrime)}</code></pre>
            </div>

            <div class="scope">
                <h6>Scope (v):</h6>
                <table><thead><tr><th>Var.</th><th>Addr.</th></tr></thead><tbody>
                ${stepData.vars.map(variable =>
            `<tr><td class="${variable.isHighlighted ? 'highlighted' : ''}">${variable.name}</td><td class="${variable.isHighlighted ? 'highlighted' : ''}">${variable.address}</td></tr>`
        ).join('')}
                </tbody></table>
                <h6>Input:</h6><pre>${this.escapeHtml(stepData.input)}</pre>
                <h6>Output:</h6><pre>${this.escapeHtml(stepData.output)}</pre>
            </div>

            <div class="memory">
                <h6>Memory (m):</h6>
                <table><thead><tr><th>Addr.</th><th>Before</th><th>After</th></tr></thead><tbody>
                ${stepData.memory.map(cell =>
            `<tr><td>${cell.address}</td><td class="${cell.isRead ? 'read-highlight' : ''}">${cell.before}</td><td class="${cell.isWritten ? 'write-highlight' : ''}">${cell.after}</td></tr>`
        ).join('')}
                </tbody></table>
            </div>

            <div class="proof">
                <h6>S.O.S. Proof:</h6>
                <div class="proof-content">${stepData.sosProof}</div>
            </div>
        </div>`;
    }

    private escapeHtml(unsafe: string | null | undefined): string {
        if (unsafe === null || unsafe === undefined) {
            return '';
        }
        return unsafe
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#039;");
    }

    private editorDecorations: vscode.TextEditorDecorationType[] = [];

    private clearEditorDecorations(): void {
        this.editorDecorations.forEach(decoration => decoration.dispose());
        this.editorDecorations = [];
    }

    private storeDecoration(decoration: vscode.TextEditorDecorationType): void {
        this.editorDecorations.push(decoration);
    }
}
