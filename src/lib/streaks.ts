import { DAYS } from "../data/curriculum";
import { getDayDate, toISODate } from "./dates";
import type { PartnerId, PartnerStreakMeta, SprintState } from "../types";

export const STREAK_FREEZE_PRICE = 2500;
export const MAX_FREEZE_SHIELDS = 3;
export const MIN_DAILY_STUDY_SEC = 15 * 60; // ≥15 min logged study time required to keep streak alive!

export function createDefaultStreakMeta(): PartnerStreakMeta {
  return {
    freezesAvailable: 1, // 1 complimentary shield to start!
    frozenDates: [],
    activeDates: [],
    bestStreak: 0,
    lastRewardMilestone: 0,
    reconciledV2: true,
    reconciledV3: true
  };
}

export function ensureStreakMeta(state: SprintState, user: PartnerId): PartnerStreakMeta {
  if (!state.streaks) state.streaks = {};
  if (!state.streaks[user]) state.streaks[user] = createDefaultStreakMeta();
  const m = state.streaks[user]!;
  if (!Array.isArray(m.frozenDates)) m.frozenDates = [];
  if (!Array.isArray(m.activeDates)) m.activeDates = [];
  if (typeof m.freezesAvailable !== "number") m.freezesAvailable = 1;
  if (typeof m.bestStreak !== "number") m.bestStreak = 0;
  if (typeof m.lastRewardMilestone !== "number") m.lastRewardMilestone = 0;
  return m;
}

export function todayISO(): string {
  return toISODate(new Date());
}

/** Sums REAL logged study seconds per local calendar date (YYYY-MM-DD). */
export function collectStudySecByDate(state: SprintState, user: PartnerId): Map<string, number> {
  const byDate = new Map<string, number>();
  for (const l of state.studyLogs || []) {
    if (l.user !== user || !Number.isFinite(l.durationSec) || l.durationSec <= 0) continue;
    const dt = new Date(l.endedAt);
    if (Number.isNaN(dt.getTime())) continue;
    const iso = toISODate(dt);
    byDate.set(iso, (byDate.get(iso) || 0) + l.durationSec);
  }
  return byDate;
}

/**
 * STRICT, HONEST active dates:
 * Only counts dates where `user` logged >= 15 minutes in Focus Lab studyLogs
 * (OR explicitly logged an official Break / Lite day).
 * Ignores stray bank credits, late proofs, PR merges, and shifted quiz dates!
 */
export function collectActiveDates(state: SprintState, user: PartnerId): Set<string> {
  const dates = new Set<string>();
  const byDate = collectStudySecByDate(state, user);
  byDate.forEach((sec, iso) => {
    if (sec >= MIN_DAILY_STUDY_SEC) dates.add(iso);
  });

  // Explicit official Break / Lite days also protect streak
  for (const br of state.breaks || []) {
    if (br.mode === "joint" || br.by === user) {
      const idx = DAYS.findIndex((d) => d.id === br.dayId);
      if (idx >= 0) dates.add(toISODate(getDayDate(state.settings.sprintStartDate, idx)));
    }
  }

  return dates;
}

/** Compute longest consecutive historical streak from verified active + frozen dates. */
export function computeHistoricalBest(activeDates: Set<string>, frozenDates: string[]): number {
  const all = Array.from(new Set([...activeDates, ...frozenDates])).sort();
  if (all.length === 0) return 0;
  let best = 1;
  let run = 1;
  for (let i = 1; i < all.length; i++) {
    const prev = new Date(`${all[i - 1]}T00:00:00`);
    const cur = new Date(`${all[i]}T00:00:00`);
    const diff = Math.round((cur.getTime() - prev.getTime()) / 86400000);
    if (diff === 1) {
      run++;
      if (run > best) best = run;
    } else if (diff > 1) {
      run = 1;
    }
  }
  return best;
}

export interface StreakDayTile {
  dateISO: string;
  label: string;
  minutes: number;
  status: "done" | "frozen" | "missed" | "today-open";
  isToday: boolean;
}

export interface ComputedStreakInfo {
  current: number;
  best: number;
  activeToday: boolean;
  todaySec: number;
  atRisk: boolean;
  freezesAvailable: number;
  tierLabel: string;
  multiplier: number;
  nextMilestone: number;
  tiles14: StreakDayTile[];
  hoursLeftToday: number;
  minsLeftToday: number;
  activeDates: Set<string>;
}

export function getStreakTier(streak: number): { label: string; mult: number; next: number } {
  if (streak >= 21) return { label: "Unstoppable", mult: 2.0, next: 30 };
  if (streak >= 14) return { label: "Blazing", mult: 1.5, next: 21 };
  if (streak >= 7) return { label: "Iron Flame", mult: 1.25, next: 14 };
  if (streak >= 3) return { label: "Warm Flame", mult: 1.1, next: 7 };
  return { label: "Spark", mult: 1.0, next: 3 };
}

