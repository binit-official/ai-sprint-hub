import type { DayPlaybook } from "../../types";

export const PREP_AND_WEEK1_PLAYBOOKS: Record<string, DayPlaybook> = {
  P1: {
    folder: "prep-01/",
    commands: [
      "mkdir prep-01 && cd prep-01",
      "python --version   # Confirm Python 3.11+",
      "python binit/calculator.py",
      "python arman/guessing_game.py"
    ],
    binitSteps: [
      { id: "p1-b1", tag: "core", estMin: 20, title: "Practice variables & data types", detail: "Create `basics.py`: declare int, float, str, bool. Print `type(x)` for each. Convert `'42'` → `int('42')` and `'3.14'` → `float('3.14')`." },
      { id: "p1-b2", tag: "core", estMin: 20, title: "Practice input/output & arithmetic", detail: "Ask user name + 2 numbers with `input()`, convert to `float`, print sum, diff, product, division, floor div (`//`), modulo (`%`), power (`**`)." },
      { id: "p1-b3", tag: "core", estMin: 25, title: "Practice if / elif / else & comparisons", detail: "Write an age-category checker (<13 child, 13–19 teen, 20–59 adult, 60+ senior) using `and`, `or`, `not`." },
      { id: "p1-b4", tag: "core", estMin: 25, title: "Practice for & while loops", detail: "Print multiplication table (1–10) with `for i in range(1, 11)`. Then print countdown 10→1 with `while`. Test `break` and `continue`." },
      { id: "p1-b5", tag: "core", estMin: 45, title: "Build CLI Calculator (`binit/calculator.py`)", detail: "Looping menu: `1) Add 2) Sub 3) Mul 4) Div 5) Quit`. Catch `b == 0` with friendly message. Catch invalid menu choice without crashing." },
      { id: "p1-b6", tag: "core", estMin: 15, title: "Break it on purpose & fix it", detail: "Type `'abc'` instead of a number and notice `ValueError`. Add a quick check using `.replace('.','',1).isdigit()` or note how `try/except` fixes it on P3." }
    ],
    armanSteps: [
      { id: "p1-a1", tag: "core", estMin: 20, title: "Practice strings & indexing", detail: "Create `strings.py`: try `s[0]`, `s[-1]`, `s[1:4]`, `s[::-1]` (reverse). Print `.upper()`, `.lower()`, `.strip()`, `.split()`, `.replace()`." },
      { id: "p1-a2", tag: "core", estMin: 20, title: "Practice f-strings & booleans", detail: "Format prices with `f'Total: {price:.2f}'`. Check truthy/falsy for `''`, `0`, `'hello'`, `1`, `None`." },
      { id: "p1-a3", tag: "core", estMin: 25, title: "Practice conditionals + random", detail: "`import random; secret = random.randint(1, 20)`. Write one-shot high/low/correct checker." },
      { id: "p1-a4", tag: "core", estMin: 40, title: "Build Number Guessing Game (`arman/guessing_game.py`)", detail: "Give user max 5 attempts in a `while` loop. Print 'Too high', 'Too low', or 'You win in X tries!'. Handle replay prompt `y/n`." },
      { id: "p1-a5", tag: "core", estMin: 35, title: "Build 5-Question Quiz Scorer (`arman/quiz.py`)", detail: "Ask 5 Python questions, compare answers case-insensitively (`.strip().lower()`), track `score`, print final `%` and grade." },
      { id: "p1-a6", tag: "core", estMin: 10, title: "Clean formatting & comments", detail: "Rename any vague variables (`a`, `x1`) to clear names (`guess`, `attempts_left`)." }
    ],
    mergeSteps: [
      { id: "p1-m1", tag: "core", estMin: 15, title: "Create `prep-01/main_menu.py`", detail: "Single launcher menu offering `1) Calculator 2) Guessing Game 3) Quiz 4) Exit`." },
      { id: "p1-m2", tag: "core", estMin: 15, title: "Swap & trace partner's code", detail: "Binit runs Arman's files and explains every loop aloud; Arman runs Binit's calculator and explains every `elif`." },
      { id: "p1-m3", tag: "core", estMin: 15, title: "Commit & open first PRs", detail: "Push branch `p1-binit` / `p1-arman`, approve each other's PR, merge to `main`, post proof in Share Work." }
    ],
    drills: [
      { prompt: "Write a loop that prints all even numbers from 1 to 50 and their sum.", hint: "Use `i % 2 == 0` inside `for i in range(1, 51)`.", answer: "total = 0\nfor i in range(1, 51):\n    if i % 2 == 0:\n        print(i)\n        total += i\nprint('Sum:', total)  # 650" },
      { prompt: "Check if a user-entered word is a palindrome (ignoring case & spaces).", hint: "Normalize with `.replace(' ','').lower()`, compare to `s[::-1]`.", answer: "w = input().replace(' ', '').lower()\nprint(w == w[::-1])" },
      { prompt: "Print FizzBuzz for 1..30 (Fizz if ÷3, Buzz if ÷5, FizzBuzz if both).", hint: "Check `% 15 == 0` FIRST before `% 3` or `% 5`.", answer: "for n in range(1, 31):\n    if n % 15 == 0: print('FizzBuzz')\n    elif n % 3 == 0: print('Fizz')\n    elif n % 5 == 0: print('Buzz')\n    else: print(n)" }
    ],
    interviewQA: [
      { q: "Why does `input()` cause bugs in numeric comparisons like `'10' < '2'`?", a: "`input()` always returns a `str`. Strings compare alphabetically (`'1' < '2'`), so convert with `int()` or `float()` first." },
      { q: "Difference between `break` and `continue`?", a: "`break` exits the loop completely; `continue` skips the rest of the current iteration and moves to the next one." },
      { q: "What values are falsy in Python?", a: "`False`, `None`, `0`, `0.0`, empty string `''`, and empty collections `[]`, `{}`, `()`, `set()`." }
    ]
  },

  P2: {
    folder: "prep-02/",
    commands: [
      "mkdir prep-02 && cd prep-02",
      "python binit/expense_tracker.py",
      "python arman/contact_book.py"
    ],
    binitSteps: [
      { id: "p2-b1", tag: "core", estMin: 20, title: "Practice lists & tuples", detail: "Create a list of 5 items: `.append()`, `.pop()`, `.remove()`, slicing, sorting (`sorted()` vs `.sort()`). Make a tuple `(lat, lon)` and verify assigning throws `TypeError`." },
      { id: "p2-b2", tag: "core", estMin: 20, title: "Practice sets & dicts", detail: "Deduplicate `[1,2,2,3,3,3]` using `set()`. Build a word-frequency dict using `counts.get(word, 0) + 1`." },
      { id: "p2-b3", tag: "core", estMin: 25, title: "Practice list/dict comprehensions", detail: "Rewrite a loop building squares of even numbers as `[n*n for n in range(10) if n % 2 == 0]`." },
      { id: "p2-b4", tag: "core", estMin: 20, title: "Practice functions with return values", detail: "Write `add_expense(expenses, name, amount, cat)` returning updated list & `totals_by_category(expenses) -> dict`." },
      { id: "p2-b5", tag: "core", estMin: 50, title: "Build CLI Expense Tracker (`binit/expense_tracker.py`)", detail: "Menu: add expense, list all, delete by index, print total & per-category breakdown. Keep every expense as a dict `{name, amount, category}`." },
      { id: "p2-b6", tag: "core", estMin: 15, title: "Edge-case check", detail: "Delete from empty list, view totals when empty, enter uppercase `'Food'` vs `'food'` (normalize `.lower()`!)." }
    ],
    armanSteps: [
      { id: "p2-a1", tag: "core", estMin: 25, title: "Practice nested dicts & lists", detail: "Model 3 users each with `name`, `skills` (list), `scores` (dict). Print users who know `'python'`." },
      { id: "p2-a2", tag: "core", estMin: 20, title: "Practice string parsing & joining", detail: "Split `'  binit , arman , alex  '` into clean stripped names list, then rejoin with `' | '`." },
      { id: "p2-a3", tag: "core", estMin: 25, title: "Practice scope & default args", detail: "Demo local vs global variable bug. Write `greet(name, role='AI Engineer')` and keyword args call." },
      { id: "p2-a4", tag: "core", estMin: 55, title: "Build CLI Contact Book (`arman/contact_book.py`)", detail: "Dict keyed by lowercase name → `{phone, email, tag}`. Functions: `add_contact`, `search_contact` (partial match!), `update_contact`, `delete_contact`." },
      { id: "p2-a5", tag: "core", estMin: 25, title: "Write simple print/assert tests", detail: "Add a `run_checks()` function asserting add → search → update → delete all return expected values." }
    ],
    mergeSteps: [
      { id: "p2-m1", tag: "core", estMin: 20, title: "Combine into `prep-02/dashboard.py`", detail: "Import helper functions from both modules into one menu (no duplicated logic)." },
      { id: "p2-m2", tag: "core", estMin: 25, title: "Solve 5 beginner Python drills aloud", detail: "Two-sum brute force vs dict, word count, remove duplicates preserving order, flatten 2D list, invert dict." }
    ],
    drills: [
      { prompt: "Count word frequencies in a sentence and return top 3 words.", hint: "Split lowercased text, count with `dict.get()`, sort `items()` by value desc.", answer: "counts = {}\nfor w in text.lower().split():\n    counts[w] = counts.get(w, 0) + 1\ntop3 = sorted(counts.items(), key=lambda x: x[1], reverse=True)[:3]" },
      { prompt: "Remove duplicates from a list while preserving original order.", hint: "Track `seen = set()` and append unseen items to `out`.", answer: "seen, out = set(), []\nfor x in items:\n    if x not in seen:\n        seen.add(x); out.append(x)" },
      { prompt: "Two Sum: return indices of two numbers adding to `target` in O(n).", hint: "Store `{num: index}` in a dict; check if `target - num` already exists.", answer: "seen = {}\nfor i, n in enumerate(nums):\n    if target - n in seen: return [seen[target - n], i]\n    seen[n] = i" }
    ],
    interviewQA: [
      { q: "Why is `dict` / `set` lookup O(1) while `list` lookup is O(n)?", a: "Dicts and sets use hash tables to jump straight to the slot; lists must scan element-by-element." },
      { q: "Difference between `lst.sort()` and `sorted(lst)`?", a: "`.sort()` mutates the list in-place and returns `None`; `sorted()` leaves original unchanged and returns a new list." },
      { q: "Why is `def f(x, items=[]):` a famous Python bug?", a: "Default mutable arguments are created once at function definition and shared across all calls. Use `items=None`." }
    ]
  },

  P3: {
    folder: "prep-03/",
    commands: [
      "mkdir prep-03 && cd prep-03",
      "python binit/marks_analyzer.py",
      "python arman/task_manager.py"
    ],
    binitSteps: [
      { id: "p3-b1", tag: "core", estMin: 20, title: "Practice `pathlib` & text file I/O", detail: "Use `Path('notes.txt')` with `with open(..., 'r', encoding='utf-8') as f:`. Practice write (`'w'`), append (`'a'`), read." },
      { id: "p3-b2", tag: "core", estMin: 25, title: "Practice `csv.DictReader` & `json.dump/load`", detail: "Create `students.csv` (name, math, science, python). Read rows as dicts, convert scores to `int`, write summary JSON with `indent=2`." },
      { id: "p3-b3", tag: "core", estMin: 25, title: "Practice `try / except / else / finally`", detail: "Catch specific exceptions: `FileNotFoundError`, `ValueError`, `ZeroDivisionError`. Print clear error messages." },
      { id: "p3-b4", tag: "core", estMin: 20, title: "Add type hints to every function", detail: "Annotate e.g. `def load_marks(path: Path) -> list[dict[str, str]]:` and `-> dict[str, float]`." },
      { id: "p3-b5", tag: "core", estMin: 45, title: "Build Student Marks Analyzer (`binit/marks_analyzer.py`)", detail: "Output class avg, topper, per-subject avg, pass/fail list to `summary.json`. Handle missing/corrupt rows cleanly." },
      { id: "p3-b6", tag: "core", estMin: 15, title: "Test corrupt CSV row", detail: "Put `'N/A'` in one score cell and verify script skips/logs it instead of crashing." }
    ],
    armanSteps: [
      { id: "p3-a1", tag: "core", estMin: 25, title: "Learn class syntax (`__init__`, `self`, `__repr__`)", detail: "Create a `Student(name, scores)` class with `.average()` and `.passed(min_score=40)` methods." },
      { id: "p3-a2", tag: "core", estMin: 20, title: "Split code across modules", detail: "Put `Task` class in `models.py` and import it inside `task_manager.py`. Add `if __name__ == '__main__':` guard." },
      { id: "p3-a3", tag: "core", estMin: 55, title: "Build `TaskManager` (`arman/task_manager.py`)", detail: "Methods: `add(title)`, `complete(id)`, `list_pending()`, `save(path)`, `load(path)`. Persist to `tasks.json`!" },
      { id: "p3-a4", tag: "core", estMin: 25, title: "Add simple inheritance example", detail: "Create `TimedTask(Task)` adding a `due_date` attribute using `super().__init__(...)`." },
      { id: "p3-a5", tag: "core", estMin: 25, title: "Write `assert` checks", detail: "Test creating, saving, reloading from a temp JSON file, and completing a task." }
    ],
    mergeSteps: [
      { id: "p3-m1", tag: "core", estMin: 20, title: "Verify JSON persistence end-to-end", detail: "Add items, quit terminal completely, relaunch, confirm all records reload cleanly." },
      { id: "p3-m2", tag: "core", estMin: 15, title: "Write clean `prep-03/README.md`", detail: "Document how to run, sample CSV/JSON format, and 1 bug you fixed." },
      { id: "p3-m3", tag: "core", estMin: 10, title: "Tag repo milestone `python-ramp-done`", detail: "Merge both PRs — you are ready for Week 1!" }
    ],
    drills: [
      { prompt: "Safely load a JSON file returning `{}` if missing or corrupt.", hint: "Catch `(FileNotFoundError, json.JSONDecodeError)`.", answer: "import json\nfrom pathlib import Path\ndef load_json(p: Path) -> dict:\n    try:\n        return json.loads(p.read_text(encoding='utf-8'))\n    except (FileNotFoundError, json.JSONDecodeError):\n        return {}" },
      { prompt: "Write a `Counter` class with `inc()`, `dec()`, `reset()`, and `value`.", hint: "Store `self.value = 0` in `__init__`.", answer: "class Counter:\n    def __init__(self, start: int = 0):\n        self.value = start\n    def inc(self): self.value += 1\n    def dec(self): self.value -= 1\n    def reset(self): self.value = 0" },
      { prompt: "Given a list of dicts `[{'name':'A','score':80}, ...]`, safely find the highest scorer.", hint: "Handle empty list first, then use `max(rows, key=lambda r: r['score'])`.", answer: "top = max(rows, key=lambda r: r['score']) if rows else None" }
    ],
    interviewQA: [
      { q: "What does `if __name__ == '__main__':` do?", a: "Runs the block only when the file is executed directly — not when imported by another module or test." },
      { q: "Why prefer `json.loads()` validation with explicit exceptions over silent fallback?", a: "Silent failures hide corrupted data downstream; log the warning and decide consciously whether to skip or fail." },
      { q: "Difference between a class attribute and an instance attribute?", a: "Class attribute is shared across all instances; instance attribute (`self.x`) belongs uniquely to one object." }
    ]
  },

  D01: {
    folder: "day-01/",
    commands: [
      "uv init day-01 && cd day-01",
      "uv add --dev pytest ruff",
      "uv run pytest -v",
      "uv run ruff check . && uv run ruff format --check ."
    ],
    binitSteps: [
      { id: "d1-b1", tag: "core", estMin: 35, title: "Refactor P3 marks logic into clean `src/processor.py`", detail: "Expose `process_records(rows: list[dict]) -> dict` returning `{count, avg, passed, failed, skipped}`." },
      { id: "d1-b2", tag: "core", estMin: 25, title: "Add `argparse` CLI wrapper (`src/cli.py`)", detail: "Support `--input data.csv --output out.json --min-score 40` with helpful `--help` output." },
      { id: "d1-b3", tag: "know", estMin: 20, title: "Write 1 `@timer` decorator", detail: "Measure execution ms with `time.perf_counter()` and `functools.wraps` (reused later for LLM latency!)." },
      { id: "d1-b4", tag: "know", estMin: 20, title: "Write 1 line-streaming generator", detail: "`def read_lines(path): with open(path) as f: yield from f` — explain O(1) memory." },
      { id: "d1-b5", tag: "core", estMin: 20, title: "Add comprehensive type hints & docstrings", detail: "Every public function has clear argument types, return type, and 1-line docstring." }
    ],
    armanSteps: [
      { id: "d1-a1", tag: "core", estMin: 25, title: "Initialize `uv` project & `pyproject.toml`", detail: "Run `uv init`, add `pytest` & `ruff` as dev dependencies, verify `uv.lock` is committed." },
      { id: "d1-a2", tag: "core", estMin: 20, title: "Configure `ruff` rules in `pyproject.toml`", detail: "Set `line-length = 100`, enable `E,F,I,UP` rules, run `ruff format`." },
      { id: "d1-a3", tag: "core", estMin: 45, title: "Write pytest suite (`tests/test_processor.py`)", detail: "Cover happy path, empty list `[]`, negative/invalid scores, missing keys, tie scores, and `tmp_path` fixture." },
      { id: "d1-a4", tag: "core", estMin: 25, title: "Add `@pytest.fixture` & `@pytest.mark.parametrize`", detail: "Create reusable `sample_rows` fixture and parametrize 4 boundary score cases." },
      { id: "d1-a5", tag: "core", estMin: 15, title: "Verify intentional failure", detail: "Break one assertion temporarily, read pytest diff output, revert it back to green." }
    ],
    mergeSteps: [
      { id: "d1-m1", tag: "core", estMin: 20, title: "Merge `src/` + `tests/` and run checks", detail: "`uv run pytest -v && uv run ruff check .` must pass 100%." },
      { id: "d1-m2", tag: "core", estMin: 25, title: "Solve 3 quick Python interview drills", detail: "Run-length encoding, anagram check, group dicts by key (`defaultdict(list)`)." }
    ],
    drills: [
      { prompt: "Write a decorator `@retry_once` that retries a function 1 time on exception.", hint: "Wrap `try: return fn(*a, **k) except Exception: return fn(*a, **k)`.", answer: "from functools import wraps\ndef retry_once(fn):\n    @wraps(fn)\n    def wrapper(*args, **kwargs):\n        try: return fn(*args, **kwargs)\n        except Exception: return fn(*args, **kwargs)\n    return wrapper" },
      { prompt: "Group a list of dicts by `'category'` using `collections.defaultdict`.", hint: "`groups = defaultdict(list)` then `groups[r['category']].append(r)`.", answer: "from collections import defaultdict\ngroups = defaultdict(list)\nfor r in rows:\n    groups[r['category']].append(r)" },
      { prompt: "Check if two strings are anagrams (ignoring case/spaces).", hint: "Compare `sorted(s1)` vs `sorted(s2)` or `Counter(s1) == Counter(s2)`.", answer: "from collections import Counter\ndef is_anagram(a, b):\n    return Counter(a.replace(' ','').lower()) == Counter(b.replace(' ','').lower())" }
    ],
    interviewQA: [
      { q: "Why does `uv` replace `pip + venv` in modern Python teams?", a: "10–100x faster resolver in Rust, single tool for Python versions/venvs/lockfiles, deterministic `uv.lock`." },
      { q: "What does `functools.wraps(fn)` preserve on a decorator?", a: "Original function `__name__`, `__doc__`, and metadata so logs/docs/pytest stay accurate." },
      { q: "Why parametrize pytest tests?", a: "Tests many edge cases cleanly without duplicating boilerplate; each case reports pass/fail independently." }
    ]
  },

  D02: {
    folder: "day-02/",
    commands: [
      "uv add httpx python-dotenv",
      "uv add --dev pytest-asyncio",
      "git checkout -b day-02-binit",
      "uv run python -m src.main"
    ],
    binitSteps: [
      { id: "d2-b1", tag: "core", estMin: 25, title: "Build sync vs async comparison", detail: "Fetch 10 URLs (e.g., `jsonplaceholder.typicode.com/posts/{i}`) sequentially vs `asyncio.gather`. Print elapsed time difference!" },
      { id: "d2-b2", tag: "core", estMin: 30, title: "Add `asyncio.Semaphore(4)` concurrency cap", detail: "Verify max 4 requests run simultaneously while still finishing fast." },
      { id: "d2-b3", tag: "core", estMin: 35, title: "Build exponential backoff + jitter retry", detail: "On HTTP `429`, `500`, `502`, `503`, `504`, or timeout: sleep `base * 2**attempt + random.uniform(0, 0.25)`." },
      { id: "d2-b4", tag: "core", estMin: 20, title: "Load secrets with `.env` & `os.getenv`", detail: "Confirm `.env` is in `.gitignore` and commit `.env.example` with blank placeholder values." },
      { id: "d2-b5", tag: "core", estMin: 20, title: "Unit test retry logic with mocked `httpx`", detail: "Simulate two `503`s followed by `200` and assert 3 total calls succeeded." }
    ],
    armanSteps: [
      { id: "d2-a1", tag: "core", estMin: 30, title: "Design SQLite schema (`posts` + `authors`)", detail: "Create tables with PRIMARY KEY, FOREIGN KEY, NOT NULL, and an index on `author_id`." },
      { id: "d2-a2", tag: "core", estMin: 35, title: "Write parameterized CRUD functions (`src/db.py`)", detail: "Use `?` placeholders everywhere (`INSERT OR REPLACE`), zero f-string SQL. Commit cleanly." },
      { id: "d2-a3", tag: "core", estMin: 30, title: "Practice 5 core SQL queries", detail: "`WHERE`, `INNER JOIN`, `LEFT JOIN`, `GROUP BY + HAVING`, `ORDER BY ... LIMIT 5`." },
      { id: "d2-a4", tag: "core", estMin: 20, title: "Add `.pre-commit-config.yaml` (ruff + secret scan)", detail: "Prevent accidental commits of API keys (`sk-...`, `.env`)." },
      { id: "d2-a5", tag: "core", estMin: 20, title: "Create `.github/workflows/ci.yml`", detail: "Run `ruff check` + `pytest` automatically on every push and PR." }
    ],
    mergeSteps: [
      { id: "d2-m1", tag: "core", estMin: 25, title: "Wire async fetcher → SQLite pipeline", detail: "`fetch_items()` feeds `save_items(conn, items)`; query saved rows back with a `JOIN`." },
      { id: "d2-m2", tag: "core", estMin: 20, title: "Open PRs & verify green GitHub Actions CI", detail: "Both review each other's PR before merging to `main`." }
    ],
    drills: [
      { prompt: "SQL: Return top 3 authors by number of posts (only authors with ≥ 2 posts).", hint: "`GROUP BY author_id HAVING COUNT(*) >= 2 ORDER BY post_count DESC LIMIT 3`.", answer: "SELECT a.name, COUNT(p.id) AS post_count\nFROM authors a JOIN posts p ON p.author_id = a.id\nGROUP BY a.id, a.name\nHAVING COUNT(p.id) >= 2\nORDER BY post_count DESC LIMIT 3;" },
      { prompt: "SQL: Find authors who have ZERO posts.", hint: "Use `LEFT JOIN` and filter `WHERE p.id IS NULL`.", answer: "SELECT a.name FROM authors a\nLEFT JOIN posts p ON p.author_id = a.id\nWHERE p.id IS NULL;" },
      { prompt: "Why does `time.sleep(2)` inside an `async def` freeze the whole event loop?", hint: "It blocks the single OS thread instead of yielding control.", answer: "Use `await asyncio.sleep(2)` so other coroutines can run while waiting." }
    ],
    interviewQA: [
      { q: "HTTP 401 vs 403 vs 429 vs 503?", a: "401 unauthenticated (missing/bad key), 403 forbidden (no permission), 429 rate limited (back off!), 503 temporary outage." },
      { q: "What does a database index speed up and slow down?", a: "Speeds up `SELECT`/`WHERE`/`JOIN` lookups drastically (B-tree); slightly slows `INSERT`/`UPDATE` and adds disk space." },
      { q: "Difference between `INNER JOIN` and `LEFT JOIN`?", a: "`INNER` returns only matched rows; `LEFT` keeps every row from the left table with `NULL` where right has no match." }
    ]
  },

  D03: {
    folder: "day-03/",
    commands: [
      "uv add numpy matplotlib",
      "uv run python binit/vector_search.py",
      "uv run python arman/gradient_descent.py"
    ],
    binitSteps: [
      { id: "d3-b1", tag: "core", estMin: 25, title: "NumPy fundamentals", detail: "Create 1D/2D arrays, check `.shape`, `.dtype`, dot product (`a @ b`), element-wise vs matrix mul, broadcasting." },
      { id: "d3-b2", tag: "core", estMin: 30, title: "Implement L2 distance, dot product & cosine similarity", detail: "Handle zero-norm vector safely (return `0.0`, no `NaN`). Verify unit-norm vectors give `dot == cosine`." },
      { id: "d3-b3", tag: "core", estMin: 40, title: "Build vectorized top-k search from scratch", detail: "Matrix `(N, D)` query `(D,)` → compute all similarities in 1 matrix multiply (no Python loop!), return top-k indices." },
      { id: "d3-b4", tag: "core", estMin: 25, title: "Write pytest verifying exactness", detail: "Compare your vectorized result against loop version + test orthogonal vectors (`cosine == 0`)." }
    ],
    armanSteps: [
      { id: "d3-a1", tag: "core", estMin: 25, title: "Compute numerical vs analytical derivative", detail: "For `f(x) = (x - 3)**2`, compare `2*(x-3)` against `(f(x+h)-f(x-h))/(2*h)`." },
      { id: "d3-a2", tag: "core", estMin: 35, title: "Implement gradient descent loop", detail: "Update `x = x - lr * grad` for 40 steps. Compare `lr = 0.01` (too slow), `0.1` (smooth), `1.05` (diverging!)." },
      { id: "d3-a3", tag: "core", estMin: 30, title: "Plot convergence curves (`gd_plot.png`)", detail: "Save Matplotlib figure with clear legend, x/y labels, and title." },
      { id: "d3-a4", tag: "core", estMin: 30, title: "Probability & Bayes mini-script", detail: "Compute false-positive paradox: 1% disease rate, 95% sensitivity, 95% specificity → P(disease | +) ≈ 16%!" }
    ],
    mergeSteps: [
      { id: "d3-m1", tag: "core", estMin: 25, title: "Swap & explain both core concepts aloud", detail: "Both partners must explain cosine vs dot product AND draw why gradient descent moves opposite the gradient." },
      { id: "d3-m2", tag: "core", estMin: 20, title: "Commit `gd_plot.png` + passing NumPy tests", detail: "Verify zero `NaN` warnings on edge cases." }
    ],
    drills: [
      { prompt: "Write safe `cosine_similarity(a, b)` in NumPy.", hint: "Check `denom = np.linalg.norm(a) * np.linalg.norm(b); if denom == 0: return 0.0`.", answer: "def cosine_similarity(a, b):\n    denom = np.linalg.norm(a) * np.linalg.norm(b)\n    return 0.0 if denom == 0 else float(np.dot(a, b) / denom)" },
      { prompt: "Vectorize L2-normalizing every row of matrix `M` of shape `(N, D)`.", hint: "`keepdims=True` + safe clip.", answer: "norms = np.linalg.norm(M, axis=1, keepdims=True)\nM_norm = M / np.maximum(norms, 1e-12)" },
      { prompt: "Why does `a = np.array([1, 2]); b = np.array([10, 20])` have cosine = 1.0 but large L2 distance?", hint: "Cosine ignores vector length (magnitude).", answer: "Cosine only measures angle (same direction → 1.0); L2 measures endpoint distance (sqrt(81+324))." }
    ],
    interviewQA: [
      { q: "Explain the Bayes false-positive paradox in 30 seconds.", a: "When the base rate is tiny (1%), even a 5% false-positive rate produces far more false positives from the 99% healthy population than true positives." },
      { q: "Why do LLM embeddings use cosine similarity or normalized dot product?", a: "Semantic direction matters more than raw magnitude; normalizing lets dot product execute fastest on CPUs/GPUs." },
      { q: "What is the chain rule doing in backpropagation?", a: "Multiplying local derivatives layer-by-layer backward from loss to compute how much each weight contributed to the error." }
    ]
  },

  D04: {
    folder: "day-04/",
    commands: [
      "uv add pandas scikit-learn seaborn matplotlib",
      "uv run python binit/clean_data.py",
      "uv run python arman/eda_pipeline.py"
    ],
    binitSteps: [
      { id: "d4-b1", tag: "core", estMin: 25, title: "Load & audit messy CSV (Titanic / Housing / custom)", detail: "Print `.shape`, `.info()`, `.isna().sum()`, `.duplicated().sum()`, `.describe()`." },
      { id: "d4-b2", tag: "core", estMin: 30, title: "Handle missing values & duplicates cleanly", detail: "Drop exact duplicates, flag missingness where informative, standardize text casing/whitespace." },
      { id: "d4-b3", tag: "core", estMin: 30, title: "Detect outliers (IQR rule)", detail: "Flag values outside `[Q1 - 1.5*IQR, Q3 + 1.5*IQR]`. Explain when to cap vs drop vs keep." },
      { id: "d4-b4", tag: "core", estMin: 35, title: "Create 3 engineered features & merge lookup table", detail: "Ratios, groupby stats, date parts (day-of-week), `pd.merge(..., how='left')`. Export `clean.csv`." }
    ],
    armanSteps: [
      { id: "d4-a1", tag: "core", estMin: 30, title: "Create 4 clean EDA plots", detail: "Target distribution, missingness heatmap/bar, numeric correlation heatmap, boxplots vs target." },
      { id: "d4-a2", tag: "core", estMin: 35, title: "Split train/val/test FIRST (stratified for classification)", detail: "`train_test_split(..., stratify=y, random_state=42)`. Print shapes & class ratios." },
      { id: "d4-a3", tag: "core", estMin: 40, title: "Build leakage-free `ColumnTransformer` + `Pipeline`", detail: "Numeric: `SimpleImputer('median')` + `StandardScaler()`. Categorical: `SimpleImputer('most_frequent')` + `OneHotEncoder(handle_unknown='ignore')`." },
      { id: "d4-a4", tag: "core", estMin: 20, title: "Write 3 real insights", detail: "Top predictive feature, biggest data quality surprise, and 1 leakage trap avoided." }
    ],
    mergeSteps: [
      { id: "d4-m1", tag: "core", estMin: 25, title: "Run `clean.csv` through Arman's pipeline", detail: "Verify zero `NaN`s in `X_train_t` and `X_test_t`, and handle an unseen category safely." },
      { id: "d4-m2", tag: "core", estMin: 20, title: "Commit `EDA_REPORT.md` + plots", detail: "Review PR and check nobody fitted on test data!" }
    ],
    drills: [
      { prompt: "Pandas: find percentage of missing values per column, sorted descending.", hint: "`df.isna().mean().mul(100).sort_values(ascending=False)`.", answer: "df.isna().mean().mul(100).round(2).sort_values(ascending=False)" },
      { prompt: "Spot the data leakage bug: `X_scaled = scaler.fit_transform(X); X_tr, X_te = split(X_scaled)`.", hint: "When did `scaler` see `X_te`?", answer: "Split FIRST, then `scaler.fit_transform(X_tr)` and ONLY `scaler.transform(X_te)`." },
      { prompt: "Why use `handle_unknown='ignore'` in `OneHotEncoder`?", hint: "What happens when production receives a new city/tag?", answer: "Prevents crashing at inference time by encoding unseen categories as all zeros." }
    ],
    interviewQA: [
      { q: "Give 3 real-world examples of data leakage.", a: "Scaling before split, target encoding using full dataset, including future timestamps/post-outcome columns." },
      { q: "When do you prefer `stratify=y` in train/test split?", a: "Classification datasets (especially imbalanced) so train and test preserve identical class ratios." },
      { q: "Why wrap preprocessing in `sklearn.pipeline.Pipeline`?", a: "Guarantees CV folds never leak, ensures identical transforms at inference, and simplifies saving one artifact." }
    ]
  },

  D05: {
    folder: "day-05/",
    commands: [
      "uv add xgboost  # optional comparison",
      "uv run python merged/benchmark_models.py"
    ],
    binitSteps: [
      { id: "d5-b1", tag: "core", estMin: 35, title: "Linear & Logistic Regression + L1/L2", detail: "Compare Ridge (L2) vs Lasso (L1) coefficients — observe L1 zeroing weak features." },
      { id: "d5-b2", tag: "core", estMin: 25, title: "KNN & Naive Bayes baselines", detail: "Test `k = 1, 5, 15` on KNN and watch overfitting (`k=1`) vs underfitting (`k=large`)." },
      { id: "d5-b3", tag: "core", estMin: 35, title: "Use identical 5-fold CV splits", detail: "Log mean ± std CV score and fit time for every model." },
      { id: "d5-b4", tag: "core", estMin: 25, title: "Plot train vs val score (learning curve)", detail: "Clearly identify bias (both low) vs variance (train high, val low)." }
    ],
    armanSteps: [
      { id: "d5-a1", tag: "core", estMin: 30, title: "Decision Tree + depth tuning", detail: "Compare `max_depth=None` (overfits!) vs `max_depth=4`." },
      { id: "d5-a2", tag: "core", estMin: 30, title: "Random Forest & feature importance", detail: "Plot top 10 features. Explain bagging (parallel trees reduce variance)." },
      { id: "d5-a3", tag: "core", estMin: 30, title: "Gradient Boosting (`HistGradientBoosting` / XGBoost)", detail: "Explain boosting (sequential trees fix prior errors to reduce bias)." },
      { id: "d5-a4", tag: "core", estMin: 30, title: "SVM (RBF kernel) & K-Means clustering", detail: "Show elbow/silhouette plot for `k=2..6` on K-Means (remember to scale!)." }
    ],
    mergeSteps: [
      { id: "d5-m1", tag: "core", estMin: 30, title: "Combine all models into ONE benchmark table", detail: "Columns: Model, CV Mean, CV Std, Fit Time (ms), Main Hyperparam." },
      { id: "d5-m2", tag: "core", estMin: 15, title: "Pick winner & justify trade-off", detail: "Explain accuracy vs interpretability vs latency." }
    ],
    drills: [
      { prompt: "What's the core difference between bagging (Random Forest) and boosting (XGBoost)?", hint: "Parallel vs sequential.", answer: "Bagging averages independent deep trees (lowers variance); boosting trains shallow trees sequentially on residuals (lowers bias)." },
      { prompt: "How do you know a model is overfitting from train vs val scores?", hint: "Compare gap.", answer: "High train score (e.g. 99%) and much lower val score (e.g. 72%)." },
      { prompt: "Why does K-Means need scaled features?", hint: "Distance metric.", answer: "Uses Euclidean distance — huge-scale column (salary) dominates small-scale column (age)." }
    ],
    interviewQA: [
      { q: "Explain bias-variance trade-off.", a: "Simple models have high bias/low variance (underfit); complex models have low bias/high variance (overfit). Aim for lowest total test error." },
      { q: "When would you choose Logistic Regression over XGBoost?", a: "Tiny data, strict interpretability/regulatory need, ultra-low latency, or strong linear signal." },
      { q: "What problem does k-fold cross-validation solve?", a: "Reduces lucky/unlucky single-split noise and gives both mean & variance of generalization performance." }
    ]
  },

  D06: {
    folder: "day-06/",
    commands: [
      "uv run python binit/metrics_report.py",
      "uv run python arman/numpy_mlp.py"
    ],
    binitSteps: [
      { id: "d6-b1", tag: "core", estMin: 30, title: "Build imbalanced classification report", detail: "Make 95%/5% dataset. Show dummy 'always 0' gets 95% accuracy yet 0.00 F1!" },
      { id: "d6-b2", tag: "core", estMin: 30, title: "Compute Confusion Matrix, Precision, Recall, F1", detail: "Implement from TP/FP/FN/TN first, then verify against sklearn." },
      { id: "d6-b3", tag: "core", estMin: 30, title: "Plot ROC curve & Precision-Recall curve", detail: "Sweep threshold `0.1 → 0.9` and log precision/recall trade-off." },
      { id: "d6-b4", tag: "core", estMin: 30, title: "Test `class_weight='balanced'` & threshold tuning", detail: "Document how F1 & recall changed." }
    ],
    armanSteps: [
      { id: "d6-a1", tag: "core", estMin: 25, title: "Regression metrics: MAE, MSE, RMSE, R²", detail: "Inject 1 giant outlier and compare MAE vs RMSE jump." },
      { id: "d6-a2", tag: "core", estMin: 25, title: "Hyperparameter search (`RandomizedSearchCV`)", detail: "Tune Random Forest / Gradient Boosting with 5-fold CV. Explain why Random beats Grid in high dims." },
      { id: "d6-a3", tag: "core", estMin: 55, title: "Build 2-layer MLP in pure NumPy (XOR or circles)", detail: "Forward pass (Linear → ReLU → Sigmoid), BCE loss, manual backprop gradients, weight update loop!" },
      { id: "d6-a4", tag: "core", estMin: 15, title: "Verify loss drops monotonically", detail: "Plot loss vs epoch." }
    ],
    mergeSteps: [
      { id: "d6-m1", tag: "core", estMin: 25, title: "Create unified `evaluate()` helper module", detail: "Reused cleanly across ML benchmarks." },
      { id: "d6-m2", tag: "core", estMin: 20, title: "Walk through manual backprop line by line", detail: "Both trace shapes `(N, D) -> (N, H) -> (N, 1)`." }
    ],
    drills: [
      { prompt: "Implement precision, recall, and F1 from `(tp, fp, fn)` handling divide-by-zero.", hint: "Check denominator `== 0`.", answer: "prec = tp / (tp + fp) if (tp + fp) else 0.0\nrec = tp / (tp + fn) if (tp + fn) else 0.0\nf1 = 2 * prec * rec / (prec + rec) if (prec + rec) else 0.0" },
      { prompt: "Compute derivative of ReLU(z) and Sigmoid(z).", hint: "`sig*(1-sig)`.", answer: "dReLU/dz = 1 if z > 0 else 0\ndSigmoid/dz = s * (1 - s)" },
      { prompt: "When does PR-AUC beat ROC-AUC?", hint: "Rare positive class.", answer: "Highly imbalanced data — ROC looks rosy because TN is huge; PR focuses strictly on positive predictions." }
    ],
    interviewQA: [
      { q: "Why is Random Search usually better than Grid Search?", a: "When only 1–2 hyperparams matter, Random Search explores far more unique values of the important ones for the same budget." },
      { q: "Spam filter vs fraud detector: precision or recall?", a: "Spam filter leans precision (don't block real emails); fraud alert leans recall (catch risky txns), then tune by business cost." },
      { q: "What is R² = 0.0 vs R² < 0?", a: "0.0 equals predicting the mean; negative means worse than always predicting the mean." }
    ]
  },

  D07: {
    folder: "day-07/",
    commands: [
      "uv add torch torchvision",
      "uv run python merged/train_mnist.py",
      "uv run python merged/eval_checkpoint.py"
    ],
    binitSteps: [
      { id: "d7-b1", tag: "core", estMin: 25, title: "Tensor shapes, dtypes, broadcasting & device", detail: "Check `torch.cuda.is_available()`, practice `.view()`, `.reshape()`, `.permute()`, matrix `@`." },
      { id: "d7-b2", tag: "core", estMin: 25, title: "Autograd mini-lab", detail: "Create `w = torch.tensor(2.0, requires_grad=True)`, compute `loss = (3*w - 10)**2`, call `loss.backward()`, check `w.grad == 6*(3*2-10) = -24`." },
      { id: "d7-b3", tag: "core", estMin: 35, title: "Compare SGD vs Adam vs AdamW on MNIST", detail: "Log loss curves after 3 epochs each." },
      { id: "d7-b4", tag: "core", estMin: 20, title: "Build `nn.Module` returning raw logits", detail: "NO softmax in `forward()` — confirm output shape `(B, 10)`." }
    ],
    armanSteps: [
      { id: "d7-a1", tag: "core", estMin: 25, title: "Custom `Dataset` + `DataLoader`", detail: "Implement `__len__` & `__getitem__`. Verify batch shape `(64, 1, 28, 28)`." },
      { id: "d7-a2", tag: "core", estMin: 40, title: "Write clean `train_one_epoch` & `evaluate` loops", detail: "Use `model.train()`, `zero_grad()`, `backward()`, `step()`, then `model.eval()` + `torch.no_grad()`." },
      { id: "d7-a3", tag: "core", estMin: 25, title: "Add reproducible seeding & checkpoint save/load", detail: "Save best val `state_dict()` to `best_mnist.pt` and verify reloading gives identical accuracy." },
      { id: "d7-a4", tag: "core", estMin: 15, title: "Save 5 misclassified MNIST digits & inspect", detail: "Always inspect errors, not just accuracy!" }
    ],
    mergeSteps: [
      { id: "d7-m1", tag: "core", estMin: 20, title: "Run full MNIST train → save → reload → eval", detail: "Hit >96% val accuracy cleanly." },
      { id: "d7-m2", tag: "core", estMin: 45, title: "⚡ WEEK 1 SWAP TEST (45 min)", detail: "Each asks 5 Qs on partner's week-1 topics + re-codes 1 tiny function (no peeking!). Score ✅/🟡/❌ inside Teach-Back." }
    ],
    drills: [
      { prompt: "Write the 5 canonical lines of one PyTorch training step from memory.", hint: "zero_grad → forward → loss → backward → step.", answer: "optimizer.zero_grad()\nlogits = model(x)\nloss = criterion(logits, y)\nloss.backward()\noptimizer.step()" },
      { prompt: "Why does `state_dict()` beat `torch.save(model, path)`?", hint: "Refactored class paths.", answer: "`state_dict` saves only weights/buffers (portable across code refactors & safer)." },
      { prompt: "What's the difference between `Adam` and `AdamW`?", hint: "Weight decay coupling.", answer: "AdamW decouples weight decay from adaptive gradient scaling → better generalization (standard for LLMs)." }
    ],
    interviewQA: [
      { q: "What breaks if you forget `optimizer.zero_grad()`?", a: "PyTorch sums gradients into `.grad` by default, mixing stale batches and destabilizing training." },
      { q: "Difference between `model.eval()` and `torch.no_grad()`?", a: "`eval()` changes layer behavior (dropout off, BatchNorm uses running stats); `no_grad()` turns off autograd graph building to save memory/compute." },
      { q: "Why pass logits to `CrossEntropyLoss`?", a: "Internally fuses `LogSoftmax + NLLLoss` using log-sum-exp for numerical stability." }
    ]
  }
};
