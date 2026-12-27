import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from "recharts";
import {
  Clock,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Square,
  Timer,
  Trash2
} from "lucide-react";
import { DAYS, PARTNERS } from "../data/curriculum";
import { uid } from "../lib/store";
import { BankView } from "./BankView";
import { BadgesView } from "./BadgesView";
import { PetsView } from "./PetsView";
import type { LiveEvent } from "../lib/presence";
import type { BankTxKind, PartnerId, SprintState, StudyCategory, StudyLogEntry, ViewId } from "../types";

export const STUDY_CATEGORIES: StudyCategory[] = [
  "Concepts",
  "Coding",
  "RAG / Agents",
  "Debugging",
  "Teach-Back",
  "Interview Prep",
  "Projects",
  "DSA / SQL"
];

const CAT_COLORS: Record<StudyCategory, string> = {
  Concepts: "#38bdf8",
  Coding: "#34d399",
  "RAG / Agents": "#a78bfa",
  Debugging: "#fb7185",
  "Teach-Back": "#fbbf24",
  "Interview Prep": "#f472b6",
  Projects: "#60a5fa",
  "DSA / SQL": "#2dd4bf"
};

export interface ActiveTimerState {
  running: boolean;
  mode: "stopwatch" | "pomodoro";
  targetMin: number;       // 25 | 50 | 90 for pomodoro
  accumulatedSec: number;  // elapsed before current running segment
  segmentStartedAt: number | null; // epoch ms when current segment began
  firstStartedAt: string;  // ISO timestamp of session start
  dayId: string;
  category: StudyCategory;
  note: string;
}

export function loadActiveTimer(user: PartnerId): ActiveTimerState | null {
  try {
    const raw = localStorage.getItem(`ai_sprint_active_timer_${user}`);
    return raw ? (JSON.parse(raw) as ActiveTimerState) : null;
  } catch {
    return null;
  }
}

export function saveActiveTimer(user: PartnerId, timer: ActiveTimerState | null): void {
  try {
    if (!timer) localStorage.removeItem(`ai_sprint_active_timer_${user}`);
    else localStorage.setItem(`ai_sprint_active_timer_${user}`, JSON.stringify(timer));
  } catch { /* noop */ }
}

export function computeElapsedSec(timer: ActiveTimerState | null, nowMs = Date.now()): number {
  if (!timer) return 0;
  const extra = timer.running && timer.segmentStartedAt ? Math.max(0, Math.floor((nowMs - timer.segmentStartedAt) / 1000)) : 0;
  return timer.accumulatedSec + extra;
}

export function fmtHMS(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  if (h > 0) return `${h}:${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}`;
  return `${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}`;
}

export function fmtDurationShort(sec: number): string {
  const m = Math.round(sec / 60);
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60);
  const rm = m % 60;
  return rm === 0 ? `${h}h` : `${h}h ${rm}m`;
}

