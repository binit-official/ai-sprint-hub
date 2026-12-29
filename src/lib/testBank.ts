import { PLAYBOOKS } from "../data/playbooks";
import type { DayDefinition, DayState, PartnerId } from "../types";

export interface UnifiedTestQuestion {
  id: string;
  source: "Quiz" | "Interview" | "Custom";
  question: string;
  answer: string;
}

/** Build the complete daily test covering ALL topics for the day (same set for both partners). */
export function buildDailyTestBank(dayDef: DayDefinition, dayState: DayState): UnifiedTestQuestion[] {
  const bank: UnifiedTestQuestion[] = [];
  const seen = new Set<string>();

  const pushUnique = (q: UnifiedTestQuestion) => {
    const key = q.question.trim().toLowerCase();
    if (!key || seen.has(key)) return;
    seen.add(key);
    bank.push(q);
  };

  // 1) Custom & starter questions in Teach-Back Quiz Bank (includes Doubts saved as Quiz Q!)
  dayState.quiz.questions.forEach((item) => {
    pushUnique({
      id: item.id,
      source: item.id.startsWith("starter_") ? "Quiz" : "Custom",
      question: item.question,
      answer: item.answerNote || "Discuss aloud & verify against official docs."
    });
  });

  // 2) All Interview Q&As from today's playbook so 100% of topics are tested!
  const pb = PLAYBOOKS[dayDef.id];
  if (pb) {
    pb.interviewQA.forEach((qa, idx) => {
      pushUnique({
        id: `qa_${dayDef.id}_${idx}`,
        source: "Interview",
        question: qa.q,
        answer: qa.a
      });
    });
  }

  return bank;
}

function hashSeed(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(a: number) {
  return function () {
    let t = (a += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Deterministic Fisher-Yates shuffle keyed by day + partner + seed. Ensures Binit & Arman get different orders! */
export function getJumbledQuestions(
  questions: UnifiedTestQuestion[],
  dayId: string,
  partner: PartnerId,
  seed: number
): UnifiedTestQuestion[] {
  const arr = [...questions];
  if (arr.length <= 1) return arr;

  const salt = partner === "binit" ? seed : seed + 9973;
  const rng = mulberry32(hashSeed(`${dayId}:${partner}:${salt}`));

  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }

  // Guarantee Arman's order isn't accidentally identical to Binit's when >= 2 questions exist
  if (partner === "arman" && arr.length >= 2) {
    const bOrder = getJumbledQuestions(questions, dayId, "binit", seed - 0).map((x) => x.id).join(",");
    if (arr.map((x) => x.id).join(",") === bOrder) {
      arr.push(arr.shift()!);
    }
  }

  return arr;
}

export function computeTestScore(
  questions: UnifiedTestQuestion[],
  grades: Record<string, "correct" | "partial" | "wrong">
) {
  let pts = 0;
  let graded = 0;
  let missed: UnifiedTestQuestion[] = [];
  for (const q of questions) {
    const g = grades[q.id];
    if (!g) continue;
    graded++;
    if (g === "correct") pts += 1;
    else if (g === "partial") pts += 0.5;
    else missed.push(q);
  }
  const total = questions.length;
  const pct = total > 0 ? Math.round((pts / total) * 100) : 0;
  const recommendedRating: "pass" | "explain" | "fail" | null =
    graded < total ? null : pct >= 80 ? "pass" : pct >= 50 ? "explain" : "fail";
  return { pts, total, graded, pct, missed, recommendedRating };
}

const STOPWORDS = new Set([
  "the", "and", "for", "with", "that", "this", "from", "are", "was", "were",
  "have", "has", "had", "not", "but", "can", "will", "would", "could", "should",
  "about", "into", "when", "where", "what", "which", "while", "your", "their",
  "they", "them", "then", "than", "also", "only", "just", "more", "most", "some",
  "such", "each", "both", "very", "use", "used", "using", "you", "because", "over",
  "under", "after", "before", "between", "through", "during", "does", "done", "doing",
  "like", "make", "makes", "made", "need", "needs", "keep", "give", "gives", "been",
  "being", "without", "within", "always", "never", "instead", "rather", "often", "may",
  "even", "much", "many", "any", "all", "its", "it's", "one", "two", "first", "model",
  "answer", "official", "docs", "discuss", "aloud", "verify", "against"
]);

function normalizeTokens(text: string): string[] {
  return (text || "")
    .toLowerCase()
    .replace(/[`'"(){}[\],;:.!?/\\<>+=*]/g, " ")
    .split(/\s+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 2 && !STOPWORDS.has(t));
}

function stemToken(t: string): string {
  if (t.length > 5 && t.endsWith("ing")) return t.slice(0, -3);
  if (t.length > 4 && t.endsWith("ed")) return t.slice(0, -2);
  if (t.length > 4 && t.endsWith("es")) return t.slice(0, -2);
  if (t.length > 3 && t.endsWith("s") && !t.endsWith("ss")) return t.slice(0, -1);
  return t;
}

export interface AutoGradeResult {
  grade: "correct" | "partial" | "wrong";
  pct: number;
  matched: string[];
  missing: string[];
}

/** Auto-checks a user's written answer against the official model answer via technical keyword matching. */
export function autoGradeAnswer(userAnswer: string, modelAnswer: string): AutoGradeResult {
  const cleanUser = (userAnswer || "").trim();
  if (cleanUser.length < 3) {
    const modelKeys = Array.from(new Set(normalizeTokens(modelAnswer))).slice(0, 6);
    return { grade: "wrong", pct: 0, matched: [], missing: modelKeys };
  }

  const rawModelTokens = normalizeTokens(modelAnswer);
  // Deduplicate keeping first occurrence (up to 12 most informative keywords)
  const seenStems = new Set<string>();
  const keyTerms: string[] = [];
  for (const tok of rawModelTokens) {
    const st = stemToken(tok);
    if (seenStems.has(st)) continue;
    if (tok.length >= 3 || ["id", "db", "io", "ai", "ml", "pr", "ci", "o1", "on", "py"].includes(tok)) {
      seenStems.add(st);
      keyTerms.push(tok);
    }
    if (keyTerms.length >= 12) break;
  }

  if (keyTerms.length === 0) {
    const pass = cleanUser.length >= 8;
    return { grade: pass ? "correct" : "partial", pct: pass ? 100 : 50, matched: [], missing: [] };
  }

  const userTokens = normalizeTokens(cleanUser);
  const userStems = new Set(userTokens.map(stemToken));
  const lowerUser = cleanUser.toLowerCase();

  const matched: string[] = [];
  const missing: string[] = [];

  for (const term of keyTerms) {
    const st = stemToken(term);
    if (userStems.has(st) || lowerUser.includes(term)) matched.push(term);
    else missing.push(term);
  }

  const recall = matched.length / keyTerms.length;
  // Extra credit when the user writes a thoughtful multi-word answer covering core terms
  const pct = Math.min(100, Math.round(recall * 100));
  const grade: "correct" | "partial" | "wrong" =
    recall >= 0.45 || (matched.length >= 3 && recall >= 0.35)
      ? "correct"
      : recall >= 0.18 || matched.length >= 1
        ? "partial"
        : "wrong";

  return { grade, pct, matched, missing: missing.slice(0, 6) };
}
