import type { DayPlaybook } from "../../types";

export const WEEK2_PLAYBOOKS: Record<string, DayPlaybook> = {
  D08: {
    folder: "day-08/",
    commands: [
      "uv run python binit/ablations.py",
      "uv run python arman/arch_demos.py"
    ],
    binitSteps: [
      { id: "d8-b1", tag: "core", estMin: 25, title: "Baseline MLP on MNIST/FashionMNIST", detail: "Record val loss/acc after 5 epochs in `ablation.json`." },
      { id: "d8-b2", tag: "core", estMin: 25, title: "Ablation 1: Dropout (0.0 vs 0.3)", detail: "Compare train-vs-val gap (overfitting reduction)." },
      { id: "d8-b3", tag: "core", estMin: 25, title: "Ablation 2: LayerNorm vs BatchNorm vs None", detail: "Compare convergence speed & stability." },
      { id: "d8-b4", tag: "core", estMin: 25, title: "Ablation 3: LR Scheduler (CosineAnnealingLR)", detail: "Watch val loss settle more cleanly at the end." },
      { id: "d8-b5", tag: "core", estMin: 20, title: "Inspect gradient norms", detail: "Log `param.grad.norm()` to see vanishing/exploding gradients when stacking deep layers without residuals." }
    ],
    armanSteps: [
      { id: "d8-a1", tag: "know", estMin: 25, title: "Mini CNN demo (2 `Conv2d` blocks)", detail: "Check output shapes `(B, C, H, W)` and compare accuracy vs flat MLP on images." },
      { id: "d8-a2", tag: "know", estMin: 25, title: "Mini RNN/GRU shape walkthrough", detail: "Pass sequence `(B, T, D)` through `nn.GRU`, inspect hidden state shape." },
      { id: "d8-a3", tag: "know", estMin: 25, title: "Encoder-decoder sketch", detail: "Draw 1-page diagram: encoder compresses input → bottleneck → decoder generates output." },
      { id: "d8-a4", tag: "know", estMin: 20, title: "Transfer learning concept", detail: "Write 5 lines showing freezing backbone (`requires_grad=False`) and swapping classifier head." }
    ],
    mergeSteps: [
      { id: "d8-m1", tag: "core", estMin: 20, title: "Combine results into `ABLATION_TABLE.md`", detail: "Rank which change gave biggest accuracy gain per complexity." },
      { id: "d8-m2", tag: "core", estMin: 25, title: "Teach-back focus: LayerNorm & vanishing grads", detail: "Keep CNN/RNN discussion under 10 min total." }
    ],
    drills: [
      { prompt: "Write numerically stable softmax in NumPy for a 1D vector.", hint: "Subtract `np.max(x)` before `np.exp()`.", answer: "def softmax(x):\n    e = np.exp(x - np.max(x))\n    return e / e.sum()" },
      { prompt: "Why do residual skip connections (`x + f(x)`) help deep nets train?", hint: "Gradient highway.", answer: "Derivative includes `+1`, letting gradients flow straight back without shrinking to 0." },
      { prompt: "Does dropout stay ON during inference?", hint: "Think `model.eval()`.", answer: "No — turned off at eval so predictions are deterministic & use full capacity." }
    ],
    interviewQA: [
      { q: "Why do Transformers use LayerNorm instead of BatchNorm?", a: "LayerNorm normalizes across features of each single token — independent of batch size and sequence padding." },
      { q: "Why did Transformers replace RNNs/LSTMs?", a: "Parallel computation across all tokens during training + direct attention between distant tokens." },
      { q: "What causes vanishing gradients?", a: "Repeatedly multiplying small derivatives (<1, e.g., sigmoid) across many layers shrinks early-layer gradients near zero." }
    ]
  },

  D09: {
    folder: "day-09/",
    commands: [
      "uv add tiktoken rank-bm25 sentence-transformers",
      "uv run python merged/hybrid_cli.py --query \"ERR_4091 timeout\""
    ],
    binitSteps: [
      { id: "d9-b1", tag: "core", estMin: 25, title: "Inspect BPE tokenization with `tiktoken`", detail: "Tokenize English, Python code, JSON, Hindi/emoji, numbers (`123456789`). Log tokens-per-word ratio!" },
      { id: "d9-b2", tag: "core", estMin: 20, title: "Inspect special tokens, padding & attention masks", detail: "Show why padding tokens (`mask=0`) must be masked out before pooling/attention." },
      { id: "d9-b3", tag: "core", estMin: 45, title: "Build simple sentiment classifier", detail: "Train TF-IDF + LogisticRegression (or small PyTorch embedding bag) on 200+ labeled reviews." },
      { id: "d9-b4", tag: "core", estMin: 20, title: "Test 3 tricky sentences", detail: "Negation ('not great'), sarcasm, slang — log why simple bag-of-words fails." }
    ],
    armanSteps: [
      { id: "d9-a1", tag: "core", estMin: 30, title: "Build BM25 keyword retriever (`rank-bm25`)", detail: "Index 30 short technical docs (include exact IDs like `ERR_4091`, `SKU-882`)." },
      { id: "d9-a2", tag: "core", estMin: 35, title: "Build dense semantic retriever (`sentence-transformers`)", detail: "Use small fast model (`all-MiniLM-L6-v2`), normalize embeddings, run cosine top-5." },
      { id: "d9-a3", tag: "core", estMin: 25, title: "Compare BM25 vs Dense on 5 test queries", detail: "2 exact ID queries + 3 paraphrase queries. Record side-by-side table." },
      { id: "d9-a4", tag: "know", estMin: 15, title: "Static vs contextual embeddings note", detail: "Why `'bank'` (river vs money) gets 1 vector in Word2Vec/GloVe but 2 different vectors in Transformers." }
    ],
    mergeSteps: [
      { id: "d9-m1", tag: "core", estMin: 25, title: "Build `merged/hybrid_cli.py`", detail: "Normalize ranks using simple RRF (`1/(60+rank)`), print BM25 top-3, Dense top-3, Hybrid top-3." },
      { id: "d9-m2", tag: "core", estMin: 20, title: "Verify hybrid wins on BOTH query types", detail: "Screenshot output for Share Work proof." }
    ],
    drills: [
      { prompt: "Write RRF merge for two ranked doc-ID lists `list_a` and `list_b` (`k=60`).", hint: "Loop `enumerate(lst, start=1)` summing `1 / (k + rank)`.", answer: "scores = {}\nfor lst in (list_a, list_b):\n    for rank, doc_id in enumerate(lst, 1):\n        scores[doc_id] = scores.get(doc_id, 0.0) + 1.0 / (60 + rank)\nmerged = sorted(scores, key=scores.get, reverse=True)" },
      { prompt: "Why does word-level tokenization fail on production code/logs?", hint: "Infinite unseen identifiers.", answer: "Huge vocab or constant `<UNK>`; subword BPE handles unseen names cleanly." },
      { prompt: "Why do LLM APIs bill by tokens instead of words?", hint: "Compute scales with token count.", answer: "Every token is one step/column through attention; code & non-English often take more tokens per word." }
    ],
    interviewQA: [
      { q: "Why can't pure dense vector search replace keyword search?", a: "Embeddings smooth over exact strings (error codes, IDs, rare names); hybrid BM25 + dense fixes both recall gaps." },
      { q: "Why do LLMs fail at spelling/counting characters?", a: "They operate on subword tokens, not individual characters." },
      { q: "What is an attention mask during batching?", a: "Binary tensor hiding padded filler tokens so they don't pollute real token representations." }
    ]
  },

  D10: {
    folder: "day-10/",
    commands: [
      "uv add transformers",
      "uv run python binit/self_attention.py",
      "uv run python arman/inspect_gpt2.py"
    ],
    binitSteps: [
      { id: "d10-b1", tag: "core", estMin: 35, title: "Build single-head scaled dot-product attention", detail: "Linear layers `W_q, W_k, W_v`; compute `(Q @ K.T) / sqrt(d_k)` → mask → softmax → `@ V`. Assert shapes!" },
      { id: "d10-b2", tag: "core", estMin: 25, title: "Add causal mask & prove no future leakage", detail: "Modify token 5, assert outputs for tokens 0..4 change by `< 1e-6`!" },
      { id: "d10-b3", tag: "core", estMin: 40, title: "Upgrade to `MultiHeadAttention`", detail: "Split `d_model` into `n_heads` (`head_dim = d_model // n_heads`), transpose `(B, h, T, hd)`, concat & project `W_o`." },
      { id: "d10-b4", tag: "core", estMin: 15, title: "Save attention weights heatmap", detail: "Visualize causal lower-triangular weights." }
    ],
    armanSteps: [
      { id: "d10-a1", tag: "core", estMin: 25, title: "Implement sinusoidal positional encoding + note RoPE", detail: "Explain why attention is permutation-invariant without positions, and why RoPE encodes relative distance cleanly." },
      { id: "d10-a2", tag: "core", estMin: 35, title: "Build `TransformerBlock` (Pre-LN + Residual + FFN)", detail: "`x = x + attn(ln1(x))`; `x = x + ffn(ln2(x))`. Note SwiGLU used in modern Llama/Qwen models." },
      { id: "d10-a3", tag: "core", estMin: 30, title: "Inspect GPT-2 in Hugging Face (`inspect_gpt2.py`)", detail: "Print parameter count, layer names, embedding matrix shape, and generate 20 tokens." },
      { id: "d10-a4", tag: "core", estMin: 25, title: "Draw KV cache memory formula on paper", detail: "`2 * n_layers * n_kv_heads * head_dim * seq_len * bytes_per_elem` — explain why GQA shrinks KV cache!" }
    ],
    mergeSteps: [
      { id: "d10-m1", tag: "core", estMin: 30, title: "Assemble full tiny `MiniTransformer`", detail: "Pass `(2, 16, 64)` through embeddings → 2 blocks → LM head → logits `(2, 16, vocab)`." },
      { id: "d10-m2", tag: "core", estMin: 30, title: "LONGEST TEACH-BACK: Both draw entire block!", detail: "Zero notes: explain Q/K/V, scaling, masking, residual, LayerNorm, FFN, KV cache." }
    ],
    drills: [
      { prompt: "What is the time/memory complexity of self-attention with respect to sequence length `T`?", hint: "Look at `QK^T` matrix size.", answer: "`O(T^2)` — doubling context length quadruples raw attention scores." },
      { prompt: "If `d_model = 512` and `n_heads = 8`, what is `head_dim`?", hint: "`d_model / n_heads`.", answer: "`64` — and each head's Q/K/V projects to 64 dims." },
      { prompt: "How does Grouped-Query Attention (GQA) save GPU memory?", hint: "Shared K/V heads.", answer: "Multiple Q heads share fewer K/V heads → drastically smaller KV cache during inference." }
    ],
    interviewQA: [
      { q: "Why divide attention scores by √d_k?", a: "As `d_k` grows, dot-product variance grows linearly; scaling keeps values moderate so softmax gradients don't vanish." },
      { q: "Explain the Q, K, V analogy in 2 sentences.", a: "Query is what a token is looking for; Key is what each token advertises; Value is the information actually passed forward weighted by Q·K match." },
      { q: "Pre-LN vs Post-LN in Transformers?", a: "Pre-LN (norm before attention/FFN) keeps the residual highway clean, stabilizing training of very deep LLMs." }
    ]
  },

  D11: {
    folder: "day-11/",
    commands: [
      "ollama list",
      "ollama run llama3.2:1b \"Hello in 1 line\"",
      "uv run python merged/compare_models.py"
    ],
    binitSteps: [
      { id: "d11-b1", tag: "core", estMin: 30, title: "Compare GPT (decoder) vs BERT (encoder) vs T5 (enc-dec)", detail: "1-table cheat sheet: mask type, pretraining task, best use case (embeddings/rerank vs generation)." },
      { id: "d11-b2", tag: "core", estMin: 25, title: "Open-weights vs closed API trade-offs", detail: "Data privacy, latency, cost at scale, fine-tuning freedom vs frontier quality & zero ops." },
      { id: "d11-b3", tag: "know", estMin: 25, title: "Reasoning / thinking models note", detail: "Test-time compute (hidden thinking tokens), cost/latency spike, when to route simple vs hard queries." },
      { id: "d11-b4", tag: "core", estMin: 35, title: "Build hosted-API harness function", detail: "Return `{text, ttft_ms, total_ms, input_toks, output_toks, est_cost_usd}`." }
    ],
    armanSteps: [
      { id: "d11-a1", tag: "core", estMin: 25, title: "Verify Ollama local API on `localhost:11434`", detail: "Hit `/api/generate` with `httpx` and stream tokens cleanly." },
      { id: "d11-a2", tag: "core", estMin: 35, title: "Test decoding params on 1 prompt", detail: "Run `temp=0`, `temp=0.7`, `temp=1.3`, `top_p=0.5`, `top_k=10`. Save side-by-side outputs." },
      { id: "d11-a3", tag: "core", estMin: 25, title: "Log 3 real hallucination examples", detail: "Ask about a fake paper/fact or obscure date — observe confident wrong answer." },
      { id: "d11-a4", tag: "core", estMin: 20, title: "Understand perplexity in plain English", detail: "`exp(cross_entropy_loss)` = average branching uncertainty per token (lower = less surprised)." }
    ],
    mergeSteps: [
      { id: "d11-m1", tag: "core", estMin: 30, title: "Run 10 prompts on Ollama vs hosted API", detail: "Include extraction, math, summarization, coding, factual QA. Print comparison Markdown table." },
      { id: "d11-m2", tag: "core", estMin: 15, title: "Document routing rule", detail: "When would you send to local/small model vs flagship vs reasoning model?" }
    ],
    drills: [
      { prompt: "Estimate API cost for 10,000 daily users × 5 messages × (1,000 input + 200 output tokens) at $0.15/1M in, $0.60/1M out.", hint: "Input = 50M toks/day; Output = 10M toks/day.", answer: "50 * 0.15 + 10 * 0.60 = $7.50 + $6.00 = $13.50/day (~$405/mo)." },
      { prompt: "Why does lowering `temperature` make output repetitive?", hint: "Sharpens softmax distribution.", answer: "Greedy/near-greedy always picks the highest-probability next token, looping common phrases." },
      { prompt: "Which architecture powers BERT embeddings vs GPT chat?", hint: "Bidirectional vs causal.", answer: "BERT = encoder-only (bidirectional attention); GPT/Llama = decoder-only (causal mask)." }
    ],
    interviewQA: [
      { q: "Does `temperature=0` guarantee 100% identical outputs on hosted APIs?", a: "No — batching floating-point order, MoE routing, and provider updates can still cause slight differences." },
      { q: "What causes LLM hallucinations?", a: "Models optimize next-token plausibility, not verified truth — training gaps or weak context encourage confident guessing." },
      { q: "When are reasoning models the WRONG choice?", a: "Low-latency UI actions, simple JSON extraction, classification, or high-volume summarization." }
    ]
  },

  D12: {
    folder: "day-12/",
    commands: [
      "uv add pyyaml",
      "uv run python merged/run_prompt_tests.py"
    ],
    binitSteps: [
      { id: "d12-b1", tag: "core", estMin: 35, title: "Write 5 prompt patterns for the same task", detail: "Compare zero-shot, few-shot (3 examples), CoT, role-based, and ReAct format. Log quality diffs." },
      { id: "d12-b2", tag: "core", estMin: 30, title: "Structure prompts for **Prompt Caching**", detail: "Put static system prompt + tools + fixed rules FIRST; put dynamic user query/timestamps LAST!" },
      { id: "d12-b3", tag: "core", estMin: 30, title: "Implement token budget & compaction helper", detail: "Count tokens, trim oldest non-system history or summarize older turns when exceeding budget." },
      { id: "d12-b4", tag: "core", estMin: 20, title: "Add XML/Markdown delimiters", detail: "Wrap untrusted user/document text inside `<context>...</context>` clearly separated from instructions." }
    ],
    armanSteps: [
      { id: "d12-a1", tag: "core", estMin: 30, title: "Design versioned YAML prompt registry", detail: "`prompts/summarize_v1.yaml` with `{id, version, model, temperature, system, user_template}`." },
      { id: "d12-a2", tag: "core", estMin: 35, title: "Build 5 prompt-injection attacks", detail: "Direct override ('ignore previous'), indirect hidden text inside doc, system-prompt leak attempt, roleplay bypass." },
      { id: "d12-a3", tag: "core", estMin: 30, title: "Write automated regression test runner", detail: "Assert required output fields, max length, and refusal on injection cases." },
      { id: "d12-a4", tag: "core", estMin: 15, title: "Document limits of prompt-only defenses", detail: "Why deterministic validation & permissions matter more than begging the model." }
    ],
    mergeSteps: [
      { id: "d12-m1", tag: "core", estMin: 25, title: "Combine prompt registry + test suite", detail: "Run `v1` vs `v2` prompt side-by-side and commit output diff." },
      { id: "d12-m2", tag: "core", estMin: 20, title: "Post 1 best before/after prompt improvement in Share Work", detail: "Great practice for explaining prompt engineering with rigor." }
    ],
    drills: [
      { prompt: "Reorder these prompt blocks for maximum prefix cache hit rate: `[User Query] [Static Tools] [Current Timestamp] [System Rules]`.", hint: "Most static → most dynamic.", answer: "`[System Rules] → [Static Tools] → [Current Timestamp] → [User Query]`." },
      { prompt: "Write a Python check ensuring conversation history stays within `max_tokens` while ALWAYS keeping the system prompt.", hint: "Pop index `1` (oldest non-system turn) while over budget.", answer: "while count_tokens(msgs) > max_tok and len(msgs) > 2:\n    msgs.pop(1)" },
      { prompt: "What's the biggest difference between direct vs indirect prompt injection?", hint: "Where the attack comes from.", answer: "Direct = user types the attack; indirect = hidden instructions live inside fetched docs/websites/emails." }
    ],
    interviewQA: [
      { q: "Why does placing dynamic user data at the top of the system prompt spike costs?", a: "Breaks KV prefix cache match so providers must re-prefill the entire prompt at full price every call." },
      { q: "When do few-shot examples beat long instructions?", a: "Exact formatting, tone, edge-case classification — LLMs imitate concrete examples far better than abstract prose." },
      { q: "Why keep prompts in versioned YAML/Git files?", a: "Diffs, rollbacks, A/B eval comparisons, and clean separation from Python code." }
    ]
  },

  D13: {
    folder: "day-13/",
    commands: [
      "uv add openai pydantic tenacity",
      "uv run pytest -v"
    ],
    binitSteps: [
      { id: "d13-b1", tag: "core", estMin: 30, title: "Build async streaming client (`AsyncOpenAI`)", detail: "Yield text chunks live to terminal + capture final token usage." },
      { id: "d13-b2", tag: "core", estMin: 30, title: "Add multi-turn history & sliding window", detail: "Track `messages` list cleanly with system prompt pinned at index 0." },
      { id: "d13-b3", tag: "core", estMin: 30, title: "Create provider-agnostic wrapper", detail: "Support `base_url` + `api_key` + `model` so swapping OpenAI ↔ Gemini ↔ Groq ↔ Ollama changes only `.env`!" },
      { id: "d13-b4", tag: "core", estMin: 25, title: "Add token & USD cost logger", detail: "Lookup per-1M price table and return `UsageMetrics(in_tok, out_tok, cost_usd, ms)`." }
    ],
    armanSteps: [
      { id: "d13-a1", tag: "core", estMin: 35, title: "Define strict Pydantic v2 output schemas", detail: "`ExtractedTicket(priority: Literal['low','med','high'], summary: str, tags: list[str], confidence: float)` with bounds." },
      { id: "d13-a2", tag: "core", estMin: 35, title: "Handle refusals, truncation & validation retry", detail: "Check `finish_reason == 'length'` and refusal field; retry once passing validation error back to model." },
      { id: "d13-a3", tag: "core", estMin: 30, title: "Implement 1 tool call loop", detail: "Define `get_weather` / `calc` JSON schema → execute Python func → append tool result → final LLM answer." },
      { id: "d13-a4", tag: "core", estMin: 20, title: "Add model fallback chain", detail: "If primary model fails after retries, fall back cleanly to backup model." }
    ],
    mergeSteps: [
      { id: "d13-m1", tag: "core", estMin: 25, title: "Wire `generate_structured()` service", detail: "Messy user email → validated JSON + cost log." },
      { id: "d13-m2", tag: "core", estMin: 20, title: "Write 4 mocked pytest tests (NO real API bill!)", detail: "Valid JSON, malformed→retry→valid, `max_tokens` truncation, fallback trigger." }
    ],
    drills: [
      { prompt: "Write a Pydantic v2 model rejecting `confidence` outside `[0.0, 1.0]` and empty `title`.", hint: "Use `Field(ge=0.0, le=1.0)` and `Field(min_length=1)`.", answer: "from pydantic import BaseModel, Field\nclass Item(BaseModel):\n    title: str = Field(min_length=1)\n    confidence: float = Field(ge=0.0, le=1.0)" },
      { prompt: "Why should your app NEVER rely on raw `json.loads()` on LLM output?", hint: "Fences, extra keys, truncation.", answer: "Markdown fences, missing/wrong types, refusals, or truncated strings break downstream code silently or crash." },
      { prompt: "What's the difference between JSON mode and strict structured outputs?", hint: "Syntax vs schema.", answer: "JSON mode guarantees valid JSON syntax only; strict schema enforces exact field names, enums & types via constrained decoding." }
    ],
    interviewQA: [
      { q: "Why build a thin provider abstraction instead of locking into one SDK call everywhere?", a: "Enables instant model fallback during outages, cost routing, and painless swaps as newer/cheaper models launch." },
      { q: "What do you do when `finish_reason == 'length'`?", a: "Output was truncated — don't parse partial JSON; increase `max_tokens`, tighten prompt, or split work into chunks." },
      { q: "How do you unit test LLM code without spending API money in CI?", a: "Inject a mock client returning canned responses (including failure/timeout cases) and reserve live evals for a separate script." }
    ]
  },

  D14: {
    folder: "capstone/",
    commands: [
      "mkdir capstone && cd capstone",
      "docker compose up -d",
      "uv add fastapi uvicorn sqlalchemy psycopg[binary] pgvector faiss-cpu",
      "uv run uvicorn app.main:app --reload"
    ],
    binitSteps: [
      { id: "d14-b1", tag: "core", estMin: 30, title: "Compare 2 embedding models & dimensions", detail: "Check dims (384 vs 768 vs 1536), max tokens, price, and MTEB trade-off." },
      { id: "d14-b2", tag: "core", estMin: 35, title: "Build FAISS index (`IndexFlatIP` vs `IndexHNSWFlat`)", detail: "Benchmark recall & query ms on 5k+ vectors (synthetic or real)." },
      { id: "d14-b3", tag: "core", estMin: 35, title: "Benchmark `pgvector` HNSW index", detail: "Create `CREATE INDEX ON chunks USING hnsw (embedding vector_cosine_ops)` and compare speed/ops vs FAISS." },
      { id: "d14-b4", tag: "core", estMin: 20, title: "Draft resume v1 & LinkedIn headline", detail: "Focus bullets on real projects & metrics you're building right now." }
    ],
    armanSteps: [
      { id: "d14-a1", tag: "core", estMin: 30, title: "Write `docker-compose.yml` for Postgres + `pgvector`", detail: "Use `pgvector/pgvector:pg16`, named volume, healthcheck, `.env` password." },
      { id: "d14-a2", tag: "core", estMin: 35, title: "Write FastAPI skeleton (`app/main.py`)", detail: "Routes: `GET /health` (pings DB!), `POST /search`, `POST /chat` (SSE `StreamingResponse`)." },
      { id: "d14-a3", tag: "core", estMin: 30, title: "Add metadata filter (`category`, `tenant_id`)", detail: "Verify filtered SQL query returns ONLY matching metadata rows." },
      { id: "d14-a4", tag: "core", estMin: 20, title: "Draft target list of 30 AI companies", detail: "Mix startups, product teams, and internships matching your stack." }
    ],
    mergeSteps: [
      { id: "d14-m1", tag: "core", estMin: 20, title: "Verify `/health`, `/search`, `/chat` SSE end-to-end", detail: "Check Swagger UI at `http://localhost:8000/docs`." },
      { id: "d14-m2", tag: "core", estMin: 45, title: "⚡ WEEK 2 SWAP TEST (45 min)", detail: "5 Qs each on Week 2 + re-code 1 small piece (softmax, causal mask check, or Pydantic schema). Score inside Teach-Back!" }
    ],
    drills: [
      { prompt: "Write SQL to create a `pgvector` table with `embedding vector(384)` and HNSW cosine index.", hint: "`CREATE EXTENSION IF NOT EXISTS vector;` first.", answer: "CREATE EXTENSION IF NOT EXISTS vector;\nCREATE TABLE chunks (id bigserial PRIMARY KEY, tenant_id text NOT NULL, text text, embedding vector(384));\nCREATE INDEX ON chunks USING hnsw (embedding vector_cosine_ops);" },
      { prompt: "Why does `FAISS` need extra work for metadata filtering & persistence compared to `pgvector`?", hint: "DB transactions.", answer: "FAISS is an in-memory index library — you must manually sync deletes, persistence, ACLs & relational joins." },
      { prompt: "Format one Server-Sent Event (SSE) chunk string.", hint: "Must start with `data: ` and end with `\\n\\n`.", answer: "`yield f\"data: {json.dumps({'token': tok})}\\n\\n\"`" }
    ],
    interviewQA: [
      { q: "HNSW vs IVF vs exact flat search?", a: "Flat = 100% recall, slow on millions. HNSW = fast graph search with high recall & higher RAM. IVF = clustered buckets, lower RAM." },
      { q: "Why prefer `pgvector` for most startups over a dedicated vector DB?", a: "One fewer infra service, ACID transactions with user/ACL tables, simple backups & SQL joins." },
      { q: "Why SSE instead of WebSockets for streaming LLM answers?", a: "Simpler unidirectional HTTP streaming, works cleanly with standard load balancers, auth headers, and auto-reconnect." }
    ]
  }
};
