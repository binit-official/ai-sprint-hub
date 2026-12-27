import type { ProjectDefinition } from "../types";

export const PROJECTS: ProjectDefinition[] = [
  {
    id: "docguard",
    kind: "project",
    tier: "Flagship #1 · Must Ship",
    name: "DocGuard AI — Multi-Tenant Enterprise RAG Copilot",
    tagline: "Permission-safe PDF/table/chart Q&A platform with verified inline citations, CI eval gating, and full observability.",
    whyNotGeneric: "99% of resumes say 'built a PDF chatbot with LangChain'. DocGuard proves production engineering: pre-retrieval RBAC/tenant isolation, hybrid BM25+pgvector RRF, cross-encoder reranking, VLM table parsing, SHA-256 incremental re-indexing, PII redaction, Langfuse tracing, and automated eval regressions.",
    builtOnDays: "Days 14–17, 21, 25, 27–28",
    stack: ["FastAPI", "Postgres + pgvector", "Hybrid BM25/RRF", "Cross-Encoder", "VLM", "JWT/RBAC", "PII Redaction", "Langfuse", "Docker", "GitHub Actions"],
    steps: [
      { id: "dg-1", text: "Layout-aware PDF ingestion (tables/page nums) + VLM chart extraction + SHA-256 dedup" },
      { id: "dg-2", text: "Hybrid BM25 + pgvector HNSW search fused via RRF + cross-encoder reranker" },
      { id: "dg-3", text: "Pre-retrieval tenant_id + RBAC ACL filtering verified with cross-tenant isolation pytest" },
      { id: "dg-4", text: "Grounded SSE streaming answers with validated [doc:page] citations & 'I don't know' fallback" },
      { id: "dg-5", text: "50 golden Q&A eval suite (Recall@k, MRR, nDCG, Faithfulness) + CI regression gate" },
      { id: "dg-6", text: "PII redaction + audit logs + Langfuse tracing + 10-attack red-team report" },
      { id: "dg-7", text: "Public HTTPS deployment, streaming UI, architecture diagram & 2-min demo video" }
    ],
    resumeBullets: [
      "Engineered DocGuard AI, a multi-tenant RAG copilot (FastAPI, Postgres/pgvector, Docker) with pre-retrieval RBAC filtering, hybrid BM25+vector RRF, and cross-encoder reranking — lifting Recall@5 from [X]% to [Y]% and faithfulness to [Z]% on a 30+ golden eval suite.",
      "Hardened production reliability with SHA-256 incremental re-indexing, deterministic citation validation, PII redaction prior to Langfuse tracing, and automated GitHub Actions CI eval gates; patched 10/10 red-team prompt-injection and cross-tenant attacks."
    ]
  },
  {
    id: "sentinel-ops",
    kind: "agent",
    tier: "Flagship #2 · High Demand",
    name: "Sentinel Ops — On-Call Incident & Root-Cause Agent",
    tagline: "Stateful LangGraph agent that investigates simulated service outages across logs, metrics DB, and runbooks — pausing for human approval before proposing rollback.",
    whyNotGeneric: "Hiring managers love agents that mirror real engineering workflows. Sentinel combines tool safety, MCP tool discovery, checkpointed human-in-the-loop interrupts, bounded step/cost budgets, and trajectory evals — NOT a toy web-search bot.",
    builtOnDays: "Days 18–20, 27",
    stack: ["LangGraph", "MCP Server", "SQLite/Postgres (RO)", "Runbook RAG", "Checkpointing", "HITL Interrupts", "Pydantic", "Agent Evals"],
    steps: [
      { id: "so-1", text: "Generate 3 realistic outage datasets (bad deploy 5xx spike, DB pool exhaustion, rate-limit storm)" },
      { id: "so-2", text: "Expose log-search & runbook-search tools via a custom typed MCP server" },
      { id: "so-3", text: "Build LangGraph workflow: triage → inspect logs → query metrics → match runbook → draft RCA" },
      { id: "so-4", text: "Enforce max_steps, per-tool timeout, USD budget cap & HITL interrupt() before remediation step" },
      { id: "so-5", text: "Run 10-scenario agent eval measuring tool accuracy, steps taken, RCA correctness & cost/incident" },
      { id: "so-6", text: "Save generated Markdown Incident Postmortem + clean Mermaid execution trace in README" }
    ],
    resumeBullets: [
      "Built Sentinel Ops, a stateful LangGraph incident-response agent integrated with a custom MCP server, read-only metrics DB, and runbook RAG — diagnosing simulated production outages with [X]% RCA accuracy within an average of [Y] tool steps ($[Z]/incident).",
      "Implemented bounded step/cost guardrails, SQLite/Postgres checkpointing, and human-in-the-loop interrupts before remediation proposals, preventing runaway loops and unauthorized actions."
    ]
  },
  {
    id: "metriclens",
    kind: "agent",
    tier: "Industry Agent #3 · Practical",
    name: "MetricLens — Read-Only Text-to-SQL & BI Analytics Agent",
    tagline: "Natural-language business analytics agent that queries Postgres safely, generates validated chart specs, and blocks SQL injection.",
    whyNotGeneric: "Every company asks 'how do you make text-to-SQL safe?'. MetricLens answers with real proof: SELECT-only DB role, table allowlist, AST validation, mandatory LIMIT/timeout, self-healing error feedback, and an adversarial test suite.",
    builtOnDays: "Days 2, 13, 19, 25",
    stack: ["Postgres (RO Role)", "sqlparse / AST Check", "Pydantic Chart Schema", "FastAPI", "Streamlit/Recharts", "pytest Security Suite"],
    steps: [
      { id: "ml-1", text: "Seed realistic SaaS Postgres schema (users, subscriptions, invoices, events — 10k+ rows)" },
      { id: "ml-2", text: "Create strict SELECT-only DB user + table allowlist + 3s statement timeout + forced LIMIT 100" },
      { id: "ml-3", text: "Build schema-grounded SQL generator with 1-shot retry when Postgres returns a syntax error" },
      { id: "ml-4", text: "Return validated Pydantic JSON containing SQL, table preview, chart spec & concise insight" },
      { id: "ml-5", text: "Write pytest suite blocking 10 SQL-injection / DROP / DELETE / schema-exfiltration attacks" }
    ],
    resumeBullets: [
      "Developed MetricLens, a safe text-to-SQL analytics agent over Postgres featuring a SELECT-only DB role, table allowlist, query timeout, and forced LIMIT caps — passing 10/10 adversarial SQL-injection tests in pytest CI.",
      "Added error-aware SQL self-correction and strict Pydantic chart-spec validation, converting natural-language business questions into auditable SQL, visualizations, and executive summaries."
    ]
  },
  {
    id: "patchpilot",
    kind: "agent",
    tier: "Industry Agent #4 · Meta / DevTools",
    name: "PatchPilot — Autonomous PR Review & Eval Gate Bot",
    tagline: "GitHub Action agent that inspects pull-request diffs for leaked secrets, PII, missing tests, and prompt regressions before merge.",
    whyNotGeneric: "It lives inside real GitHub workflows and shows you understand AI-assisted software delivery, deterministic checks + LLM judgment, structured JSON comments, and regression blocking — huge standout on GitHub!",
    builtOnDays: "Days 2, 12–13, 17, 27",
    stack: ["GitHub Actions", "GitHub REST API", "Pydantic Structured Output", "Regex/AST Rules", "Prompt Eval Gate", "Python"],
    steps: [
      { id: "pp-1", text: "Fetch PR diff via GitHub API inside a GitHub Actions workflow triggered on pull_request" },
      { id: "pp-2", text: "Run deterministic scanners first (API keys/secrets, bare excepts, missing pytest updates, f-string SQL)" },
      { id: "pp-3", text: "Send compact diff + rule findings to LLM returning strict ReviewReport JSON (severity, file, line, fix)" },
      { id: "pp-4", text: "Trigger mini golden eval subset automatically when files under prompts/ or retrieval/ change" },
      { id: "pp-5", text: "Post clean summary comment on a real PR in your repo and screenshot it for README" }
    ],
    resumeBullets: [
      "Created PatchPilot, a GitHub Actions PR-review agent combining deterministic secret/SQL scanners with Pydantic-validated LLM reviews to flag security risks, missing tests, and prompt regressions directly on pull requests.",
      "Integrated conditional golden-eval gating whenever prompt or retrieval modules change, catching accuracy regressions pre-merge while keeping CI runs fast and under $[X]/PR."
    ]
  },
  {
    id: "routebench",
    kind: "project",
    tier: "Systems Project #5 · Backend Edge",
    name: "RouteBench — LLM Cost Router, Cache & Fallback Gateway",
    tagline: "OpenAI-compatible FastAPI proxy that routes simple queries to cheap/local models, caches repeats, trips circuit breakers on outages, and benchmarks TTFT/cost.",
    whyNotGeneric: "Most candidates only call one API. RouteBench proves systems maturity: latency budgets, circuit breakers, prefix/semantic caching, provider abstraction, and hard cost-per-1M-tokens numbers.",
    builtOnDays: "Days 11, 13, 24, 26",
    stack: ["FastAPI", "Redis / Semantic Cache", "Ollama", "Hosted LLM API", "Circuit Breaker", "Prometheus/JSON Logs", "Benchmark Harness"],
    steps: [
      { id: "rb-1", text: "Expose drop-in OpenAI-compatible `/v1/chat/completions` streaming SSE endpoint" },
      { id: "rb-2", text: "Add complexity router: simple → local Ollama / mini model; complex → frontier/reasoning model" },
      { id: "rb-3", text: "Add Redis exact/semantic cache with safe high cosine threshold (≥0.95) & hit-rate counter" },
      { id: "rb-4", text: "Implement provider circuit breaker, idempotency keys & model versioning header" },
      { id: "rb-5", text: "Run 50-request benchmark comparing no-cache vs routed+cached + GPU vs API break-even cost/1K reqs" }
    ],
    resumeBullets: [
      "Built RouteBench, an OpenAI-compatible FastAPI LLM gateway with complexity-based routing, semantic caching, and provider circuit-breaker fallbacks — cutting simulated API spend by [X]% and cache-hit TTFT to <[Y]ms.",
      "Benchmarked local Ollama vs hosted inference across TTFT, inter-token latency, throughput (tokens/sec), and cost per 1M tokens to guide production routing SLAs."
    ]
  },
  {
    id: "schematune",
    kind: "project",
    tier: "ML Differentiator #6 · Optional",
    name: "SchemaTune — QLoRA Small-Model JSON Extractor",
    tagline: "Fine-tuned 1–3B open model (Unsloth/PEFT QLoRA) turning messy invoices/resumes into strict JSON, honestly benchmarked against prompting & frontier API.",
    whyNotGeneric: "Instead of blindly fine-tuning everything, you show real ML science: dataset curation, chat-template discipline, QLoRA on Colab free GPU, schema pass-rate eval, and an honest cost/latency verdict on when fine-tuning actually beats prompting.",
    builtOnDays: "Day 23",
    stack: ["PyTorch", "Hugging Face PEFT", "TRL", "QLoRA (NF4)", "Unsloth / Colab T4", "Pydantic Eval"],
    steps: [
      { id: "st-1", text: "Curate & deduplicate 300+ messy invoice/resume → strict JSON training pairs (with held-out 50 test set)" },
      { id: "st-2", text: "Apply exact model chat template & train QLoRA adapter (r=16, 4-bit NF4) on Colab T4" },
      { id: "st-3", text: "Evaluate 3 configs on held-out 50: base 3B zero-shot vs QLoRA 3B vs hosted frontier API" },
      { id: "st-4", text: "Measure JSON validity %, exact field F1, latency/doc, and cost per 10,000 documents" },
      { id: "st-5", text: "Publish honest conclusion in README: exact crossover volume where fine-tuning beats API" }
    ],
    resumeBullets: [
      "Fine-tuned a [1–3B] open-weight LLM with 4-bit NF4 QLoRA (PEFT/TRL) on 300+ curated extraction examples, raising strict Pydantic JSON validity from [X]% to [Y]% and field F1 to [Z]% on a held-out test set.",
      "Published an honest cost-accuracy benchmark comparing fine-tuned local inference against prompted frontier APIs, quantifying break-even volume for self-hosting."
    ]
  }
];

