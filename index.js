import { GoogleGenAI } from "@google/genai";
import readlineSync from 'readline-sync';
import { exec } from "child_process";
import { promisify } from "util";
import os from 'os';
import { writeFileSync, mkdirSync, existsSync } from "fs";
import path from "path";

const platform = os.platform();
const asyncExecute = promisify(exec);


const History = [];

// Native Node.js tool to write files safely
async function writeFile({ fileName, content }) {
    console.log(`> Writing file: ${fileName}`);
    try {
        const dir = path.dirname(fileName);
        if (dir !== "." && !existsSync(dir)) {
            mkdirSync(dir, { recursive: true });
        }
        writeFileSync(fileName, content, "utf8");
        return `Success: File ${fileName} written.`;
    } catch (error) {
        console.log(`Error writing file: ${error.message}`);
        return `Error: ${error.message}`;
    }
}

async function executeCommand({ command }) {
    console.log(`> Executing: ${command}`);
    try {
        const { stdout, stderr } = await asyncExecute(command);
        return stderr ? `Error: ${stderr}` : `Success: ${stdout} || Task executed completely`;
    } catch (error) {
        return `Error: ${error.message}`;
    }
}

const writeFileDeclaration = {
    name: "writeFile",
    description: "Saves content to a file. Use this for ALL your HTML, CSS, and JavaScript code.",
    parameters: {
        type: "OBJECT",
        properties: {
            fileName: { type: "STRING", description: "Path to the file (e.g., project/index.html)" },
            content: { type: "STRING", description: "The full source code of the file." }
        },
        required: ["fileName", "content"]
    }
};

const executeCommandDeclaration = {
    name: "executeCommand",
    description: "Runs terminal commands like 'mkdir' or 'ls'. Do NOT use this to write code.",
    parameters: {
        type: "OBJECT",
        properties: {
            command: { type: "STRING", description: "Terminal command to run." }
        },
        required: ["command"]
    }
};

const availableTools = { executeCommand, writeFile };

async function runAgent(userProblem) {
    History.push({ role: 'user', parts: [{ text: userProblem }] });

    while (true) {
        try {
            const response = await ai.models.generateContent({
                model: "gemini-2.5-flash",
                contents: History,
                config: {
                    systemInstruction: `You are an expert Web Developer. Your goal is to build a high-quality frontend based on the user request.
                    - First, create the project folder using executeCommand.
                    - Then, use writeFile to create index.html, style.css, and script.js.
                    - CRITICAL: Never use 'echo' or 'cat' to write files. Always use writeFile.
                    - When finished, say 'TASK_COMPLETE and always give a professional and beautiful and standard ui of the site to user'.`,
                    tools: [{ functionDeclarations: [executeCommandDeclaration, writeFileDeclaration] }]
                }
            });

            if (response.functionCalls && response.functionCalls.length > 0) {
                for (const call of response.functionCalls) {
                    const { name, args } = call;
                    const result = await availableTools[name](args);

                    History.push({ role: "model", parts: [{ functionCall: call }] });
                    History.push({
                        role: "user",
                        parts: [{ functionResponse: { name, response: { result } } }]
                    });
                }
            } else {
                const text = response.text;
                console.log(`\nAI: ${text}`);
                if (text && text.includes("TASK_COMPLETE")) break;
                break;
            }
        } catch (error) {
            console.error("AI Error:", error.message);
            break;
        }
    }
}

async function main() {
    console.log("--- AI Website Creator ---");
    const userProblem = readlineSync.question("Ask me anything--> ");
    if (userProblem) {
        await runAgent(userProblem);
        main();
    }
}

main();
