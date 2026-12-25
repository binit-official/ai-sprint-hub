export interface VscodeExtensionItem {
  id: string;
  name: string;
  extId: string;
  category: "Core Python" | "Jupyter & Data" | "API & Databases" | "Git & Quality";
  why: string;
  usedOn: string;
}

export const VSCODE_EXTENSIONS: VscodeExtensionItem[] = [
  { id: "ext-py", name: "Python", extId: "ms-python.python", category: "Core Python", why: "Run button (▶), virtual env selector & inline Python support inside VS Code.", usedOn: "Every day (P1–Day 30)" },
  { id: "ext-pylance", name: "Pylance", extId: "ms-python.vscode-pylance", category: "Core Python", why: "Smart autocomplete, hover docs & instant type-hint warnings without Googling.", usedOn: "Every day (P1–Day 30)" },
  { id: "ext-debug", name: "Python Debugger", extId: "ms-python.debugpy", category: "Core Python", why: "Click left margin for red breakpoint + press F5 to watch variables live.", usedOn: "P1–Day 30 debugging" },
  { id: "ext-err", name: "Error Lens", extId: "usernamehw.errorlens", category: "Core Python", why: "Shows errors inline right on the exact line so beginners spot typos immediately.", usedOn: "Every day" },
  { id: "ext-ruff", name: "Ruff", extId: "charliermarsh.ruff", category: "Git & Quality", why: "Auto-formats & fixes messy Python code every time you press Ctrl+S.", usedOn: "Day 1–30" },
  { id: "ext-jupyter", name: "Jupyter", extId: "ms-toolsai.jupyter", category: "Jupyter & Data", why: "Create & run .ipynb notebooks cell-by-cell with Shift+Enter directly inside VS Code.", usedOn: "P1, Math, ML, PyTorch, Transformers, Evals, Fine-Tuning" },
  { id: "ext-wrangler", name: "Data Wrangler", extId: "ms-toolsai.datawrangler", category: "Jupyter & Data", why: "Visual Excel-style Pandas DataFrame viewer, missing-value chart & cleaner.", usedOn: "Days 4–6, 15–17 (EDA & Eval tables)" },
  { id: "ext-csv", name: "Rainbow CSV", extId: "mechatroner.rainbow-csv", category: "Jupyter & Data", why: "Colors each CSV column differently so datasets are easy to read.", usedOn: "P3, Days 4–6, 15" },
  { id: "ext-pdf", name: "vscode-pdf", extId: "tomoki1207.pdf", category: "Jupyter & Data", why: "Preview messy RAG PDFs right beside your chunking notebook.", usedOn: "Days 15–16" },
  { id: "ext-thunder", name: "Thunder Client", extId: "rangav.vscode-thunder-client", category: "API & Databases", why: "Visual Postman inside VS Code to test FastAPI, Ollama & REST APIs (no curl needed!).", usedOn: "Days 2, 11–16, 25" },
  { id: "ext-pg", name: "PostgreSQL", extId: "ckolkman.vscode-postgres", category: "API & Databases", why: "Browse Postgres + pgvector tables visually inside VS Code.", usedOn: "Days 14–25" },
  { id: "ext-sqlite", name: "SQLite", extId: "alexcvzz.vscode-sqlite", category: "API & Databases", why: "Inspect SQLite databases & run queries visually without terminal commands.", usedOn: "Days 2, 19" },
  { id: "ext-docker", name: "Docker", extId: "ms-azuretools.vscode-docker", category: "API & Databases", why: "Start/stop Postgres+pgvector containers & inspect logs with clicks.", usedOn: "Days 14, 21, 25" },
  { id: "ext-gitlens", name: "GitLens", extId: "eamodio.gitlens", category: "Git & Quality", why: "Visual Git branches, diffs & commit history right inside VS Code Source Control.", usedOn: "Every day PRs" },
  { id: "ext-toml", name: "Even Better TOML", extId: "tamasfe.even-better-toml", category: "Git & Quality", why: "Syntax highlighting for pyproject.toml.", usedOn: "Day 1–30" },
  { id: "ext-yaml", name: "YAML", extId: "redhat.vscode-yaml", category: "Git & Quality", why: "Validates versioned prompt YAML files & GitHub Actions workflows.", usedOn: "Days 2, 12, 21" }
];

export const VSCODE_EXTENSIONS_JSON = `{
  "recommendations": [
    "ms-python.python",
    "ms-python.vscode-pylance",
    "ms-python.debugpy",
    "ms-toolsai.jupyter",
    "ms-toolsai.datawrangler",
    "charliermarsh.ruff",
    "eamodio.gitlens",
    "usernamehw.errorlens",
    "rangav.vscode-thunder-client",
    "ms-azuretools.vscode-docker",
    "ckolkman.vscode-postgres",
    "alexcvzz.vscode-sqlite",
    "mechatroner.rainbow-csv",
    "tomoki1207.pdf",
    "tamasfe.even-better-toml",
    "redhat.vscode-yaml",
    "pkief.material-icon-theme"
  ]
}`;

export const VSCODE_SETTINGS_JSON = `{
  "python.defaultInterpreterPath": "\${workspaceFolder}\\\\.venv\\\\Scripts\\\\python.exe",
  "python.terminal.activateEnvironment": true,
  "editor.formatOnSave": true,
  "[python]": {
    "editor.defaultFormatter": "charliermarsh.ruff",
    "editor.codeActionsOnSave": {
      "source.fixAll.ruff": "explicit",
      "source.organizeImports.ruff": "explicit"
    }
  },
  "jupyter.askForKernelRestart": false,
  "notebook.lineNumbers": "on",
  "files.autoSave": "afterDelay"
}`;

export const VISUAL_WORKFLOW_CARDS = [
  { title: "Run Any Notebook Cell", shortcut: "Shift + Enter", desc: "Open any .ipynb file → top-right Select Kernel → 'AI Sprint (Python 3.13)' → press Shift+Enter to run cell & see output right underneath." },
  { title: "Run a .py File", shortcut: "Click ▶ Top-Right", desc: "No terminal typing! Just click the Play button at top-right of the editor, or right-click → Run Python File." },
  { title: "Visual Step-by-Step Debugger", shortcut: "F5", desc: "Click beside any line number to drop a red dot, then press F5. Watch variable values update live on the left!" },
  { title: "Test APIs (Zero curl!)", shortcut: "Thunder Client", desc: "Click the lightning icon on the left sidebar to test FastAPI, Ollama, or OpenAI endpoints visually." },
  { title: "Git Commits & PRs", shortcut: "Source Control", desc: "Click the branch icon (Ctrl+Shift+G) → Stage (+) → type commit message → Commit & Sync Changes." },
  { title: "GPU AI Training (Day 23)", shortcut: "Google Colab T4", desc: "Open your .ipynb notebook in Google Colab (Runtime → Change runtime type → T4 GPU) for free QLoRA fine-tuning!" }
];
