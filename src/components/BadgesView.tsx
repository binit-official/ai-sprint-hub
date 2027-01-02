import { useMemo, useState } from "react";
import { Award, Check, Crown, Lock, Sparkles, Trophy } from "lucide-react";
import { PARTNERS } from "../data/curriculum";
import {
  BADGES,
  computePartnerStats,
  getActiveTitle,
  getUnlockedTitles,
  type BadgeDef
} from "../lib/achievements";
import { formatINR } from "../lib/bank";
import { fmtDurationShort } from "./FocusLabView";
import { StreakHeatmapCard } from "./StreakWidget";
import type { PartnerId, SprintState } from "../types";

const RARITY_STYLE: Record<BadgeDef["rarity"], { border: string; bg: string; label: string; color: string }> = {
  common: { border: "var(--border-strong)", bg: "var(--surface-2)", label: "Common", color: "#94a3b8" },
  rare: { border: "rgba(56,189,248,0.5)", bg: "rgba(56,189,248,0.12)", label: "Rare", color: "#38bdf8" },
  epic: { border: "rgba(167,139,250,0.55)", bg: "rgba(167,139,250,0.14)", label: "Epic", color: "#a78bfa" },
  legendary: { border: "rgba(251,191,36,0.65)", bg: "rgba(251,191,36,0.16)", label: "Legendary", color: "#fbbf24" }
};