export interface HiringEdgeItem {
  id: string;
  title: string;
  why: string;
}

export const HIRING_EDGE_ITEMS: HiringEdgeItem[] = [
  { id: "he-dsa", title: "Easy/Medium DSA Reps (20+ problems)", why: "Covers the blind spot many product companies still test: hashmaps, sliding window, binary search, stacks, BFS/DFS, basic DP." },
  { id: "he-cloud", title: "Cloud Basics: AWS / GCP (S3/GCS, IAM, Secret Manager, Cloud Run/ECS)", why: "Know where PDFs live (object storage), least-privilege IAM roles, VPC/private DBs, and secret rotation." },
  { id: "he-ab", title: "A/B Testing, Shadow Deployments & Feature Flags", why: "How real teams safely roll out a new prompt, embedding model, or reranker to 5% traffic before 100%." },
  { id: "he-sql", title: "Timed SQL Drill (10 queries incl. window functions & CTEs)", why: "ROW_NUMBER, RANK, LAG/LEAD, self-joins, indexing basics — frequently tested in startup & analytics screens." },
  { id: "he-users", title: "Get 3–5 Real People to Test Your Live Capstone & Log Feedback", why: "Turning real user bug reports/thumbs-down into eval cases is an unforgettable interview story." },
  { id: "he-outreach", title: "50+ Tailored Applications + 15 Warm Engineer/Founder Referrals", why: "Skills get you through interviews; consistent outreach + live demo links get you INTO interviews." }
];
