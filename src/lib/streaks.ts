import { DAYS } from "../data/curriculum";
import { getDayDate, toISODate } from "./dates";
import type { PartnerId, PartnerStreakMeta, SprintState } from "../types";

export const STREAK_FREEZE_PRICE = 2500;
export const MAX_FREEZE_SHIELDS = 3;

export function createDefaultStreakMeta(): PartnerStreakMeta {
  return {
    freezesAvailable: 1, // 1 complimentary shield to start!
    frozenDates: [],
    activeDates: [],
    bestStreak: 0,
    lastRewardMilestone: 0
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

/** Collects every YYYY-MM-DD date on which `user` recorded real sprint activity. */
export function collectActiveDates(state: SprintState, user: PartnerId): Set<string> {
  const dates = new Set<string>(state.streaks?.[user]?.activeDates || []);

  // 1) Study Timer / Logs
  for (const l of state.studyLogs || []) {
    if (l.user === user && l.durationSec >= 60) {
      dates.add(toISODate(new Date(l.endedAt)));
    }
  }

  // 2) Earned Sprint Bank work credits (excluding opening bonus)
  for (const tx of state.bank?.transactions || []) {
    if (tx.user === user && tx.kind === "credit" && tx.sourceKey !== `opening_${user}`) {
      dates.add(toISODate(new Date(tx.createdAt)));
    }
  }

  // 3) Daily Proofs & Quiz completions mapped to their sprint date
  DAYS.forEach((d, idx) => {
    const ds = state.days[d.id];
    if (!ds) return;
    const pr = ds.proofs[user];
    if (pr) dates.add(toISODate(new Date(pr.updatedAt || getDayDate(state.settings.sprintStartDate, idx))));
    if (ds.dailyTests[user]?.completed) {
      dates.add(toISODate(getDayDate(state.settings.sprintStartDate, idx)));
    }
  });

  // 4) Manual STAR Bugs logged
  for (const b of state.starBugs || []) {
    if (b.owner === user) dates.add(toISODate(new Date(b.createdAt)));
  }

  // 5) Official Break / Lite days count as protected rest dates
  for (const br of state.breaks || []) {
    if (br.mode === "joint" || br.by === user) {
      const idx = DAYS.findIndex((d) => d.id === br.dayId);
      if (idx >= 0) dates.add(toISODate(getDayDate(state.settings.sprintStartDate, idx)));
    }
  }

  return dates;
}

export interface StreakDayTile {
  dateISO: string;
  label: string;
  status: "done" | "frozen" | "missed" | "today-open";
  isToday: boolean;
}

export interface ComputedStreakInfo {
  current: number;
  best: number;
  activeToday: boolean;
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
  const activeDates = collectActiveDates(state, user);
  const frozenSet = new Set(meta.frozenDates || []);
  const activeToday = activeDates.has(todayStr);

  // Walk backwards from today (if done today) or yesterday (if today is still open)
  let current = 0;
  let freezesLeftToApply = 0; // Only persisted freezes show as frozen in read-only calc
  const startOffset = activeToday ? 0 : 1;

  for (let i = startOffset; i < 90; i++) {
    const dt = new Date(today);
    dt.setDate(dt.getDate() - i);
    const iso = toISODate(dt);
    if (activeDates.has(iso)) {
      current++;
    } else if (frozenSet.has(iso)) {
      current++;
      freezesLeftToApply++;
    } else {
      break;
    }
  }
  void freezesLeftToApply;

  const best = Math.max(meta.bestStreak || 0, current);
  const tier = getStreakTier(current);

  // 14-day heatmap tiles (oldest -> today)
  const tiles14: StreakDayTile[] = [];
  for (let i = 13; i >= 0; i--) {
    const dt = new Date(today);
    dt.setDate(dt.getDate() - i);
    const iso = toISODate(dt);
    const isToday = i === 0;
    const status: StreakDayTile["status"] = activeDates.has(iso)
      ? "done"
      : frozenSet.has(iso)
        ? "frozen"
        : isToday
          ? "today-open"
          : "missed";
    tiles14.push({
      dateISO: iso,
      label: dt.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" }),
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
    atRisk: !activeToday && current > 0,
    freezesAvailable: meta.freezesAvailable,
    tierLabel: tier.label,
    multiplier: tier.mult,
    nextMilestone: tier.next,
    tiles14,
    hoursLeftToday,
    minsLeftToday,
    activeDates
  };
}

/** Consecutive days where BOTH Binit and Arman stayed active (or used a freeze). */
export function computeDuoStreak(state: SprintState): number {
  const bInfo = computePartnerStreak(state, "binit");
  const aInfo = computePartnerStreak(state, "arman");
  const bFrozen = new Set(state.streaks?.binit?.frozenDates || []);
  const aFrozen = new Set(state.streaks?.arman?.frozenDates || []);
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
