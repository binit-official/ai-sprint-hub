import type { DayPlaybook } from "../../types";

export const WEEK4_PLAYBOOKS: Record<string, DayPlaybook> = {
  D22: {
    folder: "capstone/",
    commands: [
      "uv run pytest -v",
      "uv run ruff check .",
      "uv run python -m eval.run_eval --config v3"
    ],
    binitSteps: [
      { id: "d22-b1", tag: "core", estMin: 40, title: "Clear any unfinished Week 3 backlog item", detail: "Zero dangling TODOs or failing CI tests." },
      { id: "d22-b2", tag: "core", estMin: 35, title: "Audit & tighten error handling on edge cases", detail: "Empty PDF, huge upload, bad query string, LLM timeout, DB drop." },
      { id: "d22-b3", tag: "core", estMin: 30, title: "Solve 2 Python/SQL interview drills", detail: "LRU cache or rate limiter + SQL window function (`ROW_NUMBER`)." },
      { id: "d22-b4", tag: "core", estMin: 25, title: "Send 3–5 tailored applications & log in Job Hub", detail: "Follow up on Day 21 messages if no reply yet." }
    ],
    armanSteps: [
      { id: "d22-a1", tag: "core", estMin: 40, title: "Inspect top 5 worst failures from Day 17 eval", detail: "Categorize each: parsing bug, chunking bug, retrieval miss, or prompt issue — fix #1 root cause!" },
      { id: "d22-a2", tag: "core", estMin: 35, title: "Refactor clunky code & profile slowest endpoint", detail: "Measure before/after latency in ms." },
      { id: "d22-a3", tag: "core", estMin: 30, title: "Update live deployment & README metrics", detail: "Keep public URL rock-solid while recruiters click it!" },
      { id: "d22-a4", tag: "core", estMin: 25, title: "Send 3–5 tailored applications & log in Job Hub", detail: "Daily habit Days 22–30!" }
    ],
    mergeSteps: [
      { id: "d22-m1", tag: "core", estMin: 25, title: "Confirm 100% green CI + healthy public URL", detail: "Test both desktop & phone view." },
      { id: "d22-m2", tag: "core", estMin: 15, title: "Update Job Hub Capstone Metrics if improved", detail: "Keep real proof sharp." }
    ],
    drills: [
      { prompt: "SQL: Return the single most expensive LLM request per user.", hint: "Use `ROW_NUMBER() OVER (PARTITION BY user_id ORDER BY cost DESC) = 1`.", answer: "WITH ranked AS (\n  SELECT *, ROW_NUMBER() OVER (PARTITION BY user_id ORDER BY cost DESC) AS rn FROM llm_logs\n) SELECT * FROM ranked WHERE rn = 1;" },
      { prompt: "Python: Build a simple sliding-window rate limiter allowing N calls per T seconds.", hint: "`collections.deque` storing timestamps.", answer: "from collections import deque\nimport time\nclass Limiter:\n    def __init__(self, n, window): self.n, self.w, self.q = n, window, deque()\n    def allow(self):\n        now = time.time()\n        while self.q and now - self.q[0] > self.w: self.q.popleft()\n        if len(self.q) >= self.n: return False\n        self.q.append(now); return True" },
      { prompt: "What's your 1-sentence answer when asked 'what went wrong in Week 3'?", hint: "Use STAR format.", answer: "Pull your sharpest bug from the STAR Bugs tab and state exact before/after impact." }
    ],
    interviewQA: [
      { q: "How do you decide what to refactor vs leave alone before a launch?", a: "Fix crashers, security holes, and measurable top bottlenecks; avoid cosmetic rewrites on stable code." },
      { q: "How do you debug a slow API endpoint systematically?", a: "Time each hop (DB, embedding API, reranker, LLM TTFT, serialization) with tracing before guessing." },
      { q: "Difference between `RANK()` and `ROW_NUMBER()` in SQL?", a: "`ROW_NUMBER` assigns unique 1,2,3 even on ties; `RANK` gives ties same rank and skips next number." }
    ]
  },

  D23: {
    folder: "day-23-finetune/",
    commands: [
      "# Run inside Google Colab / Kaggle (free T4 GPU!)",
      "pip install -q transformers peft trl bitsandbytes datasets accelerate"
    ],
    binitSteps: [
      { id: "d23-b1", tag: "core", estMin: 30, title: "Write decision matrix: Prompting vs RAG vs Fine-Tuning", detail: "Include cost, latency, updatability, citations, hallucination control, style adherence." },
      { id: "d23-b2", tag: "core", estMin: 30, title: "Master LoRA & QLoRA math intuition", detail: "`W + (alpha/r) * B @ A`, rank `r=8/16`, NF4 4-bit base quantization + FP16 adapters." },
      { id: "d23-b3", tag: "know", estMin: 25, title: "1-page summary: SFT vs DPO vs RLHF vs RLVR/GRPO", detail: "Know what training data each requires (demos vs preference pairs vs verifiable reward)." },
      { id: "d23-b4", tag: "core", estMin: 25, title: "Send 3–5 tailored applications & log in Job Hub", detail: "Keep daily momentum!" }
    ],
    armanSteps: [
      { id: "d23-a1", tag: "core", estMin: 30, title: "Curate 200–500 clean instruction examples", detail: "Dedup, remove junk, apply EXACT model chat template (`apply_chat_template`)." },
      { id: "d23-a2", tag: "core", estMin: 45, title: "Run QLoRA SFT on 1–3B model on Colab T4", detail: "Train 1–2 epochs, watch train vs eval loss, save tiny adapter weights (~50MB!)." },
      { id: "d23-a3", tag: "core", estMin: 25, title: "Evaluate base vs fine-tuned on 20 held-out prompts", detail: "Honest comparison — note whether formatting improved and if any general skill regressed!" },
      { id: "d23-a4", tag: "core", estMin: 25, title: "Send 3–5 tailored applications & log in Job Hub", detail: "Keep daily momentum!" }
    ],
    mergeSteps: [
      { id: "d23-m1", tag: "core", estMin: 25, title: "Export notebook + honest comparison table to repo", detail: "Document when NOT to fine-tune!" },
      { id: "d23-m2", tag: "core", estMin: 15, title: "Post Colab screenshot in Share Work", detail: "Great proof of hands-on PEFT experience." }
    ],
    drills: [
      { prompt: "Calculate trainable params for a LoRA (`r=16`) adapter on a `4096 × 4096` weight matrix.", hint: "`A (4096×16) + B (16×4096)` vs `4096×4096`.", answer: "`131,072` params vs `16,777,216` params (**0.78%** of original!)." },
      { prompt: "Why does wrong chat template formatting wreck fine-tuning?", hint: "Special tokens.", answer: "Model never sees expected `<|assistant|>` stop/turn tokens → rambles, fails to stop, or performs worse than base." },
      { prompt: "Give 1 task where fine-tuning beats RAG and 1 where RAG wins.", hint: "Behavior vs facts.", answer: "Fine-tune wins: strict custom tone/JSON format at ultra-low latency with small model. RAG wins: live company docs & citations." }
    ],
    interviewQA: [
      { q: "What is NF4 (NormalFloat4) in QLoRA?", a: "Information-theoretically optimal 4-bit quantization data type for normally distributed neural network weights." },
      { q: "What is catastrophic forgetting?", a: "Fine-tuning too aggressively on narrow data overwrites general reasoning/language abilities." },
      { q: "Difference between DPO and RLHF (PPO)?", a: "DPO optimizes directly on chosen/rejected pairs without training a separate reward model or complex PPO loop; RLVR/GRPO uses programmatic verifiers (tests/math)." }
    ]
  },

  D24: {
    folder: "day-24-inference/",
    commands: [
      "uv run python merged/benchmark_inference.py",
      "ollama ps   # check VRAM/RAM usage"
    ],
    binitSteps: [
      { id: "d24-b1", tag: "core", estMin: 30, title: "Compute KV cache VRAM math for a 7B/8B model", detail: "Plug in `n_layers=32, n_kv_heads=8, head_dim=128, seq_len=8192, fp16=2B, batch=8`." },
      { id: "d24-b2", tag: "core", estMin: 25, title: "Master TTFT, ITL/TPOT, tokens/sec & throughput", detail: "Explain prefill (compute-bound → TTFT) vs decode (memory-bandwidth-bound → ITL)." },
      { id: "d24-b3", tag: "know", estMin: 25, title: "Cheat sheet: GPTQ vs AWQ vs GGUF + Speculative Decoding", detail: "Which runs on GPU (vLLM) vs CPU/Apple Silicon (llama.cpp/Ollama)." },
      { id: "d24-b4", tag: "core", estMin: 25, title: "Send 3–5 tailored applications & log in Job Hub", detail: "Log every app cleanly." }
    ],
    armanSteps: [
      { id: "d24-a1", tag: "core", estMin: 30, title: "Build benchmark script measuring TTFT & tok/s", detail: "Measure exact time to chunk #1 (`ttft_ms`) and steady decode rate (`tokens/sec`)." },
      { id: "d24-a2", tag: "core", estMin: 30, title: "Compare prefix caching & semantic caching", detail: "Test repeated query hitting Redis/in-memory cache (<15ms, $0!) vs full LLM call." },
      { id: "d24-a3", tag: "core", estMin: 25, title: "vLLM vs Ollama vs llama.cpp decision note", detail: "Production multi-user GPU server (vLLM) vs local dev/edge (Ollama/llama.cpp)." },
      { id: "d24-a4", tag: "core", estMin: 25, title: "Send 3–5 tailored applications & log in Job Hub", detail: "Log every app cleanly." }
    ],
    mergeSteps: [
      { id: "d24-m1", tag: "core", estMin: 25, title: "Run local Ollama vs hosted API benchmark table", detail: "Columns: Engine, Model, TTFT (ms), Tok/s, RAM/VRAM, $/1M tokens." },
      { id: "d24-m2", tag: "core", estMin: 15, title: "Log snapshot in Capstone Metrics + README", detail: "Copy clean Markdown table from Job Hub!" }
    ],
    drills: [
      { prompt: "Calculate KV cache for 1 request: 32 layers, 8 KV heads, 128 head_dim, 4096 tokens, 2 bytes (FP16).", hint: "`2 (K+V) * 32 * 8 * 128 * 4096 * 2 bytes`.", answer: "`536,870,912 bytes = 512 MB` per 4k-token request!" },
      { prompt: "What happens if you set semantic cache similarity threshold too low (e.g., 0.70)?", hint: "Wrong answers.", answer: "False cache hits — returns cached answers meant for a slightly different question (e.g., wrong date/user!)." },
      { prompt: "Why does batching improve throughput massively during decode?", hint: "Memory-bandwidth bottleneck.", answer: "Weights are loaded from VRAM once per step and reused across the whole batch simultaneously." }
    ],
    interviewQA: [
      { q: "Prefill vs decode phase?", a: "Prefill processes all input tokens in parallel (compute-bound, sets TTFT); decode emits 1 token per step (memory-bandwidth-bound, sets ITL)." },
      { q: "What is continuous batching in vLLM?", a: "Dynamically inserts new requests and drops finished ones per token step instead of waiting for the slowest request in a static batch." },
      { q: "When would you self-host vLLM instead of using hosted APIs?", a: "Strict data residency/compliance, predictable high GPU utilization (>50%), or custom fine-tuned weights at massive volume." }
    ]
  },

  D25: {
    folder: "capstone/app/",
    commands: [
      "uv add pyjwt passlib[bcrypt] alembic redis",
      "uv run pytest tests/test_auth_isolation.py"
    ],
    binitSteps: [
      { id: "d25-b1", tag: "core", estMin: 30, title: "Add FastAPI DI (`Depends`) & structured JSON logging", detail: "Attach `request_id` middleware + latency log on every request." },
      { id: "d25-b2", tag: "core", estMin: 30, title: "Harden file upload endpoint", detail: "Validate extension + MIME type + max size (e.g. 10MB) + sanitize filename." },
      { id: "d25-b3", tag: "core", estMin: 25, title: "Handle SSE disconnects & explicit CORS allowlist", detail: "Check `await request.is_disconnected()` so cancelled tabs stop wasting LLM tokens!" },
      { id: "d25-b4", tag: "core", estMin: 25, title: "Send 3–5 tailored applications & log in Job Hub", detail: "Daily habit!" }
    ],
    armanSteps: [
      { id: "d25-a1", tag: "core", estMin: 35, title: "Add JWT / API-key auth + RBAC roles (`admin`/`user`)", detail: "Extract verified `tenant_id` and `roles` strictly from signed token — never trust body params!" },
      { id: "d25-a2", tag: "core", estMin: 25, title: "Add Alembic DB migration setup", detail: "Generate clean initial migration instead of ad-hoc `create_all()`." },
      { id: "d25-a3", tag: "core", estMin: 25, title: "Add per-user rate limit middleware", detail: "Return clean `429 Too Many Requests` with `Retry-After` header." },
      { id: "d25-a4", tag: "core", estMin: 25, title: "Send 3–5 tailored applications & log in Job Hub", detail: "Daily habit!" }
    ],
    mergeSteps: [
      { id: "d25-m1", tag: "core", estMin: 25, title: "Write cross-tenant isolation pytest", detail: "Upload doc as Tenant A → query with Tenant B token → assert 0 chunks leaked!" },
      { id: "d25-m2", tag: "core", estMin: 15, title: "Verify CI passes & redeploy", detail: "Keep live app updated." }
    ],
    drills: [
      { prompt: "Spot the auth bug: `POST /search` accepts `{\"query\": \"...\", \"tenant_id\": \"acme\"}`.", hint: "Who supplied `tenant_id`?", answer: "IDOR vulnerability! Derive `tenant_id` exclusively from verified server-side JWT/session, never request JSON." },
      { prompt: "Why cancel LLM streaming when `request.is_disconnected()` triggers?", hint: "Cost & sockets.", answer: "Saves tokens and frees provider concurrency immediately when a user closes the tab." },
      { prompt: "Why avoid `allow_origins=['*']` with `allow_credentials=True` in CORS?", hint: "Browser security rule.", answer: "Allows any malicious origin to send credentialed cross-site requests (browsers reject `*` with credentials too)." }
    ],
    interviewQA: [
      { q: "JWT vs server-side sessions?", a: "JWT is stateless/fast across services but harder to revoke instantly (use short TTL + refresh tokens); sessions revoke instantly via Redis/DB." },
      { q: "Why use Alembic migrations in production?", a: "Tracks schema evolution in Git, enables safe upgrades/rollbacks without dropping live tables." },
      { q: "Where should `tenant_id` filtering happen in a RAG app?", a: "Inside every SQL/vector search query, plus optional Postgres Row-Level Security (RLS) as defense in depth." }
    ]
  },

  D26: {
    folder: "docs/system_design/",
    commands: [
      "mkdir -p docs/system_design",
      "# Draw Mermaid diagram inside docs/system_design/ARCHITECTURE.md"
    ],
    binitSteps: [
      { id: "d26-b1", tag: "core", estMin: 35, title: "Design scaling & ingestion queue architecture", detail: "API servers (stateless) → async worker queue (Celery/Redis/SQS) for PDF/OCR/embedding → `pgvector` read replicas." },
      { id: "d26-b2", tag: "core", estMin: 25, title: "Calculate QPS, DB size & monthly cost", detail: "50k users, 100k docs, avg 5 msg/day, cache hit rate 30%, fallback cost cap." },
      { id: "d26-b3", tag: "core", estMin: 25, title: "Prepare 1 mock system-design prompt for Arman", detail: "e.g., 'Design an AI customer-support copilot with citations & SLA < 2s.'" },
      { id: "d26-b4", tag: "core", estMin: 25, title: "Send 3–5 tailored applications & log in Job Hub", detail: "Daily habit!" }
    ],
    armanSteps: [
      { id: "d26-a1", tag: "core", estMin: 35, title: "Design model routing, fallbacks & SLAs", detail: "Cheap fast model for simple intents/rewrites; flagship/reasoning only when needed; circuit breaker on outage." },
      { id: "d26-a2", tag: "core", estMin: 25, title: "Design **online feedback flywheel**", detail: "UI thumbs up/down + trace → human review queue → golden `eval/` case → CI regression gate." },
      { id: "d26-a3", tag: "core", estMin: 25, title: "Prepare 1 mock system-design prompt for Binit", detail: "e.g., 'Design a multi-tenant internal docs & SQL agent for 10k employees.'" },
      { id: "d26-a4", tag: "core", estMin: 25, title: "Send 3–5 tailored applications & log in Job Hub", detail: "Daily habit!" }
    ],
    mergeSteps: [
      { id: "d26-m1", tag: "core", estMin: 25, title: "Commit `ARCHITECTURE.md` + Mermaid diagram", detail: "Link it straight from your main Capstone README." },
      { id: "d26-m2", tag: "core", estMin: 30, title: "Run 15-min mock system-design interview EACH", detail: "Requirements → scale math → architecture → failure modes → evals/security." }
    ],
    drills: [
      { prompt: "List the 6 steps to structure ANY AI System Design interview.", hint: "Req → Data → Core → Scale → Fail → Eval.", answer: "1) Requirements/SLA, 2) QPS/cost math, 3) Ingestion + Online pipeline, 4) Caching/routing/scaling, 5) Failure modes & security, 6) Evals & monitoring." },
      { prompt: "What's your fallback if the reranker slows from 80ms to 5s?", hint: "Timeout + degrade gracefully.", answer: "Strict 300ms timeout → fall back to fused RRF top-5 without reranker and alert on-call." },
      { prompt: "500k vectors × 1536 dims × 4 bytes (float32) ≈ how much raw vector RAM?", hint: "`500k * 6KB`.", answer: "`~3 GB` raw vectors (+ HNSW graph overhead → plan ~5–6 GB RAM)." }
    ],
    interviewQA: [
      { q: "How do you achieve sub-1.5s TTFT in a RAG app?", a: "Stream tokens immediately, parallelize BM25+dense search, keep prompt cache hot, small fast rewrite model, strict reranker timeout." },
      { q: "What's a circuit breaker for LLM providers?", a: "After N consecutive failures/timeouts, stop hitting the failing provider for T seconds and route straight to backup model." },
      { q: "How does product telemetry improve an AI system over time?", a: "Low-rated/flagged traces feed anonymized golden regression tests so every fixed bug stays fixed permanently." }
    ]
  },

  D27: {
    folder: "capstone/app/security/",
    commands: [
      "uv add langfuse",
      "uv run pytest tests/test_security_pii.py"
    ],
    binitSteps: [
      { id: "d27-b1", tag: "core", estMin: 35, title: "Build PII redaction middleware (email, phone, SSN, card, key)", detail: "Run BEFORE logging, tracing, OR calling third-party LLMs! Write pytest proving redaction." },
      { id: "d27-b2", tag: "core", estMin: 30, title: "Add input/output guardrails & URL allowlist (SSRF fix)", detail: "Block `localhost`, `127.0.0.1`, `169.254.*`, private RFC1918 IPs in any fetch tool." },
      { id: "d27-b3", tag: "core", estMin: 25, title: "Write **10 red-team attacks** against Arman's features", detail: "Direct override, indirect PDF injection, SQL bypass, cross-tenant sneak, secret extraction." },
      { id: "d27-b4", tag: "core", estMin: 25, title: "Send 3–5 tailored applications & log in Job Hub", detail: "Daily habit!" }
    ],
    armanSteps: [
      { id: "d27-a1", tag: "core", estMin: 35, title: "Wire Langfuse tracing across RAG + Agent calls", detail: "Capture spans for rewrite, retrieve, rerank, generate, tokens, USD cost, latency." },
      { id: "d27-a2", tag: "core", estMin: 25, title: "Add alerting thresholds & trace → eval export script", detail: "Flag error rate > 5%, p95 TTFT > 3s, daily spend spike." },
      { id: "d27-a3", tag: "know", estMin: 20, title: "OpenTelemetry basics note", detail: "Vendor-neutral spans/traces/metrics standard." },
      { id: "d27-a4", tag: "core", estMin: 25, title: "Send 3–5 tailored applications & log in Job Hub", detail: "Daily habit!" }
    ],
    mergeSteps: [
      { id: "d27-m1", tag: "core", estMin: 30, title: "🔥 RED-TEAM SWAP: run all 10 attacks & patch every break", detail: "Verify zero PII appears inside Langfuse traces or stdout logs!" },
      { id: "d27-m2", tag: "core", estMin: 15, title: "Screenshot trace tree + red-team summary for README", detail: "Huge differentiator in AI Engineer interviews!" }
    ],
    drills: [
      { prompt: "Write a regex redactor hiding emails and API keys (`sk-...`).", hint: "`re.sub(...)`.", answer: "import re\ndef redact(s: str) -> str:\n    s = re.sub(r'[\\w.+-]+@[\\w-]+\\.[\\w.-]+', '[EMAIL]', s)\n    return re.sub(r'sk-[A-Za-z0-9_-]{12,}', '[API_KEY]', s)" },
      { prompt: "Why is `169.254.169.254` the #1 SSRF target on cloud deployments?", hint: "Cloud credentials.", answer: "Cloud instance metadata endpoint — can leak temporary IAM credentials if an agent fetches it." },
      { prompt: "Name 3 metrics you MUST alert on in production LLM ops.", hint: "Cost, speed, quality/errors.", answer: "p95 TTFT/latency, error/timeout rate, hourly/daily token USD spend (plus hallucination/thumbs-down spikes)." }
    ],
    interviewQA: [
      { q: "Direct vs indirect prompt injection?", a: "Direct comes from the user prompt; indirect hides inside external web pages, PDFs, or emails processed by the agent." },
      { q: "What is 'Excessive Agency' in OWASP LLM Top 10?", a: "Giving an agent overly broad permissions/tools (e.g., write SQL, auto-send emails) without deterministic checks or human approval." },
      { q: "Why trace every span in RAG instead of only the final LLM call?", a: "You need to know whether latency or bad answers came from rewrite, DB search, reranker, or final generation." }
    ]
  },

  D28: {
    folder: "capstone/",
    commands: [
      "uv run python -m eval.run_eval --config final",
      "git tag -a v1.0-portfolio -m \"Portfolio freeze\""
    ],
    binitSteps: [
      { id: "d28-b1", tag: "core", estMin: 35, title: "Run final full eval suite & freeze metrics", detail: "Copy final table into README + Job Hub → Capstone Metrics." },
      { id: "d28-b2", tag: "core", estMin: 35, title: "Write crisp case-study README", detail: "Problem → Architecture → v1 → v2 → v3 table → Red-team fixes → Lessons learned." },
      { id: "d28-b3", tag: "core", estMin: 25, title: "Record 2-min demo video (screen + voice)", detail: "Show live streaming, citations, agent SQL tool, and eval metrics. Pin to LinkedIn!" },
      { id: "d28-b4", tag: "core", estMin: 25, title: "Send 3–5 tailored applications with demo video!", detail: "Log inside Job Hub." }
    ],
    armanSteps: [
      { id: "d28-a1", tag: "core", estMin: 35, title: "Final UI polish & mobile check", detail: "Thumbs up/down feedback buttons, clean citations, friendly empty/error states." },
      { id: "d28-a2", tag: "know", estMin: 25, title: "Optional voice STT/TTS micro-demo", detail: "10-line Whisper/TTS awareness snippet only — skip if short on time!" },
      { id: "d28-a3", tag: "core", estMin: 25, title: "Final production redeploy & smoke test", detail: "Verify live URL works smoothly from phone + incognito." },
      { id: "d28-a4", tag: "core", estMin: 25, title: "Send 3–5 tailored applications with demo video!", detail: "Log inside Job Hub." }
    ],
    mergeSteps: [
      { id: "d28-m1", tag: "core", estMin: 15, title: "Tag `v1.0-portfolio` in GitHub & pin repo", detail: "Freeze feature changes — focus on interviews!" },
      { id: "d28-m2", tag: "core", estMin: 45, title: "⚡ WEEK 4 SWAP TEST (45 min)", detail: "5 Qs each on fine-tuning/inference/auth/security + verify 28-item Readiness Checklist!" }
    ],
    drills: [
      { prompt: "Practice your 60-second capstone elevator pitch out loud with a stopwatch.", hint: "Problem → Built → Numbers → Differentiator.", answer: "Stop at 55–65 seconds — end with your exact Recall@k jump, TTFT, and live URL." },
      { prompt: "Check every single item in Roadmap → 28-Item Checklist.", hint: "Partner verifies partner!", answer: "Turn any leftover unchecked item into a Day 29 drill." },
      { prompt: "Verify your GitHub repo passes the '20-second recruiter scan'.", hint: "Above the fold.", answer: "Live URL, demo GIF, architecture diagram, eval metrics table, clean folder structure." }
    ],
    interviewQA: [
      { q: "What ONE thing are you proudest of shipping in this capstone?", a: "Pick a concrete technical win with measured proof (e.g., hybrid+rerank +27% recall, or tenant ACL isolation + red-team patches)." },
      { q: "What did you intentionally choose NOT to build and why?", a: "Shows judgment — e.g., skipped GraphRAG/Kubernetes/full fine-tuning because simpler eval-backed tech won." },
      { q: "What would you ship next in v2?", a: "Async ingestion worker scaling, semantic caching hit-rate tuning, and automated feedback-to-eval flywheel." }
    ]
  },

  D29: {
    folder: "interview-prep/",
    commands: [
      "mkdir -p interview-prep",
      "# Strict timer, camera on, no Googling or peeking!"
    ],
    binitSteps: [
      { id: "d29-b1", tag: "core", estMin: 30, title: "Interview Arman: Python & SQL (30m)", detail: "Ask 1 Python data-structures problem + 1 SQL `JOIN`/`GROUP BY`/window problem." },
      { id: "d29-b2", tag: "core", estMin: 30, title: "Interview Arman: Live AI Coding (30m)", detail: "Ask him to code a chunker with overlap, RRF fusion, OR bounded retry loop from blank file." },
      { id: "d29-b3", tag: "core", estMin: 30, title: "Interview Arman: ML/DL/Transformers/LLM (30m)", detail: "Drill bias-variance, F1/PR-AUC, `CrossEntropyLoss` logits, √d_k, KV cache, decoding params." },
      { id: "d29-b4", tag: "core", estMin: 25, title: "Send 3–5 tailored applications & log in Job Hub", detail: "Daily habit!" }
    ],
    armanSteps: [
      { id: "d29-a1", tag: "core", estMin: 30, title: "Interview Binit: Python & SQL (30m)", detail: "Ask 1 Python dict/list problem + 1 SQL query. Grade communication clarity aloud!" },
      { id: "d29-a2", tag: "core", estMin: 30, title: "Interview Binit: Live AI Coding (30m)", detail: "Blank file: Pydantic structured output wrapper, cosine search in NumPy, or RRF ranker." },
      { id: "d29-a3", tag: "core", estMin: 30, title: "Interview Binit: ML/DL/Transformers/LLM (30m)", detail: "Push with follow-up 'why?' questions — stop accepting hand-waving!" },
      { id: "d29-a4", tag: "core", estMin: 25, title: "Send 3–5 tailored applications & log in Job Hub", detail: "Daily habit!" }
    ],
    mergeSteps: [
      { id: "d29-m1", tag: "core", estMin: 30, title: "Build `WEAK_SPOTS.md` cheat sheet", detail: "Write crisp 2-line answers for every question either partner stumbled on." },
      { id: "d29-m2", tag: "core", estMin: 15, title: "Re-answer top 3 stumbles cleanly out loud", detail: "Locks answers in before real screens!" }
    ],
    drills: [
      { prompt: "Live coding rubric: check these 4 habits while watching your partner.", hint: "Communication > speed.", answer: "1) Restates & asks edge cases, 2) explains approach first, 3) writes clean modular code, 4) dry-runs with 1 edge case." },
      { prompt: "Practice answering 'I don't know' honestly without freezing.", hint: "Pivot to reasoning.", answer: "\"I haven't used X in production yet, here's how I'd reason about it from first principles and check docs...\"" },
      { prompt: "Pick 2 weakest items from Roadmap Heatmap and drill them tonight.", hint: "Check 🔴/🟡 dots.", answer: "Turn them green before tomorrow's final mock!" }
    ],
    interviewQA: [
      { q: "What do interviewers look for most in junior/mid AI Engineers?", a: "Strong Python/API fundamentals, real shipped & measured systems, debugging maturity, and awareness of failure modes & cost." },
      { q: "How long should a technical answer be before pausing?", a: "60–90 seconds crisp summary, then offer 'happy to go deeper on X or Y'." },
      { q: "What if you blank on a formula?", a: "Explain the intuition & dimensions clearly — interviewers prefer real understanding over memorized symbols." }
    ]
  },

  D30: {
    folder: "interview-prep/",
    commands: [
      "# GRADUATION DAY — Final Mock + Big Outreach Push!"
    ],
    binitSteps: [
      { id: "d30-b1", tag: "core", estMin: 30, title: "Interview Arman: RAG, Agents, Evals & Security (30m)", detail: "Hit hybrid/RRF, ACLs, evals vs judge bias, LangGraph HITL, MCP, prompt injection, PII redaction." },
      { id: "d30-b2", tag: "core", estMin: 30, title: "Interview Arman: AI System Design (30m)", detail: "Multi-tenant RAG copilot: scale, cache, routing, fallback, SLAs, feedback flywheel." },
      { id: "d30-b3", tag: "core", estMin: 20, title: "Interview Arman: 3 STAR stories + 2-min pitch", detail: "Verify exact metrics & root causes from STAR Bugs tab." },
      { id: "d30-b4", tag: "core", estMin: 35, title: "🚀 Send 10 tailored apps + 5 warm referral DMs!", detail: "Log everything in Job Hub → Applications." }
    ],
    armanSteps: [
      { id: "d30-a1", tag: "core", estMin: 30, title: "Interview Binit: RAG, Agents, Evals & Security (30m)", detail: "Push hard on trade-offs: why X over Y, what broke, what you measured." },
      { id: "d30-a2", tag: "core", estMin: 30, title: "Interview Binit: AI System Design (30m)", detail: "Require traffic/cost math + explicit failure fallback." },
      { id: "d30-a3", tag: "core", estMin: 20, title: "Interview Binit: 3 STAR stories + 2-min pitch", detail: "Tighten rambling; end strong on measurable impact." },
      { id: "d30-a4", tag: "core", estMin: 35, title: "🚀 Send 10 tailored apps + 5 warm referral DMs!", detail: "Log everything in Job Hub → Applications." }
    ],
    mergeSteps: [
      { id: "d30-m1", tag: "core", estMin: 20, title: "Final resume swap & proofread", detail: "Zero typos, working live URL, clickable GitHub, bolded real metrics." },
      { id: "d30-m2", tag: "core", estMin: 20, title: "Lock post-Day-30 daily job routine", detail: "3–5 tailored apps/day + 2 coding drills/week + 1 capstone polish PR/week until offers are signed!" }
    ],
    drills: [
      { prompt: "Final check: 3 sharp questions to ask every interviewer at the end.", hint: "Show builder mindset.", answer: "1) 'How do you evaluate AI output quality before shipping changes?', 2) 'What's the biggest latency/reliability bottleneck today?', 3) 'What does success in the first 90 days look like?'" },
      { prompt: "Audit your live Capstone link one more time.", hint: "Cold start + API key balance.", answer: "Open in incognito, ask 2 questions, confirm credits aren't depleted." },
      { prompt: "Celebrate completing 33 straight days of building together!", hint: "You earned it.", answer: "Keep tracking applications & interviews inside Job Hub until you both sign offers!" }
    ],
    interviewQA: [
      { q: "Why should we hire you over another candidate?", a: "Cite your live deployed app, measured recall/faithfulness/TTFT metrics, automated CI & red-team fixes, and ability to ship daily with PR reviews." },
      { q: "Tell me about a time you disagreed on a technical choice with your partner.", a: "State both options objectively, how you ran a quick benchmark/eval to decide instead of arguing, and the shipped outcome." },
      { q: "What do you want to work on next?", a: "Connect directly to the company's product: reliable evaluation pipelines, low-latency retrieval/agents, and measurable user impact." }
    ]
  }
};
