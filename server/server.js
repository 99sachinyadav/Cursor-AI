import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import { mkdirSync, existsSync, promises as fsPromises } from 'fs';
import { runAgent } from './agent.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// Create directory for generated sites
const GENERATED_SITES_DIR = path.join(__dirname, 'public', 'generated-sites');
if (!existsSync(GENERATED_SITES_DIR)) {
    mkdirSync(GENERATED_SITES_DIR, { recursive: true });
}

// Serve generated sites statically
app.use('/sites', express.static(GENERATED_SITES_DIR));

app.post('/api/generate', async (req, res) => {
    const { prompt, projectName: userProjectName } = req.body;
    if (!prompt) {
        return res.status(400).json({ error: "Prompt is required" });
    }

    // Sanitize project name or generate one
    let projectName = userProjectName 
        ? userProjectName.toLowerCase().replace(/[^a-z0-9]/g, '-').replace(/-+/g, '-')
        : `site-${Date.now()}`;
    
    // Ensure project name is unique by appending a timestamp if directory exists
    let finalProjectName = projectName;
    if (existsSync(path.join(GENERATED_SITES_DIR, finalProjectName))) {
        finalProjectName = `${projectName}-${Date.now()}`;
    }

    const projectPath = path.join(GENERATED_SITES_DIR, finalProjectName);

    try {
        const result = await runAgent(prompt, projectPath);
        if (result.success) {
            res.json({ 
                success: true, 
                projectName: finalProjectName,
                url: `http://localhost:${PORT}/sites/${finalProjectName}/index.html` 
            });
        } else {
            res.status(500).json({ error: result.error });
        }
    } catch (error) {
        console.error("Server Error:", error);
        res.status(500).json({ error: "An unexpected error occurred" });
    }
});

app.get('/api/history', async (req, res) => {
    try {
        if (!existsSync(GENERATED_SITES_DIR)) {
            return res.json([]);
        }
        const dirs = await fsPromises.readdir(GENERATED_SITES_DIR);
        const history = dirs
            .filter(dir => !dir.startsWith('.')) 
            .map(dir => {
                // If it's the default site-XXXXXXX, format it as "Project XXX"
                // Otherwise use the sanitized name as is, but capitalize words
                let title = dir;
                if (dir.startsWith('site-')) {
                    title = `Project ${dir.split('-')[1]}`;
                } else {
                    title = dir.split('-').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');
                }

                return {
                    id: dir,
                    title: title,
                    url: `http://localhost:${PORT}/sites/${dir}/index.html`,
                    date: 'Generated'
                };
            })
            .reverse(); 
        res.json(history);
    } catch (error) {
        console.error("History Error:", error);
        res.status(500).json({ error: "Failed to fetch history" });
    }
});

app.get('/api/code/:projectId', async (req, res) => {
    const { projectId } = req.params;
    const projectPath = path.join(GENERATED_SITES_DIR, projectId);
    try {
        if (!existsSync(projectPath)) {
            return res.status(404).json({ error: "Project not found" });
        }
        const files = await fsPromises.readdir(projectPath);
        const fileContents = {};
        for (const file of files) {
            const filePath = path.join(projectPath, file);
            const stats = await fsPromises.stat(filePath);
            if (stats.isFile()) {
                const content = await fsPromises.readFile(filePath, 'utf8');
                fileContents[file] = content;
            }
        }
        res.json({ success: true, files: fileContents });
    } catch (error) {
        console.error("Code Fetch Error:", error);
        res.status(500).json({ error: "Failed to fetch code" });
    }
});

app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
});
