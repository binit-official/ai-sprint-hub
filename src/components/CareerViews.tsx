import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import confetti from "canvas-confetti";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from "recharts";
import {
  CheckCircle2,
  Circle,
  Copy,
  ExternalLink,
  Pencil,
  Plus,
  Search,
  Trash2,
  X
} from "lucide-react";
import { DAILY_STEPS, DAYS, PARTNERS, READINESS_ITEMS } from "../data/curriculum";
import { formatShortDate } from "../lib/dates";
import { safeUrl, uid } from "../lib/store";
import type { AppStatus, PartnerId, SprintState, StarBugEntry, ViewId } from "../types";

/* ==================== ROADMAP + 28-ITEM CHECKLIST ==================== */
export function RoadmapView({
  state,
  onUpdate,
  onSelectDay,
  onNavigate
}: {
  state: SprintState;
  onUpdate: (fn: (s: SprintState) => void) => void;
  onSelectDay: (idx: number) => void;
  onNavigate: (v: ViewId) => void;
}) {
  const [tab, setTab] = useState<"grid" | "checklist">("grid");
  const active = state.settings.activeUser;

  const phases = useMemo(() => {
    const map: { name: string; items: { d: (typeof DAYS)[number]; idx: number }[] }[] = [];
    DAYS.forEach((d, idx) => {
      let ph = map.find((p) => p.name === d.phase);
      if (!ph) { ph = { name: d.phase, items: [] }; map.push(ph); }
      ph.items.push({ d, idx });
    });
    return map;
  }, []);

  const weeklyChart = useMemo(() => phases.map((ph) => {
    const total = ph.items.length * DAILY_STEPS.length;
    let b = 0, a = 0;
    ph.items.forEach(({ d }) => {
      const ds = state.days[d.id];
      DAILY_STEPS.forEach((st) => {
        if (ds.checklist.binit[st.id]) b++;
        if (ds.checklist.arman[st.id]) a++;
      });
    });
    return {
      phase: ph.name.split("·")[0].trim(),
      Binit: Math.round((b / total) * 100),
      Arman: Math.round((a / total) * 100)
    };
  }), [phases, state.days]);

  const bReady = READINESS_ITEMS.filter((i) => state.readiness[i.id]?.binitVerifiedByArman).length;
  const aReady = READINESS_ITEMS.filter((i) => state.readiness[i.id]?.armanVerifiedByBinit).length;
  const cats = [...new Set(READINESS_ITEMS.map((i) => i.cat))];

  const dot = (rating: string | null, done: number) =>
    rating === "pass" ? "🟢" : rating === "explain" ? "🟡" : rating === "fail" ? "🔴" : done === 5 ? "✅" : done > 0 ? "🔵" : "⚪";

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">{DAYS.length}-Day Roadmap</h1>
        </div>
        <div className="inline-flex gap-1 p-1 rounded-xl bg-[var(--surface-2)] border border-[var(--border)]">
          <button onClick={() => setTab("grid")} className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${tab === "grid" ? "bg-[var(--surface-solid)] text-[var(--text)] shadow" : "text-[var(--text-muted)]"}`}>
            Heatmap ({DAYS.length} Days)
          </button>
          <button onClick={() => setTab("checklist")} className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${tab === "checklist" ? "bg-[var(--surface-solid)] text-[var(--text)] shadow" : "text-[var(--text-muted)]"}`}>
            28-Item Checklist
          </button>
        </div>
      </div>

      {tab === "grid" ? (
        <>
          <section className="glass-card p-5">
            <h3 className="font-bold text-sm mb-3">Phase Completion (%)</h3>
            <div className="h-48 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={weeklyChart}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.16)" />
                  <XAxis dataKey="phase" stroke="#94a3b8" fontSize={12} />
                  <YAxis stroke="#94a3b8" fontSize={11} domain={[0, 100]} unit="%" />
                  <Tooltip
                    cursor={{ fill: "rgba(148,163,184,0.09)" }}
                    formatter={(val) => `${val}%`}
                    contentStyle={{ background: "#0f172a", border: "1px solid rgba(255,255,255,0.14)", borderRadius: 10, fontSize: 12, color: "#f8fafc" }}
                  />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar dataKey="Binit" fill="#38bdf8" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="Arman" fill="#a78bfa" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>

          {phases.map((ph) => (
            <section key={ph.name} className="space-y-2.5">
              <h3 className="text-[11.5px] font-bold uppercase tracking-wider text-[var(--text-faint)] pt-1">{ph.name}</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
                {ph.items.map(({ d, idx }) => {
                  const ds = state.days[d.id];
                  const bDone = DAILY_STEPS.filter((st) => ds.checklist.binit[st.id]).length;
                  const aDone = DAILY_STEPS.filter((st) => ds.checklist.arman[st.id]).length;
                  const isCur = idx === state.settings.currentDayIndex;
                  return (
                    <motion.button
                      key={d.id}
                      whileHover={{ y: -2 }}
                      onClick={() => { onSelectDay(idx); onNavigate("today"); }}
                      className="glass-card p-3.5 text-left cursor-pointer transition flex flex-col gap-2"
                      style={isCur ? { borderColor: "var(--binit)", boxShadow: "0 0 0 1px var(--binit-border)" } : undefined}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-mono text-[11px] font-bold text-[var(--text-muted)]">{d.code} · {formatShortDate(state.settings.sprintStartDate, idx)}</span>
                        <div className="flex gap-1 flex-wrap justify-end">
                          {(state.breaks || []).some((b) => b.dayId === d.id) && (
                            <span className="text-[9.5px] font-bold px-1.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300">
                              {(state.breaks || []).some((b) => b.dayId === d.id && b.mode === "lite") ? "Lite" : "Break"}
                            </span>
                          )}
                          {(state.catchUpQueue || []).some((q) => !q.parkedBonus && q.targetDayId === d.id) && (
                            <span className="text-[9.5px] font-bold px-1.5 py-0.5 rounded-full bg-sky-500/20 text-sky-300">
                              +{(state.catchUpQueue || []).filter((q) => !q.parkedBonus && q.targetDayId === d.id).length} CU
                            </span>
                          )}
                          {Object.values(state.swappedTopics || {}).some((sw) => sw.dayId === d.id) && (
                            <span className="text-[9.5px] font-bold px-1.5 py-0.5 rounded-full" style={{ background: "var(--arman-soft)", color: "var(--arman)" }}>
                              ⇄
                            </span>
                          )}
                          {d.bothCore && <span className="text-[9.5px] font-bold px-1.5 py-0.5 rounded-full" style={{ background: "var(--rose-soft)", color: "var(--rose)" }}>Core</span>}
                          {d.swapTest && <span className="text-[9.5px] font-bold px-1.5 py-0.5 rounded-full" style={{ background: "var(--amber-soft)", color: "var(--amber)" }}>Swap</span>}
                          {d.id === "D21" && <span className="text-[9.5px] font-bold px-1.5 py-0.5 rounded-full text-white" style={{ background: "linear-gradient(135deg,#0ea5e9,#8b5cf6)" }}>Launch</span>}
                        </div>
                      </div>
                      <div className="text-[13px] font-bold leading-snug">{d.title}</div>
                      <div className="flex items-center justify-between text-[11px] text-[var(--text-faint)] pt-2 border-t border-[var(--border)] mt-auto">
                        <span>{dot(ds.quiz.binitRating, bDone)} B {bDone}/5</span>
                        <span>{dot(ds.quiz.armanRating, aDone)} A {aDone}/5</span>
                      </div>
                    </motion.button>
                  );
                })}
              </div>
            </section>
          ))}
        </>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="glass-card p-4">
              <div className="text-[11px] uppercase tracking-wider font-bold text-[var(--text-faint)]">Binit Verified by Arman</div>
              <div className="text-2xl font-extrabold mt-1" style={{ color: "var(--binit)" }}>{bReady} / {READINESS_ITEMS.length}</div>
              <div className="h-2 rounded-full bg-[var(--surface-2)] mt-2 overflow-hidden">
                <div className="h-full rounded-full transition-all" style={{ width: `${Math.round((bReady / READINESS_ITEMS.length) * 100)}%`, background: "var(--binit)" }} />
              </div>
            </div>
            <div className="glass-card p-4">
              <div className="text-[11px] uppercase tracking-wider font-bold text-[var(--text-faint)]">Arman Verified by Binit</div>
              <div className="text-2xl font-extrabold mt-1" style={{ color: "var(--arman)" }}>{aReady} / {READINESS_ITEMS.length}</div>
              <div className="h-2 rounded-full bg-[var(--surface-2)] mt-2 overflow-hidden">
                <div className="h-full rounded-full transition-all" style={{ width: `${Math.round((aReady / READINESS_ITEMS.length) * 100)}%`, background: "var(--arman)" }} />
              </div>
            </div>
          </div>

          {cats.map((cat) => (
            <section key={cat} className="glass-card p-5 space-y-2">
              <h3 className="font-bold text-sm mb-2">{cat}</h3>
              {READINESS_ITEMS.filter((i) => i.cat === cat).map((item) => {
                const r = state.readiness[item.id];
                return (
                  <div key={item.id} className="surface-inset px-3.5 py-2.5 flex items-center justify-between gap-3 flex-wrap">
                    <span className="text-[13px] flex-1 min-w-[220px]">{item.text}</span>
                    <div className="flex gap-1.5">
                      <button
                        disabled={active !== "arman"}
                        title={active === "arman" ? "Verify Binit" : "Switch to Arman to verify Binit"}
                        onClick={() => onUpdate((s) => { s.readiness[item.id].binitVerifiedByArman = !s.readiness[item.id].binitVerifiedByArman; })}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                        style={{
                          background: r.binitVerifiedByArman ? "var(--green-soft)" : "var(--bg-elev)",
                          color: r.binitVerifiedByArman ? "var(--green)" : "var(--text-muted)",
                          border: `1px solid ${r.binitVerifiedByArman ? "rgba(52,211,153,0.4)" : "var(--border)"}`
                        }}
                      >
                        {r.binitVerifiedByArman ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Circle className="w-3 h-3 opacity-60" />} Binit
                      </button>
                      <button
                        disabled={active !== "binit"}
                        title={active === "binit" ? "Verify Arman" : "Switch to Binit to verify Arman"}
                        onClick={() => onUpdate((s) => { s.readiness[item.id].armanVerifiedByBinit = !s.readiness[item.id].armanVerifiedByBinit; })}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                        style={{
                          background: r.armanVerifiedByBinit ? "var(--green-soft)" : "var(--bg-elev)",
                          color: r.armanVerifiedByBinit ? "var(--green)" : "var(--text-muted)",
                          border: `1px solid ${r.armanVerifiedByBinit ? "rgba(52,211,153,0.4)" : "var(--border)"}`
                        }}
                      >
                        {r.armanVerifiedByBinit ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Circle className="w-3 h-3 opacity-60" />} Arman
                      </button>
                    </div>
                  </div>
                );
              })}
            </section>
          ))}
        </>
      )}
    </div>
  );
}

