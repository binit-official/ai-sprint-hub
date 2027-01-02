import { useMemo, useState } from "react";
import { Flame, Shield, Users } from "lucide-react";
import { PARTNERS } from "../data/curriculum";
import { formatINR } from "../lib/bank";
import {
  computeDuoStreak,
  computePartnerStreak,
  MAX_FREEZE_SHIELDS,
  MIN_DAILY_STUDY_SEC,
  STREAK_FREEZE_PRICE
} from "../lib/streaks";
import type { PartnerId, SprintState } from "../types";

const TILE_COLORS = {
  done: "bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.45)]",
  frozen: "bg-sky-400 shadow-[0_0_8px_rgba(56,189,248,0.45)]",
  missed: "bg-white/10",
  "today-open": "bg-amber-400/25 border border-amber-400/70"
};

export function StreakHeaderPill({
  state,
  onBuyFreeze
}: {
  state: SprintState;
  onBuyFreeze: () => void;
}) {
  const active: PartnerId = state.settings.activeUser;
  const [open, setOpen] = useState(false);

  const mine = useMemo(() => computePartnerStreak(state, active), [state, active]);
  const duo = useMemo(() => computeDuoStreak(state), [state]);
  const bankBal = state.bank?.accounts?.[active]?.bankBalance || 0;
  const canBuy = bankBal >= STREAK_FREEZE_PRICE && mine.freezesAvailable < MAX_FREEZE_SHIELDS;

  return (
    <div className="relative">
      <button
        onClick={() => setOpen((v) => !v)}
        className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full text-xs font-mono font-extrabold border cursor-pointer transition ${
          mine.atRisk
            ? "bg-amber-500/20 border-amber-400/60 text-amber-300 animate-pulse"
            : mine.current > 0
              ? "bg-orange-500/15 border-orange-400/45 text-orange-300 hover:bg-orange-500/25"
              : "bg-[var(--surface-2)] border-[var(--border)] text-[var(--text-muted)] hover:bg-[var(--surface-hover)]"
        }`}
        title={mine.atRisk ? `Streak at risk! ${mine.hoursLeftToday}h ${mine.minsLeftToday}m left` : `${mine.tierLabel} (${mine.multiplier}x)`}
      >
        <Flame className="w-3.5 h-3.5" />
        <span>{mine.current}d</span>
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div className="absolute left-0 sm:left-0 mt-2 w-72 rounded-2xl bg-[var(--surface-solid)] border border-[var(--border-strong)] shadow-2xl p-4 z-50 space-y-3 text-xs">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-sm font-extrabold flex items-center gap-1.5">
                  <Flame className="w-4 h-4 text-orange-400" />
                  {mine.current}-Day Streak
                </div>
                <div className="text-[11px] text-[var(--text-muted)]">
                  {mine.tierLabel} · <b>{mine.multiplier}×</b> Bank Pay · Best: <b>{mine.best}d</b>
                </div>
              </div>
              <span className="px-2 py-0.5 rounded-full bg-violet-500/15 border border-violet-500/35 text-violet-300 font-bold text-[10.5px] inline-flex items-center gap-1">
                <Users className="w-3 h-3" /> {duo}d Duo
              </span>
            </div>

            {/* Today's study requirement bar */}
            <div className="px-2.5 py-2 rounded-xl bg-white/5 border border-white/10 space-y-1">
              <div className="flex justify-between text-[10.5px] font-semibold">
                <span className="text-[var(--text-muted)]">Today&apos;s Timer Goal</span>
                <span className={mine.activeToday ? "text-emerald-300 font-bold" : "text-amber-300"}>
                  {Math.min(15, Math.floor(mine.todaySec / 60))}/{Math.round(MIN_DAILY_STUDY_SEC / 60)}m {mine.activeToday ? "✓" : ""}
                </span>
              </div>
              <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all ${mine.activeToday ? "bg-emerald-400" : "bg-amber-400"}`}
                  style={{ width: `${Math.min(100, Math.round((mine.todaySec / MIN_DAILY_STUDY_SEC) * 100))}%` }}
                />
              </div>
            </div>

            {mine.atRisk && (
              <div className="px-2.5 py-2 rounded-xl bg-amber-500/15 border border-amber-400/40 text-amber-200 font-semibold text-[11px]">
                At risk — log {Math.max(1, Math.ceil((MIN_DAILY_STUDY_SEC - mine.todaySec) / 60))}m study today ({mine.hoursLeftToday}h {mine.minsLeftToday}m left)
              </div>
            )}

            {/* 14-day Heatmap */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-[var(--text-faint)]">
                <span>Last 14 Days</span>
                <span>Next: {mine.nextMilestone}d</span>
              </div>
              <div className="grid grid-cols-[repeat(14,minmax(0,1fr))] gap-1">
                {mine.tiles14.map((t) => (
                  <div
                    key={t.dateISO}
                    title={`${t.label}: ${t.minutes}m studied (${t.status === "done" ? "Active" : t.status === "frozen" ? "Frozen" : t.status === "today-open" ? "Today" : "Missed"})`}
                    className={`h-3.5 rounded-[4px] ${TILE_COLORS[t.status]}`}
                  />
                ))}
              </div>
            </div>

            {/* Freeze Shields */}
            <div className="pt-2 border-t border-[var(--border)] flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <Shield className="w-4 h-4 text-sky-400" />
                <div>
                  <div className="font-bold">{mine.freezesAvailable}/{MAX_FREEZE_SHIELDS} Freeze Shields</div>
                  <div className="text-[10px] text-[var(--text-faint)]">+1 free every 7d</div>
                </div>
              </div>
              <button
                disabled={!canBuy}
                onClick={() => { onBuyFreeze(); }}
                className="px-2.5 py-1.5 rounded-lg text-[10.5px] font-extrabold bg-sky-400 text-slate-950 disabled:opacity-40 cursor-pointer shrink-0"
              >
                {mine.freezesAvailable >= MAX_FREEZE_SHIELDS ? "Max" : formatINR(STREAK_FREEZE_PRICE)}
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

export function StreakHeatmapCard({ state }: { state: SprintState }) {
  const bInfo = useMemo(() => computePartnerStreak(state, "binit"), [state]);
  const aInfo = useMemo(() => computePartnerStreak(state, "arman"), [state]);
  const duo = useMemo(() => computeDuoStreak(state), [state]);

  return (
    <section className="glass-card p-5 space-y-3">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2 font-extrabold text-sm">
          <Flame className="w-4 h-4 text-orange-400" />
          14-Day Streak Heatmap
        </div>
        <span className="px-2.5 py-0.5 rounded-full bg-violet-500/15 border border-violet-500/35 text-violet-300 font-bold text-[11px] inline-flex items-center gap-1">
          <Users className="w-3 h-3" /> {duo}d Duo Streak
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {([
          { id: "binit" as PartnerId, info: bInfo, accent: "var(--binit)" },
          { id: "arman" as PartnerId, info: aInfo, accent: "var(--arman)" }
        ]).map(({ id, info, accent }) => (
          <div key={id} className="surface-inset p-3.5 space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <div className="font-extrabold flex items-center gap-1.5" style={{ color: accent }}>
                {PARTNERS[id].name}
                <span className="font-mono text-orange-300">🔥 {info.current}d</span>
              </div>
              <div className="text-[10.5px] text-[var(--text-faint)] font-mono">
                Best {info.best}d · {info.multiplier}× · 🧊 {info.freezesAvailable}
              </div>
            </div>
            <div className="grid grid-cols-[repeat(14,minmax(0,1fr))] gap-1">
              {info.tiles14.map((t) => (
                <div
                  key={t.dateISO}
                  title={`${t.label}: ${t.minutes}m studied (${t.status === "done" ? "Active" : t.status === "frozen" ? "Frozen" : t.status === "today-open" ? "Today" : "Missed"})`}
                  className={`h-4 rounded-[4px] ${TILE_COLORS[t.status]}`}
                />
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
