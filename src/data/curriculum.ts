import type { DayDefinition, PartnerId, ReadinessItem } from "../types";

export const PARTNERS: Record<PartnerId, { id: PartnerId; name: string; initial: string; color: string }> = {
  binit: { id: "binit", name: "Binit", initial: "B", color: "#38bdf8" },
  arman: { id: "arman", name: "Arman", initial: "A", color: "#a78bfa" }
};

export const DAILY_STEPS = [
  { id: "skim" as const, label: "Skim (45m)" },
  { id: "build" as const, label: "Build (150m)" },
  { id: "merge" as const, label: "Merge & PR (45m)" },
  { id: "teachback" as const, label: "Teach-Back (60m)" },
  { id: "log" as const, label: "Log (15m)" }
];

export const TEACH_BACK_PHASES = [
  { id: "why", label: "Why It Exists", short: "Why", minutes: 3, hint: "What production problem does this solve? Why would a company hire someone who knows it?" },
  { id: "draw", label: "Draw From Memory", short: "Draw", minutes: 7, hint: "Explain the core mechanism on paper/whiteboard with zero notes." },
  { id: "demo", label: "Live Demo & Bug", short: "Demo", minutes: 10, hint: "Demo your code running + show one bug you hit and why it broke." },
  { id: "interview", label: "Interview Angle", short: "Interview", minutes: 5, hint: "State: 'If asked X, answer Y — and here is the key trade-off.'" },
  { id: "quiz", label: "3-Q Quiz & Verify", short: "Quiz", minutes: 5, hint: "Ask 3 'why/how' questions. Listener explains back in 60s & fact-checks 1 claim." }
];

export const DAY0_CHECKLIST = [
  { id: "d0-python", label: "Open ai-33-days-workspace in VS Code & select kernel: AI Sprint (Python 3.13)" },
  { id: "d0-exts", label: "Install recommended VS Code extensions (Python, Pylance, Jupyter, Data Wrangler, Ruff, Thunder Client)" },
  { id: "d0-nb", label: "Open notebooks/P1_Python_Starter.ipynb & press Shift+Enter on cell 1" },
  { id: "d0-repo", label: "Create shared GitHub repo & connect via VS Code Source Control tab" },
  { id: "d0-api", label: "Set up LLM API key inside .env with billing cap ($10–30 total budget)" },
  { id: "d0-colab", label: "Open Google Colab account (free T4 GPU) for Day 23 notebook training" }
];