function localDateKey(iso: string): string {
  const d = new Date(iso);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/* ==================== COMPACT TOPBAR TIMER PILL ==================== */
export function TimerHeaderPill({
  timer,
  elapsedSec,
  onOpenFocus,
  onTogglePause,
  onStopAndSave
}: {
  timer: ActiveTimerState | null;
  elapsedSec: number;
  onOpenFocus: () => void;
  onTogglePause: () => void;
  onStopAndSave: () => void;
}) {
  if (!timer) {
    return (
      <button
        onClick={onOpenFocus}
        className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-[11.5px] font-bold bg-[var(--surface-2)] hover:bg-[var(--surface-hover)] border border-[var(--border)] text-[var(--text-muted)] cursor-pointer transition"
        title="Open Focus Timer & Study Time Logs"
      >
        <Timer className="w-3.5 h-3.5 text-sky-400" />
        <span>Focus</span>
      </button>
    );
  }

  const displaySec = timer.mode === "pomodoro" ? Math.max(0, timer.targetMin * 60 - elapsedSec) : elapsedSec;
  return (
    <div
      className="flex items-center gap-1 pl-2.5 pr-1 py-1 rounded-full text-[11.5px] font-bold border transition"
      style={{
        background: timer.running ? "rgba(52,211,153,0.14)" : "rgba(251,191,36,0.14)",
        borderColor: timer.running ? "rgba(52,211,153,0.45)" : "rgba(251,191,36,0.45)",
        color: timer.running ? "#34d399" : "#fbbf24"
      }}
    >
      <button onClick={onOpenFocus} className="inline-flex items-center gap-1.5 cursor-pointer font-mono">
        <span className={`w-2 h-2 rounded-full ${timer.running ? "animate-pulse bg-emerald-400" : "bg-amber-400"}`} />
        <span>{fmtHMS(displaySec)}</span>
      </button>
      <button
        onClick={onTogglePause}
        className="p-1 rounded-full hover:bg-white/10 cursor-pointer"
        title={timer.running ? "Pause timer" : "Resume timer"}
      >
        {timer.running ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
      </button>
      <button
        onClick={onStopAndSave}
        className="p-1 rounded-full hover:bg-white/10 cursor-pointer text-rose-300"
        title="Stop & save study session"
      >
        <Square className="w-3 h-3" />
      </button>
    </div>
  );
}

/* ==================== FULL FOCUS LAB VIEW ==================== */
export function FocusLabView({
  state,
  curDayId,
  initialSubTab = "timer",
  subTabNonce = 0,
  streakDays,
  timer,
  elapsedSec,
  onStartTimer,
  onTogglePause,
  onStopAndSave,
  onDiscardTimer,
  onUpdateTimerMeta,
  onUpdate,
  onToast,
  onEmitLive,
  onBankSms,
  onSubTabChange
}: {
  state: SprintState;
  curDayId: string;
  initialSubTab?: "timer" | "bank" | "badges" | "pets";
  subTabNonce?: number;
  streakDays: number;
  timer: ActiveTimerState | null;
  elapsedSec: number;
  onStartTimer: (cfg: { mode: "stopwatch" | "pomodoro"; targetMin: number; dayId: string; category: StudyCategory; note: string }) => void;
  onTogglePause: () => void;
  onStopAndSave: () => void;
  onDiscardTimer: () => void;
  onUpdateTimerMeta: (patch: Partial<Pick<ActiveTimerState, "dayId" | "category" | "note">>) => void;
  onUpdate: (fn: (s: SprintState) => void) => void;
  onToast: (msg: string) => void;
  onEmitLive?: (kind: LiveEvent["kind"], title: string, detail: string, targetView?: ViewId, sourceId?: string) => void;
  onBankSms: (kind: BankTxKind, amount: number, title: string, ref: string, bal: number, wallet?: number) => void;
  onSubTabChange?: (tab: "timer" | "bank" | "badges" | "pets") => void;
}) {
  const active: PartnerId = state.settings.activeUser;
  const partner: PartnerId = active === "binit" ? "arman" : "binit";
  const [subTab, setSubTab] = useState<"timer" | "bank" | "badges" | "pets">(initialSubTab);

  useEffect(() => {
    if (subTabNonce > 0) setSubTab(initialSubTab);
  }, [initialSubTab, subTabNonce]);

  useEffect(() => {
    onSubTabChange?.(subTab);
  }, [subTab, onSubTabChange]);

  // Pre-start controls
  const [setupMode, setSetupMode] = useState<"stopwatch" | "pomodoro">("pomodoro");
  const [targetMin, setTargetMin] = useState(50);
  const [dayId, setDayId] = useState(curDayId);
  const [category, setCategory] = useState<StudyCategory>("Coding");
  const [note, setNote] = useState("");

  // Manual log form
  const [showManual, setShowManual] = useState(false);
  const [mDay, setMDay] = useState(curDayId);
  const [mCat, setMCat] = useState<StudyCategory>("Concepts");
  const [mMins, setMMins] = useState("30");
  const [mDate, setMDate] = useState(() => localDateKey(new Date().toISOString()));
  const [mNote, setMNote] = useState("");

  // History filter
  const [ownerFilter, setOwnerFilter] = useState<"all" | PartnerId>("all");

  const logs = state.studyLogs || [];
  const todayKey = localDateKey(new Date().toISOString());

  const stats = useMemo(() => {
    const myLogs = logs.filter((l) => l.user === active);
    const partnerLogs = logs.filter((l) => l.user === partner);
    const weekCutoff = Date.now() - 7 * 86400000;

    const myToday = myLogs.filter((l) => localDateKey(l.endedAt) === todayKey).reduce((a, b) => a + b.durationSec, 0);
    const partnerToday = partnerLogs.filter((l) => localDateKey(l.endedAt) === todayKey).reduce((a, b) => a + b.durationSec, 0);
    const myWeek = myLogs.filter((l) => new Date(l.endedAt).getTime() >= weekCutoff).reduce((a, b) => a + b.durationSec, 0);
    const myTotal = myLogs.reduce((a, b) => a + b.durationSec, 0);
    const myAvg = myLogs.length > 0 ? Math.round(myTotal / myLogs.length) : 0;

    // Last 7 days Binit vs Arman chart
    const chartData: { date: string; label: string; Binit: number; Arman: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dk = localDateKey(d.toISOString());
      const lbl = d.toLocaleDateString("en-US", { weekday: "short" });
      const bSec = logs.filter((l) => l.user === "binit" && localDateKey(l.endedAt) === dk).reduce((a, b) => a + b.durationSec, 0);
      const aSec = logs.filter((l) => l.user === "arman" && localDateKey(l.endedAt) === dk).reduce((a, b) => a + b.durationSec, 0);
      chartData.push({
        date: dk,
        label: lbl,
        Binit: Math.round((bSec / 3600) * 100) / 100,
        Arman: Math.round((aSec / 3600) * 100) / 100
      });
    }

    // Category breakdown (my total)
    const catMap = new Map<StudyCategory, number>();
    for (const l of myLogs) catMap.set(l.category, (catMap.get(l.category) || 0) + l.durationSec);
    const catRows = STUDY_CATEGORIES
      .map((cat) => ({ cat, sec: catMap.get(cat) || 0, pct: myTotal > 0 ? Math.round(((catMap.get(cat) || 0) / myTotal) * 100) : 0 }))
      .filter((r) => r.sec > 0)
      .sort((a, b) => b.sec - a.sec);

    return { myToday, partnerToday, myWeek, myTotal, myAvg, myCount: myLogs.length, chartData, catRows };
  }, [logs, active, partner, todayKey]);

  const activeMode = timer ? timer.mode : setupMode;
  const activeTargetSec = (timer ? timer.targetMin : targetMin) * 60;
  const displaySec = timer
    ? activeMode === "pomodoro"
      ? Math.max(0, activeTargetSec - elapsedSec)
      : elapsedSec
    : activeMode === "pomodoro"
      ? activeTargetSec
      : 0;

  const progress = activeMode === "pomodoro" && activeTargetSec > 0
    ? Math.min(1, elapsedSec / activeTargetSec)
    : Math.min(1, (elapsedSec % 3600) / 3600);
  const r = 74;
  const circ = 2 * Math.PI * r;
  const overThreeHours = elapsedSec >= 3 * 3600;

  const activeDay = timer ? timer.dayId : dayId;
  const activeCat = timer ? timer.category : category;
  const activeNote = timer ? timer.note : note;

  const addManualLog = (e: React.FormEvent) => {
    e.preventDefault();
    const mins = Number(mMins);
    if (!Number.isFinite(mins) || mins < 1 || mins > 600) {
      onToast("Enter minutes between 1 and 600.");
      return;
    }
    const endDt = new Date(`${mDate}T12:00:00`);
    const endIso = Number.isNaN(endDt.getTime()) ? new Date().toISOString() : endDt.toISOString();
    const startIso = new Date(new Date(endIso).getTime() - mins * 60_000).toISOString();
    const entry: StudyLogEntry = {
      id: uid("slg"),
      user: active,
      dayId: mDay,
      category: mCat,
      note: mNote.trim() || "Manual study log",
      mode: "manual",
      durationSec: Math.round(mins * 60),
      startedAt: startIso,
      endedAt: endIso
    };
    onUpdate((s) => {
      if (!Array.isArray(s.studyLogs)) s.studyLogs = [];
      s.studyLogs.unshift(entry);
    });
    setMNote("");
    setShowManual(false);
    onToast(`Logged ${mins}m of ${mCat}!`);
  };

  const visibleLogs = logs
    .filter((l) => (ownerFilter === "all" ? true : l.user === ownerFilter))
    .slice()
    .sort((a, b) => new Date(b.endedAt).getTime() - new Date(a.endedAt).getTime())
    .slice(0, 50);

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight flex items-center gap-2">
            <Timer className="w-6 h-6 text-sky-400" /> {subTab === "bank" ? "Sprint Bank (₹ INR)" : subTab === "badges" ? "Titles, Badges & Leaderboard" : subTab === "pets" ? "3D Living Pets & Shop" : "Focus Lab — Study Time Logs"}
          </h1>
          <p className="text-sm text-[var(--text-muted)]">
            {subTab === "bank"
              ? "Real rupee banking for your sprint — earn from deep work, withdraw via ATM, send UPI gifts & mutual loans."
              : subTab === "badges"
                ? "Earn XP, climb ranks, equip custom titles, unlock 24 badges & track your friendly weekly lead!"
                : subTab === "pets"
                  ? "True 3D WebGL living animals — adopt a free Squirrel or Mouse, dress them in 3D gear, manage your Pet House & shop with ₹."
                  : "Track real deep work with labels, Pomodoro presets, and Binit × Arman analytics. Timer keeps running across pages!"}
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <div className="inline-flex gap-1 p-1 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] flex-wrap">
            <button
              onClick={() => setSubTab("timer")}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition ${subTab === "timer" ? "bg-[var(--surface-solid)] text-[var(--text)] shadow" : "text-[var(--text-muted)]"}`}
            >
              ⏱️ Timer &amp; Logs
            </button>
            <button
              onClick={() => setSubTab("bank")}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition ${subTab === "bank" ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/35" : "text-[var(--text-muted)]"}`}
            >
              ₹ Sprint Bank
            </button>
            <button
              onClick={() => setSubTab("badges")}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition ${subTab === "badges" ? "bg-amber-500/20 text-amber-300 border border-amber-500/35" : "text-[var(--text-muted)]"}`}
            >
              🏆 Badges &amp; Rank
            </button>
            <button
              onClick={() => setSubTab("pets")}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition ${subTab === "pets" ? "bg-pink-500/20 text-pink-300 border border-pink-500/35" : "text-[var(--text-muted)]"}`}
            >
              🐾 3D Pets &amp; Shop
            </button>
          </div>
          {subTab === "timer" && (
            <button
              onClick={() => setShowManual((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-[var(--surface-2)] hover:bg-[var(--surface-hover)] border border-[var(--border-strong)] cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> {showManual ? "Hide Manual Form" : "Log Past Session"}
            </button>
          )}
        </div>
      </div>

      {/* Phase Status Strip */}
      <div className="flex items-center gap-2 flex-wrap text-[11px] font-semibold">
        <span className="px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/35 text-emerald-300">Phase 1: Timer &amp; Logs (Live)</span>
        <span className="px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/35 text-emerald-300">Phase 2: ₹ INR Sprint Bank &amp; ATM (Live)</span>
        <span className="px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/35 text-emerald-300">Phase 3: Titles &amp; Badges (Live)</span>
        <span className="px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/35 text-emerald-300">Phase 4: 3D Living Pets &amp; Shop (Live)</span>
      </div>

      {subTab === "bank" ? (
        <BankView
          state={state}
          streakDays={streakDays}
          onUpdate={onUpdate}
          onToast={onToast}
          onEmitLive={onEmitLive}
          onBankSms={onBankSms}
        />
      ) : subTab === "badges" ? (
        <BadgesView
          state={state}
          onUpdate={onUpdate}
          onToast={onToast}
        />
      ) : subTab === "pets" ? (
        <PetsView
          state={state}
          studying={Boolean(timer?.running)}
          onUpdate={onUpdate}
          onToast={onToast}
          onEmitLive={onEmitLive}
          onBankSms={onBankSms}
          onGoToBank={() => setSubTab("bank")}
        />
      ) : (
        <>

      {/* Manual Log Inline Form */}
      {showManual && (
        <motion.form
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          onSubmit={addManualLog}
          className="glass-card p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end"
        >
          <div>
            <label className="block text-[11px] font-bold text-[var(--text-muted)] mb-1">Day</label>
            <select className="input-ui text-xs" value={mDay} onChange={(e) => setMDay(e.target.value)}>
              {DAYS.map((d) => (
                <option key={d.id} value={d.id} className="bg-[var(--surface-solid)]">{d.code}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-bold text-[var(--text-muted)] mb-1">Category</label>
            <select className="input-ui text-xs" value={mCat} onChange={(e) => setMCat(e.target.value as StudyCategory)}>
              {STUDY_CATEGORIES.map((c) => (
                <option key={c} value={c} className="bg-[var(--surface-solid)]">{c}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-bold text-[var(--text-muted)] mb-1">Minutes</label>
            <input type="number" min={1} max={600} className="input-ui text-xs" value={mMins} onChange={(e) => setMMins(e.target.value)} />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-[var(--text-muted)] mb-1">Date</label>
            <input type="date" className="input-ui text-xs" value={mDate} onChange={(e) => setMDate(e.target.value)} />
          </div>
          <button type="submit" className="btn-brand py-2 px-4 rounded-xl text-xs font-bold cursor-pointer">
            Save Log
          </button>
          <div className="sm:col-span-2 lg:col-span-5">
            <input className="input-ui text-xs" placeholder="Optional note (e.g. 'Read Python classes & decorators')" value={mNote} onChange={(e) => setMNote(e.target.value)} />
          </div>
        </motion.form>
      )}

      {/* Main Timer Studio */}
      <section className="hero-glow rounded-2xl p-6 grid grid-cols-1 lg:grid-cols-[230px_1fr] gap-6 items-center">
        {/* Radial Clock */}
        <div className="relative flex items-center justify-center mx-auto w-[180px] h-[180px]">
          <svg width="180" height="180" className="-rotate-90">
            <circle cx="90" cy="90" r={r} fill="none" stroke="rgba(148,163,184,0.18)" strokeWidth="10" />
            <circle
              cx="90"
              cy="90"
              r={r}
              fill="none"
              stroke={timer?.running ? "#34d399" : timer ? "#fbbf24" : "#38bdf8"}
              strokeWidth="10"
              strokeLinecap="round"
              strokeDasharray={circ}
              strokeDashoffset={circ * (1 - progress)}
              className="transition-all duration-500"
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="font-mono font-extrabold text-3xl tracking-tight">{fmtHMS(displaySec)}</span>
            <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-faint)] mt-1">
              {timer ? (timer.running ? "Focusing" : "Paused") : activeMode === "pomodoro" ? `${targetMin}m Deep Work` : "Stopwatch"}
            </span>
          </div>
        </div>

        {/* Controls & Labeling */}
        <div className="space-y-4">
          {overThreeHours && (
            <div className="rounded-xl px-3.5 py-2 text-xs font-semibold border border-amber-500/40 bg-amber-500/10 text-amber-300">
              Still studying? Timer passed 3 hours — remember to Stop &amp; Save when done!
            </div>
          )}

          {/* Mode + Presets (locked while running) */}
          {!timer && (
            <div className="flex items-center gap-2 flex-wrap">
              <div className="inline-flex gap-1 p-1 rounded-xl bg-[var(--surface-2)] border border-[var(--border)]">
                <button
                  onClick={() => setSetupMode("pomodoro")}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${setupMode === "pomodoro" ? "bg-[var(--surface-solid)] text-[var(--text)] shadow" : "text-[var(--text-muted)]"}`}
                >
                  Pomodoro
                </button>
                <button
                  onClick={() => setSetupMode("stopwatch")}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${setupMode === "stopwatch" ? "bg-[var(--surface-solid)] text-[var(--text)] shadow" : "text-[var(--text-muted)]"}`}
                >
                  Stopwatch
                </button>
              </div>
              {setupMode === "pomodoro" && (
                <div className="inline-flex gap-1.5">
                  {[25, 50, 90].map((m) => (
                    <button
                      key={m}
                      onClick={() => setTargetMin(m)}
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-mono font-bold border cursor-pointer ${
                        targetMin === m ? "bg-sky-500/20 border-sky-400 text-sky-300" : "bg-[var(--surface-2)] border-[var(--border)] text-[var(--text-muted)]"
                      }`}
                    >
                      {m}m
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Category Pills */}
          <div className="flex flex-wrap gap-1.5">
            {STUDY_CATEGORIES.map((c) => {
              const on = activeCat === c;
              const col = CAT_COLORS[c];
              return (
                <button
                  key={c}
                  onClick={() => {
                    if (timer) onUpdateTimerMeta({ category: c });
                    else setCategory(c);
                  }}
                  className="px-2.5 py-1 rounded-full text-[11px] font-bold border cursor-pointer transition"
                  style={
                    on
                      ? { background: `${col}26`, borderColor: col, color: col }
                      : { background: "var(--surface-2)", borderColor: "var(--border)", color: "var(--text-muted)" }
                  }
                >
                  {c}
                </button>
              );
            })}
          </div>

          {/* Day + Note */}
          <div className="grid grid-cols-1 sm:grid-cols-[140px_1fr] gap-2.5">
            <select
              className="input-ui text-xs"
              value={activeDay}
              onChange={(e) => {
                if (timer) onUpdateTimerMeta({ dayId: e.target.value });
                else setDayId(e.target.value);
              }}
            >
              {DAYS.map((d) => (
                <option key={d.id} value={d.id} className="bg-[var(--surface-solid)]">{d.code}</option>
              ))}
            </select>
            <input
              className="input-ui text-xs"
              placeholder="What are you studying right now? (e.g. 'Python OOP & classes')"
              value={activeNote}
              onChange={(e) => {
                if (timer) onUpdateTimerMeta({ note: e.target.value });
                else setNote(e.target.value);
              }}
            />
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-2.5 flex-wrap pt-1">
            {!timer ? (
              <button
                onClick={() => onStartTimer({ mode: setupMode, targetMin, dayId, category, note })}
                className="btn-brand inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-extrabold cursor-pointer"
              >
                <Play className="w-4 h-4" /> Start Focus Session
              </button>
            ) : (
              <>
                <button
                  onClick={onTogglePause}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold bg-[var(--surface-2)] hover:bg-[var(--surface-hover)] border border-[var(--border-strong)] cursor-pointer"
                >
                  {timer.running ? <><Pause className="w-4 h-4 text-amber-400" /> Pause</> : <><Play className="w-4 h-4 text-emerald-400" /> Resume</>}
                </button>
                <button
                  onClick={onStopAndSave}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-extrabold bg-emerald-500 hover:bg-emerald-400 text-slate-950 cursor-pointer"
                >
                  <Square className="w-4 h-4" /> Stop &amp; Save ({fmtDurationShort(elapsedSec)})
                </button>
                <button
                  onClick={onDiscardTimer}
                  className="inline-flex items-center gap-1 px-3 py-2.5 rounded-xl text-xs font-semibold text-[var(--text-faint)] hover:text-rose-400 bg-[var(--surface-2)] border border-[var(--border)] cursor-pointer"
                  title="Discard without saving"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> Discard
                </button>
              </>
            )}
            <span className="text-[11px] text-[var(--text-faint)]">
              Min <b>1 min</b> saved · Phase 2 will pay real <b>₹</b> per focused session!
            </span>
          </div>
        </div>
      </section>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="glass-card p-4">
          <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-faint)]">Today ({PARTNERS[active].name})</div>
          <div className="text-2xl font-extrabold font-mono mt-1" style={{ color: active === "binit" ? "var(--binit)" : "var(--arman)" }}>
            {fmtDurationShort(stats.myToday)}
          </div>
          <div className="text-[11px] text-[var(--text-faint)] mt-0.5">{PARTNERS[partner].name}: {fmtDurationShort(stats.partnerToday)}</div>
        </div>
        <div className="glass-card p-4">
          <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-faint)]">Last 7 Days</div>
          <div className="text-2xl font-extrabold font-mono mt-1 text-emerald-400">{fmtDurationShort(stats.myWeek)}</div>
          <div className="text-[11px] text-[var(--text-faint)] mt-0.5">Focused study time</div>
        </div>
        <div className="glass-card p-4">
          <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-faint)]">Total Sprint</div>
          <div className="text-2xl font-extrabold font-mono mt-1 text-[var(--text)]">{fmtDurationShort(stats.myTotal)}</div>
          <div className="text-[11px] text-[var(--text-faint)] mt-0.5">{stats.myCount} sessions logged</div>
        </div>
        <div className="glass-card p-4">
          <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-faint)]">Avg Session</div>
          <div className="text-2xl font-extrabold font-mono mt-1 text-violet-400">{fmtDurationShort(stats.myAvg)}</div>
          <div className="text-[11px] text-[var(--text-faint)] mt-0.5">Per study block</div>
        </div>
      </div>

      {/* Charts: Binit vs Arman 7-Day + Category Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <section className="glass-card p-5 lg:col-span-2">
          <h3 className="font-bold text-sm mb-3">Last 7 Days — Hours Studied (Binit vs Arman)</h3>
          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.16)" />
                <XAxis dataKey="label" stroke="#94a3b8" fontSize={12} />
                <YAxis stroke="#94a3b8" fontSize={11} unit="h" />
                <Tooltip
                  formatter={(v) => `${v} hrs`}
                  contentStyle={{ background: "#0f172a", border: "1px solid rgba(255,255,255,0.14)", borderRadius: 10, fontSize: 12, color: "#f8fafc" }}
                />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="Binit" fill="#38bdf8" radius={[6, 6, 0, 0]} />
                <Bar dataKey="Arman" fill="#a78bfa" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="glass-card p-5 space-y-3">
          <h3 className="font-bold text-sm">Category Breakdown ({PARTNERS[active].name})</h3>
          {stats.catRows.length === 0 ? (
            <div className="text-xs text-[var(--text-faint)] py-8 text-center">Start your first focus session to see where your hours go!</div>
          ) : (
            <div className="space-y-2.5">
              {stats.catRows.map((r) => (
                <div key={r.cat} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="font-semibold">{r.cat}</span>
                    <span className="font-mono text-[var(--text-muted)]">{fmtDurationShort(r.sec)} ({r.pct}%)</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-[var(--surface-2)] overflow-hidden">
                    <div className="h-full rounded-full" style={{ width: `${r.pct}%`, background: CAT_COLORS[r.cat] }} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Session Log History */}
      <section className="glass-card p-5 space-y-3">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <h3 className="font-bold text-sm flex items-center gap-1.5">
            <Clock className="w-4 h-4 text-sky-400" /> Session Log History ({visibleLogs.length})
          </h3>
          <div className="inline-flex gap-1 p-0.5 rounded-xl bg-[var(--surface-2)] border border-[var(--border)]">
            {(["all", "binit", "arman"] as const).map((k) => (
              <button
                key={k}
                onClick={() => setOwnerFilter(k)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${ownerFilter === k ? "bg-[var(--surface-solid)] text-[var(--text)]" : "text-[var(--text-faint)]"}`}
              >
                {k === "all" ? "All" : PARTNERS[k].name}
              </button>
            ))}
          </div>
        </div>

        {visibleLogs.length === 0 ? (
          <div className="text-center py-8 text-xs text-[var(--text-faint)]">
            No study sessions logged yet — hit <b>Start Focus Session</b> above!
          </div>
        ) : (
          <div className="divide-y divide-[var(--border)]">
            {visibleLogs.map((l) => {
              const isMine = l.user === active;
              const col = CAT_COLORS[l.category] || "#38bdf8";
              const dayCode = DAYS.find((d) => d.id === l.dayId)?.code || l.dayId;
              return (
                <div key={l.id} className="py-2.5 flex items-center justify-between gap-3 flex-wrap">
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-[11px] font-bold" style={{ color: l.user === "binit" ? "var(--binit)" : "var(--arman)" }}>
                        {PARTNERS[l.user].name}
                      </span>
                      <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[var(--surface-2)] border border-[var(--border)]">
                        {dayCode}
                      </span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full" style={{ background: `${col}22`, color: col }}>
                        {l.category}
                      </span>
                      <span className="text-[10px] text-[var(--text-faint)] font-mono">
                        {l.mode === "manual" ? "Manual" : l.mode === "pomodoro" ? "Pomodoro" : "Stopwatch"}
                      </span>
                    </div>
                    <div className="text-xs text-[var(--text-muted)] truncate">{l.note}</div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <div className="text-right">
                      <div className="text-xs font-mono font-extrabold">{fmtDurationShort(l.durationSec)}</div>
                      <div className="text-[10px] text-[var(--text-faint)]">
                        {new Date(l.endedAt).toLocaleString(undefined, { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}
                      </div>
                    </div>
                    {isMine && (
                      <button
                        onClick={() => {
                          onUpdate((s) => { s.studyLogs = (s.studyLogs || []).filter((x) => x.id !== l.id); });
                          onToast("Study log deleted.");
                        }}
                        className="p-1.5 rounded-lg text-[var(--text-faint)] hover:text-rose-400 hover:bg-[var(--surface-hover)] cursor-pointer"
                        title="Delete my log"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
        </>
      )}
    </div>
  );
}