/* ==================== STAR BUG STORIES ==================== */
const STAR_CATEGORIES = [
  "Python / Control Flow",
  "Python / Data Structures",
  "FastAPI / Async",
  "RAG / Retrieval",
  "LLM / Prompting",
  "Agents / Tools",
  "Postgres / SQL",
  "Testing / CI",
  "Docker / Deploy"
];

function formatStarBugMarkdown(b: {
  title: string;
  category: string;
  situation: string;
  task: string;
  action: string;
  result: string;
  keyLearning: string;
}): string {
  return [
    `**Title:** ${b.title}`,
    "",
    `**Category:** ${b.category}`,
    "",
    `**Situation:** ${b.situation}`,
    "",
    `**Task:** ${b.task}`,
    "",
    `**Action:** ${b.action}`,
    "",
    `**Result:** ${b.result}`,
    "",
    `**Key Learning:** ${b.keyLearning}`
  ].join("\n");
}

export function StoriesView({
  state,
  onUpdate,
  onNavigate,
  onToast
}: {
  state: SprintState;
  onUpdate: (fn: (s: SprintState) => void) => void;
  onNavigate: (v: ViewId) => void;
  onToast: (msg: string) => void;
}) {
  const active: PartnerId = state.settings.activeUser;
  const [search, setSearch] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState({
    title: "",
    category: "Python / Control Flow",
    dayId: DAYS[state.settings.currentDayIndex]?.id || "",
    situation: "",
    task: "",
    action: "",
    result: "",
    keyLearning: ""
  });

  const resetForm = () => {
    setEditingId(null);
    setDraft({
      title: "",
      category: "Python / Control Flow",
      dayId: DAYS[state.settings.currentDayIndex]?.id || "",
      situation: "",
      task: "",
      action: "",
      result: "",
      keyLearning: ""
    });
  };

  const openNew = () => {
    resetForm();
    setFormOpen(true);
  };

  const openEdit = (b: StarBugEntry) => {
    setEditingId(b.id);
    setDraft({
      title: b.title,
      category: b.category,
      dayId: b.dayId || "",
      situation: b.situation,
      task: b.task,
      action: b.action,
      result: b.result,
      keyLearning: b.keyLearning
    });
    setFormOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.title.trim() || !draft.situation.trim() || !draft.action.trim()) {
      onToast("Fill at least Title, Situation, and Action.");
      return;
    }
    const clean = {
      title: draft.title.trim(),
      category: draft.category.trim() || "General",
      dayId: draft.dayId || undefined,
      situation: draft.situation.trim(),
      task: draft.task.trim(),
      action: draft.action.trim(),
      result: draft.result.trim(),
      keyLearning: draft.keyLearning.trim()
    };
    if (editingId) {
      onUpdate((s) => {
        const list = s.starBugs || [];
        const target = list.find((x) => x.id === editingId && x.owner === active);
        if (target) Object.assign(target, clean);
      });
      onToast("STAR bug updated.");
    } else {
      const entry: StarBugEntry = {
        id: uid("star"),
        owner: active,
        ...clean,
        createdAt: new Date().toISOString()
      };
      onUpdate((s) => {
        if (!Array.isArray(s.starBugs)) s.starBugs = [];
        s.starBugs.unshift(entry);
      });
      onToast("STAR bug added.");
    }
    setFormOpen(false);
    resetForm();
  };

  const q = search.trim().toLowerCase();
  const manualBugs = (state.starBugs || []).filter((b) => {
    if (!q) return true;
    return `${b.title} ${b.category} ${b.situation} ${b.task} ${b.action} ${b.result} ${b.keyLearning}`.toLowerCase().includes(q);
  });

  const proofStories = DAYS.flatMap((d) =>
    (["binit", "arman"] as PartnerId[])
      .map((p) => ({ d, p, pr: state.days[d.id].proofs[p] }))
      .filter((x) => x.pr?.bugHit?.trim())
  ).reverse().filter((x) => {
    if (!q) return true;
    return `${x.d.title} ${x.pr!.bugHit} ${x.pr!.bugFix} ${x.pr!.summary}`.toLowerCase().includes(q);
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">STAR Bugs</h1>
        </div>
        <div className="flex items-center gap-2 flex-wrap w-full sm:w-auto">
          <div className="relative flex-1 sm:w-56">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-faint)]" />
            <input className="input-ui pl-8 text-xs" placeholder="Search..." value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <button
            onClick={() => (formOpen ? (setFormOpen(false), resetForm()) : openNew())}
            className="btn-brand inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer shrink-0"
          >
            {formOpen ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
            {formOpen ? "Close" : "Add STAR Bug"}
          </button>
        </div>
      </div>

      {/* Add / Edit STAR Bug Form */}
      {formOpen && (
        <motion.form
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          onSubmit={handleSave}
          className="glass-card p-5 space-y-3"
        >
          <div className="text-sm font-extrabold">{editingId ? "Edit STAR Bug" : "New STAR Bug"}</div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="md:col-span-2">
              <label className="block text-[11px] font-bold text-[var(--text-muted)] mb-1">Title *</label>
              <input
                className="input-ui text-xs"
                placeholder="e.g. Marks processor returned None due to incorrect indentation and missing return"
                value={draft.title}
                onChange={(e) => setDraft((d) => ({ ...d, title: e.target.value }))}
                required
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-[var(--text-muted)] mb-1">Category *</label>
              <input
                list="star-bug-cats"
                className="input-ui text-xs"
                placeholder="e.g. Python / Control Flow"
                value={draft.category}
                onChange={(e) => setDraft((d) => ({ ...d, category: e.target.value }))}
              />
              <datalist id="star-bug-cats">
                {STAR_CATEGORIES.map((c) => <option key={c} value={c} />)}
              </datalist>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold mb-1" style={{ color: "var(--rose)" }}>Situation *</label>
              <textarea
                rows={3}
                className="input-ui text-xs resize-y"
                placeholder="What failed and what error appeared?"
                value={draft.situation}
                onChange={(e) => setDraft((d) => ({ ...d, situation: e.target.value }))}
                required
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-amber-300 mb-1">Task</label>
              <textarea
                rows={3}
                className="input-ui text-xs resize-y"
                placeholder="What did you need to identify or restore?"
                value={draft.task}
                onChange={(e) => setDraft((d) => ({ ...d, task: e.target.value }))}
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold mb-1" style={{ color: "var(--green)" }}>Action *</label>
              <textarea
                rows={3}
                className="input-ui text-xs resize-y"
                placeholder="What root cause did you find and what fix did you apply?"
                value={draft.action}
                onChange={(e) => setDraft((d) => ({ ...d, action: e.target.value }))}
                required
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-sky-300 mb-1">Result</label>
              <textarea
                rows={3}
                className="input-ui text-xs resize-y"
                placeholder="Outcome, tests added, or error eliminated."
                value={draft.result}
                onChange={(e) => setDraft((d) => ({ ...d, result: e.target.value }))}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
            <div className="md:col-span-3">
              <label className="block text-[11px] font-bold text-violet-300 mb-1">Key Learning</label>
              <textarea
                rows={2}
                className="input-ui text-xs resize-y"
                placeholder="Core takeaway for interviews and future debugging."
                value={draft.keyLearning}
                onChange={(e) => setDraft((d) => ({ ...d, keyLearning: e.target.value }))}
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-[var(--text-muted)] mb-1">Day (Optional)</label>
              <select
                className="input-ui text-xs"
                value={draft.dayId}
                onChange={(e) => setDraft((d) => ({ ...d, dayId: e.target.value }))}
              >
                <option value="" className="bg-[var(--surface-solid)]">None</option>
                {DAYS.map((d) => (
                  <option key={d.id} value={d.id} className="bg-[var(--surface-solid)]">{d.code}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => { setFormOpen(false); resetForm(); }}
              className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-[var(--surface-2)] border border-[var(--border)] cursor-pointer"
            >
              Cancel
            </button>
            <button type="submit" className="btn-brand px-4 py-2 rounded-xl text-xs font-bold cursor-pointer">
              {editingId ? "Save Changes" : "Save STAR Bug"}
            </button>
          </div>
        </motion.form>
      )}

      {/* List */}
      {manualBugs.length === 0 && proofStories.length === 0 ? (
        <div className="glass-card p-10 text-center border-dashed space-y-3">
          <h4 className="font-bold text-base">No STAR bugs yet</h4>
          <div className="flex justify-center gap-2">
            <button onClick={openNew} className="btn-brand px-4 py-2 rounded-xl text-xs font-bold cursor-pointer">
              + Add STAR Bug
            </button>
            <button onClick={() => onNavigate("work")} className="px-4 py-2 rounded-xl text-xs font-semibold bg-[var(--surface-2)] border border-[var(--border)] cursor-pointer">
              Share Work
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {manualBugs.map((b) => {
            const isMine = b.owner === active;
            const dayObj = b.dayId ? DAYS.find((d) => d.id === b.dayId) : null;
            return (
              <article
                key={b.id}
                className="glass-card p-5 space-y-2.5"
                style={{ borderTop: `3px solid ${b.owner === "binit" ? "var(--binit)" : "var(--arman)"}` }}
              >
                <div className="flex items-start justify-between gap-2 flex-wrap">
                  <div className="space-y-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span
                        className="text-[10.5px] font-bold px-2 py-0.5 rounded-full"
                        style={{
                          background: b.owner === "binit" ? "var(--binit-soft)" : "var(--arman-soft)",
                          color: b.owner === "binit" ? "var(--binit)" : "var(--arman)"
                        }}
                      >
                        {PARTNERS[b.owner].name}
                      </span>
                      <span className="text-[10.5px] font-semibold px-2 py-0.5 rounded-full bg-[var(--surface-2)] border border-[var(--border)] text-amber-300">
                        {b.category}
                      </span>
                      {dayObj && (
                        <span className="text-[10.5px] font-mono px-2 py-0.5 rounded-full bg-[var(--surface-2)] border border-[var(--border)]">
                          {dayObj.code}
                        </span>
                      )}
                    </div>
                    <h3 className="text-[15px] font-extrabold leading-snug">{b.title}</h3>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      onClick={async () => {
                        await navigator.clipboard.writeText(formatStarBugMarkdown(b)).catch(() => {});
                        onToast("Copied Markdown!");
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-[var(--surface-2)] border border-[var(--border)] hover:bg-[var(--surface-hover)] cursor-pointer"
                    >
                      <Copy className="w-3 h-3" /> Copy
                    </button>
                    {isMine && (
                      <>
                        <button
                          onClick={() => openEdit(b)}
                          className="p-1.5 rounded-lg bg-[var(--surface-2)] border border-[var(--border)] hover:bg-[var(--surface-hover)] cursor-pointer"
                          title="Edit"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => {
                            onUpdate((s) => { s.starBugs = (s.starBugs || []).filter((x) => x.id !== b.id); });
                            onToast("Deleted STAR bug.");
                          }}
                          className="p-1.5 rounded-lg bg-[var(--surface-2)] border border-[var(--border)] hover:text-rose-400 cursor-pointer"
                          title="Delete"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-1.5 text-[13px] leading-relaxed">
                  <p><strong style={{ color: "var(--rose)" }}>Situation:</strong> {b.situation}</p>
                  {b.task && <p><strong className="text-amber-300">Task:</strong> {b.task}</p>}
                  <p><strong style={{ color: "var(--green)" }}>Action:</strong> {b.action}</p>
                  {b.result && <p><strong className="text-sky-300">Result:</strong> {b.result}</p>}
                  {b.keyLearning && <p><strong className="text-violet-300">Key Learning:</strong> {b.keyLearning}</p>}
                </div>
              </article>
            );
          })}

          {proofStories.map(({ d, p, pr }) => {
            const copyText = formatStarBugMarkdown({
              title: `${d.code} — ${d.title}`,
              category: d.phase,
              situation: pr!.bugHit,
              task: "",
              action: pr!.bugFix || "",
              result: pr!.summary || "",
              keyLearning: ""
            });
            return (
              <article key={`${d.id}-${p}`} className="glass-card p-5 space-y-1.5" style={{ borderTop: `3px solid ${p === "binit" ? "var(--binit)" : "var(--arman)"}` }}>
                <div className="flex items-center justify-between gap-2 flex-wrap mb-1">
                  <div className="flex gap-1.5 flex-wrap">
                    <span className="text-[10.5px] font-bold px-2 py-0.5 rounded-full" style={{ background: p === "binit" ? "var(--binit-soft)" : "var(--arman-soft)", color: p === "binit" ? "var(--binit)" : "var(--arman)" }}>{PARTNERS[p].name}</span>
                    <span className="text-[10.5px] px-2 py-0.5 rounded-full bg-[var(--surface-2)] border border-[var(--border)]">{d.code}</span>
                    <span className="text-[10.5px] px-2 py-0.5 rounded-full bg-[var(--surface-2)] border border-[var(--border)] text-[var(--text-faint)]">Proof</span>
                  </div>
                  <button
                    onClick={async () => {
                      await navigator.clipboard.writeText(copyText).catch(() => {});
                      onToast("Copied Markdown!");
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-[var(--surface-2)] border border-[var(--border)] hover:bg-[var(--surface-hover)] cursor-pointer"
                  >
                    <Copy className="w-3 h-3" /> Copy
                  </button>
                </div>
                <p className="text-[13px]"><strong style={{ color: "var(--rose)" }}>Situation:</strong> {pr!.bugHit}</p>
                <p className="text-[13px]"><strong style={{ color: "var(--green)" }}>Action:</strong> {pr!.bugFix || "Add fix in Share Work."}</p>
                {pr!.summary && <p className="text-xs text-[var(--text-muted)]"><strong>Result:</strong> {pr!.summary}</p>}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* ==================== JOB HUB & RECHARTS METRICS ==================== */
export function JobsView({
  state,
  onUpdate,
  onOpenApp,
  onOpenMetric,
  onToast
}: {
  state: SprintState;
  onUpdate: (fn: (s: SprintState) => void) => void;
  onOpenApp: () => void;
  onOpenMetric: () => void;
  onToast: (msg: string) => void;
}) {
  const [tab, setTab] = useState<"apps" | "metrics">("apps");
  const [ownerFilter, setOwnerFilter] = useState<"all" | PartnerId>("all");

  const apps = state.applications.filter((a) => ownerFilter === "all" || a.owner === ownerFilter);
  const cnt = (st: AppStatus) => apps.filter((a) => a.status === st).length;
  const statuses: AppStatus[] = ["saved", "applied", "oa", "interview", "offer", "rejected"];

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">Job Hub &amp; Metrics</h1>
        </div>
        <div className="inline-flex gap-1 p-1 rounded-xl bg-[var(--surface-2)] border border-[var(--border)]">
          <button onClick={() => setTab("apps")} className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${tab === "apps" ? "bg-[var(--surface-solid)] text-[var(--text)] shadow" : "text-[var(--text-muted)]"}`}>
            Applications ({state.applications.length})
          </button>
          <button onClick={() => setTab("metrics")} className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${tab === "metrics" ? "bg-[var(--surface-solid)] text-[var(--text)] shadow" : "text-[var(--text-muted)]"}`}>
            Capstone Metrics ({state.metrics.length})
          </button>
        </div>
      </div>

      {tab === "apps" ? (
        <>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {[
              ["Applied", cnt("applied"), "var(--text)"],
              ["OA / Screen", cnt("oa"), "var(--binit)"],
              ["Interviews", cnt("interview"), "var(--arman)"],
              ["Offers", cnt("offer"), "var(--green)"]
            ].map(([lbl, val, col]) => (
              <div key={String(lbl)} className="glass-card p-4">
                <div className="text-[11px] uppercase tracking-wider font-bold text-[var(--text-faint)]">{lbl}</div>
                <div className="text-2xl font-extrabold mt-1" style={{ color: String(col) }}>{val}</div>
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="inline-flex gap-1 p-1 rounded-xl bg-[var(--surface-2)] border border-[var(--border)]">
              {(["all", "binit", "arman"] as const).map((k) => (
                <button key={k} onClick={() => setOwnerFilter(k)} className={`px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer ${ownerFilter === k ? "bg-[var(--surface-solid)] text-[var(--text)] shadow" : "text-[var(--text-muted)]"}`}>
                  {k === "all" ? "Both" : PARTNERS[k].name}
                </button>
              ))}
            </div>
            <button onClick={onOpenApp} className="btn-brand inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold cursor-pointer">
              <Plus className="w-4 h-4" /> Log Application
            </button>
          </div>

          {apps.length === 0 ? (
            <div className="glass-card p-12 text-center border-dashed">
              <h4 className="font-bold text-base mb-1">No applications logged yet</h4>
              <p className="text-sm text-[var(--text-muted)] mb-4">Target 5–10 tailored apps on Day 21, then 3–5/day with your live capstone link.</p>
              <button onClick={onOpenApp} className="btn-brand px-4 py-2 rounded-xl text-sm font-semibold cursor-pointer">Log First Application</button>
            </div>
          ) : (
            <div className="glass-card overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-[var(--border)] text-left text-[11px] uppercase tracking-wider text-[var(--text-faint)]">
                    <th className="p-3">Owner</th>
                    <th className="p-3">Company</th>
                    <th className="p-3">Role</th>
                    <th className="p-3">Demo</th>
                    <th className="p-3">Status</th>
                    <th className="p-3">Date</th>
                    <th className="p-3"></th>
                  </tr>
                </thead>
                <tbody>
                  {apps.map((a) => {
                    const url = safeUrl(a.url);
                    return (
                      <tr key={a.id} className="border-b border-[var(--border)] last:border-b-0">
                        <td className="p-3">
                          <span className="text-[11px] font-bold px-2 py-0.5 rounded-full" style={{ background: a.owner === "binit" ? "var(--binit-soft)" : "var(--arman-soft)", color: a.owner === "binit" ? "var(--binit)" : "var(--arman)" }}>
                            {PARTNERS[a.owner].name}
                          </span>
                        </td>
                        <td className="p-3 font-semibold whitespace-nowrap">
                          {url ? <a href={url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 hover:underline whitespace-nowrap">{a.company} <ExternalLink className="w-3 h-3 shrink-0" /></a> : a.company}
                        </td>
                        <td className="p-3 text-[var(--text-muted)]">{a.role}</td>
                        <td className="p-3 text-xs">{a.demoSent ? <span style={{ color: "var(--green)" }}>✓ Sent</span> : "—"}</td>
                        <td className="p-3">
                          <select
                            disabled={a.owner !== state.settings.activeUser}
                            className="bg-[var(--bg-elev)] border border-[var(--border-strong)] rounded-lg px-2 py-1 text-xs font-semibold outline-none disabled:opacity-60 disabled:cursor-not-allowed"
                            value={a.status}
                            onChange={(e) => {
                              const next = e.target.value as AppStatus;
                              onUpdate((s) => {
                                const t = s.applications.find((x) => x.id === a.id);
                                if (t) t.status = next;
                              });
                              if (next === "offer" || next === "interview") {
                                confetti({ particleCount: 75, spread: 80 });
                                onToast(next === "offer" ? "🎉 OFFER!! HUGE CONGRATS!" : "🎉 Interview unlocked!");
                              }
                            }}
                          >
                            {statuses.map((st) => <option key={st} value={st}>{st.toUpperCase()}</option>)}
                          </select>
                        </td>
                        <td className="p-3 text-xs text-[var(--text-faint)] whitespace-nowrap">{a.appliedDate}</td>
                        <td className="p-3">
                          {a.owner === state.settings.activeUser && (
                            <button onClick={() => onUpdate((s) => { s.applications = s.applications.filter((x) => x.id !== a.id); })} className="p-1 text-[var(--text-faint)] hover:text-rose-400 cursor-pointer">
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </>
      ) : (
        <>
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span className="text-sm text-[var(--text-muted)]">Track RAG &amp; inference upgrades (v1 → v2 → Final) for your GitHub README</span>
            <div className="flex gap-2">
              {state.metrics.length > 0 && (
                <button
                  onClick={async () => {
                    const hdr = "| Version | Day | Recall@k | MRR | Faithfulness | TTFT (ms) | Tok/s | $/1k |\n|---|---|---|---|---|---|---|---|";
                    const rows = state.metrics.map((m) => `| ${m.label} | ${m.date} | ${m.recallAtK} | ${m.mrr} | ${m.faithfulness} | ${m.ttftMs} | ${m.tokensPerSec} | $${m.costPer1k} |`).join("\n");
                    await navigator.clipboard.writeText(`${hdr}\n${rows}`).catch(() => {});
                    onToast("Copied Markdown table for README!");
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-[var(--surface-2)] border border-[var(--border-strong)] cursor-pointer hover:bg-[var(--surface-hover)]"
                >
                  <Copy className="w-3.5 h-3.5" /> Copy README Table
                </button>
              )}
              <button onClick={onOpenMetric} className="btn-brand inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold cursor-pointer">
                <Plus className="w-4 h-4" /> Log Benchmark
              </button>
            </div>
          </div>

          {state.metrics.length > 0 && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="glass-card p-5">
                <h3 className="font-bold text-sm mb-3">Quality Metrics (Higher is Better)</h3>
                <div className="h-56 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={state.metrics}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.16)" />
                      <XAxis dataKey="label" stroke="#94a3b8" fontSize={11} />
                      <YAxis domain={[0, 1]} stroke="#94a3b8" fontSize={11} />
                      <Tooltip
                        cursor={{ fill: "rgba(148,163,184,0.09)" }}
                        contentStyle={{ background: "#0f172a", border: "1px solid rgba(255,255,255,0.14)", borderRadius: 10, fontSize: 12, color: "#f8fafc" }}
                      />
                      <Legend wrapperStyle={{ fontSize: 12 }} />
                      <Bar dataKey="recallAtK" name="Recall@k" fill="#38bdf8" radius={[6, 6, 0, 0]} />
                      <Bar dataKey="mrr" name="MRR" fill="#34d399" radius={[6, 6, 0, 0]} />
                      <Bar dataKey="faithfulness" name="Faithfulness" fill="#a78bfa" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
              <div className="glass-card p-5">
                <h3 className="font-bold text-sm mb-3">Latency TTFT (ms)</h3>
                <div className="h-56 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={state.metrics}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.16)" />
                      <XAxis dataKey="label" stroke="#94a3b8" fontSize={11} />
                      <YAxis stroke="#94a3b8" fontSize={11} />
                      <Tooltip
                        formatter={(val) => `${val} ms`}
                        contentStyle={{ background: "#0f172a", border: "1px solid rgba(255,255,255,0.14)", borderRadius: 10, fontSize: 12, color: "#f8fafc" }}
                      />
                      <Legend wrapperStyle={{ fontSize: 12 }} />
                      <Line type="monotone" dataKey="ttftMs" name="TTFT (ms)" stroke="#fbbf24" strokeWidth={2.5} dot={{ r: 4 }} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          )}

          {state.metrics.length === 0 ? (
            <div className="glass-card p-12 text-center border-dashed">
              <h4 className="font-bold text-base mb-1">No benchmarks logged yet</h4>
              <p className="text-sm text-[var(--text-muted)] mb-4">Record Day 15 baseline → Day 16 hybrid/rerank → Day 28 final numbers here.</p>
              <button onClick={onOpenMetric} className="btn-brand px-4 py-2 rounded-xl text-sm font-semibold cursor-pointer">Add Baseline Snapshot</button>
            </div>
          ) : (
            <div className="glass-card overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-[var(--border)] text-left text-[11px] uppercase tracking-wider text-[var(--text-faint)]">
                    <th className="p-3">Version</th>
                    <th className="p-3">Day</th>
                    <th className="p-3">Recall@k</th>
                    <th className="p-3">MRR</th>
                    <th className="p-3">Faithfulness</th>
                    <th className="p-3">TTFT</th>
                    <th className="p-3">Tok/s</th>
                    <th className="p-3">$/1k</th>
                    <th className="p-3"></th>
                  </tr>
                </thead>
                <tbody>
                  {state.metrics.map((m) => (
                    <tr key={m.id} className="border-b border-[var(--border)] last:border-b-0">
                      <td className="p-3"><b>{m.label}</b>{m.notes && <div className="text-[11px] text-[var(--text-faint)]">{m.notes}</div>}</td>
                      <td className="p-3 text-xs">{m.date}</td>
                      <td className="p-3 font-mono" style={{ color: "var(--binit)" }}>{m.recallAtK}</td>
                      <td className="p-3 font-mono" style={{ color: "var(--green)" }}>{m.mrr}</td>
                      <td className="p-3 font-mono" style={{ color: "var(--arman)" }}>{m.faithfulness}</td>
                      <td className="p-3 font-mono">{m.ttftMs}ms</td>
                      <td className="p-3 font-mono">{m.tokensPerSec}</td>
                      <td className="p-3 font-mono">${m.costPer1k}</td>
                      <td className="p-3">
                        <button onClick={() => onUpdate((s) => { s.metrics = s.metrics.filter((x) => x.id !== m.id); })} className="p-1 text-[var(--text-faint)] hover:text-rose-400 cursor-pointer">
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  );
}