export const DAYS: DayDefinition[] = [
  // ================= PREP: P1–P3 (Fri Dec 25 – Sun Dec 27, 2026) =================
  {
    id: "P1", code: "P1", phase: "Prep · Python From Zero", title: "Basics, Conditionals & Loops",
    bothCore: true, swapTest: false, milestone: "Python Ramp", picksFirst: "Both",
    defaultContract: "Each script runs via `python <file>.py` with input validation (no crash on bad menu choice).",
    binit: [
      { tag: "core", text: "Variables, types (int/float/str/bool), input/output, if/elif/else, for/while loops" },
      { tag: "core", text: "Build: CLI calculator with looping menu & divide-by-zero handling" }
    ],
    arman: [
      { tag: "core", text: "Strings, slicing, f-strings, conditionals, while/for loops" },
      { tag: "core", text: "Build: number guessing game + 5-question terminal quiz scorer" }
    ],
    merged: "Combined CLI starter toolkit in `prep-01/` — swap files and explain every single line aloud.",
    interviewAngle: "Be able to trace loops, mutability, and truthy/falsy conditions without guessing.",
    doneCriteria: ["Both scripts run without crashing on invalid input", "Zero copy-paste — every line typed & explained", "PR opened & reviewed by partner"],
    docsRef: "Official Python Tutorial §3–4 (control flow & strings)",
    jobAction: "Finish Day 0 setup so Python, Git, and VS Code work on both laptops.",
    starterQuiz: [
      { question: "Why does `input()` return a string and what breaks if you forget `int()` or `float()`?", answerNote: "String concatenation or TypeError during arithmetic/comparisons." },
      { question: "When would you choose a `while` loop over a `for` loop?", answerNote: "`while` when stopping depends on a dynamic condition (menu loop); `for` when iterating over a known sequence/range." },
      { question: "What is the difference between `=` and `==` in Python?", answerNote: "`=` assigns a variable; `==` compares equality." }
    ]
  },
  {
    id: "P2", code: "P2", phase: "Prep · Python From Zero", title: "Collections & Functions",
    bothCore: true, swapTest: false, milestone: "Python Ramp", picksFirst: "Both",
    defaultContract: "Every feature is a reusable function taking data in and returning updated data.",
    binit: [
      { tag: "core", text: "Lists, tuples, sets, dicts, comprehensions, function args & return values" },
      { tag: "core", text: "Build: CLI expense tracker (add, list, delete, category totals)" }
    ],
    arman: [
      { tag: "core", text: "Nested dicts/lists, string parsing, reusable functions, local vs global scope" },
      { tag: "core", text: "Build: CLI contact book (add, search, update, delete)" }
    ],
    merged: "Combined personal dashboard CLI + 10 beginner Python drills solved together.",
    interviewAngle: "Know O(1) dict/set lookup vs O(n) list scan — comes up constantly in interviews.",
    doneCriteria: ["No global mutable state bugs across functions", "10 basic list/dict drills solved without peeking", "Partner runs your CLI locally"],
    docsRef: "Official Python Tutorial §4.7–5 (functions & data structures)",
    jobAction: "Create a clean GitHub profile README if you don't have one yet.",
    starterQuiz: [
      { question: "Why is checking `x in my_set` much faster than `x in my_list` for 1M items?", answerNote: "Sets use hashing for O(1) average lookup; lists scan sequentially O(n)." },
      { question: "Why should functions `return` values instead of only calling `print()`?", answerNote: "Returned values can be reused, chained, and tested with pytest." },
      { question: "When should you use a tuple instead of a list?", answerNote: "When data shouldn't mutate (fixed records, dict keys because tuples are hashable)." }
    ]
  },
  {
    id: "P3", code: "P3", phase: "Prep · Python From Zero", title: "Files, Errors & Intro OOP",
    bothCore: true, swapTest: false, milestone: "Python Ramp Done", picksFirst: "Both",
    defaultContract: "Persist records to `data.json` with `try/except FileNotFoundError` and type hints on class methods.",
    binit: [
      { tag: "core", text: "File I/O (`with open`), CSV/JSON read-write, try/except, basic type hints" },
      { tag: "core", text: "Build: student marks analyzer reading CSV & writing JSON summary" }
    ],
    arman: [
      { tag: "core", text: "Classes (`__init__`, `self`, methods), modules/imports, simple `assert` checks" },
      { tag: "core", text: "Build: `TaskManager` class with add/complete/list/save methods" }
    ],
    merged: "JSON-persisted task/marks CLI using a class + clean `README.md`.",
    interviewAngle: "Explain why JSON + explicit exception handling prevent silent corruption in pipelines.",
    doneCriteria: ["Data survives exiting and restarting the CLI", "Missing JSON file handled gracefully without traceback", "Basic type hints added to all methods"],
    docsRef: "Python docs: `json`, `csv`, `pathlib`, Classes §9",
    jobAction: "Write down 5 target AI Engineer / GenAI Intern job descriptions to reverse-engineer skills.",
    starterQuiz: [
      { question: "Why use `with open(...)` instead of calling `open()` and `close()` manually?", answerNote: "Context manager guarantees the file closes even if an exception occurs." },
      { question: "Why is a bare `except:` considered bad practice?", answerNote: "It swallows KeyboardInterrupt, typos, and unexpected bugs silently." },
      { question: "What does `self` refer to inside a Python class method?", answerNote: "The specific instance on which the method was called." }
    ]
  },

  // ================= WEEK 1: FOUNDATIONS (Dec 28 – Jan 3) =================
  {
    id: "D01", code: "Day 1", phase: "Week 1 · Foundations", title: "Python Tooling & pytest",
    bothCore: false, swapTest: false, milestone: "", picksFirst: "Binit",
    defaultContract: "Module exposes `process_records(rows: list[dict]) -> dict` with 100% passing pytest suite.",
    binit: [
      { tag: "core", text: "Refactor P3 code, comprehensions, lambdas, `argparse` CLI flags" },
      { tag: "know", text: "Decorators & generators (read + 1 tiny timing decorator)" }
    ],
    arman: [
      { tag: "core", text: "`uv` project setup, `pyproject.toml`, pytest fixtures, edge-case tests" },
      { tag: "core", text: "Clean repo layout & `ruff` formatting/linting" }
    ],
    merged: "Tested CLI data processor (`pytest` green) + 10 Python interview drills.",
    interviewAngle: "Why `uv` + `pytest` fixtures beat ad-hoc print debugging on production teams.",
    doneCriteria: ["`uv run pytest` passes 6+ tests including empty input", "`ruff check` returns zero errors", "One generator/decorator explained aloud"],
    docsRef: "uv docs, pytest Getting Started, ruff docs",
    jobAction: "Add Python drill habit: 15 min on Mon/Wed/Fri mornings.",
    starterQuiz: [
      { question: "Why do teams prefer `yield` (generators) over returning a huge list?", answerNote: "Lazy evaluation keeps memory O(1) for streaming files/LLM tokens." },
      { question: "What problem does `pyproject.toml` + lockfile (`uv.lock`) solve?", answerNote: "Reproducible dependency versions across every dev machine & CI." },
      { question: "Why use pytest fixtures instead of copying setup code into every test?", answerNote: "DRY, isolated fresh state per test, and automatic teardown." }
    ]
  },
  {
    id: "D02", code: "Day 2", phase: "Week 1 · Foundations", title: "Async APIs, Git & SQL Basics",
    bothCore: false, swapTest: false, milestone: "", picksFirst: "Arman",
    defaultContract: "`fetch_items() -> list[ItemDict]` feeds `save_items(conn, items)` into SQLite.",
    binit: [
      { tag: "core", text: "`httpx.AsyncClient`, `asyncio.gather`, semaphores, REST headers/auth" },
      { tag: "core", text: "Retries with exponential backoff + jitter on 429/5xx" },
      { tag: "core", text: "API design (versioning, pagination, standard error format) & rate-limit algos (token bucket vs sliding window)" }
    ],
    arman: [
      { tag: "core", text: "Git PR flow, SQL (`SELECT`/`JOIN`/`GROUP BY`/indexes), SQLite CRUD" },
      { tag: "core", text: "`.env` + pre-commit secret scanning (`gitleaks`)" },
      { tag: "core", text: "DB transaction isolation levels, webhooks & idempotency keys (safe retries)" }
    ],
    merged: "Async API fetcher storing normalized rows in SQLite + unit tests + GitHub Actions CI.",
    interviewAngle: "Why async concurrency cuts LLM latency dramatically vs sequential sync loops.",
    doneCriteria: ["5 concurrent API calls finish in ~1 call's time", "Parameterized SQL queries (zero f-string SQL!)", "GitHub Actions CI green on PR"],
    docsRef: "httpx Async docs, SQLite SQL docs, GitHub Actions quickstart",
    jobAction: "Practice 3 basic SQL `JOIN` + `GROUP BY` problems.",
    starterQuiz: [
      { question: "Why must you NEVER build SQL queries with f-strings (`f\"SELECT ... {user}\"`)?", answerNote: "SQL injection vulnerability; always use parameterized placeholders." },
      { question: "What does `asyncio.Semaphore(5)` protect against when calling LLM APIs?", answerNote: "Rate limits (429) and exhausting sockets/memory under fan-out." },
      { question: "Why add jitter to exponential backoff?", answerNote: "Prevents thundering herd where failed clients all retry simultaneously." }
    ]
  },
  {
    id: "D03", code: "Day 3", phase: "Week 1 · Foundations", title: "Math for AI & Vector Intuition",
    bothCore: true, swapTest: false, milestone: "", picksFirst: "Binit",
    defaultContract: "`cosine_similarity(a: np.ndarray, b: np.ndarray) -> float` handles zero vectors safely.",
    binit: [
      { tag: "core", text: "NumPy vectors, matrices, L2/dot/cosine distances" },
      { tag: "core", text: "Build: mini in-memory vector search from scratch" }
    ],
    arman: [
      { tag: "core", text: "Derivatives, chain rule, gradient descent, Bayes, normal dist" },
      { tag: "core", text: "Build: gradient descent convergence plot (compare 3 learning rates)" }
    ],
    merged: "Scratch cosine search + GD visualizer. Both must explain both from memory.",
    interviewAngle: "When cosine similarity equals dot product (unit-normalized vectors!).",
    doneCriteria: ["Unit tests handle zero vector & identical vector", "Plot clearly shows too-small vs just-right vs diverging LR", "Both explain chain rule intuition"],
    docsRef: "NumPy Quickstart, 3Blue1Brown Essence of Linear Algebra (notes only)",
    jobAction: "Skip heavy proofs — keep math 100% tied to embeddings & training.",
    starterQuiz: [
      { question: "When are cosine similarity and dot product identical?", answerNote: "When both vectors are L2-normalized (length = 1)." },
      { question: "What happens if the gradient descent learning rate is far too large?", answerNote: "Updates overshoot the minimum and loss oscillates or diverges." },
      { question: "Why does matrix multiplication matter in neural networks?", answerNote: "It computes weighted sums for entire batches/layers in parallel on GPUs." }
    ]
  },
  {
    id: "D04", code: "Day 4", phase: "Week 1 · Foundations", title: "Data Prep, EDA & Leakage",
    bothCore: false, swapTest: false, milestone: "", picksFirst: "Arman",
    defaultContract: "Binit exports `clean.csv`; Arman splits train/test BEFORE fitting any scaler/encoder.",
    binit: [{ tag: "core", text: "NumPy/pandas cleaning, missing values, duplicates, outliers, merges, groupby features" }],
    arman: [{ tag: "core", text: "EDA plots, encoding, scaling, train/test split, **data leakage** traps" }],
    merged: "Cleaned dataset + leakage-free sklearn `Pipeline` + combined EDA summary.",
    interviewAngle: "Classic interview trap: fitting `StandardScaler` on the full dataset leaks test info.",
    doneCriteria: ["Zero NaNs after pipeline transform", "Scaler/imputer fit ONLY on train split", "3 real insights written in EDA summary"],
    docsRef: "pandas User Guide, scikit-learn `Pipeline` docs",
    jobAction: "Do 20 min Python/pandas drill (groupby + missing value edge cases).",
    starterQuiz: [
      { question: "Why is fitting a scaler before `train_test_split` considered data leakage?", answerNote: "Test mean/std leaks into training, inflating validation metrics." },
      { question: "When would you impute with median instead of mean?", answerNote: "When the column is skewed or has strong outliers." },
      { question: "Why use `OneHotEncoder` instead of integer labels for unordered categories?", answerNote: "Integers imply a fake ordering (e.g., Paris > Tokyo)." }
    ]
  },
  {
    id: "D05", code: "Day 5", phase: "Week 1 · Foundations", title: "Classical ML Benchmark",
    bothCore: true, swapTest: false, milestone: "", picksFirst: "Binit",
    defaultContract: "All models evaluate on identical 5-fold CV splits saved to `splits.json`.",
    binit: [
      { tag: "core", text: "Linear/logistic regression, L1/L2 regularization, KNN, Naive Bayes" },
      { tag: "core", text: "Build: baseline regression/classification model" }
    ],
    arman: [
      { tag: "core", text: "Decision trees, random forest, gradient boosting intuition, SVM, K-Means" },
      { tag: "core", text: "Build: tabular classifier with feature importance" }
    ],
    merged: "One benchmark table comparing every model on identical CV splits.",
    interviewAngle: "Bias-variance trade-off, overfitting, and when simpler models beat deep learning.",
    doneCriteria: ["Same CV folds used across all models", "L1 vs L2 effect demonstrated", "Comparison table committed to repo"],
    docsRef: "scikit-learn Supervised Learning User Guide",
    jobAction: "Summarize 1 case where tabular gradient boosting beats an LLM.",
    starterQuiz: [
      { question: "Explain bias vs variance in one crisp example.", answerNote: "High bias underfits (too simple); high variance overfits (memorizes training noise)." },
      { question: "How does L1 regularization differ from L2?", answerNote: "L1 pushes weights to exact 0 (feature selection); L2 shrinks weights smoothly." },
      { question: "Why do trees not require feature scaling while KNN/logistic regression do?", answerNote: "Trees split on rank thresholds; KNN/linear models depend on feature magnitude." }
    ]
  },
  {
    id: "D06", code: "Day 6", phase: "Week 1 · Foundations", title: "Metrics, Tuning & NN Intro",
    bothCore: false, swapTest: false, milestone: "", picksFirst: "Arman",
    defaultContract: "Shared `evaluate(y_true, y_pred, y_prob) -> dict` returns all metrics consistently.",
    binit: [{ tag: "core", text: "Confusion matrix, precision/recall/F1, ROC-AUC, PR-AUC, class imbalance" }],
    arman: [{ tag: "core", text: "MAE/MSE/RMSE/R², random/grid search, neurons, activations, backprop intuition" }],
    merged: "Full ML eval report + tiny 2-layer NumPy MLP forward/backward pass.",
    interviewAngle: "Why accuracy lies on imbalanced data (e.g., 99% non-fraud) — use PR-AUC/F1.",
    doneCriteria: ["Confusion matrix & precision/recall computed on imbalanced dataset", "NumPy MLP loss drops over training epochs", "Threshold tuning trade-off explained"],
    docsRef: "scikit-learn Metrics & Scoring docs",
    jobAction: "20-min coding drill: implement precision/recall/F1 from scratch without sklearn.",
    starterQuiz: [
      { question: "For cancer screening, do you optimize precision or recall — and why?", answerNote: "Recall — missing a true positive is far worse than a false alarm." },
      { question: "Why does a neural network need nonlinear activation functions like ReLU?", answerNote: "Without nonlinearity, stacked linear layers collapse into one single linear layer." },
      { question: "When is RMSE preferred over MAE?", answerNote: "When large errors should be penalized much more heavily than small ones." }
    ]
  },
  {
    id: "D07", code: "Day 7", phase: "Week 1 · Foundations", title: "PyTorch Core + Week 1 Swap Test",
    bothCore: true, swapTest: true, milestone: "Swap Test 1", picksFirst: "Binit",
    defaultContract: "Contract: `model(x)` returns raw logits (no softmax inside forward!).",
    binit: [{ tag: "core", text: "Tensors, shapes, autograd, loss functions, SGD/Adam/AdamW" }],
    arman: [{ tag: "core", text: "Dataset/DataLoader, train/eval loops, checkpoints, random seeds" }],
    merged: "MNIST classifier + **45-min Week 1 Swap Test** (replaces extra reading).",
    interviewAngle: "Why `CrossEntropyLoss` expects raw logits (numerical stability via log-sum-exp).",
    doneCriteria: ["MNIST >96% accuracy saved as checkpoint", "Both wrote `optimizer.zero_grad(); loss.backward(); optimizer.step()` from memory", "Week 1 Swap Test scored"],
    docsRef: "PyTorch Learn the Basics tutorial",
    jobAction: "Flag every ❌ topic from Swap Test 1 for tomorrow morning's 20-min re-teach.",
    starterQuiz: [
      { question: "What happens if you forget `optimizer.zero_grad()` each batch?", answerNote: "Gradients accumulate across batches instead of computing fresh batch gradients." },
      { question: "What does `model.eval()` + `torch.no_grad()` change?", answerNote: "`eval()` disables dropout/updates BatchNorm stats; `no_grad()` skips tracking gradients to save RAM & compute." },
      { question: "Why pass raw logits to `CrossEntropyLoss` instead of softmax probabilities?", answerNote: "Numerical stability (fused log-softmax avoids overflow/underflow)." }
    ]
  },

  // ================= WEEK 2: DL, NLP & LLMs (Jan 4 – Jan 10) =================
  {
    id: "D08", code: "Day 8", phase: "Week 2 · DL & LLMs", title: "NN Tricks & Architecture Tour",
    bothCore: false, swapTest: false, milestone: "", picksFirst: "Arman",
    defaultContract: "Each experiment logs `{name, val_loss, val_acc, epochs}` to `ablation.json`.",
    binit: [{ tag: "core", text: "Softmax, cross-entropy, dropout, LayerNorm vs BatchNorm, init, vanishing grads, LR schedulers" }],
    arman: [{ tag: "know", text: "CNN, RNN/LSTM/GRU, encoder-decoder, transfer learning (quick demos only)" }],
    merged: "Ablation table proving which training trick moved val loss/acc most.",
    interviewAngle: "Why Transformers replaced RNNs (parallel training + long-range dependencies).",
    doneCriteria: ["At least 4 ablations logged cleanly", "LayerNorm vs BatchNorm difference clear", "Keep CNN/RNN strictly under 30 min!"],
    docsRef: "PyTorch `nn.LayerNorm`, `lr_scheduler` docs",
    jobAction: "20-min Python coding drill: softmax with max-subtraction trick.",
    starterQuiz: [
      { question: "Why do Transformers use LayerNorm instead of BatchNorm?", answerNote: "LayerNorm works per-token independently of batch size and variable sequence lengths." },
      { question: "Why subtract `max(x)` before exponentiating in softmax?", answerNote: "Prevents `exp(x)` overflow (`inf`/`nan`) without changing output probabilities." },
      { question: "Why do RNNs struggle with long documents?", answerNote: "Sequential bottleneck prevents parallel training & causes vanishing gradients across long steps." }
    ]
  },
  {
    id: "D09", code: "Day 9", phase: "Week 2 · DL & LLMs", title: "NLP, Tokenization & Hybrid Search",
    bothCore: false, swapTest: false, milestone: "", picksFirst: "Binit",
    defaultContract: "Both retrievers return `list[tuple[doc_id, score]]` for identical queries.",
    binit: [{ tag: "core", text: "Tokenization (BPE/WordPiece), special tokens, padding, attention masks → sentiment classifier" }],
    arman: [
      { tag: "core", text: "BM25/TF-IDF, sentence embeddings, similarity search" },
      { tag: "know", text: "Word2Vec/GloVe static vs contextual embeddings" }
    ],
    merged: "Mini hybrid BM25 + dense semantic search CLI over a text corpus.",
    interviewAngle: "Why exact IDs/acronyms break dense embeddings and need BM25 keyword fallback.",
    doneCriteria: ["Inspect token count quirks on code/numbers/non-English", "BM25 beats dense on exact error-code query", "Dense beats BM25 on paraphrase query"],
    docsRef: "tiktoken / Hugging Face tokenizers guide, `sentence-transformers` docs",
    jobAction: "Test 3 weird strings in a tokenizer so you remember why LLMs miscount letters.",
    starterQuiz: [
      { question: "Why does BPE tokenization beat word-level vocabularies?", answerNote: "Handles rare/unseen words as subwords without giant vocab or constant `<UNK>` tokens." },
      { question: "Why can LLMs struggle to count how many 'r's are in 'strawberry'?", answerNote: "They see token IDs (subword chunks), not individual characters." },
      { question: "Give one query where BM25 clearly beats dense semantic search.", answerNote: "Exact product SKUs, error codes (`ERR_4091`), function names, or rare acronyms." }
    ]
  },
  {
    id: "D10", code: "Day 10", phase: "Week 2 · DL & LLMs", title: "Transformers From Scratch",
    bothCore: true, swapTest: false, milestone: "Longest Teach-Back", picksFirst: "Arman",
    defaultContract: "Module shape contract: input `(B, T, d_model)` → output `(B, T, d_model)`.",
    binit: [{ tag: "core", text: "Q/K/V, scaled dot-product, multi-head self-attention, causal mask in PyTorch" }],
    arman: [
      { tag: "core", text: "RoPE/positional encoding, residuals, LayerNorm, KV cache concept" },
      { tag: "know", text: "FFN/SwiGLU — inspect a small open model in Hugging Face" }
    ],
    merged: "Assembled tiny Transformer block + hand-drawn diagram walkthrough.",
    interviewAngle: "Why divide by √d_k in attention (stops softmax gradients from vanishing!).",
    doneCriteria: ["Shape test passes `(2, 16, 64) -> (2, 16, 64)`", "Causal mask verified (future token change does NOT alter past output)", "Both draw full block from memory"],
    docsRef: "Attention Is All You Need (key equations only), Karpathy nanoGPT notes",
    jobAction: "Protect this day — skip extras if running tight so BOTH master self-attention.",
    starterQuiz: [
      { question: "Why do we divide QKᵀ by √d_k before softmax?", answerNote: "Keeps dot-product variance ~1 so softmax doesn't saturate with near-zero gradients." },
      { question: "How does a causal mask stop a decoder LLM from cheating during training?", answerNote: "Sets upper-triangular future scores to `-inf` so softmax gives them weight 0." },
      { question: "What problem does the KV cache solve during generation?", answerNote: "Reuses previous tokens' K/V tensors instead of recomputing all past attention each token." }
    ]
  },
  {
    id: "D11", code: "Day 11", phase: "Week 2 · DL & LLMs", title: "LLM Fundamentals & Reasoning",
    bothCore: false, swapTest: false, milestone: "", picksFirst: "Binit",
    defaultContract: "Harness passes `{prompt, model, temperature, top_p}` → `{text, ttft_ms, tokens, cost}`.",
    binit: [
      { tag: "core", text: "GPT/BERT/Llama archs, pretraining, context window, open vs closed weights" },
      { tag: "know", text: "Reasoning/thinking models & test-time compute trade-offs" }
    ],
    arman: [
      { tag: "core", text: "Decoding (temp, top-k/top-p, greedy/beam), perplexity, hallucinations" },
      { tag: "core", text: "Run a small local model via Ollama" }
    ],
    merged: "Side-by-side harness: 10 prompts on Ollama vs hosted API comparing speed, cost & decoding.",
    interviewAngle: "When to route simple tasks to fast cheap models vs slower reasoning models.",
    doneCriteria: ["Local Ollama model responds via HTTP API", "Same prompt tested at temp=0 vs temp=1", "Cost & latency logged in JSON"],
    docsRef: "Ollama API docs, OpenAI/Anthropic model guides",
    jobAction: "Add 20-min drill: estimate tokens/cost for a hypothetical 10k-user chatbot.",
    starterQuiz: [
      { question: "Why doesn't `temperature=0` guarantee 100% deterministic outputs on hosted APIs?", answerNote: "Floating-point batching non-determinism, MoE routing, or server-side updates." },
      { question: "When should you NOT use a reasoning/thinking model?", answerNote: "Simple extraction, classification, or real-time voice UX where extra tokens hurt latency & cost." },
      { question: "Difference between `top-k` and `top-p` (nucleus) sampling?", answerNote: "`top-k` keeps fixed k tokens; `top-p` dynamically keeps smallest set summing to probability p." }
    ]
  },
  {
    id: "D12", code: "Day 12", phase: "Week 2 · DL & LLMs", title: "Prompting & Context Engineering",
    bothCore: false, swapTest: false, milestone: "", picksFirst: "Arman",
    defaultContract: "Prompts live as versioned YAML/JSON with `{id, version, system, user_template}`.",
    binit: [{ tag: "core", text: "Zero/few-shot, CoT, role, ReAct, **prompt caching layout** (static prefix first!), token budgets/compaction" }, { tag: "core", text: "**Jailbreaks vs prompt injection** (red-team distinction)" }],
    arman: [{ tag: "core", text: "System prompts, versioned templates, prompt injection attacks & defenses, adversarial tests" }, { tag: "core", text: "**Content moderation** layer (input/output safety classifier)" }],
    merged: "Versioned prompt library + automated prompt regression test suite.",
    interviewAngle: "Putting dynamic user timestamps at the top of the system prompt destroys prompt caching!",
    doneCriteria: ["Static instructions/tools placed BEFORE dynamic context", "3 prompt-injection attempts tested & documented", "Prompts loaded from YAML with version tag"],
    docsRef: "Prompt caching docs (Anthropic / OpenAI), OWASP LLM01 Prompt Injection",
    jobAction: "Save your best system prompt structure as a reusable template.",
    starterQuiz: [
      { question: "Why does placing today's timestamp at line 1 of the system prompt cost more money?", answerNote: "Invalidates the KV prefix cache on every request so cached tokens aren't reused." },
      { question: "What is indirect prompt injection?", answerNote: "Malicious instructions hidden inside retrieved docs, webpages, or emails." },
      { question: "Why version prompts in Git instead of hardcoding strings?", answerNote: "Enables regression evals, rollbacks, and tracking which prompt produced bad traces." }
    ]
  },
  {
    id: "D13", code: "Day 13", phase: "Week 2 · DL & LLMs", title: "Production LLM APIs",
    bothCore: false, swapTest: false, milestone: "", picksFirst: "Binit",
    defaultContract: "`generate_structured(prompt, Schema) -> (Schema, UsageMetrics)` with retries & cost.",
    binit: [{ tag: "core", text: "Messages/roles, async streaming, history/sliding window, token counting, provider abstraction (LiteLLM/compat)" }, { tag: "core", text: "Input vs output **token pricing calculator** (cost per 1K requests)" }],
    arman: [{ tag: "core", text: "Pydantic structured outputs, strict schema vs JSON mode, refusals/truncation, tool calling, retries/fallback/cost" }, { tag: "core", text: "**Batch inference** (cheap async bulk LLM jobs)" }],
    merged: "Async CLI/API: messy request → validated JSON + streaming + cost log + mocked pytest tests.",
    interviewAngle: "Never trust raw `json.loads()` on LLM output — handle schema validation, refusal, and `max_tokens`.",
    doneCriteria: ["Mocked pytest covers valid JSON, bad JSON retry, timeout, and truncation", "Streaming yields tokens live", "Every call logs tokens & estimated USD cost"],
    docsRef: "Pydantic v2 docs, OpenAI Structured Outputs / LiteLLM docs",
    jobAction: "20-min coding drill: write a retry/fallback wrapper from scratch.",
    starterQuiz: [
      { question: "What's the difference between JSON mode and strict structured outputs?", answerNote: "JSON mode ensures valid JSON syntax; strict schema enforces exact keys, enums, and types via constrained decoding." },
      { question: "Why mock LLM calls in unit tests?", answerNote: "Fast, free, deterministic CI — real API calls belong in separate eval runs." },
      { question: "What happens if an LLM hits `max_tokens` mid-JSON?", answerNote: "Truncated invalid JSON; detect `finish_reason == 'length'` and retry/handle cleanly." }
    ]
  },
  {
    id: "D14", code: "Day 14", phase: "Week 2 · DL & LLMs", title: "Capstone v1 + Swap Test",
    bothCore: false, swapTest: true, milestone: "Capstone + Resume Draft", picksFirst: "Arman",
    defaultContract: "FastAPI `/health` + `/search` + `/chat` (SSE) backed by Postgres + `pgvector`.",
    binit: [{ tag: "core", text: "Embedding models, HNSW/ANN, cosine vs dot vs L2 norm → benchmark FAISS vs `pgvector`" }],
    arman: [{ tag: "core", text: "Docker Compose Postgres+`pgvector`, metadata filters, FastAPI SSE skeleton" }],
    merged: "Local semantic-search FastAPI app in `/capstone` + resume/LinkedIn draft + **45-min Week 2 Swap Test**.",
    interviewAngle: "Explain ANN (HNSW) recall-vs-latency trade-off and why `pgvector` simplifies ops.",
    doneCriteria: ["`docker compose up` starts Postgres+pgvector cleanly", "SSE `/chat` streams token chunks", "Both have v1 resume & LinkedIn draft started!"],
    docsRef: "pgvector README, FastAPI docs (StreamingResponse / SSE)",
    jobAction: "Start resume draft, LinkedIn headline & target list of 30 AI companies!",
    starterQuiz: [
      { question: "What trade-off does HNSW (approximate nearest neighbor) make vs exact scan?", answerNote: "Massive speedup (ms vs s) at a small tunable recall drop." },
      { question: "Why pick `pgvector` over a separate vector DB for a small-to-medium app?", answerNote: "Transactional consistency with relational metadata/ACLs, fewer services to operate." },
      { question: "Why use SSE instead of WebSockets for LLM token streaming?", answerNote: "Token stream is one-way server→client over standard HTTP; simpler proxies, retries & auth." }
    ]
  },

  // ================= WEEK 3: RAG, EVALS, AGENTS, LAUNCH (Jan 11 – Jan 17) =================
  {
    id: "D15", code: "Day 15", phase: "Week 3 · RAG & Agents", title: "RAG Core + Real Ingestion",
    bothCore: true, swapTest: false, milestone: "Golden Eval Starts", picksFirst: "Binit",
    defaultContract: "`Chunk(id, doc_id, text, page, tenant_id, permissions, hash, embedding)` shared by both.",
    binit: [{ tag: "core", text: "Messy PDF parsing (tables/layout/OCR fallback), chunking strategies, dedup & incremental re-indexing" }, { tag: "core", text: "**Contextual retrieval** (prepend section summary before embedding)" }],
    arman: [{ tag: "core", text: "Retrieval, context packing, grounded prompt, inline citations, embedding-drift note, doc-level ACL filter" }, { tag: "core", text: "**Parent-child chunks** (match small chunk, return bigger parent)" }],
    merged: "PDF chatbot API with citations + **50 golden Q&A pairs** saved in `eval/`.",
    interviewAngle: "Production RAG fails on dirty PDFs, stale chunks, and leaked permissions—not prompts.",
    doneCriteria: ["Re-ingesting same PDF skips duplicate chunks via SHA-256 hash", "Answers show `[doc:page]` citations", "25–30 golden Q&A pairs committed in `eval/`"],
    docsRef: "PyMuPDF / Docling / Unstructured docs, pgvector filtering",
    jobAction: "Log baseline v1 benchmark inside Job Hub → Capstone Metrics!",
    starterQuiz: [
      { question: "What happens if you switch embedding models without re-indexing old chunks?", answerNote: "Vector spaces don't align — similarity scores become meaningless garbage!" },
      { question: "Why filter document permissions (`ACL`/`tenant_id`) inside the DB query rather than after?", answerNote: "Post-filtering leaks restricted docs into top-k (starving allowed results or leaking to LLM)." },
      { question: "Why use chunk overlap (e.g., 10–15%)?", answerNote: "Prevents key facts/sentences split right at a chunk boundary from losing context." }
    ]
  },
  {
    id: "D16", code: "Day 16", phase: "Week 3 · RAG & Agents", title: "Advanced RAG + Multimodal",
    bothCore: false, swapTest: false, milestone: "", picksFirst: "Arman",
    defaultContract: "`retrieve(query, filters, k) -> list[ScoredChunk]` stays drop-in swappable for evals.",
    binit: [
      { tag: "core", text: "BM25, hybrid search, RRF fusion, query rewriting, multi-query, metadata filters" },
      { tag: "know", text: "HyDE concept & **Agentic RAG** (agent decides what/how many times to search)" }
    ],
    arman: [
      { tag: "core", text: "Cross-encoder reranking, compression, parent-doc retrieval + 1 VLM demo (parse PDF chart/table)" },
      { tag: "know", text: "Self-RAG / Graph RAG awareness + **nDCG** ranking intuition" }
    ],
    merged: "Upgrade capstone RAG and record **before vs after** scores on the **50 golden questions**.",
    interviewAngle: "Why RRF avoids score-calibration headaches between BM25 and cosine similarity.",
    doneCriteria: ["Hybrid + rerank measurably beats v1 on golden set", "1 chart/table PDF page parsed via VLM", "v2 row logged in Capstone Metrics"],
    docsRef: "Cross-Encoder / BGE-reranker docs, Postgres `tsvector` BM25/FTS",
    jobAction: "Draft 1 LinkedIn post showing your v1 → v2 RAG recall jump (great inbound!).",
    starterQuiz: [
      { question: "Why is a cross-encoder reranker more accurate than a bi-encoder — and slower?", answerNote: "Cross-encoder reads query+doc together with full cross-attention; bi-encoder encodes separately (fast offline vectors)." },
      { question: "Why use Reciprocal Rank Fusion (RRF) instead of summing raw BM25 + cosine scores?", answerNote: "Scores have completely different scales/distributions; RRF merges ranks cleanly." },
      { question: "When does a VLM beat classic PDF text extraction?", answerNote: "Scanned pages, multi-column layouts, embedded charts, diagrams & complex tables." }
    ]
  },
  {
    id: "D17", code: "Day 17", phase: "Week 3 · RAG & Agents", title: "RAG Evaluation Suite",
    bothCore: true, swapTest: false, milestone: "", picksFirst: "Binit",
    defaultContract: "Eval runner outputs JSON `{config_name, recall@k, mrr, ndcg, faithfulness, relevancy}`.",
    binit: [{ tag: "core", text: "Retrieval eval: recall@k, MRR, NDCG, context precision/recall, synthetic Q&A (target **50 Qs**)" }],
    arman: [
      { tag: "core", text: "Generation eval: faithfulness, relevancy, LLM-as-judge biases, RAGAS/DeepEval" },
      { tag: "core", text: "**Online evals, A/B tests & cost/latency evals** (quality per ₹/$ & sec)" },
      { tag: "know", text: "BLEU/ROUGE/METEOR limitations" }
    ],
    merged: "Reproducible eval runner comparing 2+ configs + tiny CI regression gate.",
    interviewAngle: "Separate retrieval failure from generation failure — don't tune prompts when recall@5 is bad!",
    doneCriteria: ["Eval runs from 1 CLI command", "Compares ≥2 configs side-by-side", "3 LLM-as-judge biases documented (position, verbosity, self-preference)"],
    docsRef: "RAGAS / DeepEval docs, IR metrics cheat sheet",
    jobAction: "Keep screenshot of your eval table for your GitHub README & resume bullet.",
    starterQuiz: [
      { question: "If faithfulness is 0.95 but recall@5 is 0.40, what should you fix first?", answerNote: "Retrieval (chunking, hybrid search, metadata, embeddings) — not the generation prompt." },
      { question: "Name two biases of LLM-as-a-judge evaluations.", answerNote: "Position bias (prefers first answer), verbosity bias (prefers longer answers), self-enhancement bias." },
      { question: "Difference between faithfulness and answer relevancy?", answerNote: "Faithfulness = grounded in retrieved context (no hallucination); relevancy = actually answers the user's question." }
    ]
  },
  {
    id: "D18", code: "Day 18", phase: "Week 3 · RAG & Agents", title: "LangGraph Workflows",
    bothCore: true, swapTest: false, milestone: "", picksFirst: "Arman",
    defaultContract: "`ResearchState` TypedDict defines `query, docs, draft, critiques, steps, status`.",
    binit: [{ tag: "core", text: "Graph state schema, conditional routing, loops, tool nodes (research/search/extract)" }],
    arman: [{ tag: "core", text: "Checkpointing, interrupts, human-in-the-loop, streaming + 1-page raw vs LangChain (🟡) vs LangGraph" }],
    merged: "Stateful research-and-RAG workflow graph wired into `/capstone`.",
    interviewAngle: "When deterministic workflow graphs beat fully autonomous agent loops.",
    doneCriteria: ["Graph supports retry/critique loop capped by max steps", "Checkpointer resumes paused thread after interrupt", "Trade-off note committed"],
    docsRef: "LangGraph official docs (StateGraph, Checkpointing, Interrupts)",
    jobAction: "20-min coding drill: write a tiny state machine loop without LangGraph.",
    starterQuiz: [
      { question: "When should you pick a deterministic graph/workflow over an open-ended ReAct agent?", answerNote: "Whenever steps are predictable — lower cost, easier testing, higher reliability." },
      { question: "What does checkpointing enable in LangGraph?", answerNote: "Persistence across crashes, human-in-the-loop pause/resume, and time-travel debugging." },
      { question: "One trade-off of adopting LangChain/LangGraph vs raw Python?", answerNote: "Faster prototyping & built-in state/tracing vs extra abstraction and debugging friction." }
    ]
  },
  {
    id: "D19", code: "Day 19", phase: "Week 3 · RAG & Agents", title: "Production Agents & Tools",
    bothCore: false, swapTest: false, milestone: "", picksFirst: "Binit",
    defaultContract: "Every tool implements strict Pydantic input, timeout, max_retries & returns structured error text.",
    binit: [{ tag: "core", text: "Agent loop, ReAct, planning, tool validation, retries, timeouts, **max-step & cost caps**" }, { tag: "core", text: "**Idempotent tool calls** (safe retries for writes/actions)" }],
    arman: [{ tag: "core", text: "Memory types (**short + long-term** across sessions), reflection, **read-only SQL / text-to-SQL safety**, human approval gates, persistence" }],
    merged: "Agent with search, doc reader, read-only SQL query tool, API tool & report output.",
    interviewAngle: "Never give text-to-SQL write permissions; enforce SELECT-only role + row limit + timeout.",
    doneCriteria: ["Agent cleanly stops at max_steps without infinite loop", "SQL tool rejects `DROP`/`DELETE`/`UPDATE`", "Tool errors return helpful retryable messages"],
    docsRef: "Tool calling / Function calling docs, OWASP Excessive Agency",
    jobAction: "Add 1 bullet on your resume about safe bounded agents + read-only SQL.",
    starterQuiz: [
      { question: "Why should a failed tool call return an error string to the agent rather than crashing?", answerNote: "Lets the agent inspect the mistake, fix arguments, or choose a fallback cleanly." },
      { question: "List 3 safeguards for text-to-SQL in production.", answerNote: "SELECT-only DB role, table allowlist, LIMIT cap, statement timeout, parameterized inputs." },
      { question: "Why enforce BOTH max steps and a dollar/token budget on agent loops?", answerNote: "Prevents runaway loops from burning hundreds of dollars during retries." }
    ]
  },
  {
    id: "D20", code: "Day 20", phase: "Week 3 · RAG & Agents", title: "Multi-Agent, MCP & Agent Evals",
    bothCore: false, swapTest: false, milestone: "", picksFirst: "Arman",
    defaultContract: "MCP server exposes 1 typed tool verified via client call + logged trajectory for eval.",
    binit: [
      { tag: "core", text: "Supervisor/worker (**orchestrator-worker parallel**), handoffs, shared state + **agent evals** (tool accuracy, trajectory, completion, cost/task)" },
      { tag: "know", text: "CrewAI / AutoGen comparison + 2-min aware: **A2A protocol & Computer Use**" }
    ],
    arman: [
      { tag: "core", text: "**MCP server** architecture (host/client/server), tools/resources/prompts, stdio/HTTP transport, auth & **MCP server trust** vetting" },
      { tag: "core", text: "**Queue-based agents** (background workers)" },
      { tag: "know", text: "2-min aware: **OpenAI Agents SDK** vs LangGraph" }
    ],
    merged: "Researcher + verifier + writer calling 1 custom MCP tool + **agent eval table**.",
    interviewAngle: "MCP is 'USB-C for agent tools' — mention auth, tool poisoning, and least privilege.",
    doneCriteria: ["MCP client successfully discovers & calls your MCP tool", "10-task agent eval measures completion & avg cost", "Multi-agent handoff trace saved"],
    docsRef: "Model Context Protocol (MCP) specification & Python SDK",
    jobAction: "Finalize resume + LinkedIn so tomorrow's Day 21 launch fires on all cylinders!",
    starterQuiz: [
      { question: "What problem does MCP solve compared to custom API wrappers?", answerNote: "Standardizes tool/resource discovery & invocation once across many AI hosts/clients." },
      { question: "Why evaluate agent trajectory, not just the final text answer?", answerNote: "Agent could get lucky after 12 wasted/dangerous tool calls — trajectory reveals reliability & cost." },
      { question: "When does single-agent + good tools beat multi-agent?", answerNote: "Most tasks! Multi-agent adds coordination overhead, latency, and error compounding." }
    ]
  },
  {
    id: "D21", code: "Day 21", phase: "Week 3 · RAG & Agents", title: "Deploy v1 + JOB LAUNCH + Swap Test",
    bothCore: false, swapTest: true, milestone: "LIVE DEPLOY + APPLY!", picksFirst: "Binit",
    defaultContract: "Public HTTPS `/health` returns 200; UI streams answers with visible citations & error handling.",
    binit: [{ tag: "core", text: "Multi-stage `Dockerfile`, Compose, health checks, Streamlit/Gradio streaming UI" }],
    arman: [{ tag: "core", text: "Cloud deploy (Cloud Run/Render/Railway), GitHub Actions CD, rollback drill, demo GIF, README w/ metrics" }],
    merged: "**Public live URL**, **5–10 tailored job applications sent**, and **45-min Week 3 Swap Test**.",
    interviewAngle: "Shipped URL + eval numbers puts you ahead of 80% of tutorial-only candidates.",
    doneCriteria: ["Public HTTPS URL works in incognito window", "README has architecture diagram + demo GIF + eval table", "5–10 applications logged in Job Hub!"],
    docsRef: "Docker multi-stage build docs, Render / Railway / Cloud Run quickstarts",
    jobAction: "LAUNCH DAY: Send 5–10 tailored applications + 2 short founder/engineer DMs with live link!",
    starterQuiz: [
      { question: "Why use a multi-stage Dockerfile?", answerNote: "Drops build tools/caches from final image → smaller, faster, more secure containers." },
      { question: "What should a `/health` (readiness) endpoint check?", answerNote: "DB/vector store reachability and required config — not just returning hardcoded 200." },
      { question: "How do you roll back a broken deployment quickly?", answerNote: "Revert/redeploy previous immutable Docker tag or cloud revision." }
    ]
  },

  // ================= WEEK 4: PRODUCTION & HIRING (Jan 18 – Jan 26) =================
  {
    id: "D22", code: "Day 22", phase: "Week 4 · Production & Hiring", title: "Buffer, Refactor & Hardening",
    bothCore: false, swapTest: false, milestone: "Daily Apps: 3–5", picksFirst: "Arman",
    defaultContract: "Zero failing CI tests; every endpoint handles timeout/empty input cleanly.",
    binit: [{ tag: "core", text: "Finish any overrun from Days 15–21, close test gaps, tighten error handling" }],
    arman: [{ tag: "core", text: "Refactor messy interfaces, profile slow queries, fix top misses from Day 17 evals" }],
    merged: "Green CI, cleaner live demo, 2 SQL/Python interview problems + daily applications.",
    interviewAngle: "Be ready to narrate one real performance/accuracy improvement you shipped.",
    doneCriteria: ["CI 100% green", "2 SQL/Python interview problems solved", "3–5 tailored applications sent"],
    docsRef: "Review your repo PRs & Day 17 eval failures",
    jobAction: "Send 3–5 tailored applications + follow up on Day 21 outreach.",
    starterQuiz: [
      { question: "Walk through the biggest bug or failure you hit in Week 3 and how you fixed it.", answerNote: "Use STAR format straight from your STAR Bugs tab!" },
      { question: "Which single change gave your RAG the biggest eval boost?", answerNote: "Quote exact v1 → v2 numbers from Capstone Metrics." },
      { question: "What would break first in your app at 100 concurrent users?", answerNote: "DB connections, LLM rate limits, blocking ingestion, or missing cache." }
    ]
  },
  {
    id: "D23", code: "Day 23", phase: "Week 4 · Production & Hiring", title: "Fine-Tuning & Alignment",
    bothCore: false, swapTest: false, milestone: "Daily Apps: 3–5", picksFirst: "Binit",
    defaultContract: "Same test set evaluates base model vs RAG vs QLoRA fine-tuned model honestly.",
    binit: [
      { tag: "core", text: "SFT, LoRA/QLoRA, INT8/INT4/NF4, **when NOT to fine-tune**" },
      { tag: "know", text: "DPO, RLHF, RLVR/GRPO, distillation & synthetic preference data" }
    ],
    arman: [{ tag: "core", text: "Dataset prep/dedup, chat templates, TRL/PEFT/Unsloth QLoRA on Colab 1–3B model, eval" }],
    merged: "Runnable Colab QLoRA notebook + honest before/after comparison vs prompting/RAG.",
    interviewAngle: "Fine-tune for style/format/domain behavior; use RAG for changing facts & citations!",
    doneCriteria: ["Tiny LoRA adapter trains & runs inference on Colab", "Dataset formatted with correct chat template", "3–5 apps sent"],
    docsRef: "Hugging Face PEFT & TRL docs, Unsloth notebooks",
    jobAction: "Send 3–5 tailored applications.",
    starterQuiz: [
      { question: "When should you choose RAG over fine-tuning?", answerNote: "Frequently changing facts, strict citations, document-level permissions, lower cost." },
      { question: "Why does LoRA use dramatically less GPU memory than full fine-tuning?", answerNote: "Freezes base weights and trains only tiny low-rank adapter matrices A & B." },
      { question: "Briefly compare SFT vs DPO vs RLVR/GRPO.", answerNote: "SFT learns from demonstrations; DPO from chosen/rejected pairs; RLVR/GRPO optimizes verifiable rewards (math/code)." }
    ]
  },
  {
    id: "D24", code: "Day 24", phase: "Week 4 · Production & Hiring", title: "Inference Optimization",
    bothCore: false, swapTest: false, milestone: "Daily Apps: 3–5", picksFirst: "Arman",
    defaultContract: "Benchmark records `{engine, model, ttft_ms, itl_ms, tok_per_s, vram_gb, cost_per_1m}`.",
    binit: [
      { tag: "core", text: "Prefill vs decode, KV cache memory math, **TTFT / ITL / tokens-per-sec**" },
      { tag: "core", text: "**GPU vs API break-even math** (real cost per 1K requests)" },
      { tag: "know", text: "GPTQ/AWQ/GGUF quantization, speculative decoding" }
    ],
    arman: [
      { tag: "core", text: "Batching, prefix/semantic caching, vLLM vs Ollama vs llama.cpp, cost calculator" },
      { tag: "core", text: "**Serverless inference** (Modal/RunPod/Together) & **distillation** awareness" }
    ],
    merged: "Local vs hosted benchmark table added to Capstone README + daily applications.",
    interviewAngle: "Prefill is compute-bound (sets TTFT); decode is memory-bandwidth-bound (sets ITL).",
    doneCriteria: ["TTFT & tokens/sec measured on local vs hosted", "Logged in Job Hub → Capstone Metrics", "3–5 apps sent"],
    docsRef: "vLLM docs (PagedAttention / continuous batching), llama.cpp",
    jobAction: "Send 3–5 tailored applications.",
    starterQuiz: [
      { question: "Which phase dominates TTFT vs inter-token latency (ITL)?", answerNote: "Prefill (compute-bound) drives TTFT; decode (memory-bandwidth-bound) drives ITL." },
      { question: "What problem does PagedAttention / continuous batching solve?", answerNote: "Eliminates KV cache fragmentation and dynamically adds new requests into running batches." },
      { question: "How does speculative decoding speed up generation losslessly?", answerNote: "Small draft model proposes tokens; large target model verifies several in parallel in one forward pass." }
    ]
  },
  {
    id: "D25", code: "Day 25", phase: "Week 4 · Production & Hiring", title: "Backend, Auth & Multi-Tenancy",
    bothCore: false, swapTest: false, milestone: "Daily Apps: 3–5", picksFirst: "Binit",
    defaultContract: "Test proves Tenant A's token can NEVER retrieve Tenant B's chunks (403/empty).",
    binit: [{ tag: "core", text: "FastAPI DI, async background tasks, upload validation, SSE edge cases, CORS, structured JSON logs" }],
    arman: [{ tag: "core", text: "JWT/API-key auth, **RBAC + per-tenant ACL isolation**, Postgres/SQLAlchemy migrations, rate limits" }],
    merged: "Hardened multi-user `/capstone` backend with auth & tenant-isolation pytest tests.",
    interviewAngle: "Always filter ACL/`tenant_id` inside the vector/SQL query — never post-filter after LLM sees it.",
    doneCriteria: ["Cross-tenant pytest test passes", "Upload rejects oversized/wrong-MIME files", "3–5 apps sent"],
    docsRef: "FastAPI Security & Dependency Injection docs, Alembic docs",
    jobAction: "Send 3–5 tailored applications.",
    starterQuiz: [
      { question: "Why must file uploads validate MIME type, size, and filename?", answerNote: "Prevents DoS, path traversal, and unexpected parser crashes/exploits." },
      { question: "Why use structured JSON logs with request_id?", answerNote: "Enables filtering/correlating errors across async requests and LLM traces." },
      { question: "Where should rate limiting live for an expensive LLM endpoint?", answerNote: "Per-user/tenant token or request limit before calling the LLM API (e.g., Redis/middleware)." }
    ]
  },
  {
    id: "D26", code: "Day 26", phase: "Week 4 · Production & Hiring", title: "AI System Design & Scaling",
    bothCore: false, swapTest: false, milestone: "Daily Apps: 3–5", picksFirst: "Arman",
    defaultContract: "Architecture doc covers traffic estimate, cache hit rate, model routing, failure fallback & SLA.",
    binit: [{ tag: "core", text: "Horizontal scaling, Redis caching, async queues/workers, load balancing, vector DB sharding" }, { tag: "core", text: "**Multi-tenancy** per-tenant token/cost caps + backend metrics & alerts" }],
    arman: [{ tag: "core", text: "Model routing (fast vs reasoning), fallbacks, cost/latency SLAs, **online feedback flywheel**" }, { tag: "core", text: "**Autoscaling** & **multi-region** failover awareness" }],
    merged: "Full architecture diagram + QPS/cost math + **1 mock system-design interview each**.",
    interviewAngle: "Show you design for failure: provider outage, slow reranker, runaway agent loop, bad cache.",
    doneCriteria: ["Mermaid/PNG diagram committed", "Back-of-envelope QPS & monthly API cost calculated", "3–5 apps sent"],
    docsRef: "Practice whiteboarding: Enterprise RAG + Coding Agent + Voice Support Bot",
    jobAction: "Send 3–5 tailored applications.",
    starterQuiz: [
      { question: "How do user thumbs-down clicks turn into better model quality next week?", answerNote: "Trace → human review → anonymized golden eval case → fix retrieval/prompt → verify CI gate." },
      { question: "How do you keep an AI app alive if OpenAI has a 10-minute outage?", answerNote: "Circuit breaker + fallback router to secondary provider/model + graceful degraded response." },
      { question: "Why decouple PDF ingestion into an async background queue?", answerNote: "Parsing/OCR/embedding takes seconds–minutes and must not block API request workers." }
    ]
  },
  {
    id: "D27", code: "Day 27", phase: "Week 4 · Production & Hiring", title: "Security, Guardrails & Tracing",
    bothCore: false, swapTest: false, milestone: "Red-Team Swap", picksFirst: "Binit",
    defaultContract: "Verify PII redaction runs BEFORE logs/Langfuse traces and before third-party LLM calls.",
    binit: [{ tag: "core", text: "Direct/indirect prompt injection, data leakage, SSRF/tool misuse, sandboxing, guardrails & PII redaction" }, { tag: "core", text: "**Audit logs** (who/what/when/tool) & **abuse / cost-drain rate limits**" }],
    arman: [
      { tag: "core", text: "Langfuse tracing, token/cost/latency dashboards, alerts, trace → eval export" },
      { tag: "core", text: "**Data poisoning**, **model versioning**, **canary/shadow rollouts** & **input/output drift monitoring**" },
      { tag: "know", text: "OpenTelemetry basics" }
    ],
    merged: "**Red-team swap:** write 10 attacks against partner's half, patch every break.",
    interviewAngle: "System prompt alone is NOT security — enforce permissions & validation in deterministic code.",
    doneCriteria: ["PII test confirms emails/phones redacted before logs/traces", "10 red-team attacks run & patched", "Langfuse shows full RAG trace tree"],
    docsRef: "OWASP Top 10 for LLM Apps, Langfuse Quickstart docs",
    jobAction: "Send 3–5 tailored applications.",
    starterQuiz: [
      { question: "Why can't a system prompt alone stop prompt injection?", answerNote: "Untrusted text and instructions share the same token context; real security lives in code permissions & validation." },
      { question: "What is SSRF risk in an agent that fetches URLs?", answerNote: "Attacker tricks the agent into reading internal metadata endpoints like `169.254.169.254` or localhost services." },
      { question: "Why redact PII before sending traces to observability SaaS?", answerNote: "Compliance, privacy, and minimizing blast radius if trace storage is compromised." }
    ]
  },
  {
    id: "D28", code: "Day 28", phase: "Week 4 · Production & Hiring", title: "Final Polish + Week 4 Swap Test",
    bothCore: false, swapTest: true, milestone: "Portfolio Freeze", picksFirst: "Arman",
    defaultContract: "Live app updated, 2-min demo recorded, README reads like a crisp case study.",
    binit: [{ tag: "core", text: "Final full eval rerun, README case study (problem → v1 → v2 → metrics → lessons), 2-min demo video" }],
    arman: [
      { tag: "core", text: "UI polish (feedback thumbs, citations, error states, mobile view) + final redeploy" },
      { tag: "know", text: "Quick STT/TTS audio demo (optional)" }
    ],
    merged: "Portfolio freeze + **45-min Week 4 Swap Test**.",
    interviewAngle: "Recruiters spend 20 seconds on GitHub: lead with demo GIF, live link, and eval table.",
    doneCriteria: ["2-min Loom/screen demo recorded", "Final benchmark row copied to README", "Week 4 Swap Test complete"],
    docsRef: "Polish GitHub pinned repos + LinkedIn Featured section",
    jobAction: "Post your final 2-min capstone video on LinkedIn + send 3–5 tailored apps!",
    starterQuiz: [
      { question: "Pitch your capstone in 60 seconds: problem, architecture, measured impact, trade-off.", answerNote: "Practice aloud with a stopwatch — no rambling!" },
      { question: "If you had 2 more weeks, what ONE bottleneck would you upgrade next?", answerNote: "Give a concrete engineering answer backed by your latency/eval numbers." },
      { question: "Name one design decision you tried and rejected.", answerNote: "Shows real engineering judgment (e.g., dropped GraphRAG or fine-tuning after evals)." }
    ]
  },
  {
    id: "D29", code: "Day 29", phase: "Week 4 · Production & Hiring", title: "Mock Interview 1 — Tech & Live Code",
    bothCore: true, swapTest: false, milestone: "Mock 1", picksFirst: "Both",
    defaultContract: "Strict interview clock, camera on, no peeking. Log every stumble right after.",
    binit: [{ tag: "core", text: "Interview Arman: 30m Python/SQL + 30m live AI code (chunker/retriever/agent) + 30m ML/DL/LLM" }],
    arman: [{ tag: "core", text: "Interview Binit: 30m Python/SQL + 30m live AI code (chunker/retriever/agent) + 30m ML/DL/LLM" }],
    merged: "Shared weak-spots cheat sheet + patch every stumbled explanation.",
    interviewAngle: "Think aloud clearly when coding; ask clarifying constraints before writing line 1.",
    doneCriteria: ["Both completed full 90-min timed mock", "Top 5 weak answers written down & re-explained cleanly", "3–5 apps sent"],
    docsRef: "Your own `STAR Bugs` & `Teach-Back` Quiz Banks",
    jobAction: "Send 3–5 tailored applications + reply to recruiter screens promptly.",
    starterQuiz: [
      { question: "Live code: write a chunker with `chunk_size` and `overlap` handling empty text cleanly.", answerNote: "Check step = `chunk_size - overlap`, validate `overlap < chunk_size`." },
      { question: "Live SQL: find top 3 users by total token cost in the last 7 days.", answerNote: "`WHERE`, `GROUP BY user_id`, `ORDER BY SUM(cost) DESC LIMIT 3`." },
      { question: "Explain self-attention from memory including shape dimensions.", answerNote: "`(B,T,d) -> Q,K,V -> QK^T/sqrt(d_k) -> mask -> softmax -> @ V`." }
    ]
  },
  {
    id: "D30", code: "Day 30", phase: "Week 4 · Production & Hiring", title: "Mock Interview 2 — Systems & Blitz",
    bothCore: true, swapTest: false, milestone: "Graduation!", picksFirst: "Both",
    defaultContract: "3 polished STAR stories drawn from your real STAR Bugs tab + crisp 2-min pitch.",
    binit: [{ tag: "core", text: "Interview Arman: 30m RAG/agents/evals/security + 30m system design + 20m STAR + 2m pitch" }],
    arman: [{ tag: "core", text: "Interview Binit: 30m RAG/agents/evals/security + 30m system design + 20m STAR + 2m pitch" }],
    merged: "Final resume swap, polished pitch, big application + referral outreach push!",
    interviewAngle: "Keep applying 3–5/day post-Day 30 until offers are signed — never stop momentum.",
    doneCriteria: ["Both nailed 2-min pitch + 3 STAR bug stories", "Every ❌ item in Roadmap cleared", "Big outreach & referral wave sent!"],
    docsRef: "Your live Capstone URL + Job Hub Applications Pipeline",
    jobAction: "GRADUATION BLITZ: 10 tailored apps + 5 warm referral requests each!",
    starterQuiz: [
      { question: "Design a multi-tenant internal company RAG copilot for 50k employees.", answerNote: "Ingestion queue, ACLs in query, hybrid+rerank, prompt cache, Redis, eval flywheel, fallback LLM, PII redaction." },
      { question: "Tell me about a time a technical approach failed and you pivoted.", answerNote: "Pull straight from your STAR Bugs tab with exact metrics!" },
      { question: "Why should we hire you over someone with a CS master's who only did tutorials?", answerNote: "Cite shipped live URL, measured eval/latency numbers, tests, security red-team & daily PR velocity." }
    ]
  }
];

