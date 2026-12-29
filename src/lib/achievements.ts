import { DAILY_STEPS, DAYS } from "../data/curriculum";
import { PLAYBOOKS } from "../data/playbooks";
import type { PartnerId, SprintState } from "../types";

export interface BadgeDef {
  id: string;
  cat: "Study" | "Discipline" | "Engineering" | "Jobs" | "Banking";
  icon: string;
  name: string;
  desc: string;
  titleReward?: string;
  rarity: "common" | "rare" | "epic" | "legendary";
  evalFn: (stats: PartnerProgressStats, both: Record<PartnerId, PartnerProgressStats>) => { unlocked: boolean; cur: number; goal: number };
}

export interface PartnerProgressStats {
  user: PartnerId;
  studySecTotal: number;
  studySecWeek: number;
  sessions: number;
  longestSessionSec: number;
  hasNightOwl: boolean;
  hasEarlyBird: boolean;
  topicsDone: number;
  verifiedCount: number;
  programsDone: number;
  proofsDone: number;
  bugsLogged: number;
  bestTestPct: number;
  appsSent: number;
  totalEarned: number;
  giftsSent: number;
  streak: number;
  xp: number;
  level: number;
  xpForCurLevel: number;
  xpForNextLevel: number;
  levelProgressPct: number;
  rankTitle: string;
  studyDaySeconds: Record<string, number>;
}

export const RANK_TITLES: { minLevel: number; title: string }[] = [
  { minLevel: 1, title: "Python Rookie" },
  { minLevel: 2, title: "Loop Apprentice" },
  { minLevel: 4, title: "Async Ninja" },
  { minLevel: 6, title: "Prompt Alchemist" },
  { minLevel: 8, title: "RAG Architect" },
  { minLevel: 10, title: "Agent Whisperer" },
  { minLevel: 13, title: "Eval Guardian" },
  { minLevel: 16, title: "Latency Hunter" },
  { minLevel: 20, title: "10x AI Engineer" }
];

