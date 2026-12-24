import { useState } from "react";
import { motion } from "framer-motion";
import confetti from "canvas-confetti";
import {
  AlertTriangle,
  BookOpen,
  Briefcase,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  Circle,
  Code2,
  Copy,
  Eye,
  EyeOff,
  Flame,
  HelpCircle,
  Lightbulb,
  Lock,
  MessageSquareText,
  Mic,
  Rocket,
  Shuffle,
  Terminal,
  Unlock,
  Upload,
  Users
} from "lucide-react";
import { DAILY_STEPS, DAY0_CHECKLIST, DAYS, PARTNERS } from "../data/curriculum";
import { PLAYBOOKS } from "../data/playbooks";
import { formatFullDate, isSprintBeforeStart } from "../lib/dates";
import { buildDailyTestBank } from "../lib/testBank";
import type { ChecklistStep, DayDefinition, PartnerId, SprintState, ViewId } from "../types";

interface Props {
  state: SprintState;
  dayDef: DayDefinition;
  onUpdate: (fn: (s: SprintState) => void) => void;
  onOpenProof: (dayId: string, partnerId: PartnerId) => void;
  onOpenDoubt: (dayId: string) => void;
  onNavigate: (view: ViewId) => void;
  onSelectDay: (idx: number) => void;
  onToast: (msg: string) => void;
}