export const READINESS_ITEMS: ReadinessItem[] = [
  { id: "r1", cat: "Engineering & Data", text: "Write clean, typed, async Python with pytest tests and mocked external calls" },
  { id: "r2", cat: "Engineering & Data", text: "Use Git PRs, code review, uv, Docker, and GitHub Actions CI" },
  { id: "r3", cat: "Engineering & Data", text: "Write SQL (JOIN, GROUP BY, indexes) & enforce read-only access for text-to-SQL" },
  { id: "r4", cat: "Engineering & Data", text: "Explain cosine similarity, gradient descent, bias-variance, overfitting, F1, ROC-AUC" },
  { id: "r5", cat: "LLMs & Prompting", text: "Train/eval a PyTorch loop & explain self-attention, Q/K/V, causal masking, KV cache" },
  { id: "r6", cat: "LLMs & Prompting", text: "Explain temp/top-p/top-k, context window, TTFT/ITL, reasoning vs fast models" },
  { id: "r7", cat: "LLMs & Prompting", text: "Design versioned prompts structured for prompt caching & token budgets" },
  { id: "r8", cat: "LLMs & Prompting", text: "Return validated Pydantic structured JSON with retries, fallbacks, timeouts, cost log" },
  { id: "r9", cat: "RAG & Search", text: "Ingest messy PDFs (tables/layout/OCR), chunk with metadata, dedup & re-index safely" },
  { id: "r10", cat: "RAG & Search", text: "Implement hybrid search (BM25 + dense pgvector) with RRF & cross-encoder reranking" },
  { id: "r11", cat: "RAG & Search", text: "Enforce document-level ACL / multi-tenant filtering before returning chunks" },
  { id: "r12", cat: "RAG & Search", text: "Explain embedding-model drift and when to re-index" },
  { id: "r13", cat: "Evaluation", text: "Build a golden dataset (25–30+ items) & measure recall@k, MRR, NDCG, faithfulness" },
  { id: "r14", cat: "Evaluation", text: "Spot LLM-as-judge biases and wire a small CI regression eval gate" },
  { id: "r15", cat: "Evaluation", text: "Evaluate agents on tool-call accuracy, trajectory, completion rate & cost/task" },
  { id: "r16", cat: "Evaluation", text: "Explain how user feedback/traces feed back into regression datasets" },
  { id: "r17", cat: "Agents & MCP", text: "Build a stateful LangGraph workflow with routing, loops, checkpoints & HITL" },
  { id: "r18", cat: "Agents & MCP", text: "Enforce max steps, timeouts, tool validation, and cost caps on an agent loop" },
  { id: "r19", cat: "Agents & MCP", text: "Build and connect a basic MCP server (tools/resources + auth considerations)" },
  { id: "r20", cat: "Production & Security", text: "Explain SFT vs LoRA/QLoRA vs RAG, plus DPO/RLHF/RLVR at a high level" },
  { id: "r21", cat: "Production & Security", text: "Compare local vs hosted inference on TTFT, tokens/sec, memory, and cost" },
  { id: "r22", cat: "Production & Security", text: "Ship FastAPI backend with SSE streaming, JWT/API-key auth, rate limits & logs" },
  { id: "r23", cat: "Production & Security", text: "Deploy a Dockerized app publicly with health checks, rollback plan & live UI" },
  { id: "r24", cat: "Production & Security", text: "Defend against prompt injection, tool misuse, PII leakage & committed secrets" },
  { id: "r25", cat: "Production & Security", text: "Trace LLM calls, latency, tokens, and costs in Langfuse (or equivalent)" },
  { id: "r26", cat: "Production & Security", text: "Walk through an AI system design (scaling, caching, routing, SLAs, failures)" },
  { id: "r27", cat: "Production & Security", text: "Deliver a crisp 2-min capstone pitch + 3 STAR stories from real bugs" },
  { id: "r28", cat: "Production & Security", text: "Pass a live Python/SQL + mini-RAG/agent coding round without freezing" }
];