export function computePartnerStreak(state: SprintState, user: PartnerId): ComputedStreakInfo {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const todayStr = toISODate(today);

  const meta = state.streaks?.[user] || createDefaultStreakMeta();
  const secByDate = collectStudySecByDate(state, user);
  const activeDates = collectActiveDates(state, user);

  // Only keep a frozen date if the day immediately before it was ACTUALLY studied (or also validly frozen).
  // This permanently blocks stale v1/v2 bogus freezes like "2027-01-01" after missed Dec 30-31!
  const rawFrozen = Array.from(new Set(meta.frozenDates || [])).sort();
  const validFrozen: string[] = [];
  const validFrozenSet = new Set<string>();
  for (const iso of rawFrozen) {
    if (activeDates.has(iso)) continue;
    const prevDt = new Date(`${iso}T00:00:00`);
    prevDt.setDate(prevDt.getDate() - 1);
    const prevISO = toISODate(prevDt);
    if (activeDates.has(prevISO) || validFrozenSet.has(prevISO)) {
      validFrozen.push(iso);
      validFrozenSet.add(iso);
    }
  }
  const droppedBogusFreezeCount = rawFrozen.length - validFrozen.length;

  const activeToday = activeDates.has(todayStr);
  const todaySec = secByDate.get(todayStr) || 0;

  let current = 0;
  const startOffset = activeToday ? 0 : 1;
  for (let i = startOffset; i < 90; i++) {
    const dt = new Date(today);
    dt.setDate(dt.getDate() - i);
    const iso = toISODate(dt);
    if (activeDates.has(iso) || validFrozenSet.has(iso)) current++;
    else break;
  }

  // Always derive Best strictly from real verified study logs (+ valid freezes) — never trust inflated stale numbers!
  const best = computeHistoricalBest(activeDates, validFrozen);
  const tier = getStreakTier(current);

  const tiles14: StreakDayTile[] = [];
  for (let i = 13; i >= 0; i--) {
    const dt = new Date(today);
    dt.setDate(dt.getDate() - i);
    const iso = toISODate(dt);
    const isToday = i === 0;
    const mins = Math.round((secByDate.get(iso) || 0) / 60);
    const status: StreakDayTile["status"] = activeDates.has(iso)
      ? "done"
      : validFrozenSet.has(iso)
        ? "frozen"
        : isToday
          ? "today-open"
          : "missed";
    tiles14.push({
      dateISO: iso,
      label: dt.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" }),
      minutes: mins,
      status,
      isToday
    });
  }

  const midnight = new Date(today);
  midnight.setDate(midnight.getDate() + 1);
  const msLeft = Math.max(0, midnight.getTime() - now.getTime());
  const hoursLeftToday = Math.floor(msLeft / 3600000);
  const minsLeftToday = Math.floor((msLeft % 3600000) / 60000);

  return {
    current,
    best,
    activeToday,
    todaySec,
    atRisk: !activeToday && current > 0,
    freezesAvailable: Math.min(MAX_FREEZE_SHIELDS, meta.freezesAvailable + (droppedBogusFreezeCount > 0 ? droppedBogusFreezeCount : 0)),
    tierLabel: tier.label,
    multiplier: tier.mult,
    nextMilestone: tier.next,
    tiles14,
    hoursLeftToday,
    minsLeftToday,
    activeDates
  };
}

/** Consecutive days where BOTH Binit and Arman logged ≥15m study time (or used a valid freeze). */
export function computeDuoStreak(state: SprintState): number {
  const bInfo = computePartnerStreak(state, "binit");
  const aInfo = computePartnerStreak(state, "arman");
  const bFrozen = new Set(bInfo.tiles14.filter((t) => t.status === "frozen").map((t) => t.dateISO));
  const aFrozen = new Set(aInfo.tiles14.filter((t) => t.status === "frozen").map((t) => t.dateISO));
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const bToday = bInfo.activeToday || bFrozen.has(toISODate(today));
  const aToday = aInfo.activeToday || aFrozen.has(toISODate(today));
  const startOffset = bToday && aToday ? 0 : 1;

  let duo = 0;
  for (let i = startOffset; i < 90; i++) {
    const dt = new Date(today);
    dt.setDate(dt.getDate() - i);
    const iso = toISODate(dt);
    const bOk = bInfo.activeDates.has(iso) || bFrozen.has(iso);
    const aOk = aInfo.activeDates.has(iso) || aFrozen.has(iso);
    if (bOk && aOk) duo++;
    else break;
  }
  return duo;
}