export function TodayView({
  state,
  dayDef,
  onUpdate,
  onOpenProof,
  onOpenDoubt,
  onNavigate,
  onSelectDay,
  onToast
}: Props) {
  const [hideBothDone, setHideBothDone] = useState(false);
  const [partnerView, setPartnerView] = useState<"both" | PartnerId>("both");
  const [openHints, setOpenHints] = useState<Record<string, boolean>>({});
  const [openAnswers, setOpenAnswers] = useState<Record<string, boolean>>({});
  const [openQA, setOpenQA] = useState<Record<string, boolean>>({});

  const ds = state.days[dayDef.id];
  const playbook = PLAYBOOKS[dayDef.id];
  const active = state.settings.activeUser;
  const curIdx = DAYS.findIndex((d) => d.id === dayDef.id);
  const fullDate = formatFullDate(state.settings.sprintStartDate, curIdx);
  const beforeStart = isSprintBeforeStart(state.settings.sprintStartDate);

  // Unified "BOTH DO EVERY PROGRAM" list — combines every single task from the day!
  const allPrograms: (ChecklistStep & { lead: PartnerId })[] = [
    ...(playbook?.binitSteps || []).map((st) => ({ ...st, lead: "binit" as PartnerId })),
    ...(playbook?.armanSteps || []).map((st) => ({ ...st, lead: "arman" as PartnerId }))
  ];
  const mSteps = playbook?.mergeSteps || [];
  const doneCrit = dayDef.doneCriteria;
  const totalTestQs = buildDailyTestBank(dayDef, ds).length;

  const bDoneCount = allPrograms.filter((st) => ds.taskChecks.binit[st.id]).length;
  const aDoneCount = allPrograms.filter((st) => ds.taskChecks.arman[st.id]).length;
  const mChecked = mSteps.filter((st) => ds.taskChecks.merge[st.id]).length;
  const dChecked = doneCrit.filter((_, i) => ds.taskChecks.done[String(i)]).length;

  const bProgPct = allPrograms.length ? Math.round((bDoneCount / allPrograms.length) * 100) : 0;
  const aProgPct = allPrograms.length ? Math.round((aDoneCount / allPrograms.length) * 100) : 0;

  const totalChecks = allPrograms.length * 2 + mSteps.length + doneCrit.length;
  const completedChecks = bDoneCount + aDoneCount + mChecked + dChecked;
  const overallDayPct = totalChecks > 0 ? Math.round((completedChecks / totalChecks) * 100) : 0;

  // Re-teach alerts from earlier days
  const alerts: { day: DayDefinition; partner: PartnerId }[] = [];
  DAYS.forEach((d, idx) => {
    if (idx >= curIdx) return;
    const q = state.days[d.id]?.quiz;
    if (!q) return;
    (["binit", "arman"] as PartnerId[]).forEach((p) => {
      const rating = q[`${p}Rating`];
      const score = q[`${p}Score`];
      if (rating === "fail" || (score !== null && score < 2)) alerts.push({ day: d, partner: p });
    });
  });

  // Streak
  let streak = 0;
  for (let i = curIdx; i >= 0; i--) {
    const d = state.days[DAYS[i].id];
    const done = DAILY_STEPS.every((st) => d.checklist.binit[st.id] || d.checklist.arman[st.id]);
    if (done) streak++;
    else if (i < curIdx) break;
  }

  const day0Done = DAY0_CHECKLIST.filter((item) => state.day0[active]?.[item.id]).length;

  const togglePartnerProgram = (pid: PartnerId, stepId: string) => {
    if (pid !== active) {
      onToast(`Read-only: only ${PARTNERS[pid].name} can check off ${PARTNERS[pid].name}'s programs.`);
      return;
    }
    const allIds = allPrograms.map((p) => p.id);
    onUpdate((s) => {
      const day = s.days[dayDef.id];
      const next = !day.taskChecks[pid][stepId];
      day.taskChecks[pid][stepId] = next;
      if (next && allIds.every((id) => day.taskChecks[pid][id])) {
        day.checklist[pid].build = true;
        confetti({ particleCount: 65, spread: 75, origin: { y: 0.65 } });
        onToast(`${PARTNERS[pid].name} completed ALL ${allIds.length} programs for ${dayDef.code}!`);
      }
    });
  };

  const toggleMergeOrDone = (bucket: "merge" | "done", id: string, allIds?: string[]) => {
    onUpdate((s) => {
      const day = s.days[dayDef.id];
      const next = !day.taskChecks[bucket][id];
      day.taskChecks[bucket][id] = next;
      if (bucket === "merge" && allIds && allIds.every((x) => day.taskChecks.merge[x])) {
        day.checklist.binit.merge = true;
        day.checklist.arman.merge = true;
        confetti({ particleCount: 55, spread: 70, origin: { y: 0.65 } });
        onToast(`Merge checklist complete for ${dayDef.code}!`);
      }
    });
  };

  const toggleBlockChip = (pid: PartnerId, stepId: (typeof DAILY_STEPS)[number]["id"]) => {
    if (pid !== active) {
      onToast(`Read-only: only ${PARTNERS[pid].name} can check off ${PARTNERS[pid].name}'s blocks.`);
      return;
    }
    onUpdate((s) => {
      const next = !s.days[dayDef.id].checklist[pid][stepId];
      s.days[dayDef.id].checklist[pid][stepId] = next;
      const allDone = DAILY_STEPS.every((st) => s.days[dayDef.id].checklist[pid][st.id]);
      if (next && allDone) {
        confetti({ particleCount: 65, spread: 70, origin: { y: 0.7 } });
        onToast(`${PARTNERS[pid].name} finished all 5 blocks for ${dayDef.code}!`);
      }
    });
  };

  const copyText = async (txt: string, msg = "Copied!") => {
    await navigator.clipboard.writeText(txt).catch(() => {});
    onToast(msg);
  };

  const visibleFor = (pid: PartnerId) =>
    hideBothDone ? allPrograms.filter((st) => !ds.taskChecks[pid][st.id]) : allPrograms;

  const togglePartnerVerify = (owner: PartnerId, stepId: string, val: "yes" | "no") => {
    const reviewer = owner === "binit" ? "arman" : "binit";
    if (active !== reviewer) {
      onToast(`Switch to ${PARTNERS[reviewer].name} in the sidebar to verify ${PARTNERS[owner].name}'s item!`);
      return;
    }
    onUpdate((s) => {
      const pv = s.days[dayDef.id].partnerVerify[owner];
      pv[stepId] = pv[stepId] === val ? (undefined as unknown as "yes" | "no") : val;
      if (pv[stepId] === undefined) delete pv[stepId];
      if (val === "yes" && allPrograms.every((p) => s.days[dayDef.id].partnerVerify[owner][p.id] === "yes")) {
        confetti({ particleCount: 70, spread: 75, origin: { y: 0.6 } });
        onToast(`${PARTNERS[reviewer].name} verified 100% of ${PARTNERS[owner].name}'s items as Understood!`);
      }
    });
  };

  const pinnedSlateMsgs = state.slate.messages.filter((m) => m.pinned);

  const renderSeparatedPartnerColumn = (pid: PartnerId) => {
    const isB = pid === "binit";
    const isOwner = pid === active;
    const reviewer: PartnerId = isB ? "arman" : "binit";
    const canVerify = active === reviewer;
    const accent = isB ? "var(--binit)" : "var(--arman)";
    const soft = isB ? "var(--binit-soft)" : "var(--arman-soft)";
    const border = isB ? "var(--binit-border)" : "var(--arman-border)";
    const doneCount = isB ? bDoneCount : aDoneCount;
    const pct = isB ? bProgPct : aProgPct;
    const yesCount = allPrograms.filter((st) => ds.partnerVerify[pid][st.id] === "yes").length;
    const noCount = allPrograms.filter((st) => ds.partnerVerify[pid][st.id] === "no").length;
    const list = visibleFor(pid);
    const proof = ds.proofs[pid];

    return (
      <div
        className="glass-card p-5 flex flex-col gap-3.5"
        style={{ borderTop: `3px solid ${accent}` }}
      >
        {/* Partner Header */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div
              className="w-9 h-9 rounded-full flex items-center justify-center font-extrabold text-sm text-white shrink-0"
              style={{
                background: isB
                  ? "linear-gradient(135deg,#0ea5e9,#38bdf8)"
                  : "linear-gradient(135deg,#7c3aed,#a78bfa)"
              }}
            >
              {PARTNERS[pid].initial}
            </div>
            <div>
              <h3 className="font-extrabold text-[15px] leading-tight" style={{ color: accent }}>
                {PARTNERS[pid].name}&apos;s Checklist{" "}
                {pid === active && <span className="text-[11px] font-medium text-[var(--text-faint)]">(You)</span>}
              </h3>
              <span className="text-[11px] text-[var(--text-faint)]">
                Built {doneCount}/{allPrograms.length} ·{" "}
                <span style={{ color: "var(--green)" }}>✓ {yesCount} understood</span>
                {noCount > 0 && <span style={{ color: "var(--rose)" }}> · ✗ {noCount} not yet</span>}
              </span>
            </div>
          </div>
          <span
            className="text-xs font-bold font-mono px-2.5 py-1 rounded-full shrink-0"
            style={{ background: soft, color: accent, border: `1px solid ${border}` }}
          >
            {pct}%
          </span>
        </div>

        {/* Partner Progress Bar */}
        <div className="h-2 rounded-full bg-[var(--surface-2)] overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-300"
            style={{ width: `${pct}%`, background: accent }}
          />
        </div>

        {/* Partner Reviewer Hint */}
        <div className="text-[11px] px-2.5 py-1.5 rounded-lg bg-[var(--surface-2)] border border-[var(--border)] text-[var(--text-muted)] flex items-center gap-1.5">
          {canVerify ? (
            <span><strong style={{ color: "var(--green)" }}>View-Only Checklist · Your Peer Review:</strong> You can&apos;t edit {PARTNERS[pid].name}&apos;s checks — mark <b>✓ Understood</b> or <b>✗ Not Yet</b> after they explain!</span>
          ) : (
            <span><strong style={{ color: accent }}>Your Editable Workspace:</strong> Check off your completed programs. Only <strong>{PARTNERS[reviewer].name}</strong> can mark them Understood / Not Yet.</span>
          )}
        </div>

        {/* Clean Single-Partner Program List */}
        <div className="space-y-2">
          {list.length === 0 ? (
            <div className="surface-inset p-5 text-center text-xs font-semibold" style={{ color: "var(--green)" }}>
              ✓ {PARTNERS[pid].name} finished every single program for {dayDef.code}!
            </div>
          ) : (
            list.map((st) => {
              const globalNum = allPrograms.findIndex((x) => x.id === st.id) + 1;
              const checked = Boolean(ds.taskChecks[pid][st.id]);
              const v = ds.partnerVerify[pid][st.id]; // "yes" | "no" | undefined
              const fullyVerified = checked && v === "yes";
              return (
                <div
                  key={`${pid}-${st.id}`}
                  className="surface-inset px-3 py-2.5 space-y-2 transition"
                  style={
                    v === "no"
                      ? { background: "var(--rose-soft)", borderColor: "rgba(251,113,133,0.45)" }
                      : fullyVerified
                        ? { background: "var(--green-soft)", borderColor: "rgba(52,211,153,0.45)" }
                        : checked
                          ? { background: soft, borderColor: border }
                          : undefined
                  }
                >
                  <button
                    disabled={!isOwner}
                    title={isOwner ? "Toggle completed" : `Read-only — only ${PARTNERS[pid].name} can check off`}
                    onClick={() => togglePartnerProgram(pid, st.id)}
                    className={`w-full text-left flex items-start gap-2.5 ${isOwner ? "cursor-pointer" : "cursor-default"}`}
                  >
                    <span className="mt-0.5 shrink-0">
                      {checked ? (
                        <CheckCircle2 className="w-4 h-4" style={{ color: fullyVerified ? "var(--green)" : accent }} />
                      ) : (
                        <Circle className="w-4 h-4 text-[var(--text-faint)]" />
                      )}
                    </span>
                    <span className="flex-1 min-w-0">
                      <span className="flex items-center gap-1.5 flex-wrap mb-0.5">
                        <span className="text-[10.5px] font-mono font-bold text-[var(--text-faint)]">#{globalNum}</span>
                        <span className={`text-[13px] font-semibold ${fullyVerified ? "line-through opacity-75" : ""}`}>
                          {st.title}
                        </span>
                        <span
                          className="text-[9px] font-bold px-1.5 py-0.5 rounded-full"
                          style={{
                            background: st.tag === "core" ? "var(--rose-soft)" : "var(--amber-soft)",
                            color: st.tag === "core" ? "var(--rose)" : "var(--amber)"
                          }}
                        >
                          {st.tag === "core" ? "CORE" : "KNOW"}
                        </span>
                        {st.lead === pid && (
                          <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-full" style={{ background: soft, color: accent }}>
                            Leads Demo
                          </span>
                        )}
                        {st.estMin && <span className="text-[10px] font-mono text-[var(--text-faint)]">~{st.estMin}m</span>}
                      </span>
                      <span className={`block text-[12px] leading-relaxed ${fullyVerified ? "text-[var(--text-faint)]" : "text-[var(--text-muted)]"}`}>
                        {st.detail}
                      </span>
                    </span>
                  </button>

                  {/* Partner Understood / Not Yet verification bar */}
                  <div className="flex items-center justify-between gap-2 pl-6 pt-1.5 border-t border-[var(--border)] flex-wrap">
                    <span className="text-[10.5px] font-semibold text-[var(--text-faint)]">
                      {v === "yes" ? (
                        <span style={{ color: "var(--green)" }}>✓ {PARTNERS[reviewer].name} understood!</span>
                      ) : v === "no" ? (
                        <span style={{ color: "var(--rose)" }}>✗ {PARTNERS[reviewer].name}: Not understood — re-explain!</span>
                      ) : (
                        <span>{PARTNERS[reviewer].name}&apos;s check:</span>
                      )}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        disabled={!canVerify}
                        title={canVerify ? `Mark understood as ${PARTNERS[reviewer].name}` : `Switch to ${PARTNERS[reviewer].name} to verify`}
                        onClick={() => togglePartnerVerify(pid, st.id, "yes")}
                        className="px-2 py-1 rounded-md text-[10.5px] font-bold cursor-pointer border transition disabled:opacity-45 disabled:cursor-not-allowed"
                        style={{
                          background: v === "yes" ? "var(--green)" : "var(--bg-elev)",
                          color: v === "yes" ? "#052e16" : "var(--green)",
                          borderColor: "rgba(52,211,153,0.4)"
                        }}
                      >
                        ✓ Understood
                      </button>
                      <button
                        disabled={!canVerify}
                        title={canVerify ? `Flag not understood as ${PARTNERS[reviewer].name}` : `Switch to ${PARTNERS[reviewer].name} to verify`}
                        onClick={() => togglePartnerVerify(pid, st.id, "no")}
                        className="px-2 py-1 rounded-md text-[10.5px] font-bold cursor-pointer border transition disabled:opacity-45 disabled:cursor-not-allowed"
                        style={{
                          background: v === "no" ? "var(--rose)" : "var(--bg-elev)",
                          color: v === "no" ? "#fff" : "var(--rose)",
                          borderColor: "rgba(251,113,133,0.4)"
                        }}
                      >
                        ✗ Not Yet
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Partner 5-Block Rhythm Chips */}
        <div className="pt-3 border-t border-[var(--border)] mt-auto space-y-2.5">
          <div className="flex flex-wrap gap-1.5">
            {DAILY_STEPS.map((st) => {
              const on = ds.checklist[pid][st.id];
              return (
                <button
                  key={st.id}
                  disabled={!isOwner}
                  onClick={() => toggleBlockChip(pid, st.id)}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-medium border disabled:opacity-65 disabled:cursor-not-allowed cursor-pointer"
                  style={{
                    background: on ? "var(--green-soft)" : "var(--bg-elev)",
                    borderColor: on ? "rgba(52,211,153,0.4)" : "var(--border)",
                    color: on ? "var(--green)" : "var(--text-muted)"
                  }}
                >
                  {on ? <CheckCircle2 className="w-3 h-3" /> : <Circle className="w-3 h-3 opacity-60" />}
                  {st.label}
                </button>
              );
            })}
          </div>

          <div className="space-y-1">
            <label className="text-[11px] font-semibold text-[var(--text-muted)]">
              {PARTNERS[pid].name}&apos;s 3 Things I&apos;d Forget
            </label>
            <textarea
              rows={2}
              readOnly={!isOwner}
              placeholder={isOwner ? "Notes before tonight's test..." : `${PARTNERS[pid].name}'s private notes (read-only)`}
              className="input-ui text-[12px] resize-y"
              value={ds.notes[pid]}
              onChange={(e) => onUpdate((s) => { s.days[dayDef.id].notes[pid] = e.target.value; })}
            />
          </div>

          <div className="flex items-center justify-between gap-2 pt-1">
            <span className="text-[11.5px] text-[var(--text-faint)]">
              {proof ? "✓ Proof submitted" : "No proof posted yet"}
            </span>
            {isOwner ? (
              <button
                onClick={() => onOpenProof(dayDef.id, pid)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[var(--surface-2)] hover:bg-[var(--surface-hover)] border border-[var(--border-strong)] cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" /> {proof ? "Edit Proof" : `Post ${PARTNERS[pid].name}'s Proof`}
              </button>
            ) : (
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--text-faint)]">
                <Lock className="w-3 h-3" /> Read-only
              </span>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-4">
      {beforeStart && curIdx === 0 && (
        <div
          className="rounded-xl px-4 py-3 flex items-center justify-between gap-3 flex-wrap text-sm"
          style={{ background: "var(--binit-soft)", border: "1px solid var(--binit-border)" }}
        >
          <div className="flex items-center gap-2.5">
            <Rocket className="w-4 h-4 shrink-0" style={{ color: "var(--binit)" }} />
            <span>
              <strong>Ready to launch!</strong> Starts <b>{formatFullDate(state.settings.sprintStartDate, 0)}</b> → ends <b>{formatFullDate(state.settings.sprintStartDate, DAYS.length - 1)}</b>. <b>Both Binit &amp; Arman complete every program</b> &amp; take the <b>same jumbled daily test</b>!
            </span>
          </div>
        </div>
      )}

      {alerts.length > 0 && (
        <div
          className="rounded-xl px-4 py-3 flex items-center justify-between gap-3 flex-wrap text-sm"
          style={{ background: "var(--rose-soft)", border: "1px solid rgba(251,113,133,0.38)" }}
        >
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="w-4 h-4 shrink-0" style={{ color: "var(--rose)" }} />
            <span>
              <strong style={{ color: "var(--rose)" }}>20-Min Morning Re-Teach:</strong>{" "}
              {alerts.map((a) => `${PARTNERS[a.partner].name} on ${a.day.code} (${a.day.title})`).join(" · ")}
            </span>
          </div>
          <button
            onClick={() => onSelectDay(DAYS.findIndex((d) => d.id === alerts[0].day.id))}
            className="px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer"
            style={{ background: "var(--rose)", color: "#fff" }}
          >
            Review Day
          </button>
        </div>
      )}

      {pinnedSlateMsgs.length > 0 && (
        <div
          className="rounded-xl px-4 py-3 flex items-center justify-between gap-3 flex-wrap text-sm"
          style={{ background: "var(--amber-soft)", border: "1px solid rgba(251,191,36,0.35)" }}
        >
          <div className="min-w-0 flex-1">
            <strong style={{ color: "var(--amber)" }}>Pinned on Shared Slate ({pinnedSlateMsgs.length}):</strong>{" "}
            <span className="text-[13px]">
              <b>{PARTNERS[pinnedSlateMsgs[0].author].name}:</b> {pinnedSlateMsgs[0].text}
            </span>
          </div>
          <button
            onClick={() => onNavigate("slate")}
            className="px-3 py-1 rounded-lg text-xs font-semibold bg-[var(--surface-solid)] border border-[var(--border-strong)] cursor-pointer"
          >
            Open Slate →
          </button>
        </div>
      )}

      {/* Hero Mission Card */}
      <motion.section
        key={dayDef.id}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22 }}
        className="hero-glow rounded-2xl p-6 space-y-4"
      >
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div className="space-y-2.5">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold font-mono px-2.5 py-1 rounded-full bg-[var(--surface-2)] border border-[var(--border-strong)] text-[var(--text)]">
                <Calendar className="w-3 h-3 text-[var(--binit)]" /> {fullDate} · {curIdx + 1}/33
              </span>
              <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-[var(--surface-2)] border border-[var(--border)] text-[var(--text-muted)]">
                {dayDef.phase}
              </span>
              <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full" style={{ background: "var(--green-soft)", color: "var(--green)" }}>
                <Users className="w-3 h-3" /> Both Build Every Program
              </span>
              <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full" style={{ background: "var(--arman-soft)", color: "var(--arman)" }}>
                <Shuffle className="w-3 h-3" /> Same Test · Jumbled ({totalTestQs} Qs)
              </span>
              {dayDef.swapTest && (
                <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full" style={{ background: "var(--amber-soft)", color: "var(--amber)" }}>
                  ⚡ Swap Test (45m)
                </span>
              )}
              {dayDef.milestone && (
                <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full text-white" style={{ background: "linear-gradient(135deg,#0ea5e9,#8b5cf6)" }}>
                  <Rocket className="w-3 h-3" /> {dayDef.milestone}
                </span>
              )}
              {streak > 0 && (
                <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full bg-amber-500/15 text-amber-400">
                  <Flame className="w-3 h-3" /> {streak}d streak
                </span>
              )}
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              {dayDef.code}: {dayDef.title}
            </h1>
            <p className="text-sm text-[var(--text-muted)] max-w-3xl leading-relaxed">
              <span className="text-[var(--text)] font-semibold">Interview angle:</span> {dayDef.interviewAngle}
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              onClick={() => onNavigate("teachback")}
              className="btn-brand inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold cursor-pointer"
            >
              <Shuffle className="w-4 h-4" /> Take Daily Test ({totalTestQs} Qs)
            </button>
            <button
              onClick={() => onOpenProof(dayDef.id, active)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-sm font-semibold bg-[var(--surface-2)] hover:bg-[var(--surface-hover)] border border-[var(--border-strong)] cursor-pointer transition"
            >
              <Upload className="w-4 h-4" /> Submit Work
            </button>
            <button
              onClick={() => onOpenDoubt(dayDef.id)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-sm font-semibold bg-[var(--surface-2)] hover:bg-[var(--surface-hover)] border border-[var(--border-strong)] cursor-pointer transition"
            >
              <HelpCircle className="w-4 h-4" /> Doubt
            </button>
          </div>
        </div>

        {/* Dual Partner Progress Strip */}
        <div className="pt-3 border-t border-[var(--border)] grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
          <div>
            <div className="flex justify-between text-xs font-bold mb-1" style={{ color: "var(--binit)" }}>
              <span>Binit — All Programs</span>
              <span className="font-mono">{bDoneCount}/{allPrograms.length} ({bProgPct}%)</span>
            </div>
            <div className="h-2 rounded-full bg-[var(--surface-2)] overflow-hidden">
              <div className="h-full rounded-full transition-all duration-300" style={{ width: `${bProgPct}%`, background: "var(--binit)" }} />
            </div>
          </div>
          <div>
            <div className="flex justify-between text-xs font-bold mb-1" style={{ color: "var(--arman)" }}>
              <span>Arman — All Programs</span>
              <span className="font-mono">{aDoneCount}/{allPrograms.length} ({aProgPct}%)</span>
            </div>
            <div className="h-2 rounded-full bg-[var(--surface-2)] overflow-hidden">
              <div className="h-full rounded-full transition-all duration-300" style={{ width: `${aProgPct}%`, background: "var(--arman)" }} />
            </div>
          </div>
          <div className="flex items-center justify-between md:justify-end gap-3">
            <span className="text-xs text-[var(--text-muted)] font-semibold">Team Total: <span className="font-mono text-[var(--text)]">{overallDayPct}%</span></span>
            <button
              onClick={() => setHideBothDone((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[var(--surface-2)] hover:bg-[var(--surface-hover)] border border-[var(--border-strong)] cursor-pointer"
            >
              {hideBothDone ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
              {hideBothDone ? "Show All" : "Hide Done"}
            </button>
          </div>
        </div>
      </motion.section>

      {/* Day 0 Setup */}
      {(curIdx === 0 || day0Done < DAY0_CHECKLIST.length) && (
        <section className="glass-card p-5">
          <div className="flex items-center justify-between gap-2 mb-3 flex-wrap">
            <div>
              <h3 className="font-bold text-sm">Day 0 One-Time Setup ({PARTNERS[active].name})</h3>
              <p className="text-[11.5px] text-[var(--text-faint)]">Complete before starting P1 ({formatFullDate(state.settings.sprintStartDate, 0)}).</p>
            </div>
            <span
              className="text-[11px] font-semibold px-2.5 py-1 rounded-full"
              style={{
                background: day0Done === DAY0_CHECKLIST.length ? "var(--green-soft)" : "var(--amber-soft)",
                color: day0Done === DAY0_CHECKLIST.length ? "var(--green)" : "var(--amber)"
              }}
            >
              {day0Done}/{DAY0_CHECKLIST.length} ready
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            {DAY0_CHECKLIST.map((item) => {
              const on = Boolean(state.day0[active]?.[item.id]);
              return (
                <button
                  key={item.id}
                  onClick={() => onUpdate((s) => { s.day0[active][item.id] = !s.day0[active][item.id]; })}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition"
                  style={{
                    background: on ? "var(--green-soft)" : "var(--surface-2)",
                    color: on ? "var(--green)" : "var(--text-muted)",
                    border: `1px solid ${on ? "rgba(52,211,153,0.4)" : "var(--border)"}`
                  }}
                >
                  {on ? <Check className="w-3.5 h-3.5" /> : <Circle className="w-3 h-3 opacity-50" />}
                  {item.label}
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Copyable Commands + Contract */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {playbook && (
          <section className="glass-card p-5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Terminal className="w-4 h-4 text-[var(--binit)]" />
                <h3 className="font-bold text-sm">Exact Commands (<code className="font-mono text-xs">{playbook.folder}</code>)</h3>
              </div>
              <button
                onClick={() => copyText(playbook.commands.join("\n"), "Commands copied!")}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-[var(--surface-2)] border border-[var(--border)] hover:bg-[var(--surface-hover)] cursor-pointer"
              >
                <Copy className="w-3 h-3" /> Copy All
              </button>
            </div>
            <pre className="rounded-xl p-3 text-xs font-mono overflow-x-auto leading-relaxed" style={{ background: "var(--code-bg)", color: "#e2e8f0", border: "1px solid var(--border)" }}>
              {playbook.commands.join("\n")}
            </pre>
          </section>
        )}

        <section className="glass-card p-5 space-y-2.5">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div>
              <h3 className="font-bold text-sm">Pinned Interface Contract</h3>
              <p className="text-[11px] text-[var(--text-faint)]">Lock shared input/output format before coding.</p>
            </div>
            <div className="flex items-center gap-2">
              {ds.contractLocked ? (
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full" style={{ background: "var(--green-soft)", color: "var(--green)" }}>
                  <Lock className="w-3 h-3" /> Locked
                </span>
              ) : (
                <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full" style={{ background: "var(--amber-soft)", color: "var(--amber)" }}>Draft</span>
              )}
              <button
                onClick={() => {
                  onUpdate((s) => {
                    const d = s.days[dayDef.id];
                    d.contractLocked = !d.contractLocked;
                    d.lockedBy = d.contractLocked ? s.settings.activeUser : null;
                    if (d.contractLocked) confetti({ particleCount: 28, spread: 50, origin: { y: 0.65 } });
                  });
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-[var(--surface-2)] hover:bg-[var(--surface-hover)] border border-[var(--border-strong)] cursor-pointer"
              >
                {ds.contractLocked ? <Unlock className="w-3 h-3" /> : <Lock className="w-3 h-3" />}
                {ds.contractLocked ? "Unlock" : "Lock"}
              </button>
            </div>
          </div>
          <textarea
            rows={3}
            readOnly={ds.contractLocked}
            className="input-ui font-mono text-[12px] resize-y"
            value={ds.contract}
            onChange={(e) => onUpdate((s) => { s.days[dayDef.id].contract = e.target.value; })}
          />
        </section>
      </div>

      {/* SEPARATED BINIT & ARMAN WORKSPACES (Both complete ALL programs!) */}
      <div className="flex items-center justify-between gap-3 flex-wrap pt-1">
        <div>
          <h2 className="font-extrabold text-base flex items-center gap-2">
            <Users className="w-4 h-4 text-[var(--green)]" />
            All {allPrograms.length} Daily Programs — Separate Views for Binit &amp; Arman
          </h2>
          <p className="text-xs text-[var(--text-muted)]">
            Both partners complete <b>every single program</b>. Items marked <b>Leads Demo</b> show who explains that piece first tonight.
          </p>
        </div>
        <div className="inline-flex gap-1 p-1 rounded-xl bg-[var(--surface-2)] border border-[var(--border)]">
          {([
            ["both", "Side-by-Side"],
            ["binit", "Binit Only"],
            ["arman", "Arman Only"]
          ] as const).map(([val, lbl]) => (
            <button
              key={val}
              onClick={() => setPartnerView(val)}
              className="px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition"
              style={
                partnerView === val
                  ? {
                      background:
                        val === "binit"
                          ? "var(--binit-soft)"
                          : val === "arman"
                            ? "var(--arman-soft)"
                            : "var(--surface-solid)",
                      color:
                        val === "binit"
                          ? "var(--binit)"
                          : val === "arman"
                            ? "var(--arman)"
                            : "var(--text)"
                    }
                  : { color: "var(--text-muted)" }
              }
            >
              {lbl}
            </button>
          ))}
        </div>
      </div>

      <div className={`grid grid-cols-1 gap-4 ${partnerView === "both" ? "lg:grid-cols-2" : ""}`}>
        {(partnerView === "both" || partnerView === "binit") && renderSeparatedPartnerColumn("binit")}
        {(partnerView === "both" || partnerView === "arman") && renderSeparatedPartnerColumn("arman")}
      </div>

      {/* Merge Checklist + Done Criteria */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <section className="glass-card p-5 lg:col-span-2 space-y-3">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div>
              <h3 className="font-bold text-sm">Merge &amp; PR Checklist (Together)</h3>
              <p className="text-[12px] text-[var(--text-muted)]">{dayDef.merged}</p>
            </div>
            <span className="text-[11px] font-bold font-mono px-2.5 py-1 rounded-full" style={{ background: "var(--green-soft)", color: "var(--green)" }}>
              {mChecked}/{mSteps.length} merged
            </span>
          </div>
          <div className="space-y-2">
            {mSteps.map((st, idx) => {
              const checked = Boolean(ds.taskChecks.merge[st.id]);
              return (
                <button
                  key={st.id}
                  onClick={() => toggleMergeOrDone("merge", st.id, mSteps.map((x) => x.id))}
                  className="w-full text-left surface-inset px-3 py-2.5 flex items-start gap-2.5 cursor-pointer transition"
                  style={checked ? { background: "var(--green-soft)", borderColor: "rgba(52,211,153,0.35)" } : undefined}
                >
                  <span className="mt-0.5 shrink-0">{checked ? <CheckCircle2 className="w-4 h-4" style={{ color: "var(--green)" }} /> : <Circle className="w-4 h-4 text-[var(--text-faint)]" />}</span>
                  <span>
                    <span className={`block text-[13px] font-semibold ${checked ? "line-through opacity-80" : ""}`}>{idx + 1}. {st.title}</span>
                    <span className="block text-[12px] text-[var(--text-muted)]">{st.detail}</span>
                  </span>
                </button>
              );
            })}
          </div>

          <div className="pt-3 border-t border-[var(--border)]">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-faint)]">Final Done Criteria (Check Before Closing Day)</span>
              <span className="text-[11px] font-mono text-[var(--text-faint)]">{dChecked}/{doneCrit.length}</span>
            </div>
            <div className="space-y-1.5">
              {doneCrit.map((c, idx) => {
                const on = Boolean(ds.taskChecks.done[String(idx)]);
                return (
                  <button
                    key={idx}
                    onClick={() => toggleMergeOrDone("done", String(idx))}
                    className="w-full text-left flex items-center gap-2 px-3 py-2 rounded-lg text-[12.5px] cursor-pointer transition border"
                    style={{
                      background: on ? "var(--green-soft)" : "var(--bg-elev)",
                      borderColor: on ? "rgba(52,211,153,0.4)" : "var(--border)",
                      color: on ? "var(--green)" : "var(--text)"
                    }}
                  >
                    {on ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <Circle className="w-4 h-4 shrink-0 opacity-50" />}
                    <span className={on ? "line-through" : ""}>{c}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        <section className="glass-card p-5 space-y-4">
          <div>
            <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--text-faint)] mb-1.5">
              <BookOpen className="w-3.5 h-3.5 text-[var(--binit)]" /> Official Docs to Verify
            </div>
            <p className="text-[13px] text-[var(--text-muted)] leading-snug">{dayDef.docsRef}</p>
          </div>
          <div className="pt-3 border-t border-[var(--border)]">
            <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--text-faint)] mb-1.5">
              <Briefcase className="w-3.5 h-3.5 text-[var(--arman)]" /> Today&apos;s Job Action
            </div>
            <p className="text-[13px] leading-snug">{dayDef.jobAction}</p>
          </div>
          <div className="pt-3 border-t border-[var(--border)] space-y-2">
            <button onClick={() => onNavigate("teachback")} className="w-full py-2.5 rounded-xl text-xs font-semibold btn-brand cursor-pointer">
              Take Jumbled Daily Test ({totalTestQs} Qs) →
            </button>
            <button onClick={() => onOpenDoubt(dayDef.id)} className="w-full py-2 rounded-xl text-xs font-semibold bg-[var(--surface-2)] hover:bg-[var(--surface-hover)] border border-[var(--border-strong)] cursor-pointer">
              Stuck 15m? Raise a Doubt
            </button>
          </div>
        </section>
      </div>

      {/* Built-In Practice Drills */}
      {playbook && playbook.drills.length > 0 && (
        <section className="glass-card p-5 space-y-3">
          <div className="flex items-center gap-2">
            <Code2 className="w-4 h-4 text-[var(--binit)]" />
            <h3 className="font-bold text-sm">Built-In Practice Drills (Both Solve All 3 — Reveal Hint/Solution Only When Stuck)</h3>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
            {playbook.drills.map((dr, idx) => {
              const hk = `${dayDef.id}-h-${idx}`;
              const ak = `${dayDef.id}-a-${idx}`;
              return (
                <div key={idx} className="surface-inset p-3.5 flex flex-col gap-2.5">
                  <div className="text-[10.5px] font-bold font-mono text-[var(--binit)]">DRILL {idx + 1}</div>
                  <p className="text-[13px] font-medium leading-snug flex-1">{dr.prompt}</p>
                  <div className="flex gap-1.5 flex-wrap">
                    <button onClick={() => setOpenHints((p) => ({ ...p, [hk]: !p[hk] }))} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-[var(--bg-elev)] border border-[var(--border)] cursor-pointer">
                      <Lightbulb className="w-3 h-3 text-amber-400" /> {openHints[hk] ? "Hide Hint" : "Hint"}
                    </button>
                    <button onClick={() => setOpenAnswers((p) => ({ ...p, [ak]: !p[ak] }))} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-[var(--bg-elev)] border border-[var(--border)] cursor-pointer">
                      <Check className="w-3 h-3 text-emerald-400" /> {openAnswers[ak] ? "Hide Solution" : "Solution"}
                    </button>
                  </div>
                  {openHints[hk] && (
                    <div className="text-[12px] p-2.5 rounded-lg" style={{ background: "var(--amber-soft)", color: "var(--text)" }}>
                      <b>Hint:</b> {dr.hint}
                    </div>
                  )}
                  {openAnswers[ak] && (
                    <div className="relative">
                      <pre className="rounded-lg p-2.5 text-[11.5px] font-mono overflow-x-auto whitespace-pre-wrap" style={{ background: "var(--code-bg)", color: "#e2e8f0" }}>
                        {dr.answer}
                      </pre>
                      <button onClick={() => copyText(dr.answer, "Solution copied!")} className="absolute top-1.5 right-1.5 p-1 rounded bg-white/10 hover:bg-white/20 text-white cursor-pointer" title="Copy solution">
                        <Copy className="w-3 h-3" />
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Study Reference: Interview Q&A */}
      {playbook && playbook.interviewQA.length > 0 && (
        <section className="glass-card p-5 space-y-2.5">
          <div className="flex items-center justify-between gap-2 flex-wrap mb-1">
            <div className="flex items-center gap-2">
              <MessageSquareText className="w-4 h-4 text-[var(--arman)]" />
              <h3 className="font-bold text-sm">Study Reference — Interview Q&amp;A (Included in Tonight&apos;s Jumbled Test!)</h3>
            </div>
            <button onClick={() => onNavigate("teachback")} className="text-xs font-semibold text-[var(--binit)] hover:underline cursor-pointer">
              Take Blind Test →
            </button>
          </div>
          {playbook.interviewQA.map((item, idx) => {
            const qk = `${dayDef.id}-qa-${idx}`;
            const isOpen = Boolean(openQA[qk]);
            return (
              <div key={idx} className="surface-inset overflow-hidden">
                <button
                  onClick={() => setOpenQA((p) => ({ ...p, [qk]: !p[qk] }))}
                  className="w-full px-3.5 py-2.5 flex items-center justify-between gap-2 text-left text-[13px] font-semibold cursor-pointer hover:bg-[var(--surface-hover)] transition"
                >
                  <span>Q{idx + 1}. {item.q}</span>
                  <ChevronDown className={`w-4 h-4 shrink-0 text-[var(--text-faint)] transition-transform ${isOpen ? "rotate-180" : ""}`} />
                </button>
                {isOpen && (
                  <div className="px-3.5 pb-3 pt-1 text-[13px] text-[var(--text-muted)] border-t border-[var(--border)] leading-relaxed">
                    <strong style={{ color: "var(--green)" }}>Model answer:</strong> {item.a}
                  </div>
                )}
              </div>
            );
          })}
        </section>
      )}
    </div>
  );
}
