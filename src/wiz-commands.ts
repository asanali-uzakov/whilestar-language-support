export interface DebugStepResponse {
    currentStep: number;
    totalSteps: number;
    hasNext: boolean;
    hasPrevious: boolean;
    stepData: DebugStepData;
    error?: string;
}

export interface DebugStepData {
    vars: VariableInfo[];
    memory: MemoryCell[];
    statement: string;
    remainder: string;
    sPrime: string;
    input: string;
    output: string;
    sosProof: string;
    statementLocation?: StatementLocation;
}

export interface VariableInfo {
    name: string;
    address: string;
    value?: string;
    isHighlighted: boolean;
}

export interface MemoryCell {
    address: string;
    before: string;
    after: string;
    isRead: boolean;
    isWritten: boolean;
}

export interface StatementLocation {
    startLine: number;
    startColumn: number;
    endLine: number;
    endColumn: number;
}

export async function run(code: string, steps: number = 50, inputs: string = ''): Promise<string> {
    const response = await fetch("http://localhost:8080/raw/run", {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({
            code: code,
            steps: steps,
            inputs: inputs
        })
    }).catch((error) => {
        console.error("Error during run function:", error);
        throw error;
    });

    const html = await response.text();
    return html;
};


export async function debug(code: string, steps: number = 50, inputs: string = '', step: number = 1): Promise<string> {
    const response = await fetch(`http://localhost:8080/raw/debug/${step}`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({
            code: code,
            steps: steps,
            inputs: inputs
        })
    }).catch((error) => {
        console.error("Error during debug function:", error);
        throw error;
    });

    const html = await response.text();
    return html;
};

export async function debugJson(code: string, steps: number = 50, inputs: string = '', step: number = 1): Promise<DebugStepResponse> {
    const response = await fetch(`http://localhost:8080/raw/debug-json/${step}`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({
            code: code,
            steps: steps,
            inputs: inputs
        })
    }).catch((error) => {
        console.error("Error during debugJson function:", error);
        throw error;
    });

    const json = await response.json() as DebugStepResponse;
    return json;
};


export async function tc(code: string, steps: number = 50, inputs: string = ''): Promise<string> {
    const response = await fetch("http://localhost:8080/raw/tc", {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({
            code: code,
            steps: steps,
            inputs: inputs
        })
    }).catch((error) => {
        console.error("Error during tc function:", error);
        throw error;
    });

    const html = await response.text();
    return html;
};


export async function proof(code: string, steps: number = 50, inputs: string = ''): Promise<string> {
    const response = await fetch("http://localhost:8080/raw/proof", {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({
            code: code,
            steps: steps,
            inputs: inputs
        })
    }).catch((error) => {
        console.error("Error during proof function:", error);
        throw error;
    });

    const html = await response.text();
    return html;
};