function dateKey(iso: string): string {
  const d = new Date(iso);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function computePartnerStats(state: SprintState, user: PartnerId): PartnerProgressStats {
  const logs = (state.studyLogs || []).filter((l) => l.user === user);
  const weekCutoff = Date.now() - 7 * 86400000;
  let studySecTotal = 0;
  let studySecWeek = 0;
  let longestSessionSec = 0;
  let hasNightOwl = false;
  let hasEarlyBird = false;
  const studyDaySeconds: Record<string, number> = {};

  for (const l of logs) {
    studySecTotal += l.durationSec;
    const endedMs = new Date(l.endedAt).getTime();
    if (endedMs >= weekCutoff) studySecWeek += l.durationSec;
    if (l.durationSec > longestSessionSec) longestSessionSec = l.durationSec;
    const h = new Date(l.endedAt).getHours();
    if (h >= 23 || h < 4) hasNightOwl = true;
    if (h >= 4 && h < 7) hasEarlyBird = true;
    const dk = dateKey(l.endedAt);
    studyDaySeconds[dk] = (studyDaySeconds[dk] || 0) + l.durationSec;
  }

  let topicsDone = 0;
  let verifiedCount = 0;
  let programsDone = 0;
  let proofsDone = 0;
  let bugsLogged = 0;
  let bestTestPct = 0;

  for (const d of DAYS) {
    const ds = state.days[d.id];
    if (!ds) continue;
    d[user].forEach((_, idx) => {
      if (ds.taskChecks[user]?.[`topic_${idx}`]) topicsDone++;
      if (ds.partnerVerify[user]?.[`topic_${idx}`] === "yes") verifiedCount++;
    });
    const pb = PLAYBOOKS[d.id];
    const progs = [...(pb?.binitSteps || []), ...(pb?.armanSteps || [])];
    for (const p of progs) {
      if (ds.taskChecks[user]?.[p.id]) programsDone++;
    }
    const pr = ds.proofs[user];
    if (pr) {
      proofsDone++;
      if (pr.bugHit?.trim()) bugsLogged++;
    }
    if (ds.quiz[`${user}Score`] !== null && ds.quiz[`${user}Score`] !== undefined) {
      const pct = Math.round((Number(ds.quiz[`${user}Score`]) / 3) * 100);
      if (pct > bestTestPct) bestTestPct = pct;
    }
  }

  const manualStarBugs = (state.starBugs || []).filter((b) => b.owner === user).length;
  bugsLogged += manualStarBugs;
  const appsSent = (state.applications || []).filter((a) => a.owner === user).length;
  const totalEarned = state.bank?.accounts?.[user]?.totalEarned || 0;
  const giftsSent = (state.bank?.transactions || []).filter((t) => t.user === user && t.kind === "gift_out").length;

  // Streak (respecting break days!)
  const breakDayIds = new Set((state.breaks || []).map((b) => b.dayId));
  let streak = 0;
  const curIdx = Math.max(0, Math.min(DAYS.length - 1, state.settings.currentDayIndex));
  for (let i = curIdx; i >= 0; i--) {
    const dayObj = DAYS[i];
    const ds = state.days[dayObj.id];
    const done = DAILY_STEPS.every((s) => ds.checklist[user][s.id]);
    if (done || breakDayIds.has(dayObj.id)) streak++;
    else if (i < curIdx) break;
  }

  const xp = Math.round(
    (studySecTotal / 60) * 2 +
    topicsDone * 40 +
    programsDone * 80 +
    proofsDone * 150 +
    bugsLogged * 100 +
    verifiedCount * 75 +
    appsSent * 60 +
    (totalEarned / 1000) * 35
  );

  const level = Math.floor(Math.sqrt(xp / 180)) + 1;
  const xpForCurLevel = Math.pow(level - 1, 2) * 180;
  const xpForNextLevel = Math.pow(level, 2) * 180;
  const levelProgressPct = Math.max(0, Math.min(100, Math.round(((xp - xpForCurLevel) / Math.max(1, xpForNextLevel - xpForCurLevel)) * 100)));

  let rankTitle = RANK_TITLES[0].title;
  for (const rt of RANK_TITLES) {
    if (level >= rt.minLevel) rankTitle = rt.title;
  }

  return {
    user,
    studySecTotal,
    studySecWeek,
    sessions: logs.length,
    longestSessionSec,
    hasNightOwl,
    hasEarlyBird,
    topicsDone,
    verifiedCount,
    programsDone,
    proofsDone,
    bugsLogged,
    bestTestPct,
    appsSent,
    totalEarned,
    giftsSent,
    streak,
    xp,
    level,
    xpForCurLevel,
    xpForNextLevel,
    levelProgressPct,
    rankTitle,
    studyDaySeconds
  };
}

export const BADGES: BadgeDef[] = [
  // Study
  { id: "first-session", cat: "Study", icon: "⏱️", name: "First Focus", desc: "Log your first study session.", rarity: "common", evalFn: (s) => ({ unlocked: s.sessions >= 1, cur: Math.min(s.sessions, 1), goal: 1 }) },
  { id: "deep-diver", cat: "Study", icon: "🤿", name: "Deep Diver", desc: "Complete a 50m+ unbroken session.", rarity: "rare", evalFn: (s) => ({ unlocked: s.longestSessionSec >= 3000, cur: Math.min(Math.round(s.longestSessionSec / 60), 50), goal: 50 }) },
  { id: "hours-1", cat: "Study", icon: "⌛", name: "1 Hour Club", desc: "Log 1 total hour of focused study.", rarity: "common", evalFn: (s) => ({ unlocked: s.studySecTotal >= 3600, cur: Math.min(Math.round(s.studySecTotal / 60), 60), goal: 60 }) },
  { id: "hours-10", cat: "Study", icon: "🔥", name: "10 Hours Grind", desc: "Log 10 total hours of study.", rarity: "rare", evalFn: (s) => ({ unlocked: s.studySecTotal >= 36000, cur: Math.min(Math.round(s.studySecTotal / 3600), 10), goal: 10 }) },
  { id: "hours-30", cat: "Study", icon: "⚡", name: "30 Hours Beast", desc: "Log 30 total hours of focused study.", rarity: "epic", titleReward: "Deep Work Beast", evalFn: (s) => ({ unlocked: s.studySecTotal >= 108000, cur: Math.min(Math.round(s.studySecTotal / 3600), 30), goal: 30 }) },
  { id: "night-owl", cat: "Study", icon: "🦉", name: "Night Owl", desc: "Finish a study session after 11 PM.", rarity: "rare", titleReward: "Night Owl", evalFn: (s) => ({ unlocked: s.hasNightOwl, cur: s.hasNightOwl ? 1 : 0, goal: 1 }) },
  { id: "early-bird", cat: "Study", icon: "🌅", name: "Early Bird", desc: "Finish a study session before 7 AM.", rarity: "rare", titleReward: "Early Bird", evalFn: (s) => ({ unlocked: s.hasEarlyBird, cur: s.hasEarlyBird ? 1 : 0, goal: 1 }) },

  // Discipline
  { id: "streak-3", cat: "Discipline", icon: "✨", name: "3-Day Spark", desc: "Hold a 3-day sprint streak.", rarity: "common", evalFn: (s) => ({ unlocked: s.streak >= 3, cur: Math.min(s.streak, 3), goal: 3 }) },
  { id: "streak-7", cat: "Discipline", icon: "🛡️", name: "7-Day Iron", desc: "Hold a 7-day sprint streak.", rarity: "rare", titleReward: "Unbreakable", evalFn: (s) => ({ unlocked: s.streak >= 7, cur: Math.min(s.streak, 7), goal: 7 }) },
  { id: "streak-14", cat: "Discipline", icon: "💎", name: "14-Day Machine", desc: "Hold a 14-day sprint streak.", rarity: "epic", evalFn: (s) => ({ unlocked: s.streak >= 14, cur: Math.min(s.streak, 14), goal: 14 }) },
  {
    id: "duo-sync", cat: "Discipline", icon: "🤝", name: "Duo Power", desc: "Both study ≥1 hr on the same day.", rarity: "epic", titleReward: "Dream Duo",
    evalFn: (_s, both) => {
      const days = Object.keys(both.binit.studyDaySeconds);
      const hit = days.some((dk) => both.binit.studyDaySeconds[dk] >= 3600 && (both.arman.studyDaySeconds[dk] || 0) >= 3600);
      return { unlocked: hit, cur: hit ? 1 : 0, goal: 1 };
    }
  },

  // Engineering
  { id: "first-topic", cat: "Engineering", icon: "📚", name: "First Concept", desc: "Cover your first topic.", rarity: "common", evalFn: (s) => ({ unlocked: s.topicsDone >= 1, cur: Math.min(s.topicsDone, 1), goal: 1 }) },
  { id: "topics-15", cat: "Engineering", icon: "🧠", name: "Concept Crusher", desc: "Cover 15 curriculum topics.", rarity: "rare", evalFn: (s) => ({ unlocked: s.topicsDone >= 15, cur: Math.min(s.topicsDone, 15), goal: 15 }) },
  { id: "verified-5", cat: "Engineering", icon: "🎓", name: "Clear Teacher", desc: "Get 5 topics marked ✓ Understood.", rarity: "rare", titleReward: "Teacher of the Year", evalFn: (s) => ({ unlocked: s.verifiedCount >= 5, cur: Math.min(s.verifiedCount, 5), goal: 5 }) },
  { id: "first-prog", cat: "Engineering", icon: "💻", name: "First Build", desc: "Complete your first shared program.", rarity: "common", evalFn: (s) => ({ unlocked: s.programsDone >= 1, cur: Math.min(s.programsDone, 1), goal: 1 }) },
  { id: "progs-20", cat: "Engineering", icon: "🚀", name: "Builder Mode", desc: "Complete 20 shared programs.", rarity: "epic", evalFn: (s) => ({ unlocked: s.programsDone >= 20, cur: Math.min(s.programsDone, 20), goal: 20 }) },
  { id: "first-proof", cat: "Engineering", icon: "📤", name: "Proof Shipped", desc: "Submit your first Share Work proof.", rarity: "common", evalFn: (s) => ({ unlocked: s.proofsDone >= 1, cur: Math.min(s.proofsDone, 1), goal: 1 }) },
  { id: "bug-slayer", cat: "Engineering", icon: "🐛", name: "Bug Slayer", desc: "Log 5 real bugs in STAR bank.", rarity: "rare", titleReward: "Bug Slayer", evalFn: (s) => ({ unlocked: s.bugsLogged >= 5, cur: Math.min(s.bugsLogged, 5), goal: 5 }) },
  { id: "test-ace", cat: "Engineering", icon: "🏆", name: "Test Ace", desc: "Score ≥85% on a Daily Test.", rarity: "epic", evalFn: (s) => ({ unlocked: s.bestTestPct >= 85, cur: Math.min(s.bestTestPct, 85), goal: 85 }) },

  // Jobs
  { id: "first-app", cat: "Jobs", icon: "💼", name: "Job Hunter", desc: "Log your first job application.", rarity: "common", evalFn: (s) => ({ unlocked: s.appsSent >= 1, cur: Math.min(s.appsSent, 1), goal: 1 }) },
  { id: "apps-10", cat: "Jobs", icon: "🎯", name: "Application Blitz", desc: "Log 10 tailored job applications.", rarity: "epic", titleReward: "Offer Incoming", evalFn: (s) => ({ unlocked: s.appsSent >= 10, cur: Math.min(s.appsSent, 10), goal: 10 }) },

  // Banking
  { id: "generous", cat: "Banking", icon: "🎁", name: "Big Heart", desc: "Send a UPI Gift to your partner.", rarity: "common", evalFn: (s) => ({ unlocked: s.giftsSent >= 1, cur: Math.min(s.giftsSent, 1), goal: 1 }) },
  { id: "banker-10k", cat: "Banking", icon: "💰", name: "₹10K Earner", desc: "Earn ₹10,000 total in Sprint Bank.", rarity: "rare", titleReward: "Code Millionaire", evalFn: (s) => ({ unlocked: s.totalEarned >= 10000, cur: Math.min(s.totalEarned, 10000), goal: 10000 }) },
  { id: "rich-50k", cat: "Banking", icon: "👑", name: "₹50K Legend", desc: "Earn ₹50,000 total in Sprint Bank.", rarity: "legendary", evalFn: (s) => ({ unlocked: s.totalEarned >= 50000, cur: Math.min(s.totalEarned, 50000), goal: 50000 }) }
];

export function getUnlockedTitles(state: SprintState, user: PartnerId): string[] {
  const bStats = computePartnerStats(state, "binit");
  const aStats = computePartnerStats(state, "arman");
  const both = { binit: bStats, arman: aStats };
  const mine = both[user];
  const titles = new Set<string>();

  for (const rt of RANK_TITLES) {
    if (mine.level >= rt.minLevel) titles.add(rt.title);
  }
  for (const bd of BADGES) {
    if (bd.titleReward && bd.evalFn(mine, both).unlocked) titles.add(bd.titleReward);
  }
  return Array.from(titles);
}

export function getActiveTitle(state: SprintState, user: PartnerId): string {
  const chosen = state.equippedTitles?.[user];
  const unlocked = getUnlockedTitles(state, user);
  if (chosen && unlocked.includes(chosen)) return chosen;
  return computePartnerStats(state, user).rankTitle;
}
