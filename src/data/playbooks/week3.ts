import type { DayPlaybook } from "../../types";

export const WEEK3_PLAYBOOKS: Record<string, DayPlaybook> = {
  D15: {
    folder: "capstone/",
    commands: [
      "uv add pymupdf",
      "mkdir -p eval",
      "uv run python -m app.ingest --file eval/sample.pdf --tenant acme",
      "uv run uvicorn app.main:app --reload"
    ],
    binitSteps: [
      { id: "d15-b1", tag: "core", estMin: 30, title: "Build PDF loader with page numbers (`app/ingest.py`)", detail: "Extract text per page using PyMuPDF (`fitz`). Preserve `doc_id`, `page`, `filename`, `section`." },
      { id: "d15-b2", tag: "core", estMin: 30, title: "Add layout/table awareness + OCR fallback note", detail: "Detect empty/image-only pages (`len(text.strip()) < 30`) and log OCR fallback warning." },
      { id: "d15-b3", tag: "core", estMin: 30, title: "Implement recursive chunker with overlap", detail: "Split by `['\\n\\n', '\\n', '. ', ' ']`, target `~500` chars with `80` overlap. Test edge cases!" },
      { id: "d15-b4", tag: "core", estMin: 25, title: "Add SHA-256 content hash dedup & re-index delete", detail: "Skip unchanged docs; delete old chunks before re-inserting updated version of a doc." },
      { id: "d15-b5", tag: "core", estMin: 20, title: "Confirm exact `Chunk` contract matches Arman", detail: "`Chunk(id, doc_id, text, page, tenant_id, permissions, hash, embedding)`." }
    ],
    armanSteps: [
      { id: "d15-a1", tag: "core", estMin: 30, title: "Build pre-filtered `pgvector` retriever", detail: "Filter `WHERE tenant_id = :t AND permissions && :roles` INSIDE the SQL query before `ORDER BY embedding <=> :q`." },
      { id: "d15-a2", tag: "core", estMin: 25, title: "Pack retrieved chunks cleanly with source IDs", detail: "Format `[S1 | file.pdf p.4] ...` with token-budget cap." },
      { id: "d15-a3", tag: "core", estMin: 30, title: "Write grounded prompt + inline citation validator", detail: "Instruct LLM: answer ONLY from sources, cite `[S1]`, say 'I don't know' if missing. Validate returned citation IDs exist!" },
      { id: "d15-a4", tag: "core", estMin: 20, title: "Save `embedding_model` & version column", detail: "Document embedding drift rule: changing models requires full re-index." },
      { id: "d15-a5", tag: "core", estMin: 25, title: "Handle zero-match query gracefully", detail: "Return clean 'No authorized matching sources found' instead of hallucinating." }
    ],
    mergeSteps: [
      { id: "d15-m1", tag: "core", estMin: 25, title: "Ingest 3–5 real PDFs & ask 5 live questions", detail: "Verify citations match actual PDF pages and tenant B sees 0 chunks from tenant A." },
      { id: "d15-m2", tag: "core", estMin: 25, title: "Create first 25–30 golden Q&A pairs (`eval/golden.jsonl`)", detail: "Each row: `{id, question, expected_doc, expected_page, reference_answer}`. Log v1 baseline in Job Hub!" }
    ],
    drills: [
      { prompt: "Write a Python chunker with `size` and `overlap` validating `overlap < size`.", hint: "Advance pointer by `step = size - overlap`.", answer: "def chunk_text(text: str, size: int = 500, overlap: int = 80) -> list[str]:\n    if not text: return []\n    if overlap >= size: raise ValueError('overlap must be < size')\n    step = size - overlap\n    return [text[i:i+size] for i in range(0, len(text), step)]" },
      { prompt: "Why hash each chunk with SHA-256 before embedding?", hint: "Cost & stale duplicates.", answer: "Skips re-embedding identical text during incremental syncs — saves API cost & prevents duplicate hits." },
      { prompt: "Why must ACL filtering happen in the DB query, NOT after top-k retrieval?", hint: "Two problems!", answer: "Post-filtering drops unauthorized hits leaving <k results (or 0!), and risks accidental leakage into prompts." }
    ],
    interviewQA: [
      { q: "What are the top 4 reasons production RAG fails?", a: "Messy PDF parsing (tables/scans), bad chunking boundaries, stale/duplicate docs or drifted embeddings, and missing hybrid/permission filtering." },
      { q: "How do you reduce RAG hallucinations?", a: "Strict grounding prompt, explicit 'say I don't know' escape hatch, inline source IDs validated deterministically, and measuring faithfulness." },
      { q: "What happens if you upgrade from embedding model A to B without re-indexing?", a: "Vector spaces are incompatible — cosine similarity becomes random garbage." }
    ]
  },

  D16: {
    folder: "capstone/",
    commands: [
      "uv add rank-bm25 sentence-transformers",
      "uv run python -m app.eval_compare"
    ],
    binitSteps: [
      { id: "d16-b1", tag: "core", estMin: 30, title: "Add BM25 / Postgres Full-Text Search (`tsvector`)", detail: "Retrieve top-20 keyword candidates alongside top-20 dense candidates." },
      { id: "d16-b2", tag: "core", estMin: 25, title: "Implement Reciprocal Rank Fusion (RRF)", detail: "Fuse dense + BM25 candidate lists with `k=60`; return top-20 fused candidates." },
      { id: "d16-b3", tag: "core", estMin: 30, title: "Add query rewriting & multi-query expansion", detail: "Expand vague follow-ups ('what about its limit?') using chat history into standalone search query." },
      { id: "d16-b4", tag: "know", estMin: 15, title: "HyDE one-page note", detail: "Hypothetical Document Embeddings: when it helps (abstract Qs) vs hurts (latency, exact terms)." }
    ],
    armanSteps: [
      { id: "d16-a1", tag: "core", estMin: 35, title: "Add cross-encoder reranker (`BAAI/bge-reranker-base` / MiniLM)", detail: "Rerank fused top-20 down to top-5 chunks. Log latency added (ms)." },
      { id: "d16-a2", tag: "core", estMin: 25, title: "Implement parent-document retrieval pattern", detail: "Search small precise child chunks, return larger surrounding parent section to LLM for full context." },
      { id: "d16-a3", tag: "core", estMin: 35, title: "1 Multimodal VLM demo (chart/table page)", detail: "Render 1 PDF chart/table page as PNG → send to vision model → extract clean Markdown table into chunks!" },
      { id: "d16-a4", tag: "know", estMin: 15, title: "Self-RAG & Graph RAG awareness", detail: "1-line definition + when you would actually justify their complexity." }
    ],
    mergeSteps: [
      { id: "d16-m1", tag: "core", estMin: 30, title: "Run v1 (dense) vs v2 (hybrid+RRF) vs v3 (+rerank)", detail: "Evaluate on your 25–30 golden questions in `eval/golden.jsonl`." },
      { id: "d16-m2", tag: "core", estMin: 15, title: "Log v2 & v3 inside Job Hub → Capstone Metrics", detail: "Keep the exact numbers for your resume bullets!" }
    ],
    drills: [
      { prompt: "Write a standalone-query rewriter prompt for follow-up turn `'What about pricing?'`.", hint: "Pass last 2 turns + instruct 'return search query only'.", answer: "System: 'Rewrite the user's follow-up into a standalone search query using chat history. Output ONLY the rewritten query.'" },
      { prompt: "Calculate RRF score if doc X is rank 1 in BM25 and rank 4 in dense (`k=60`).", hint: "`1/61 + 1/64`.", answer: "`0.01639 + 0.01563 = 0.03202`" },
      { prompt: "Why NOT run a cross-encoder over all 100,000 chunks directly?", hint: "Inference cost.", answer: "Requires a full Transformer forward pass per `(query, doc)` pair — only feasible on top-20/50 shortlist." }
    ],
    interviewQA: [
      { q: "Bi-encoder vs cross-encoder?", a: "Bi-encoder embeds query and doc independently (fast offline index); cross-encoder attends jointly over both (much higher precision, slower)." },
      { q: "Why retrieve small chunks but feed larger parent context?", a: "Small chunks sharpen embedding match; parent context prevents missing surrounding sentences/headers during generation." },
      { q: "When is Graph RAG worth the cost?", a: "Complex multi-hop relationship queries across thousands of entities; overkill for standard FAQ/document lookup." }
    ]
  },

  D17: {
    folder: "eval/",
    commands: [
      "uv run python -m eval.run_eval --config v1",
      "uv run python -m eval.run_eval --config v3",
      "uv run pytest tests/test_eval_gate.py"
    ],
    binitSteps: [
      { id: "d17-b1", tag: "core", estMin: 35, title: "Implement Recall@k, MRR & NDCG from scratch", detail: "Verify unit tests against hand-computed examples." },
      { id: "d17-b2", tag: "core", estMin: 25, title: "Compute Context Precision & Recall", detail: "Measure whether retrieved chunks actually contain the needed fact without noise." },
      { id: "d17-b3", tag: "core", estMin: 30, title: "Expand golden set to 30+ items (include hard Qs)", detail: "Include 3 unanswerable questions (expected output: 'I don't know'!)." },
      { id: "d17-b4", tag: "core", estMin: 20, title: "Generate 10 synthetic draft Q&As & manually prune bad ones", detail: "Never trust synthetic eval sets blindly — human-verify!" }
    ],
    armanSteps: [
      { id: "d17-a1", tag: "core", estMin: 35, title: "Build LLM-as-judge scorer (faithfulness + relevancy)", detail: "Return strict Pydantic `{score: 1..5, reason: str}` for every answer." },
      { id: "d17-a2", tag: "core", estMin: 25, title: "Test & document 3 LLM-as-judge biases", detail: "Position bias (swap A/B order!), verbosity bias, self-preference bias." },
      { id: "d17-a3", tag: "core", estMin: 25, title: "Check RAGAS / DeepEval conceptual mapping", detail: "Compare their faithfulness/relevancy definitions with your own scorer." },
      { id: "d17-a4", tag: "know", estMin: 15, title: "BLEU/ROUGE/METEOR limitations note", detail: "Why word-overlap fails on paraphrased correct LLM answers." }
    ],
    mergeSteps: [
      { id: "d17-m1", tag: "core", estMin: 25, title: "Build single-command comparison runner", detail: "Outputs JSON + clean Markdown table comparing v1 vs v2 vs v3." },
      { id: "d17-m2", tag: "core", estMin: 20, title: "Add CI eval regression gate", detail: "Fail script if Recall@5 or Faithfulness drops below saved baseline threshold." }
    ],
    drills: [
      { prompt: "If relevant doc sits at rank 4 for query 1 and rank 1 for query 2, what is MRR?", hint: "`(1/4 + 1/1) / 2`.", answer: "`(0.25 + 1.0) / 2 = 0.625`" },
      { prompt: "Give a concrete test proving your LLM judge has position bias.", hint: "Swap order.", answer: "Score `(A, B)` then `(B, A)` — if judge picks whichever is first both times, it has position bias." },
      { prompt: "Why include unanswerable questions in your golden eval set?", hint: "Refusal check.", answer: "Verifies the system says 'I don't know' instead of hallucinating plausible answers." }
    ],
    interviewQA: [
      { q: "Always separate retrieval eval from generation eval — why?", a: "Fixing prompts can't recover facts that retrieval never returned, and swapping LLMs wastes time if recall@5 is bad." },
      { q: "How do you calibrate an LLM-as-a-judge?", a: "Hand-label 20–30 samples yourself, measure agreement (Cohen's kappa/correlation), use rubric prompts & swap order for pairwise tests." },
      { q: "Why are BLEU and ROUGE outdated for RAG QA?", a: "They count exact n-gram overlap, penalizing valid paraphrases and missing factual hallucinations." }
    ]
  },

  D18: {
    folder: "capstone/app/graph/",
    commands: [
      "uv add langgraph langgraph-checkpoint-sqlite",
      "uv run python -m app.graph.research_flow"
    ],
    binitSteps: [
      { id: "d18-b1", tag: "core", estMin: 25, title: "Define `ResearchState` TypedDict", detail: "`query, rewritten_query, docs, draft, critique, steps, max_steps, status`." },
      { id: "d18-b2", tag: "core", estMin: 35, title: "Build nodes: `rewrite` → `retrieve` → `draft` → `verify`", detail: "Keep each node a pure testable function taking state and returning partial dict update." },
      { id: "d18-b3", tag: "core", estMin: 30, title: "Add conditional routing & bounded retry loop", detail: "If `verify` flags missing citation AND `steps < max_steps` → loop back to `retrieve`; else finish!" },
      { id: "d18-b4", tag: "core", estMin: 20, title: "Render graph topology diagram", detail: "Print Mermaid graph using `graph.get_graph().draw_mermaid()`." }
    ],
    armanSteps: [
      { id: "d18-a1", tag: "core", estMin: 30, title: "Wire SQLite/Postgres checkpointer", detail: "Run graph with `thread_id='demo-1'` and inspect saved state snapshots." },
      { id: "d18-a2", tag: "core", estMin: 30, title: "Add human-in-the-loop `interrupt()` node", detail: "Pause before risky action/final send, resume with human approval input!" },
      { id: "d18-a3", tag: "core", estMin: 25, title: "Stream node updates live", detail: "Emit progress events (`Searching...`, `Verifying citations...`) compatible with FastAPI SSE." },
      { id: "d18-a4", tag: "know", estMin: 20, title: "1-page note: Raw Python vs LangChain vs LangGraph", detail: "What LangChain saved vs cost in abstraction/debugging." }
    ],
    mergeSteps: [
      { id: "d18-m1", tag: "core", estMin: 30, title: "Integrate graph behind `/chat` endpoint", detail: "Verify SSE emits step status + final cited answer." },
      { id: "d18-m2", tag: "core", estMin: 15, title: "Force verify-fail once & confirm loop caps cleanly", detail: "Screenshot loop trace for Share Work." }
    ],
    drills: [
      { prompt: "What happens if a LangGraph conditional loop has NO `steps < max_steps` guard?", hint: "Infinite loop.", answer: "Spins until hitting `recursion_limit` error — wasting tokens, latency, and API money." },
      { prompt: "Why keep graph node functions pure/small?", hint: "Testing & clarity.", answer: "Unit-test each node easily with mock state without running the whole LLM graph." },
      { prompt: "Give 1 real use case for `interrupt()` HITL.", hint: "Irreversible actions.", answer: "Sending an email, running a refund, or executing an approved database mutation." }
    ],
    interviewQA: [
      { q: "Workflow graph vs autonomous agent?", a: "Workflows have explicit developer-defined paths (predictable, cheaper, testable); agents choose steps dynamically (flexible, harder to guarantee)." },
      { q: "What does `thread_id` do in LangGraph?", a: "Scopes persisted checkpoint state to one conversation/run so you can resume, fork, or replay it." },
      { q: "Should every app use LangChain?", a: "No — simple single-prompt or basic RAG calls are cleaner in raw SDK + Pydantic; adopt LangGraph when stateful branching/HITL pays off." }
    ]
  },

  D19: {
    folder: "capstone/app/agent/",
    commands: [
      "uv run python -m app.agent.demo",
      "uv run pytest tests/test_sql_safety.py"
    ],
    binitSteps: [
      { id: "d19-b1", tag: "core", estMin: 35, title: "Build bounded ReAct agent loop", detail: "Strict `max_steps=6`, per-tool `timeout=10s`, `max_budget_usd=0.05` hard stop!" },
      { id: "d19-b2", tag: "core", estMin: 30, title: "Validate all tool inputs via Pydantic", detail: "On invalid args, return structured error string to the model so it can self-correct." },
      { id: "d19-b3", tag: "core", estMin: 30, title: "Implement 3 tools: `search_docs`, `read_page`, `fetch_api`", detail: "Add retries with backoff & explicit timeout on external API tool." },
      { id: "d19-b4", tag: "core", estMin: 20, title: "Add structured run trace logger", detail: "Log `{step, tool, args, ok, ms, tokens}` for Day 20 agent evals." }
    ],
    armanSteps: [
      { id: "d19-a1", tag: "core", estMin: 35, title: "Build safe **read-only SQL tool**", detail: "Enforce SQLite `?mode=ro` URI (or Postgres read-only role), table allowlist, reject `DROP/DELETE/UPDATE/INSERT/ALTER`, force `LIMIT 50`, timeout!" },
      { id: "d19-a2", tag: "core", estMin: 25, title: "Test 5 malicious SQL injection strings", detail: "`; DROP TABLE users;--`, `DELETE FROM ...`, `UNION SELECT secret` — verify all blocked!" },
      { id: "d19-a3", tag: "core", estMin: 30, title: "Add short-term vs long-term memory note + store", detail: "Persist session facts (long-term) vs active messages (short-term) cleanly in DB." },
      { id: "d19-a4", tag: "core", estMin: 25, title: "Add reflection + human approval gate", detail: "Require explicit confirmation flag before any high-impact action." }
    ],
    mergeSteps: [
      { id: "d19-m1", tag: "core", estMin: 25, title: "Run multi-tool task end-to-end", detail: "Ask a question requiring BOTH doc search + SQL aggregation → verify cited final report." },
      { id: "d19-m2", tag: "core", estMin: 20, title: "Run `pytest tests/test_sql_safety.py` green", detail: "Commit trace log sample." }
    ],
    drills: [
      { prompt: "List 4 layers of defense for a production text-to-SQL agent.", hint: "DB role, parser, limits, timeout.", answer: "1) SELECT-only DB user, 2) table/column allowlist, 3) mandatory `LIMIT` + statement timeout, 4) SQL AST validation / read-only connection." },
      { prompt: "Why shouldn't a tool call exception crash the entire agent run?", hint: "Self-recovery.", answer: "Returning `'Error: invalid date format YYYY-MM-DD'` lets the agent fix its arguments and finish the task." },
      { prompt: "Why put tool count low (<10–15 well-scoped tools) per agent?", hint: "Selection accuracy.", answer: "Too many overlapping tools confuse model routing and bloat every prompt with schema tokens." }
    ],
    interviewQA: [
      { q: "Short-term vs long-term vs episodic/semantic agent memory?", a: "Short-term = current context window; semantic = facts/preferences; episodic = past trajectories/experiences retrieved when relevant." },
      { q: "How do you prevent runaway agent cost spikes?", a: "Hard `max_steps`, per-run token/USD budget, tool timeouts, loop-repeat detection, and human escalation." },
      { q: "Why is regex blocking `DROP TABLE` alone NOT enough for SQL safety?", a: "Trivially bypassed via comments, casing, CTEs, or stacked statements; enforce read-only DB privileges at the database level!" }
    ]
  },

  D20: {
    folder: "capstone/mcp_server/",
    commands: [
      "uv add mcp",
      "uv run python -m mcp_server.server",
      "uv run python -m eval.agent_eval"
    ],
    binitSteps: [
      { id: "d20-b1", tag: "core", estMin: 35, title: "Build supervisor → researcher → verifier → writer flow", detail: "Each role gets a narrow prompt + only the tools it needs (least privilege)." },
      { id: "d20-b2", tag: "core", estMin: 35, title: "Build **10-task Agent Eval suite** (`eval/agent_eval.py`)", detail: "Measure: **tool-call accuracy**, **trajectory efficiency (steps)**, **task completion rate**, **avg cost/task**." },
      { id: "d20-b3", tag: "core", estMin: 25, title: "Inject 2 tricky failure tasks", detail: "Unreachable API / missing doc — verify graceful failure without hallucinating." },
      { id: "d20-b4", tag: "know", estMin: 15, title: "CrewAI / AutoGen comparison note", detail: "When multi-agent frameworks help vs add fragile magic." }
    ],
    armanSteps: [
      { id: "d20-a1", tag: "core", estMin: 40, title: "Build custom **MCP server** (`mcp_server/server.py`)", detail: "Expose 1 typed tool (e.g., `search_knowledge_base`) + 1 resource + 1 prompt template using Python MCP SDK." },
      { id: "d20-a2", tag: "core", estMin: 30, title: "Test with MCP client (stdio or streamable HTTP)", detail: "List available tools dynamically, call `search_knowledge_base`, inspect JSON schema response." },
      { id: "d20-a3", tag: "core", estMin: 25, title: "Document MCP security checklist", detail: "OAuth/token auth for remote HTTP, input validation, tool-description poisoning risk, least privilege." },
      { id: "d20-a4", tag: "core", estMin: 15, title: "Finalize resume bullet list for tomorrow's Launch!", detail: "Prepare resume PDFs + LinkedIn Ready for Day 21." }
    ],
    mergeSteps: [
      { id: "d20-m1", tag: "core", estMin: 25, title: "Wire multi-agent workflow to call your MCP tool", detail: "Save 1 clean end-to-end trace." },
      { id: "d20-m2", tag: "core", estMin: 20, title: "Save Agent Eval table into Capstone README", detail: "Shows employers you evaluate BOTH RAG and agents!" }
    ],
    drills: [
      { prompt: "Name the 3 core MCP primitives a server can expose.", hint: "T, R, P.", answer: "**Tools** (model-called actions), **Resources** (read-only app context/files), **Prompts** (reusable templated workflows)." },
      { prompt: "Explain MCP host vs client vs server.", hint: "Who connects to whom.", answer: "Host = AI app (IDE/chat UI); Client = connector inside host maintaining 1:1 session; Server = exposes tools/resources." },
      { prompt: "Why can an agent get 100% final accuracy yet still be unsafe to deploy?", hint: "Check the trajectory.", answer: "It may have leaked data, looped 15 times, hit wrong tools, or exceeded cost SLAs along the way." }
    ],
    interviewQA: [
      { q: "What is MCP in one crisp sentence?", a: "An open standard ('USB-C for AI') letting AI apps discover and invoke external tools and data sources through one consistent protocol." },
      { q: "When do multi-agent systems hurt instead of help?", a: "Simple sequential tasks — extra handoffs compound errors, multiply token costs, and slow latency." },
      { q: "What is MCP tool poisoning?", a: "Malicious instructions hidden inside an untrusted third-party MCP server's tool description that hijack the agent." }
    ]
  },

  D21: {
    folder: "capstone/",
    commands: [
      "docker build -t capstone:v1 .",
      "docker run -p 8000:8000 --env-file .env capstone:v1",
      "curl https://YOUR-APP-URL/health"
    ],
    binitSteps: [
      { id: "d21-b1", tag: "core", estMin: 35, title: "Write multi-stage `Dockerfile` (slim Python + non-root user)", detail: "Copy only built deps & app code. Confirm final image stays lean & runs without root!" },
      { id: "d21-b2", tag: "core", estMin: 40, title: "Build minimal Streamlit / Gradio streaming UI", detail: "Show live streaming answer, expandable citations, upload box, and friendly error banner." },
      { id: "d21-b3", tag: "core", estMin: 25, title: "Test fresh container in incognito browser", detail: "Verify zero hardcoded localhost paths or leaked `.env` secrets in image layers." },
      { id: "d21-b4", tag: "core", estMin: 25, title: "🚀 Send YOUR first 5 tailored job applications!", detail: "Include live URL + 1-line eval metric! Log all 5 inside Job Hub → Applications." }
    ],
    armanSteps: [
      { id: "d21-a1", tag: "core", estMin: 40, title: "Deploy publicly (Cloud Run / Render / Railway)", detail: "Configure env vars, managed Postgres+pgvector, HTTPS, and readiness `/health` check." },
      { id: "d21-a2", tag: "core", estMin: 25, title: "Add GitHub Actions CD + practice rollback drill", detail: "Verify you can revert to previous container tag in < 2 minutes." },
      { id: "d21-a3", tag: "core", estMin: 30, title: "Record 60–90s demo GIF/video & polish README", detail: "Top of README: live link, demo GIF, architecture diagram, eval table, quickstart." },
      { id: "d21-a4", tag: "core", estMin: 25, title: "🚀 Send YOUR first 5 tailored job applications!", detail: "Include live URL + 2 short engineer/founder outreach messages. Log in Job Hub!" }
    ],
    mergeSteps: [
      { id: "d21-m1", tag: "core", estMin: 15, title: "Verify public HTTPS link on BOTH laptops + mobile", detail: "Milestone unlocked: LIVE IN PRODUCTION!" },
      { id: "d21-m2", tag: "core", estMin: 45, title: "⚡ WEEK 3 SWAP TEST (45 min)", detail: "5 Qs each on RAG/evals/LangGraph/MCP + re-code 1 small piece (RRF, chunker, or Pydantic tool). Score in Teach-Back!" }
    ],
    drills: [
      { prompt: "Write a 3-line cold outreach DM referencing your live capstone.", hint: "Hook → proof/metric → tiny ask.", answer: "\"Hi [Name], noticed [Company] builds [AI feature]. I just shipped a live RAG+MCP app (89% recall@5, cited streaming, pytest CI): [URL]. Would love to connect about [Role]!\"" },
      { prompt: "Why add a non-root `USER` inside your Dockerfile?", hint: "Container escape blast radius.", answer: "Limits damage if an attacker achieves RCE inside the container." },
      { prompt: "What's the biggest difference between `.env` locally vs cloud Secret Manager?", hint: "Rotation & leak risk.", answer: "No plaintext files on disk; encrypted at rest, audited access, easy rotation." }
    ],
    interviewQA: [
      { q: "Why should your `/health` endpoint verify DB connectivity (readiness) vs just returning 200 (liveness)?", a: "Liveness checks process hasn't frozen; readiness stops load balancers from routing traffic to pods that can't reach Postgres/Redis." },
      { q: "How do you keep Docker builds fast in CI?", a: "Order layers least-changing first (copy `pyproject.toml`/`uv.lock` & install deps before copying app source code)." },
      { q: "How do you avoid leaking secrets into a Docker image?", a: "Never `COPY .env` (use `.dockerignore`); pass runtime secrets via env vars or secret mounts." }
    ]
  }
};
