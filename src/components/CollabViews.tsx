import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import confetti from "canvas-confetti";
import {
  Check,
  CheckCircle2,
  Circle,
  ExternalLink,
  Eye,
  HelpCircle,
  MessageSquare,
  Pause,
  Play,
  RotateCcw,
  Search,
  Send,
  Shuffle,
  SkipForward,
  Star,
  Trash2,
  Upload,
  Zap
} from "lucide-react";
import { DAYS, PARTNERS, TEACH_BACK_PHASES } from "../data/curriculum";
import { safeUrl, uid } from "../lib/store";
import { buildDailyTestBank, computeTestScore, getJumbledQuestions, autoGradeAnswer, type AutoGradeResult } from "../lib/testBank";
import { GitHubPRsTab } from "./GitHubPRsTab";
import type { GitHubPR } from "../lib/github";
import type { LiveEvent } from "../lib/presence";
import type { DayDefinition, PartnerId, SprintState, ViewId } from "../types";

function fmtDate(iso: string) {
  try {
    return new Date(iso).toLocaleString(undefined, { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
  } catch {
    return iso;
  }
}

function fmtMMSS(sec: number) {
  const s = Math.max(0, Math.floor(sec));
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}

function other(p: PartnerId): PartnerId {
  return p === "binit" ? "arman" : "binit";
}

/* ==================== SHARE WORK VIEW (UNIFIED: PRs FRONT & CENTER + PROOF FEED) ==================== */
export function WorkView({
  state,
  curDay,
  onUpdate,
  onOpenProof,
  onToast,
  onEmitLive
}: {
  state: SprintState;
  curDay: DayDefinition;
  onUpdate: (fn: (s: SprintState) => void) => void;
  onOpenProof: (dayId: string, partnerId: PartnerId) => void;
  onToast: (msg: string) => void;
  onEmitLive?: (kind: LiveEvent["kind"], title: string, detail: string, targetView?: ViewId, sourceId?: string) => void;
}) {
  const [filter, setFilter] = useState<"all" | "binit" | "arman" | "review">("all");
  const [loadedPRs, setLoadedPRs] = useState<GitHubPR[]>([]);
  const active = state.settings.activeUser;

  const allProofCount = DAYS.reduce((acc, d) => {
    const ds = state.days[d.id];
    return acc + (ds.proofs.binit ? 1 : 0) + (ds.proofs.arman ? 1 : 0);
  }, 0);

  const openPRsCount = loadedPRs.filter((p) => p.state === "open" && !p.merged).length;
  const needsReviewCount = loadedPRs.filter((p) => p.state === "open" && !p.merged && p.reviewState === "waiting").length;
  const approvedCount = loadedPRs.filter((p) => !p.merged && p.reviewState === "approved").length;
  const mergedCount = loadedPRs.filter((p) => p.merged).length;

  const entries = DAYS.flatMap((d) => {
    const ds = state.days[d.id];
    return (["binit", "arman"] as PartnerId[])
      .filter((p) => ds.proofs[p])
      .filter((p) => {
        if (filter === "binit") return p === "binit";
        if (filter === "arman") return p === "arman";
        if (filter === "review") return !(ds.reviews[p].ranLocally && ds.reviews[p].docsChecked);
        return true;
      })
      .map((p) => ({ day: d, partner: p, proof: ds.proofs[p]!, rev: ds.reviews[p] }));
  }).reverse();

  return (
    <div className="space-y-6">
      {/* Unified Header */}
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">Share Work &amp; Pull Requests</h1>
        </div>
        <button
          onClick={() => onOpenProof(curDay.id, active)}
          className="btn-brand inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold cursor-pointer"
        >
          <Upload className="w-4 h-4" /> Submit Proof ({curDay.code})
        </button>
      </div>

      {/* Live Summary Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
        {([
          ["Open PRs", openPRsCount, "var(--binit)"],
          ["Needs Review", needsReviewCount, "var(--amber)"],
          ["Approved", approvedCount, "var(--green)"],
          ["Merged", mergedCount, "var(--arman)"],
          ["Proof Posts", allProofCount, "var(--text)"]
        ] as const).map(([lbl, val, col]) => (
          <div key={lbl} className="glass-card px-3.5 py-2.5">
            <div className="text-[10.5px] font-bold uppercase tracking-wider text-[var(--text-faint)]">{lbl}</div>
            <div className="text-xl font-extrabold font-mono mt-0.5" style={{ color: col }}>{val}</div>
          </div>
        ))}
      </div>

      {/* Section 1: Live GitHub PRs (FRONT & CENTER — no sub-tab click!) */}
      <section className="space-y-3" id="github-prs">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <h2 className="text-base font-extrabold tracking-tight">Live GitHub Pull Requests</h2>
          {state.settings.githubRepo && (
            <span className="text-[11px] font-mono text-[var(--text-faint)]">{state.settings.githubRepo}</span>
          )}
        </div>
        <GitHubPRsTab
          state={state}
          onUpdate={onUpdate}
          onToast={onToast}
          onEmitLive={onEmitLive}
          onPRsLoaded={setLoadedPRs}
        />
      </section>

      {/* Section 2: Daily Proof Feed (Directly Below) */}
      <section className="space-y-3 pt-2 border-t border-[var(--border)]" id="proof-feed">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div>
            <h2 className="text-base font-extrabold tracking-tight">Daily Proof Feed</h2>
            <p className="text-xs text-[var(--text-muted)]">Screenshots, bug logs &amp; partner verification (linked automatically to matching PRs).</p>
          </div>
          <div className="inline-flex gap-1 p-1 rounded-xl bg-[var(--surface-2)] border border-[var(--border)]">
        {([["all", "All"], ["binit", "Binit"], ["arman", "Arman"], ["review", "Needs Review"]] as const).map(([k, lbl]) => (
          <button
            key={k}
            onClick={() => setFilter(k)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
              filter === k ? "bg-[var(--surface-solid)] text-[var(--text)] shadow" : "text-[var(--text-muted)] hover:text-[var(--text)]"
            }`}
          >
            {lbl}
          </button>
        ))}
          </div>
        </div>

      {entries.length === 0 ? (
        <div className="glass-card p-12 text-center border-dashed">
          <Upload className="w-8 h-8 mx-auto mb-3 text-[var(--text-faint)]" />
          <h4 className="font-bold text-base mb-1">No proof posts yet</h4>
          <p className="text-sm text-[var(--text-muted)] mb-4">Post your PR link, screenshot, and 1 bug you fixed — every bug auto-builds your STAR interview bank.</p>
          <button onClick={() => onOpenProof(curDay.id, active)} className="btn-brand px-4 py-2 rounded-xl text-sm font-semibold cursor-pointer">
            Post First Proof
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {entries.map((item) => {
            const isBinit = item.partner === "binit";
            const prUrl = safeUrl(item.proof.prUrl);
            const demoUrl = safeUrl(item.proof.demoUrl);
            const canReview = active !== item.partner;
            return (
              <motion.article
                key={`${item.day.id}-${item.partner}`}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="glass-card p-5"
                style={{ borderTop: `3px solid ${isBinit ? "var(--binit)" : "var(--arman)"}` }}
              >
                <div className="flex items-center justify-between gap-2 flex-wrap mb-3">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span
                      className="text-[11px] font-bold px-2.5 py-0.5 rounded-full"
                      style={{
                        background: isBinit ? "var(--binit-soft)" : "var(--arman-soft)",
                        color: isBinit ? "var(--binit)" : "var(--arman)"
                      }}
                    >
                      {PARTNERS[item.partner].name}
                    </span>
                    <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-[var(--surface-2)] border border-[var(--border)]">
                      {item.day.code} · {item.day.title}
                    </span>
                    {(() => {
                      const matched = loadedPRs.find((p) => p.matchedDayId === item.day.id && (!p.matchedPartner || p.matchedPartner === item.partner));
                      if (!matched) return null;
                      return (
                        <a
                          href={matched.htmlUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[10.5px] font-mono font-bold px-2 py-0.5 rounded-full border"
                          style={{
                            background: matched.merged ? "var(--arman-soft)" : "var(--binit-soft)",
                            borderColor: matched.merged ? "var(--arman-border)" : "var(--binit-border)",
                            color: matched.merged ? "var(--arman)" : "var(--binit)"
                          }}
                        >
                          PR #{matched.number} · {matched.merged ? "Merged" : matched.reviewState === "approved" ? "Approved" : "Open"}
                        </a>
                      );
                    })()}
                    <span className="text-[11px] text-[var(--text-faint)]">{fmtDate(item.proof.updatedAt)}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    {prUrl && (
                      <a href={prUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold bg-[var(--surface-2)] border border-[var(--border)] hover:bg-[var(--surface-hover)]">
                        PR <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                    {demoUrl && (
                      <a href={demoUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold bg-[var(--surface-2)] border border-[var(--border)] hover:bg-[var(--surface-hover)]">
                        Demo <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                    {active === item.partner && (
                      <button onClick={() => onOpenProof(item.day.id, item.partner)} className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-[var(--surface-2)] border border-[var(--border)] hover:bg-[var(--surface-hover)] cursor-pointer">
                        Edit
                      </button>
                    )}
                  </div>
                </div>

                <p className="text-sm leading-relaxed whitespace-pre-line mb-3">{item.proof.summary}</p>

                {item.proof.bugHit && (
                  <pre className="rounded-xl p-3 text-xs font-mono whitespace-pre-wrap break-words mb-3" style={{ background: "var(--code-bg)", color: "#e2e8f0", borderLeft: "3px solid var(--rose)" }}>
                    <span className="text-rose-400 font-semibold">Bug hit:</span> {item.proof.bugHit}
                    {item.proof.bugFix && (
                      <>
                        {"\n"}
                        <span className="text-emerald-400 font-semibold">Root cause &amp; fix:</span> {item.proof.bugFix}
                      </>
                    )}
                  </pre>
                )}

                {item.proof.screenshotDataUrl && (
                  <img src={item.proof.screenshotDataUrl} alt="Proof screenshot" className="max-h-72 rounded-xl border border-[var(--border)] mb-3 object-contain bg-black/40" />
                )}

                <div className="flex flex-wrap gap-2 pt-3 border-t border-[var(--border)]">
                  {(["ranLocally", "docsChecked"] as const).map((field) => {
                    const checked = item.rev[field];
                    return (
                      <button
                        key={field}
                        disabled={!canReview}
                        title={canReview ? "" : `Switch to ${PARTNERS[other(item.partner)].name} to verify`}
                        onClick={() => onUpdate((s) => { s.days[item.day.id].reviews[item.partner][field] = !checked; })}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                        style={{
                          background: checked ? "var(--green-soft)" : "var(--bg-elev)",
                          color: checked ? "var(--green)" : "var(--text-muted)",
                          border: `1px solid ${checked ? "rgba(52,211,153,0.4)" : "var(--border)"}`
                        }}
                      >
                        {checked ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Circle className="w-3.5 h-3.5 opacity-60" />}
                        {field === "ranLocally" ? "Ran locally" : "Docs fact-checked"} ({PARTNERS[other(item.partner)].name})
                      </button>
                    );
                  })}
                </div>
              </motion.article>
            );
          })}
        </div>
      )}
      </section>
    </div>
  );
}

/* ==================== DOUBTS BOARD VIEW ==================== */
export function DoubtsView({
  state,
  onUpdate,
  onOpenDoubt,
  onToast
}: {
  state: SprintState;
  onUpdate: (fn: (s: SprintState) => void) => void;
  onOpenDoubt: () => void;
  onToast: (msg: string) => void;
}) {
  const [filter, setFilter] = useState<"all" | "open" | "resolved" | "quiz">("all");
  const [search, setSearch] = useState("");
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});

  const filtered = state.doubts.filter((d) => {
    if (filter === "open" && d.status === "resolved") return false;
    if (filter === "resolved" && d.status !== "resolved") return false;
    if (filter === "quiz" && !d.savedAsQuiz) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      if (!`${d.topic} ${d.tried} ${d.errorLog} ${d.code}`.toLowerCase().includes(q)) return false;
    }
    return true;
  });

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">Doubt Board</h1>
        </div>
        <button onClick={onOpenDoubt} className="btn-brand inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold cursor-pointer">
          <HelpCircle className="w-4 h-4" /> Raise Doubt
        </button>
      </div>

      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="inline-flex gap-1 p-1 rounded-xl bg-[var(--surface-2)] border border-[var(--border)]">
          {([["all", "All"], ["open", "Open"], ["resolved", "Resolved"], ["quiz", "Quiz Bank"]] as const).map(([k, lbl]) => (
            <button
              key={k}
              onClick={() => setFilter(k)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                filter === k ? "bg-[var(--surface-solid)] text-[var(--text)] shadow" : "text-[var(--text-muted)]"
              }`}
            >
              {lbl}
            </button>
          ))}
        </div>
        <div className="relative w-full sm:w-64">
          <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-faint)]" />
          <input className="input-ui pl-8 text-xs" placeholder="Search topic or error..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="glass-card p-12 text-center border-dashed">
          <MessageSquare className="w-8 h-8 mx-auto mb-3 text-[var(--text-faint)]" />
          <h4 className="font-bold text-base mb-1">No doubts here</h4>
          <p className="text-sm text-[var(--text-muted)] mb-4">Stuck for 15 minutes solo? Post it with code &amp; error log so your partner can unblock you fast.</p>
          <button onClick={onOpenDoubt} className="btn-brand px-4 py-2 rounded-xl text-sm font-semibold cursor-pointer">Raise a Doubt</button>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((d) => {
            const day = DAYS.find((x) => x.id === d.dayId);
            return (
              <motion.article key={d.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="glass-card p-5">
                <div className="flex items-center justify-between gap-2 flex-wrap mb-2.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span
                      className="text-[10.5px] font-bold uppercase px-2 py-0.5 rounded-full"
                      style={{
                        background: d.status === "resolved" ? "var(--green-soft)" : d.status === "replied" ? "var(--binit-soft)" : "var(--amber-soft)",
                        color: d.status === "resolved" ? "var(--green)" : d.status === "replied" ? "var(--binit)" : "var(--amber)"
                      }}
                    >
                      {d.status}
                    </span>
                    <span
                      className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full"
                      style={{
                        background: d.author === "binit" ? "var(--binit-soft)" : "var(--arman-soft)",
                        color: d.author === "binit" ? "var(--binit)" : "var(--arman)"
                      }}
                    >
                      {PARTNERS[d.author].name}
                    </span>
                    <span className="text-[11px] px-2 py-0.5 rounded-full bg-[var(--surface-2)] border border-[var(--border)]">{day?.code || d.dayId}</span>
                    {d.solo15mDone && <span className="text-[10.5px] px-2 py-0.5 rounded-full bg-[var(--surface-2)] text-[var(--text-muted)]">15m solo ✓</span>}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => {
                        onUpdate((s) => {
                          const target = s.doubts.find((x) => x.id === d.id);
                          if (!target) return;
                          target.savedAsQuiz = !target.savedAsQuiz;
                          if (target.savedAsQuiz && s.days[target.dayId]) {
                            const exists = s.days[target.dayId].quiz.questions.some((q) => q.sourceDoubtId === d.id);
                            if (!exists) {
                              s.days[target.dayId].quiz.questions.push({
                                id: uid("q"),
                                askedBy: other(target.author),
                                question: `[From Doubt] ${target.topic}: ${target.errorLog}`,
                                answerNote: target.replies.at(-1)?.text || "",
                                sourceDoubtId: d.id
                              });
                            }
                          } else if (!target.savedAsQuiz && s.days[target.dayId]) {
                            s.days[target.dayId].quiz.questions = s.days[target.dayId].quiz.questions.filter((q) => q.sourceDoubtId !== d.id);
                          }
                        });
                        onToast("Updated Teach-Back Quiz Bank");
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer"
                      style={{
                        background: d.savedAsQuiz ? "var(--green-soft)" : "var(--surface-2)",
                        color: d.savedAsQuiz ? "var(--green)" : "var(--text-muted)",
                        border: `1px solid ${d.savedAsQuiz ? "rgba(52,211,153,0.4)" : "var(--border)"}`
                      }}
                    >
                      <Star className="w-3 h-3" /> {d.savedAsQuiz ? "In Quiz" : "Save Quiz Q"}
                    </button>
                    <button
                      onClick={() => onUpdate((s) => {
                        const target = s.doubts.find((x) => x.id === d.id);
                        if (target) target.status = target.status === "resolved" ? "open" : "resolved";
                      })}
                      className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-[var(--surface-2)] hover:bg-[var(--surface-hover)] border border-[var(--border)] cursor-pointer"
                    >
                      {d.status === "resolved" ? "Reopen" : "Resolve ✓"}
                    </button>
                    <button
                      onClick={() => onUpdate((s) => { s.doubts = s.doubts.filter((x) => x.id !== d.id); })}
                      className="p-1.5 rounded-lg text-[var(--text-faint)] hover:text-rose-400 hover:bg-[var(--surface-hover)] cursor-pointer"
                      title="Delete"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <h3 className="font-bold text-[15px] mb-1.5">{d.topic}</h3>
                <p className="text-[13px] text-[var(--text-muted)] mb-1"><strong className="text-[var(--text)]">Tried:</strong> {d.tried}</p>
                <p className="text-[13px] mb-2"><strong>Question / Error:</strong> {d.errorLog}</p>
                {d.code && (
                  <pre className="rounded-xl p-3 text-xs font-mono overflow-x-auto mb-2" style={{ background: "var(--code-bg)", color: "#e2e8f0", border: "1px solid var(--border)" }}>
                    {d.code}
                  </pre>
                )}
                {d.imageDataUrl && <img src={d.imageDataUrl} alt="Doubt screenshot" className="max-h-64 rounded-xl border border-[var(--border)] mb-2" />}

                <div className="space-y-2 pt-3 mt-2 border-t border-[var(--border)]">
                  {d.replies.map((r) => (
                    <div key={r.id} className="surface-inset px-3 py-2 text-[12.5px]">
                      <div className="flex justify-between text-[11px] mb-0.5">
                        <strong style={{ color: r.author === "binit" ? "var(--binit)" : "var(--arman)" }}>{PARTNERS[r.author].name}</strong>
                        <span className="text-[var(--text-faint)]">{fmtDate(r.createdAt)}</span>
                      </div>
                      <p className="leading-snug">{r.text}</p>
                    </div>
                  ))}
                  <form
                    className="flex gap-2"
                    onSubmit={(e) => {
                      e.preventDefault();
                      const text = (replyDrafts[d.id] || "").trim();
                      if (!text) return;
                      onUpdate((s) => {
                        const target = s.doubts.find((x) => x.id === d.id);
                        if (!target) return;
                        target.replies.push({ id: uid("rep"), author: s.settings.activeUser, text, createdAt: new Date().toISOString() });
                        if (target.status === "open") target.status = "replied";
                      });
                      setReplyDrafts((prev) => ({ ...prev, [d.id]: "" }));
                    }}
                  >
                    <input
                      className="input-ui text-xs flex-1"
                      placeholder={`Reply as ${PARTNERS[state.settings.activeUser].name}...`}
                      value={replyDrafts[d.id] || ""}
                      onChange={(e) => setReplyDrafts((prev) => ({ ...prev, [d.id]: e.target.value }))}
                    />
                    <button type="submit" className="btn-brand inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer">
                      <Send className="w-3.5 h-3.5" /> Reply
                    </button>
                  </form>
                </div>
              </motion.article>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* ==================== TEACH-BACK CONSOLE ==================== */
export function TeachBackView({
  state,
  dayDef,
  onUpdate,
  onToast,
  onEmitLive
}: {
  state: SprintState;
  dayDef: DayDefinition;
  onUpdate: (fn: (s: SprintState) => void) => void;
  onToast: (msg: string) => void;
  onEmitLive?: (kind: LiveEvent["kind"], title: string, detail: string, targetView?: ViewId, sourceId?: string) => void;
}) {
  const ds = state.days[dayDef.id];
  const [teacher, setTeacher] = useState<PartnerId>("binit");
  const [testTaker, setTestTaker] = useState<PartnerId>(state.settings.activeUser);
  const [phaseIdx, setPhaseIdx] = useState(0);
  const [remaining, setRemaining] = useState(TEACH_BACK_PHASES[0].minutes * 60);
  const [running, setRunning] = useState(false);
  const [newQ, setNewQ] = useState("");
  const [newAns, setNewAns] = useState("");
  const soundRef = useRef(state.settings.soundEnabled);
  soundRef.current = state.settings.soundEnabled;

  // Unified Daily Test — SAME questions covering all topics, JUMBLED per partner!
  const rawBank = buildDailyTestBank(dayDef, ds);
  const attempt = ds.dailyTests[testTaker];
  const jumbled = getJumbledQuestions(rawBank, dayDef.id, testTaker, attempt.seed);
  const bScoreInfo = computeTestScore(rawBank, ds.dailyTests.binit.grades);
  const aScoreInfo = computeTestScore(rawBank, ds.dailyTests.arman.grades);
  const takerScore = testTaker === "binit" ? bScoreInfo : aScoreInfo;

  const chime = () => {
    if (!soundRef.current) return;
    try {
      const ctx = new AudioContext();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.setValueAtTime(660, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.16);
      gain.gain.setValueAtTime(0.12, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.45);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.45);
    } catch { /* noop */ }
  };

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      setRemaining((prev) => {
        if (prev <= 1) {
          chime();
          if (phaseIdx < TEACH_BACK_PHASES.length - 1) {
            const next = phaseIdx + 1;
            setPhaseIdx(next);
            onToast(`Phase: ${TEACH_BACK_PHASES[next].label}`);
            return TEACH_BACK_PHASES[next].minutes * 60;
          }
          setRunning(false);
          confetti({ particleCount: 55, spread: 70 });
          onToast("30-min Teach-Back complete!");
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [running, phaseIdx, onToast]);

  const phase = TEACH_BACK_PHASES[phaseIdx];
  const r = 92;
  const circ = 2 * Math.PI * r;
  const progress = remaining / (phase.minutes * 60);

  const weakQueue = DAYS.flatMap((d) => {
    const q = state.days[d.id].quiz;
    const out: string[] = [];
    if (q.binitRating === "fail" || q.binitRating === "explain") out.push(`${d.code} (Binit: ${q.binitRating})`);
    if (q.armanRating === "fail" || q.armanRating === "explain") out.push(`${d.code} (Arman: ${q.armanRating})`);
    return out;
  });

  const active = state.settings.activeUser;
  const isOwnTest = testTaker === active;
  const [autoChecks, setAutoChecks] = useState<Record<string, AutoGradeResult>>({});

  const checkOneQuestion = (qId: string, modelAns: string) => {
    if (!isOwnTest) {
      onToast(`Switch to ${PARTNERS[active].name}'s order to check your quiz.`);
      return;
    }
    const userAns = attempt.answers[qId] || "";
    const result = autoGradeAnswer(userAns, modelAns);
    setAutoChecks((prev) => ({ ...prev, [qId]: result }));
    const nextGrades = { ...ds.dailyTests[testTaker].grades, [qId]: result.grade };
    const bankPreview = buildDailyTestBank(dayDef, ds);
    const resPreview = computeTestScore(bankPreview, nextGrades);

    onUpdate((s) => {
      const day = s.days[dayDef.id];
      day.dailyTests[testTaker].grades[qId] = result.grade;
      day.dailyTests[testTaker].revealed[qId] = true;
      const bank = buildDailyTestBank(dayDef, day);
      const res = computeTestScore(bank, day.dailyTests[testTaker].grades);
      day.quiz[`${testTaker}Score`] = Math.round((res.pts / Math.max(1, res.total)) * 3 * 10) / 10;
      if (res.recommendedRating) {
        day.quiz[`${testTaker}Rating`] = res.recommendedRating;
        day.dailyTests[testTaker].completed = true;
      }
    });

    if (resPreview.recommendedRating) {
      onEmitLive?.("test", `${PARTNERS[testTaker].name} finished ${dayDef.code} Test`, `${resPreview.pts}/${resPreview.total} (${resPreview.pct}%)`, "teachback");
      if (resPreview.pct >= 80) confetti({ particleCount: 60, spread: 70, origin: { y: 0.65 } });
      onToast(`Score: ${resPreview.pts}/${resPreview.total} (${resPreview.pct}%)`);
    }
  };

  const autoCheckAll = () => {
    if (!isOwnTest) return;
    const nextChecks: Record<string, AutoGradeResult> = {};
    const nextGrades: Record<string, "correct" | "partial" | "wrong"> = {};
    for (const q of jumbled) {
      const res = autoGradeAnswer(attempt.answers[q.id] || "", q.answer);
      nextChecks[q.id] = res;
      nextGrades[q.id] = res.grade;
    }
    setAutoChecks((prev) => ({ ...prev, ...nextChecks }));
    const resPreview = computeTestScore(rawBank, nextGrades);
    onUpdate((s) => {
      const day = s.days[dayDef.id];
      Object.entries(nextGrades).forEach(([qId, gr]) => {
        day.dailyTests[testTaker].grades[qId] = gr;
        day.dailyTests[testTaker].revealed[qId] = true;
      });
      day.quiz[`${testTaker}Score`] = Math.round((resPreview.pts / Math.max(1, resPreview.total)) * 3 * 10) / 10;
      if (resPreview.recommendedRating) {
        day.quiz[`${testTaker}Rating`] = resPreview.recommendedRating;
        day.dailyTests[testTaker].completed = true;
      }
    });
    onEmitLive?.("test", `${PARTNERS[testTaker].name} finished ${dayDef.code} Test`, `${resPreview.pts}/${resPreview.total} (${resPreview.pct}%)`, "teachback");
    if (resPreview.pct >= 80) confetti({ particleCount: 65, spread: 70, origin: { y: 0.65 } });
    onToast(`Auto-checked ${jumbled.length} Qs: ${resPreview.pts}/${resPreview.total} (${resPreview.pct}%)`);
  };

  const renderScoreSummary = (pid: PartnerId, info: ReturnType<typeof computeTestScore>) => {
    const isB = pid === "binit";
    const rating = ds.quiz[`${pid}Rating`];
    const reEx = ds.quiz[`${pid}ReExplain`];
    return (
      <div className="glass-card p-4" style={{ borderTop: `3px solid ${isB ? "var(--binit)" : "var(--arman)"}` }}>
        <div className="flex items-center justify-between mb-2">
          <div className="font-bold text-sm">{PARTNERS[pid].name}&apos;s Daily Test Score</div>
          <span
            className="text-xs font-bold font-mono px-2.5 py-0.5 rounded-full"
            style={{ background: isB ? "var(--binit-soft)" : "var(--arman-soft)", color: isB ? "var(--binit)" : "var(--arman)" }}
          >
            {info.pts}/{info.total} ({info.pct}%)
          </span>
        </div>
        <div className="h-1.5 rounded-full bg-[var(--surface-2)] overflow-hidden mb-3">
          <div className="h-full rounded-full transition-all" style={{ width: `${info.pct}%`, background: isB ? "var(--binit)" : "var(--arman)" }} />
        </div>
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <span className="text-[11.5px] font-semibold" style={{ color: rating === "pass" ? "var(--green)" : rating === "explain" ? "var(--amber)" : rating === "fail" ? "var(--rose)" : "var(--text-faint)" }}>
            {rating === "pass" ? "✅ Build + Explain" : rating === "explain" ? "🟡 Explain Only" : rating === "fail" ? "❌ Morning Re-Teach Pinned" : `${info.graded}/${info.total} graded`}
          </span>
          <button
            onClick={() => onUpdate((s) => { s.days[dayDef.id].quiz[`${pid}ReExplain`] = !reEx; })}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer border"
            style={{
              background: reEx ? "var(--green-soft)" : "var(--bg-elev)",
              color: reEx ? "var(--green)" : "var(--text-muted)",
              borderColor: reEx ? "rgba(52,211,153,0.4)" : "var(--border)"
            }}
          >
            {reEx ? <Check className="w-3 h-3" /> : <Circle className="w-3 h-3 opacity-60" />}
            60s re-explain
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">Daily Quiz &amp; Teach-Back — {dayDef.code}</h1>
        </div>
        <div className="inline-flex gap-1 p-1 rounded-xl bg-[var(--surface-2)] border border-[var(--border)]">
          {(["binit", "arman"] as PartnerId[]).map((p) => (
            <button
              key={p}
              onClick={() => setTeacher(p)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition ${
                teacher === p ? "bg-[var(--surface-solid)] text-[var(--text)] shadow" : "text-[var(--text-muted)]"
              }`}
            >
              {PARTNERS[p].name} Teaching
            </button>
          ))}
        </div>
      </div>

      {/* DUAL SCOREBOARD */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {renderScoreSummary("binit", bScoreInfo)}
        {renderScoreSummary("arman", aScoreInfo)}
      </div>

      {/* SAME DAILY TEST — JUMBLED PER PARTNER */}
      <section className="glass-card p-5 space-y-4">
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="font-extrabold text-base flex items-center gap-2">
                <Shuffle className="w-4 h-4 text-[var(--arman)]" />
                Daily Quiz ({rawBank.length} Qs)
              </h2>
              <span className="text-[10.5px] font-mono px-2 py-0.5 rounded-full bg-[var(--surface-2)] border border-[var(--border)]">
                Auto-Checked
              </span>
            </div>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            {isOwnTest && (
              <button
                onClick={autoCheckAll}
                className="btn-brand inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer"
              >
                <Zap className="w-3.5 h-3.5" /> Auto-Check All
              </button>
            )}
            <div className="inline-flex gap-1 p-1 rounded-xl bg-[var(--surface-2)] border border-[var(--border)]">
              {(["binit", "arman"] as PartnerId[]).map((p) => (
                <button
                  key={p}
                  onClick={() => setTestTaker(p)}
                  className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer transition ${
                    testTaker === p ? "bg-[var(--surface-solid)] text-[var(--text)] shadow" : "text-[var(--text-muted)]"
                  }`}
                >
                  {PARTNERS[p].name}
                </button>
              ))}
            </div>
            <button
              onClick={() => {
                onUpdate((s) => { s.days[dayDef.id].dailyTests[testTaker].seed += 1; });
                onToast(`Reshuffled ${PARTNERS[testTaker].name}'s quiz.`);
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-[var(--surface-2)] hover:bg-[var(--surface-hover)] border border-[var(--border-strong)] cursor-pointer"
            >
              <Shuffle className="w-3.5 h-3.5" /> Shuffle
            </button>
            {isOwnTest && (
              <button
                onClick={() => {
                  setAutoChecks({});
                  onUpdate((s) => {
                    s.days[dayDef.id].dailyTests[testTaker] = {
                      seed: s.days[dayDef.id].dailyTests[testTaker].seed + 7,
                      answers: {},
                      grades: {},
                      revealed: {},
                      completed: false
                    };
                    s.days[dayDef.id].quiz[`${testTaker}Score`] = null;
                    s.days[dayDef.id].quiz[`${testTaker}Rating`] = null;
                  });
                  onToast("Quiz reset.");
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-[var(--surface-2)] hover:bg-[var(--surface-hover)] border border-[var(--border)] cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Retake
              </button>
            )}
          </div>
        </div>

        <div className="space-y-3">
          {jumbled.map((q, idx) => {
            const ansVal = attempt.answers[q.id] || "";
            const isRev = Boolean(attempt.revealed[q.id]);
            const g = attempt.grades[q.id];
            return (
              <div
                key={q.id}
                className="surface-inset p-4 space-y-2.5"
                style={
                  g === "correct"
                    ? { borderColor: "rgba(52,211,153,0.45)", background: "var(--green-soft)" }
                    : g === "wrong"
                      ? { borderColor: "rgba(251,113,133,0.45)", background: "var(--rose-soft)" }
                      : g === "partial"
                        ? { borderColor: "rgba(251,191,36,0.45)", background: "var(--amber-soft)" }
                        : undefined
                }
              >
                <div className="flex items-start justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-mono font-bold px-2 py-0.5 rounded-full bg-[var(--bg-elev)] border border-[var(--border)]">
                      Q{idx + 1}/{jumbled.length}
                    </span>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-faint)]">{q.source}</span>
                  </div>
                  {g && (
                    <span className="text-[11px] font-bold" style={{ color: g === "correct" ? "var(--green)" : g === "partial" ? "var(--amber)" : "var(--rose)" }}>
                      {g === "correct" ? "✓ Got It (1)" : g === "partial" ? "~ Partial (0.5)" : "✗ Missed (0)"}
                    </span>
                  )}
                </div>

                <div className="text-sm font-bold leading-snug">{q.question}</div>

                <textarea
                  rows={2}
                  readOnly={!isOwnTest}
                  placeholder={isOwnTest ? "Write your answer..." : `${PARTNERS[testTaker].name}'s answer (read-only)`}
                  className="input-ui text-xs resize-y"
                  value={ansVal}
                  onChange={(e) => onUpdate((s) => { s.days[dayDef.id].dailyTests[testTaker].answers[q.id] = e.target.value; })}
                />

                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <button
                    onClick={() => onUpdate((s) => { s.days[dayDef.id].dailyTests[testTaker].revealed[q.id] = !isRev; })}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[var(--bg-elev)] border border-[var(--border-strong)] cursor-pointer hover:bg-[var(--surface-hover)]"
                  >
                    <Eye className="w-3.5 h-3.5" /> {isRev ? "Hide Answer" : "Show Answer"}
                  </button>

                  {isOwnTest && (
                    <button
                      onClick={() => checkOneQuestion(q.id, q.answer)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer border border-emerald-500/40 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" /> {g ? "Re-check Answer" : "Check Answer"}
                    </button>
                  )}
                </div>

                {isRev && (
                  <div className="text-xs p-3 rounded-lg border border-[var(--border)] bg-[var(--bg-elev)] leading-relaxed space-y-2">
                    <div>
                      <strong style={{ color: "var(--green)" }}>Model answer:</strong> {q.answer}
                    </div>
                    {autoChecks[q.id] && (
                      <div className="flex flex-wrap gap-1.5 pt-1 border-t border-[var(--border)]">
                        {autoChecks[q.id].matched.map((kw) => (
                          <span key={`m-${kw}`} className="px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300 font-mono text-[10px]">
                            ✓ {kw}
                          </span>
                        ))}
                        {autoChecks[q.id].missing.map((kw) => (
                          <span key={`x-${kw}`} className="px-1.5 py-0.5 rounded bg-rose-500/15 text-rose-300 font-mono text-[10px]">
                            − {kw}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {takerScore.missed.length > 0 && (
          <div className="rounded-xl p-3.5 text-xs space-y-1" style={{ background: "var(--rose-soft)", border: "1px solid rgba(251,113,133,0.35)" }}>
            <strong style={{ color: "var(--rose)" }}>Missed by {PARTNERS[testTaker].name} — Re-Explain Aloud Before Closing:</strong>
            <ul className="list-disc pl-5 space-y-0.5 text-[var(--text)]">
              {takerScore.missed.map((m) => <li key={m.id}>{m.question}</li>)}
            </ul>
          </div>
        )}
      </section>

      {/* Timer Hero */}
      <section className="glass-card p-6 flex flex-col items-center text-center gap-4">
        <div className="relative w-56 h-56">
          <svg viewBox="0 0 210 210" className="w-full h-full -rotate-90">
            <circle cx="105" cy="105" r={r} fill="none" stroke="var(--border-strong)" strokeWidth="10" />
            <circle
              cx="105"
              cy="105"
              r={r}
              fill="none"
              stroke={teacher === "binit" ? "#38bdf8" : "#a78bfa"}
              strokeWidth="10"
              strokeLinecap="round"
              strokeDasharray={circ}
              strokeDashoffset={circ * (1 - progress)}
              style={{ transition: "stroke-dashoffset 0.5s linear" }}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <div className="font-mono text-4xl font-extrabold tracking-tight">{fmtMMSS(remaining)}</div>
            <div className="text-xs font-semibold text-[var(--text-muted)] mt-1">{phase.label}</div>
          </div>
        </div>

        <p className="text-sm text-[var(--text-muted)] max-w-md">{phase.hint}</p>

        <div className="flex items-center gap-2 flex-wrap justify-center">
          <button
            onClick={() => setRunning((x) => !x)}
            className="btn-brand inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold cursor-pointer"
          >
            {running ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            {running ? "Pause" : "Start Phase"}
          </button>
          <button
            onClick={() => {
              setRunning(false);
              const next = (phaseIdx + 1) % TEACH_BACK_PHASES.length;
              setPhaseIdx(next);
              setRemaining(TEACH_BACK_PHASES[next].minutes * 60);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-sm font-semibold bg-[var(--surface-2)] border border-[var(--border-strong)] cursor-pointer hover:bg-[var(--surface-hover)]"
          >
            <SkipForward className="w-4 h-4" /> Next
          </button>
          <button
            onClick={() => {
              setRunning(false);
              setPhaseIdx(0);
              setRemaining(TEACH_BACK_PHASES[0].minutes * 60);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-sm font-semibold bg-[var(--surface-2)] border border-[var(--border-strong)] cursor-pointer hover:bg-[var(--surface-hover)]"
          >
            <RotateCcw className="w-4 h-4" /> Reset
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 w-full mt-2">
          {TEACH_BACK_PHASES.map((p, idx) => (
            <button
              key={p.id}
              onClick={() => {
                setRunning(false);
                setPhaseIdx(idx);
                setRemaining(p.minutes * 60);
              }}
              className="rounded-xl p-2.5 text-center cursor-pointer transition border"
              style={{
                background: idx === phaseIdx ? "var(--binit-soft)" : idx < phaseIdx ? "var(--green-soft)" : "var(--surface-2)",
                borderColor: idx === phaseIdx ? "var(--binit-border)" : idx < phaseIdx ? "rgba(52,211,153,0.35)" : "var(--border)",
                color: idx === phaseIdx ? "var(--binit)" : idx < phaseIdx ? "var(--green)" : "var(--text-muted)"
              }}
            >
              <div className="font-bold text-xs">{p.short}</div>
              <div className="text-[10.5px] opacity-80">{p.minutes} min</div>
            </button>
          ))}
        </div>
      </section>

      {/* Add Custom Question to BOTH Partners' Jumbled Daily Test */}
      <section className="glass-card p-5 space-y-3">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <h3 className="font-bold text-sm">Quiz Bank — {dayDef.code} ({ds.quiz.questions.length} Qs)</h3>
          <span className="text-[11.5px] text-[var(--text-faint)]">Doubts flagged &quot;Save Quiz Q&quot; sync here automatically</span>
        </div>

        {ds.quiz.questions.length > 0 && (
          <div className="space-y-2">
            {ds.quiz.questions.map((q) => (
              <div key={q.id} className="surface-inset p-3 flex items-start justify-between gap-2">
                <div>
                  <span
                    className="text-[10px] font-bold px-2 py-0.5 rounded-full mr-2"
                    style={{
                      background: q.askedBy === "binit" ? "var(--binit-soft)" : "var(--arman-soft)",
                      color: q.askedBy === "binit" ? "var(--binit)" : "var(--arman)"
                    }}
                  >
                    By {PARTNERS[q.askedBy].name}
                  </span>
                  <span className="text-sm font-semibold">{q.question}</span>
                  {q.answerNote && <div className="text-xs text-[var(--text-muted)] mt-1">Answer key: {q.answerNote}</div>}
                </div>
                <button
                  onClick={() => onUpdate((s) => { s.days[dayDef.id].quiz.questions = s.days[dayDef.id].quiz.questions.filter((x) => x.id !== q.id); })}
                  className="p-1 text-[var(--text-faint)] hover:text-rose-400 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}

        <form
          className="grid grid-cols-1 md:grid-cols-12 gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (!newQ.trim()) return;
            onUpdate((s) => {
              s.days[dayDef.id].quiz.questions.push({
                id: uid("q"),
                askedBy: s.settings.activeUser,
                question: newQ.trim(),
                answerNote: newAns.trim()
              });
            });
            setNewQ("");
            setNewAns("");
          }}
        >
          <input className="input-ui text-xs md:col-span-6" placeholder='Add a "why/how" question...' value={newQ} onChange={(e) => setNewQ(e.target.value)} />
          <input className="input-ui text-xs md:col-span-4" placeholder="Answer key (optional)" value={newAns} onChange={(e) => setNewAns(e.target.value)} />
          <button type="submit" className="btn-brand md:col-span-2 px-3 py-2 rounded-lg text-xs font-semibold cursor-pointer">Add Q</button>
        </form>
      </section>

      {(dayDef.swapTest || weakQueue.length > 0) && (
        <section className="glass-card p-5 space-y-2.5">
          <div className="flex items-center gap-2">
            <Zap className="w-4 h-4 text-amber-400" />
            <h3 className="font-bold text-sm">Swap Test &amp; Weak-Spot Queue</h3>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {weakQueue.length === 0 ? (
              <span className="text-xs text-[var(--text-muted)]">Zero weak topics flagged right now — awesome!</span>
            ) : (
              weakQueue.map((w, i) => (
                <span key={i} className="text-[11px] font-semibold px-2.5 py-1 rounded-full" style={{ background: "var(--rose-soft)", color: "var(--rose)" }}>
                  {w}
                </span>
              ))
            )}
          </div>
          {dayDef.swapTest && (
            <div className="flex flex-wrap gap-2 pt-2">
              {(["binit", "arman"] as PartnerId[]).map((p) => {
                const done = ds.swapTest[`${p}Reimpl`];
                return (
                  <button
                    key={p}
                    onClick={() => onUpdate((s) => { s.days[dayDef.id].swapTest[`${p}Reimpl`] = !done; })}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer"
                    style={{
                      background: done ? "var(--green-soft)" : "var(--surface-2)",
                      color: done ? "var(--green)" : "var(--text-muted)",
                      border: `1px solid ${done ? "rgba(52,211,153,0.4)" : "var(--border)"}`
                    }}
                  >
                    {done ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Circle className="w-3.5 h-3.5 opacity-60" />}
                    {PARTNERS[p].name} re-implemented {PARTNERS[other(p)].name}&apos;s function
                  </button>
                );
              })}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