export function BadgesView({
  state,
  onUpdate,
  onToast
}: {
  state: SprintState;
  onUpdate: (fn: (s: SprintState) => void) => void;
  onToast: (msg: string) => void;
}) {
  const active: PartnerId = state.settings.activeUser;
  const [filter, setFilter] = useState<"all" | "unlocked" | "locked" | BadgeDef["cat"]>("all");

  const bStats = useMemo(() => computePartnerStats(state, "binit"), [state]);
  const aStats = useMemo(() => computePartnerStats(state, "arman"), [state]);
  const both = { binit: bStats, arman: aStats };
  const mine = both[active];

  const myBadgeResults = useMemo(
    () => BADGES.map((bd) => ({ bd, ...bd.evalFn(mine, both) })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [state, active]
  );
  const bUnlockedCount = useMemo(() => BADGES.filter((bd) => bd.evalFn(bStats, both).unlocked).length, [bStats, aStats]);
  const aUnlockedCount = useMemo(() => BADGES.filter((bd) => bd.evalFn(aStats, both).unlocked).length, [bStats, aStats]);
  const myUnlockedCount = active === "binit" ? bUnlockedCount : aUnlockedCount;

  const unlockedTitles = useMemo(() => getUnlockedTitles(state, active), [state, active]);
  const activeTitle = useMemo(() => getActiveTitle(state, active), [state, active]);
  const bTitle = useMemo(() => getActiveTitle(state, "binit"), [state]);
  const aTitle = useMemo(() => getActiveTitle(state, "arman"), [state]);

  const leader: PartnerId | "tie" = bStats.xp > aStats.xp ? "binit" : aStats.xp > bStats.xp ? "arman" : "tie";

  const visibleBadges = myBadgeResults.filter(({ bd, unlocked }) => {
    if (filter === "unlocked") return unlocked;
    if (filter === "locked") return !unlocked;
    if (filter !== "all") return bd.cat === filter;
    return true;
  });

  const equipTitle = (title: string) => {
    onUpdate((s) => {
      if (!s.equippedTitles) s.equippedTitles = {};
      s.equippedTitles[active] = title;
    });
    onToast(`Equipped title: "${title}"`);
  };

  return (
    <div className="space-y-5">
      {/* Level & XP Hero Card */}
      <section className="hero-glow rounded-2xl p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5">
        <div className="flex items-center gap-4">
          <div
            className="w-16 h-16 rounded-2xl flex flex-col items-center justify-center font-extrabold text-white shadow-xl border border-white/20 shrink-0"
            style={{
              background: active === "binit"
                ? "linear-gradient(135deg,#0ea5e9,#6366f1)"
                : "linear-gradient(135deg,#7c3aed,#ec4899)"
            }}
          >
            <span className="text-[9.5px] uppercase tracking-widest opacity-80">LVL</span>
            <span className="text-2xl leading-none font-mono">{mine.level}</span>
          </div>
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-xl font-extrabold">{PARTNERS[active].name}</h2>
              <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-amber-500/20 border border-amber-500/40 text-amber-300">
                <Sparkles className="w-3 h-3" /> {activeTitle}
              </span>
            </div>
            <div className="text-xs font-mono text-[var(--text-muted)]">
              <b>{mine.xp.toLocaleString()} XP</b> · Next Level at {mine.xpForNextLevel.toLocaleString()} XP · {myUnlockedCount}/{BADGES.length} Badges
            </div>
            <div className="w-56 sm:w-72 h-2 rounded-full bg-[var(--surface-2)] overflow-hidden mt-1.5">
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{
                  width: `${mine.levelProgressPct}%`,
                  background: "linear-gradient(90deg,#38bdf8,#a78bfa,#fbbf24)"
                }}
              />
            </div>
          </div>
        </div>
        <div className="flex items-center gap-3 text-center">
          <div className="surface-inset px-4 py-2.5">
            <div className="text-[10px] font-bold uppercase text-[var(--text-faint)]">Streak</div>
            <div className="text-lg font-extrabold font-mono text-amber-400">{mine.streak}d</div>
          </div>
          <div className="surface-inset px-4 py-2.5">
            <div className="text-[10px] font-bold uppercase text-[var(--text-faint)]">Earned</div>
            <div className="text-lg font-extrabold font-mono text-emerald-400">{formatINR(mine.totalEarned)}</div>
          </div>
        </div>
      </section>

      {/* Friendly Binit vs Arman Leaderboard */}
      <section className="glass-card p-5 space-y-3">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <h3 className="font-bold text-sm flex items-center gap-1.5">
            <Trophy className="w-4 h-4 text-amber-400" /> Binit × Arman Friendly Leaderboard
          </h3>
          <span className="text-[11px] font-semibold text-[var(--text-faint)]">
            {leader === "tie" ? "Tied! Keep pushing together." : `${PARTNERS[leader].name} holds the Crown right now 👑`}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {([
            { id: "binit" as PartnerId, s: bStats, title: bTitle, bCount: bUnlockedCount },
            { id: "arman" as PartnerId, s: aStats, title: aTitle, bCount: aUnlockedCount }
          ]).map(({ id, s, title, bCount }) => {
            const isB = id === "binit";
            const accent = isB ? "var(--binit)" : "var(--arman)";
            const isLead = leader === id;
            return (
              <div
                key={id}
                className="surface-inset p-4 space-y-3"
                style={isLead ? { borderColor: "rgba(251,191,36,0.55)", background: "rgba(251,191,36,0.06)" } : undefined}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div
                      className="w-9 h-9 rounded-full flex items-center justify-center text-xs font-extrabold text-white"
                      style={{ background: isB ? "linear-gradient(135deg,#0ea5e9,#38bdf8)" : "linear-gradient(135deg,#7c3aed,#a78bfa)" }}
                    >
                      {PARTNERS[id].initial}
                    </div>
                    <div>
                      <div className="font-extrabold text-sm flex items-center gap-1.5" style={{ color: accent }}>
                        {PARTNERS[id].name} {isLead && <Crown className="w-3.5 h-3.5 text-amber-400" />}
                      </div>
                      <div className="text-[11px] text-[var(--text-faint)]">Lv {s.level} · {title}</div>
                    </div>
                  </div>
                  <div className="font-mono font-extrabold text-base">{s.xp.toLocaleString()} XP</div>
                </div>
                <div className="grid grid-cols-4 gap-2 text-center text-[11px]">
                  <div className="rounded-lg bg-[var(--bg-elev)] py-1.5">
                    <div className="font-mono font-bold text-sky-400">{fmtDurationShort(s.studySecWeek)}</div>
                    <div className="text-[9.5px] text-[var(--text-faint)]">7d Hrs</div>
                  </div>
                  <div className="rounded-lg bg-[var(--bg-elev)] py-1.5">
                    <div className="font-mono font-bold text-emerald-400">{formatINR(s.totalEarned)}</div>
                    <div className="text-[9.5px] text-[var(--text-faint)]">Earned</div>
                  </div>
                  <div className="rounded-lg bg-[var(--bg-elev)] py-1.5">
                    <div className="font-mono font-bold text-violet-300">{bCount}/{BADGES.length}</div>
                    <div className="text-[9.5px] text-[var(--text-faint)]">Badges</div>
                  </div>
                  <div className="rounded-lg bg-[var(--bg-elev)] py-1.5">
                    <div className="font-mono font-bold text-amber-400">{s.streak}d</div>
                    <div className="text-[9.5px] text-[var(--text-faint)]">Streak</div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 14-Day Streak Heatmap */}
      <StreakHeatmapCard state={state} />

      {/* Equippable Titles */}
      <section className="glass-card p-5 space-y-2.5">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <h3 className="font-bold text-sm flex items-center gap-1.5">
            <Award className="w-4 h-4 text-violet-400" /> Equippable Titles ({unlockedTitles.length} Unlocked)
          </h3>
          <span className="text-[11px] text-[var(--text-faint)]">Shown under your name in the sidebar &amp; Leaderboard</span>
        </div>
        <div className="flex flex-wrap gap-2">
          {unlockedTitles.map((t) => {
            const on = t === activeTitle;
            return (
              <button
                key={t}
                onClick={() => equipTitle(t)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold border cursor-pointer transition"
                style={
                  on
                    ? { background: "var(--amber-soft)", borderColor: "var(--amber)", color: "var(--amber)" }
                    : { background: "var(--surface-2)", borderColor: "var(--border)", color: "var(--text-muted)" }
                }
              >
                {on && <Check className="w-3 h-3" />} {t}
              </button>
            );
          })}
        </div>
      </section>

      {/* 24-Badge Trophy Grid */}
      <section className="glass-card p-5 space-y-3">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <h3 className="font-bold text-sm">Badges &amp; Achievements ({myUnlockedCount}/{BADGES.length})</h3>
          <div className="flex flex-wrap gap-1">
            {(["all","unlocked","locked","Study","Discipline","Engineering","Jobs","Banking"] as const).map((k) => (
              <button
                key={k}
                onClick={() => setFilter(k)}
                className={`px-2.5 py-1 rounded-lg text-[10.5px] font-bold cursor-pointer border ${
                  filter === k
                    ? "bg-[var(--surface-solid)] text-[var(--text)] border-[var(--border-strong)]"
                    : "bg-[var(--surface-2)] text-[var(--text-faint)] border-[var(--border)]"
                }`}
              >
                {k === "all" ? "All" : k === "unlocked" ? "Unlocked" : k === "locked" ? "Locked" : k}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {visibleBadges.map(({ bd, unlocked, cur, goal }) => {
            const rs = RARITY_STYLE[bd.rarity];
            const pct = Math.min(100, Math.round((cur / Math.max(1, goal)) * 100));
            return (
              <div
                key={bd.id}
                className="rounded-xl p-3.5 border space-y-2 transition"
                style={{
                  borderColor: unlocked ? rs.border : "var(--border)",
                  background: unlocked ? rs.bg : "var(--bg-elev)",
                  opacity: unlocked ? 1 : 0.72
                }}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="text-2xl leading-none">{unlocked ? bd.icon : "🔒"}</span>
                    <div>
                      <div className="text-xs font-extrabold flex items-center gap-1.5">
                        {bd.name}
                        {!unlocked && <Lock className="w-3 h-3 text-[var(--text-faint)]" />}
                      </div>
                      <div className="text-[10px] font-bold uppercase tracking-wider" style={{ color: rs.color }}>
                        {bd.cat} · {rs.label}
                      </div>
                    </div>
                  </div>
                  {unlocked && <span className="text-[10px] font-bold text-emerald-400">✓</span>}
                </div>
                <p className="text-[11.5px] text-[var(--text-muted)] leading-snug">{bd.desc}</p>
                {bd.titleReward && (
                  <div className="text-[10px] font-semibold text-amber-300">
                    Unlocks title: <b>“{bd.titleReward}”</b>
                  </div>
                )}
                {!unlocked && (
                  <div className="space-y-1">
                    <div className="flex justify-between text-[10px] font-mono text-[var(--text-faint)]">
                      <span>Progress</span>
                      <span>{cur}/{goal}</span>
                    </div>
                    <div className="h-1 rounded-full bg-[var(--surface-2)] overflow-hidden">
                      <div className="h-full rounded-full" style={{ width: `${pct}%`, background: rs.color }} />
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
