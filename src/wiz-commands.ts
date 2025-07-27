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
