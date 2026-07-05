import { GoogleGenAI } from "@google/genai";
import { exec } from "child_process";
import { promisify } from "util";
import os from 'os';
import { writeFileSync, mkdirSync, existsSync } from "fs";
import path from "path";
import { fileURLToPath } from 'url';
import dotenv from "dotenv";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.join(__dirname, '.env') });

const asyncExecute = promisify(exec);

// Use API key from environment variables
const API_KEY = process.env.API_KEY || process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;

if (!API_KEY) {
    throw new Error('Missing Gemini API key. Set API_KEY in server/.env');
}

const ai = new GoogleGenAI({
    apiKey: API_KEY
});

async function writeFile({ fileName, content, baseDir }) {
    console.log(`> Writing file: ${fileName}`);
    try {
        const fullPath = path.join(baseDir, fileName);
        const dir = path.dirname(fullPath);
        if (!existsSync(dir)) {
            mkdirSync(dir, { recursive: true });
        }
        writeFileSync(fullPath, content, "utf8");
        return `Success: File ${fileName} written.`;
    } catch (error) {
        console.log(`Error writing file: ${error.message}`);
        return `Error: ${error.message}`;
    }
}

async function executeCommand({ command, baseDir }) {
    console.log(`> Executing: ${command} in ${baseDir}`);
    try {
        const { stdout, stderr } = await asyncExecute(command, { cwd: baseDir });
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
            fileName: { type: "STRING", description: "Path to the file (e.g., index.html)" },
            content: { type: "STRING", description: "The full source code of the file." }
        },
        required: ["fileName", "content"]
    }
};

const executeCommandDeclaration = {
    name: "executeCommand",
    description: "Runs terminal commands like 'mkdir'. Do NOT use this to write code.",
    parameters: {
        type: "OBJECT",
        properties: {
            command: { type: "STRING", description: "Terminal command to run." }
        },
        required: ["command"]
    }
};

export async function runAgent(userProblem, projectPath) {
    const History = [];
    History.push({ role: 'user', parts: [{ text: userProblem }] });

    if (!existsSync(projectPath)) {
        mkdirSync(projectPath, { recursive: true });
    }

    let iterations = 0;
    const maxIterations = 15;

    while (iterations < maxIterations) {
        iterations++;
        try {
            // Reverting to the pattern used in the original index.js
            const response = await ai.models.generateContent({
                model: "gemini-2.5-flash", // Reverted to 1.5-flash for tool-calling stability
                contents: History,
                config: {
                    systemInstruction: `You are an expert Web Developer. Your goal is to build a high-quality frontend based on the user request.
                    - CRITICAL: All code must be written using writeFile.
                    - Create index.html, style.css, and script.js at the minimum.
                    - RESPONSIVENESS: Ensure the site is fully responsive and mobile-friendly.
                    - Include <meta name="viewport" content="width=device-width, initial-scale=1.0"> in index.html.
                    - Use modern CSS (Flexbox, Grid, Media Queries) for layout.
                    - Ensure the UI is professional and modern.
                    - When finished, say 'TASK_COMPLETE'.`,
                    tools: [{ functionDeclarations: [executeCommandDeclaration, writeFileDeclaration] }]
                }
            });

            if (response.functionCalls && response.functionCalls.length > 0) {
                for (const call of response.functionCalls) {
                    const { name, args } = call;
                    
                    let callResult;
                    if (name === "writeFile") {
                        callResult = await writeFile({ ...args, baseDir: projectPath });
                    } else if (name === "executeCommand") {
                        callResult = await executeCommand({ ...args, baseDir: projectPath });
                    }

                    History.push({ role: "model", parts: [{ functionCall: call }] });
                    History.push({
                        role: "user",
                        parts: [{ functionResponse: { name, response: { result: callResult } } }]
                    });
                }
            } else {
                const text = response.text;
                console.log(`\nAI: ${text}`);
                if (text && text.includes("TASK_COMPLETE")) {
                    return { success: true, message: "Task completed successfully" };
                }
                break;
            }
        } catch (error) {
            console.error("AI Error:", error.message);
            return { success: false, error: error.message };
        }
    }
    return { success: true, message: "Max iterations reached or process ended." };
}
