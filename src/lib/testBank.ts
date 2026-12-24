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
