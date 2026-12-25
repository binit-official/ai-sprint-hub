import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertCircle,
  Archive,
  ArrowLeftRight,
  ArrowRight,
  BookmarkCheck,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Circle,
  Coffee,
  FastForward,
  HandHeart,
  MessageSquarePlus,
  RotateCcw,
  Sparkles,
  Undo2,
  X
} from "lucide-react";
import { DAYS, PARTNERS } from "../data/curriculum";
import { formatShortDate } from "../lib/dates";
import {
  buildSequentialSplitPlan,
  collectOrderedLeftovers,
  findEarlierPendingPrereq,
  getEffectiveDayTopics,
  isCatchUpDone,
  otherPartner,
  swapSlotKeyOf
} from "../lib/sprintFlow";
import { uid } from "../lib/store";
import type { LiveEvent } from "../lib/presence";
import type {
  CatchUpItem,
  DayBreakMode,
  DayBreakRecord,
  DayDefinition,
  PartnerId,
  SprintState,
  SwapRequest,
  ViewId
} from "../types";

type EmitFn = (kind: LiveEvent["kind"], title: string, detail: string, targetView?: ViewId, sourceId?: string) => void;

/* ==================== ACTIVE BREAK / LITE BANNER ==================== */
export function ActiveBreakBanner({
  records,
  sprintStartDate,
  activeUser,
  onRemove,
  onLeaveSummary
}: {
  records: DayBreakRecord[];
  sprintStartDate: string;
  activeUser: PartnerId;
  onRemove: (id: string) => void;
  onLeaveSummary: () => void;
}) {
  if (records.length === 0) return null;
  const partner = otherPartner(activeUser);
  const endDateLabel = formatShortDate(sprintStartDate, DAYS.length - 1);

  return (
    <div className="space-y-2">
      {records.map((rec) => {
        const isJoint = rec.mode === "joint";
        const isLite = rec.mode === "lite";
        const accent = isJoint ? "var(--amber)" : isLite ? "var(--binit)" : "var(--arman)";
        const bg = isJoint ? "var(--amber-soft)" : isLite ? "var(--binit-soft)" : "var(--arman-soft)";
        const partnerIsOff = rec.mode === "solo" && rec.by === partner;

        return (
          <div
            key={rec.id}
            className="rounded-xl px-4 py-3 flex items-center justify-between gap-3 flex-wrap text-sm border"
            style={{ background: bg, borderColor: accent }}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <Coffee className="w-4 h-4 shrink-0" style={{ color: accent }} />
              <div className="min-w-0">
                <strong style={{ color: accent }}>
                  {isJoint
                    ? `Joint Break Day`
                    : isLite
                      ? `${PARTNERS[rec.by].name}: Lite Mode (30m)`
                      : `${PARTNERS[rec.by].name}: Solo Break`}
                </strong>
                {rec.reason && <span className="text-[13px] opacity-90"> · {rec.reason}</span>}
                <div className="text-[11px] text-[var(--text-muted)]">
                  Fixed deadline locked ({endDateLabel})
                  {rec.splitDays ? ` · Leftovers split in sequence across next ${rec.splitDays} day${rec.splitDays > 1 ? "s" : ""}.` : "."}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {partnerIsOff && (
                <button
                  onClick={onLeaveSummary}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-[var(--surface-solid)] border border-[var(--border-strong)] cursor-pointer hover:brightness-110"
                >
                  <MessageSquarePlus className="w-3.5 h-3.5" /> Leave 5-Line Summary
                </button>
              )}
              {(rec.by === activeUser || isJoint) && (
                <button
                  onClick={() => onRemove(rec.id)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-[var(--surface-2)] hover:bg-[var(--surface-hover)] border border-[var(--border)] cursor-pointer"
                  title="Remove break marker (queued items remain safe)"
                >
                  <Undo2 className="w-3 h-3" /> Undo
                </button>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

/* ==================== PENDING MUTUAL SWAP BANNER ==================== */
export function PendingSwapsBanner({
  state,
  onUpdate,
  onToast,
  onEmitLive
}: {
  state: SprintState;
  onUpdate: (fn: (s: SprintState) => void) => void;
  onToast: (msg: string) => void;
  onEmitLive?: EmitFn;
}) {
  const active = state.settings.activeUser;
  const pending = (state.swapRequests || []).filter((r) => r.status === "pending");
  if (pending.length === 0) return null;

  const dayCode = (id: string) => DAYS.find((d) => d.id === id)?.code || id;

  const respond = (req: SwapRequest, decision: "accepted" | "declined" | "cancelled") => {
    if (decision === "accepted" && req.to !== active) {
      onToast(`Only ${PARTNERS[req.to].name} can approve this swap!`);
      return;
    }
    onUpdate((s) => {
      const target = (s.swapRequests || []).find((x) => x.id === req.id);
      if (!target) return;
      target.status = decision;
      target.resolvedAt = new Date().toISOString();

      if (decision === "accepted") {
        if (req.mode === "revert" && req.revertSwapId) {
          const origSwap = (s.swapRequests || []).find((x) => x.id === req.revertSwapId);
          if (origSwap) {
            origSwap.status = "reverted";
            origSwap.resolvedAt = new Date().toISOString();
          }
          if (s.swappedTopics) {
            for (const k of Object.keys(s.swappedTopics)) {
              if (s.swappedTopics[k].swapId === req.revertSwapId) {
                const orig = s.swappedTopics[k];
                for (const q of s.catchUpQueue || []) {
                  if (q.sourceDayId === orig.dayId && q.itemKey === orig.topicKey && q.checkOwner === orig.originalOwner) {
                    q.owner = orig.originalOwner;
                  }
                }
                delete s.swappedTopics[k];
              }
            }
          }
        } else {
          if (!s.swappedTopics) s.swappedTopics = {};
          const takeList = req.takeItems && req.takeItems.length > 0 ? req.takeItems : [req.takeItem];
          const giveList = req.giveItems && req.giveItems.length > 0 ? req.giveItems : (req.giveItem ? [req.giveItem] : []);

          // Move every takeItem from `req.to` -> `req.from` (for swap or takeover)
          if (req.mode === "swap" || req.mode === "takeover") {
            for (const it of takeList) {
              const takeKey = swapSlotKeyOf(it.sourceDayId, it.originalOwner, it.topicKey);
              s.swappedTopics[takeKey] = {
                owner: req.from,
                originalOwner: it.originalOwner,
                swapId: req.id,
                title: it.title,
                tag: it.tag,
                dayId: it.sourceDayId,
                topicKey: it.topicKey
              };
              for (const q of s.catchUpQueue || []) {
                if (q.sourceDayId === it.sourceDayId && q.itemKey === it.topicKey && q.checkOwner === it.originalOwner) {
                  q.owner = req.from;
                }
              }
            }
          }

          // Move every giveItem from `req.from` -> `req.to` (for swap or one-way give!)
          if (req.mode === "swap" || req.mode === "give") {
            for (const it of giveList) {
              const giveKey = swapSlotKeyOf(it.sourceDayId, it.originalOwner, it.topicKey);
              s.swappedTopics[giveKey] = {
                owner: req.to,
                originalOwner: it.originalOwner,
                swapId: req.id,
                title: it.title,
                tag: it.tag,
                dayId: it.sourceDayId,
                topicKey: it.topicKey
              };
              for (const q of s.catchUpQueue || []) {
                if (q.sourceDayId === it.sourceDayId && q.itemKey === it.topicKey && q.checkOwner === it.originalOwner) {
                  q.owner = req.to;
                }
              }
            }
          }
        }
      }
    });

    const kindWord =
      req.mode === "revert"
        ? "revert request"
        : req.mode === "give"
          ? "task handoff"
          : req.mode === "takeover"
            ? "take-over"
            : "swap";

    if (decision === "accepted") {
      onEmitLive?.(
        "swap",
        req.mode === "revert"
          ? `↩ ${PARTNERS[active].name} approved reverting the swap!`
          : `⇄ ${PARTNERS[active].name} accepted your ${kindWord}!`,
        req.mode === "revert"
          ? `Topics restored to original owners on ${dayCode(req.takeItem.sourceDayId)}.`
          : `Tasks flipped on ${dayCode(req.takeItem.sourceDayId)}. Original owners verify at Teach-Back!`,
        "today",
        req.id
      );
      onToast(req.mode === "revert" ? "Revert approved — original owners restored!" : `Mutual ${kindWord} approved!`);
    } else if (decision === "declined") {
      onEmitLive?.(
        "swap",
        `✗ ${PARTNERS[active].name} declined the ${kindWord}`,
        `Tasks remain unchanged on ${dayCode(req.takeItem.sourceDayId)}.`,
        "today",
        req.id
      );
      onToast(`Declined ${kindWord}.`);
    } else {
      onToast("Request cancelled.");
    }
  };

  return (
    <div className="space-y-2.5">
      {pending.map((req) => {
        const isRecipient = req.to === active;
        const isProposer = req.from === active;
        return (
          <motion.div
            key={req.id}
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            className="glass-card p-4 space-y-2.5"
            style={{ borderColor: "var(--arman)", background: "var(--arman-soft)" }}
          >
            <div className="flex items-start justify-between gap-3 flex-wrap">
              <div className="space-y-1 min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full bg-[var(--surface-solid)] text-[var(--arman)] border border-[var(--arman-border)]">
                    {req.mode === "revert" ? (
                      <RotateCcw className="w-3 h-3" />
                    ) : req.mode === "takeover" ? (
                      <HandHeart className="w-3 h-3" />
                    ) : (
                      <ArrowLeftRight className="w-3 h-3" />
                    )}
                    {req.mode === "revert"
                      ? "Revert Request"
                      : req.mode === "give"
                        ? "Give Task(s) Proposal"
                        : req.mode === "takeover"
                          ? "Take-Over Proposal"
                          : "Mutual Swap Request"}
                  </span>
                  <span className="text-[11px] font-mono text-[var(--text-faint)]">
                    {dayCode(req.takeItem.sourceDayId)}
                  </span>
                  <span className="text-xs font-bold">
                    {PARTNERS[req.from].name} → {PARTNERS[req.to].name}
                  </span>
                </div>

                <div className="text-[12.5px] leading-snug space-y-1 pt-0.5">
                  {(() => {
                    const takeList = req.takeItems && req.takeItems.length > 0 ? req.takeItems : [req.takeItem];
                    const giveList = req.giveItems && req.giveItems.length > 0 ? req.giveItems : (req.giveItem ? [req.giveItem] : []);
                    if (req.mode === "revert") {
                      return (
                        <div>
                          <strong className="text-amber-300">Revert back to original owners:</strong>{" "}
                          <span>{takeList.map((i) => i.title).join(" · ")}</span>
                        </div>
                      );
                    }
                    if (req.mode === "give") {
                      return (
                        <div>
                          <strong style={{ color: "var(--binit)" }}>
                            {PARTNERS[req.from].name} gives{req.scope === "entire" ? ` ALL (${giveList.length})` : giveList.length > 1 ? ` (${giveList.length})` : ""} to {PARTNERS[req.to].name}:
                          </strong>{" "}
                          <span>{giveList.map((i) => i.title).join(" · ")}</span>
                        </div>
                      );
                    }
                    return (
                      <>
                        <div>
                          <strong style={{ color: "var(--binit)" }}>
                            {PARTNERS[req.from].name} takes{req.scope === "entire" ? ` ALL (${takeList.length})` : takeList.length > 1 ? ` (${takeList.length})` : ""}:
                          </strong>{" "}
                          <span>{takeList.map((i) => i.title).join(" · ")}</span>
                        </div>
                        {req.mode === "swap" && giveList.length > 0 && (
                          <div>
                            <strong style={{ color: "var(--arman)" }}>
                              {PARTNERS[req.to].name} takes{req.scope === "entire" ? ` ALL (${giveList.length})` : giveList.length > 1 ? ` (${giveList.length})` : ""}:
                            </strong>{" "}
                            <span>{giveList.map((i) => i.title).join(" · ")}</span>
                          </div>
                        )}
                      </>
                    );
                  })()}
                  {req.note && (
                    <div className="text-[11.5px] italic text-[var(--text-muted)]">“{req.note}”</div>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {isRecipient && (
                  <>
                    <button
                      onClick={() => respond(req, "accepted")}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer bg-emerald-500 hover:bg-emerald-400 text-slate-950 transition"
                    >
                      <Check className="w-3.5 h-3.5" />{" "}
                      {req.mode === "revert" ? "Approve Revert" : req.mode === "give" ? "Accept Task(s)" : "Accept"}
                    </button>
                    <button
                      onClick={() => respond(req, "declined")}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer bg-[var(--surface-solid)] border border-[var(--border-strong)] hover:text-rose-400 transition"
                    >
                      <X className="w-3.5 h-3.5" /> Decline
                    </button>
                  </>
                )}
                {isProposer && (
                  <button
                    onClick={() => respond(req, "cancelled")}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer bg-[var(--surface-solid)] border border-[var(--border)] hover:text-rose-400"
                  >
                    <X className="w-3 h-3" /> Cancel Request
                  </button>
                )}
              </div>
            </div>
          </motion.div>
        );
      })}
    </div>
  );
}

/* ==================== SEQUENTIAL CATCH-UP STRIP + BONUS SHELF ==================== */
export function CatchUpStrip({
  state,
  curDayDef,
  curDayIdx,
  onUpdate,
  onToast,
  onEmitLive
}: {
  state: SprintState;
  curDayDef: DayDefinition;
  curDayIdx: number;
  onUpdate: (fn: (s: SprintState) => void) => void;
  onToast: (msg: string) => void;
  onEmitLive?: EmitFn;
}) {
  const active = state.settings.activeUser;
  const [ownerFilter, setOwnerFilter] = useState<"all" | PartnerId>("all");
  const [showBonus, setShowBonus] = useState(false);

  const allQueue = state.catchUpQueue || [];
  const activeUnparked = allQueue.filter((q) => !q.parkedBonus);
  const bonusItems = allQueue.filter((q) => q.parkedBonus).sort((a, b) => a.seqOrder - b.seqOrder);

  // Items assigned to today OR earlier still incomplete (never buried!)
  const dueNow = useMemo(() => {
    return activeUnparked
      .filter((q) => {
        const targetIdx = DAYS.findIndex((d) => d.id === q.targetDayId);
        const isDone = isCatchUpDone(state, q);
        if (ownerFilter !== "all" && q.owner !== ownerFilter) return false;
        return targetIdx <= curDayIdx && (!isDone || targetIdx === curDayIdx);
      })
      .sort((a, b) => a.seqOrder - b.seqOrder);
  }, [activeUnparked, state, curDayIdx, ownerFilter]);

  const futureUnparked = useMemo(() => {
    return activeUnparked
      .filter((q) => {
        const targetIdx = DAYS.findIndex((d) => d.id === q.targetDayId);
        return targetIdx > curDayIdx && q.owner === active && !isCatchUpDone(state, q);
      })
      .sort((a, b) => a.seqOrder - b.seqOrder);
  }, [activeUnparked, state, curDayIdx, active]);

  if (activeUnparked.length === 0 && bonusItems.length === 0) return null;

  const toggleItem = (item: CatchUpItem) => {
    if (item.owner !== active) {
      onToast(`Only ${PARTNERS[item.owner].name} can check off their catch-up item.`);
      return;
    }
    const wasDone = isCatchUpDone(state, item);
    onUpdate((s) => {
      const ds = s.days[item.sourceDayId];
      if (!ds) return;
      ds.taskChecks[item.checkOwner][item.itemKey] = !wasDone;
    });
    if (!wasDone) {
      const srcCode = DAYS.find((d) => d.id === item.sourceDayId)?.code || item.sourceDayId;
      onEmitLive?.(
        item.kind === "program" ? "program" : "topic",
        `✅ ${PARTNERS[active].name} cleared a Catch-Up item`,
        `${item.title} (from ${srcCode})`,
        "today"
      );
    }
  };

  const togglePark = (item: CatchUpItem, parked: boolean) => {
    onUpdate((s) => {
      const target = (s.catchUpQueue || []).find((x) => x.id === item.id);
      if (target) {
        target.parkedBonus = parked;
        if (!parked) target.targetDayId = curDayDef.id;
      }
    });
    onToast(parked ? "Parked to Bonus Shelf (never lost!)." : `Pulled back into ${curDayDef.code} sequence!`);
  };

  const pullNextInSequence = () => {
    const next = futureUnparked[0];
    if (!next) return;
    onUpdate((s) => {
      const target = (s.catchUpQueue || []).find((x) => x.id === next.id);
      if (target) target.targetDayId = curDayDef.id;
    });
    onToast(`Pulled next in sequence: ${next.title}`);
  };

  const pullAllInSequence = () => {
    if (futureUnparked.length === 0) return;
    const ids = new Set(futureUnparked.map((x) => x.id));
    onUpdate((s) => {
      for (const q of s.catchUpQueue || []) {
        if (ids.has(q.id)) q.targetDayId = curDayDef.id;
      }
    });
    onToast(`Pulled all ${futureUnparked.length} upcoming item(s) into ${curDayDef.code}!`);
  };

  const clearCompleted = () => {
    onUpdate((s) => {
      s.catchUpQueue = (s.catchUpQueue || []).filter((q) => q.parkedBonus || !isCatchUpDone(s, q));
    });
    onToast("Cleared completed catch-up cards!");
  };

  const pendingDueCount = dueNow.filter((q) => !isCatchUpDone(state, q)).length;
  const doneDueCount = dueNow.length - pendingDueCount;

  return (
    <section
      className="glass-card p-5 space-y-3"
      style={{ borderTop: "3px solid var(--amber)" }}
    >
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2 flex-wrap">
            <h2 className="font-extrabold text-[15px] flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-amber-400" /> Sequential Catch-Up Queue
            </h2>
            <span
              className="text-[11px] font-bold px-2 py-0.5 rounded-full"
              style={{
                background: pendingDueCount === 0 ? "var(--green-soft)" : pendingDueCount >= 6 ? "var(--rose-soft)" : "var(--amber-soft)",
                color: pendingDueCount === 0 ? "var(--green)" : pendingDueCount >= 6 ? "var(--rose)" : "var(--amber)"
              }}
            >
              {pendingDueCount === 0 ? "All caught up!" : `${pendingDueCount} due in order`}
            </span>
          </div>
          <p className="text-[11.5px] text-[var(--text-faint)]">
            Strictly ordered: <b>older day → newer day</b>, and <b>Topics → Programs</b>. Fixed deadline stays <b>Jan 26</b>.
          </p>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          <div className="inline-flex gap-0.5 p-0.5 rounded-lg bg-[var(--surface-2)] border border-[var(--border)]">
            {(["all", "binit", "arman"] as const).map((k) => (
              <button
                key={k}
                onClick={() => setOwnerFilter(k)}
                className={`px-2 py-1 rounded-md text-[10.5px] font-bold cursor-pointer ${
                  ownerFilter === k ? "bg-[var(--surface-solid)] text-[var(--text)]" : "text-[var(--text-faint)]"
                }`}
              >
                {k === "all" ? "All" : PARTNERS[k].name}
              </button>
            ))}
          </div>
          {futureUnparked.length > 0 && (
            <>
              <button
                onClick={pullNextInSequence}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-[var(--surface-2)] hover:bg-[var(--surface-hover)] border border-[var(--border)] cursor-pointer"
                title="Pull the next chronological item from an upcoming split day"
              >
                <FastForward className="w-3 h-3" /> Pull Next
              </button>
              {futureUnparked.length > 1 && (
                <button
                  onClick={pullAllInSequence}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-[var(--surface-2)] hover:bg-[var(--surface-hover)] border border-[var(--border)] cursor-pointer"
                  title="Pull ALL remaining upcoming sequential items into today"
                >
                  Pull All ({futureUnparked.length})
                </button>
              )}
            </>
          )}
          {doneDueCount > 0 && (
            <button
              onClick={clearCompleted}
              className="px-2.5 py-1 rounded-lg text-[11px] font-semibold text-[var(--text-faint)] hover:text-[var(--text)] bg-[var(--surface-2)] border border-[var(--border)] cursor-pointer"
            >
              Clear Done ({doneDueCount})
            </button>
          )}
          {bonusItems.length > 0 && (
            <button
              onClick={() => setShowBonus((v) => !v)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-[var(--surface-2)] border border-[var(--border)] cursor-pointer"
            >
              <Archive className="w-3 h-3" /> Bonus Shelf ({bonusItems.length})
              {showBonus ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
            </button>
          )}
        </div>
      </div>

      {dueNow.length === 0 ? (
        <div className="text-xs text-[var(--text-faint)] py-2">
          {futureUnparked.length > 0
            ? `Nothing due on ${curDayDef.code}! ${futureUnparked.length} sequential item(s) scheduled on upcoming days.`
            : "No catch-up items due today."}
        </div>
      ) : (
        <div className="space-y-1.5">
          {dueNow.map((item, idx) => {
            const done = isCatchUpDone(state, item);
            const srcCode = DAYS.find((d) => d.id === item.sourceDayId)?.code || item.sourceDayId;
            const prereq = !done ? findEarlierPendingPrereq(state, activeUnparked, item) : null;
            const isOwner = item.owner === active;
            const accent = item.owner === "binit" ? "var(--binit)" : "var(--arman)";
            return (
              <div
                key={item.id}
                className="surface-inset px-3 py-2 flex items-start justify-between gap-2 flex-wrap"
                style={done ? { opacity: 0.65, background: "var(--green-soft)", borderColor: "rgba(52,211,153,0.35)" } : undefined}
              >
                <button
                  disabled={!isOwner}
                  onClick={() => toggleItem(item)}
                  className={`flex items-start gap-2.5 text-left flex-1 min-w-0 ${isOwner ? "cursor-pointer" : "cursor-default"}`}
                >
                  <span className="mt-0.5 shrink-0">
                    {done ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    ) : (
                      <Circle className="w-4 h-4 text-[var(--text-faint)]" />
                    )}
                  </span>
                  <span className="flex-1 min-w-0">
                    <span className="inline-flex items-center gap-1.5 flex-wrap mr-1.5">
                      <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-[var(--surface-solid)] border border-[var(--border)]">
                        #{idx + 1}
                      </span>
                      <span className="text-[10px] font-bold" style={{ color: accent }}>
                        {PARTNERS[item.owner].name}
                      </span>
                      <span className="text-[10px] font-mono text-[var(--text-faint)]">
                        from {srcCode} · {item.kind === "program" ? "Program" : "Topic"}
                      </span>
                      <span
                        className="text-[9px] font-bold px-1.5 py-0.5 rounded-full"
                        style={{
                          background: item.tag === "core" ? "var(--rose-soft)" : "var(--amber-soft)",
                          color: item.tag === "core" ? "var(--rose)" : "var(--amber)"
                        }}
                      >
                        {item.tag.toUpperCase()}
                      </span>
                    </span>
                    <div className={`text-[12.5px] font-medium mt-0.5 ${done ? "line-through" : ""}`}>{item.title}</div>
                    {prereq && (
                      <div className="inline-flex items-center gap-1 text-[10.5px] text-amber-400 mt-0.5">
                        <AlertCircle className="w-3 h-3" /> Earlier in sequence still pending: “{prereq.title.slice(0, 46)}{prereq.title.length > 46 ? "…" : ""}”
                      </div>
                    )}
                  </span>
                </button>
                {isOwner && !done && (
                  <button
                    onClick={() => togglePark(item, true)}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[10.5px] font-semibold text-[var(--text-faint)] hover:text-[var(--text)] bg-[var(--bg-elev)] border border-[var(--border)] cursor-pointer shrink-0"
                    title="Park to Bonus Shelf (protects Core deadline without losing it)"
                  >
                    <Archive className="w-3 h-3" /> Park
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Expandable Bonus Shelf */}
      <AnimatePresence>
        {showBonus && bonusItems.length > 0 && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="pt-3 border-t border-[var(--border)] space-y-1.5 overflow-hidden"
          >
            <div className="flex items-center gap-1.5 text-xs font-bold text-[var(--text-muted)]">
              <BookmarkCheck className="w-3.5 h-3.5 text-sky-400" /> Bonus Shelf (Parked — pull back anytime!)
            </div>
            {bonusItems.map((b) => {
              const srcCode = DAYS.find((d) => d.id === b.sourceDayId)?.code || b.sourceDayId;
              return (
                <div key={b.id} className="surface-inset px-3 py-2 flex items-center justify-between gap-2 text-xs">
                  <div className="min-w-0">
                    <span className="font-mono text-[10px] text-[var(--text-faint)] mr-1.5">{srcCode}</span>
                    <span className="font-semibold mr-1.5" style={{ color: b.owner === "binit" ? "var(--binit)" : "var(--arman)" }}>
                      {PARTNERS[b.owner].name}:
                    </span>
                    <span>{b.title}</span>
                  </div>
                  <button
                    onClick={() => togglePark(b, false)}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[10.5px] font-bold bg-[var(--surface-solid)] border border-[var(--border)] cursor-pointer shrink-0"
                  >
                    <RotateCcw className="w-3 h-3" /> Pull Back
                  </button>
                </div>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}

/* ==================== BREAK / LITE DAY CONTROL MODAL ==================== */
export function BreakControlModal({
  state,
  dayDef,
  dayIdx,
  onClose,
  onUpdate,
  onToast,
  onEmitLive
}: {
  state: SprintState;
  dayDef: DayDefinition;
  dayIdx: number;
  onClose: () => void;
  onUpdate: (fn: (s: SprintState) => void) => void;
  onToast: (msg: string) => void;
  onEmitLive?: EmitFn;
}) {
  const active = state.settings.activeUser;
  const [mode, setMode] = useState<DayBreakMode>("solo");
  const [scope, setScope] = useState<"entire" | "selective">("entire");
  const [selectedKeys, setSelectedKeys] = useState<Record<string, boolean>>({});
  const [reason, setReason] = useState("");
  const [spanDays, setSpanDays] = useState(2);
  const [parkKnow, setParkKnow] = useState(false);

  const affectedOwners: PartnerId[] = mode === "joint" ? ["binit", "arman"] : [active];

  const candidates = useMemo(() => {
    const out: ReturnType<typeof collectOrderedLeftovers> = [];
    for (const ow of affectedOwners) {
      let items = collectOrderedLeftovers(state, dayDef, dayIdx, ow, true, true);
      // In Lite Mode, keep the first 2 sequential CORE topics on today, split the rest!
      if (mode === "lite") {
        const keepIds = new Set(items.filter((i) => i.tag === "core").slice(0, 2).map((i) => `${i.sourceDayId}:${i.itemKey}`));
        items = items.filter((i) => !keepIds.has(`${i.sourceDayId}:${i.itemKey}`));
      }
      out.push(...items);
    }
    return out;
  }, [state, dayDef, dayIdx, mode, active]);

  const candKey = (c: (typeof candidates)[number]) => `${c.owner}:${c.sourceDayId}:${c.itemKey}`;

  const chosenCandidates = useMemo(() => {
    if (scope === "entire") return candidates;
    return candidates.filter((c) => Boolean(selectedKeys[candKey(c)]));
  }, [scope, candidates, selectedKeys]);

  const toQueue = parkKnow ? chosenCandidates.filter((c) => c.tag === "core") : chosenCandidates;
  const toBonus = parkKnow ? chosenCandidates.filter((c) => c.tag === "know") : [];

  const previewPlan = useMemo(() => {
    const byOwner = new Map<PartnerId, ReturnType<typeof collectOrderedLeftovers>>();
    for (const ow of affectedOwners) {
      byOwner.set(ow, toQueue.filter((x) => x.owner === ow));
    }
    return affectedOwners.map((ow) => ({
      owner: ow,
      chunks: buildSequentialSplitPlan(byOwner.get(ow) || [], dayIdx, spanDays)
    }));
  }, [affectedOwners, toQueue, dayIdx, spanDays]);

  const applyBreak = () => {
    const recId = uid("brk");
    const cleanedReason = reason.trim();

    onUpdate((s) => {
      if (!Array.isArray(s.breaks)) s.breaks = [];
      if (!Array.isArray(s.catchUpQueue)) s.catchUpQueue = [];

      s.breaks.push({
        id: recId,
        dayId: dayDef.id,
        mode,
        by: active,
        reason: cleanedReason,
        splitDays: toQueue.length > 0 ? spanDays : undefined,
        createdAt: new Date().toISOString()
      });

      const nowIso = new Date().toISOString();
      const existing = new Set(s.catchUpQueue.map((q) => `${q.owner}:${q.sourceDayId}:${q.itemKey}`));

      for (const group of previewPlan) {
        for (const chunk of group.chunks) {
          for (const item of chunk.items) {
            const k = `${item.owner}:${item.sourceDayId}:${item.itemKey}`;
            if (existing.has(k)) continue;
            existing.add(k);
            s.catchUpQueue.push({
              id: uid("cu"),
              sourceDayId: item.sourceDayId,
              sourceDayIdx: item.sourceDayIdx,
              itemKey: item.itemKey,
              kind: item.kind,
              title: item.title,
              tag: item.tag,
              owner: item.owner,
              checkOwner: item.checkOwner,
              targetDayId: chunk.targetDayId,
              seqOrder: item.seqOrder,
              parkedBonus: false,
              createdAt: nowIso
            });
          }
        }
      }

      for (const item of toBonus) {
        const k = `${item.owner}:${item.sourceDayId}:${item.itemKey}`;
        if (existing.has(k)) continue;
        existing.add(k);
        s.catchUpQueue.push({
          id: uid("cu"),
          sourceDayId: item.sourceDayId,
          sourceDayIdx: item.sourceDayIdx,
          itemKey: item.itemKey,
          kind: item.kind,
          title: item.title,
          tag: item.tag,
          owner: item.owner,
          checkOwner: item.checkOwner,
          targetDayId: dayDef.id,
          seqOrder: item.seqOrder,
          parkedBonus: true,
          createdAt: nowIso
        });
      }
    });

    const modeLabel = mode === "joint" ? "Joint Break" : mode === "lite" ? "Lite Mode (30m)" : "Solo Break";
    onEmitLive?.(
      "break",
      `🏖️ ${PARTNERS[active].name}: ${modeLabel} on ${dayDef.code}`,
      `${cleanedReason ? cleanedReason + " · " : ""}${toQueue.length} item(s) split sequentially over next ${spanDays}d (deadline stays locked!).`,
      "today",
      recId
    );
    onToast(`${modeLabel} set — ${toQueue.length} items split in strict sequence!`);
    onClose();
  };

  const quickReasons = ["Exam / College", "Sick / Rest", "Travel", "Work busy", "Tired — light day"];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-sm" onClick={onClose}>
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl rounded-2xl border border-[var(--border-strong)] bg-[var(--surface-solid)] shadow-2xl overflow-hidden max-h-[90vh] flex flex-col"
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--border)]">
          <div>
            <h2 className="font-extrabold text-base flex items-center gap-2">
              <Coffee className="w-4 h-4 text-amber-400" /> Break / Lite Day — {dayDef.code}
            </h2>
            <p className="text-[11.5px] text-[var(--text-faint)]">
              No fixed limits · <b>Deadline stays locked ({formatShortDate(state.settings.sprintStartDate, DAYS.length - 1)})</b> · Splits in strict order.
            </p>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-[var(--surface-hover)] cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 overflow-y-auto">
          {/* Mode Picker */}
          <div className="grid grid-cols-3 gap-2">
            {([
              ["solo", "Solo Break", "Only me off today"],
              ["joint", "Joint Break", "Both of us off"],
              ["lite", "Lite Mode", "Keep 2 Core (~30m)"]
            ] as const).map(([k, title, sub]) => (
              <button
                key={k}
                type="button"
                onClick={() => setMode(k)}
                className="p-3 rounded-xl text-left border cursor-pointer transition"
                style={
                  mode === k
                    ? { background: "var(--binit-soft)", borderColor: "var(--binit)", color: "var(--text)" }
                    : { background: "var(--surface-2)", borderColor: "var(--border)", color: "var(--text-muted)" }
                }
              >
                <div className="text-xs font-extrabold">{title}</div>
                <div className="text-[10.5px] opacity-80 mt-0.5">{sub}</div>
              </button>
            ))}
          </div>

          {/* Reason */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-[var(--text-muted)]">Reason (optional)</label>
            <div className="flex flex-wrap gap-1.5">
              {quickReasons.map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setReason(r)}
                  className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[var(--surface-2)] border border-[var(--border)] hover:border-[var(--border-strong)] cursor-pointer"
                >
                  {r}
                </button>
              ))}
            </div>
            <input
              type="text"
              className="input-ui text-xs"
              placeholder="Or type custom reason..."
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
          </div>

          {/* Split Scope: Entire vs Selective */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="text-xs font-bold">Which items to split?</div>
              <div className="inline-flex gap-1 p-0.5 rounded-xl bg-[var(--surface-2)] border border-[var(--border)]">
                <button
                  type="button"
                  onClick={() => setScope("entire")}
                  className={`px-3 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                    scope === "entire" ? "bg-[var(--surface-solid)] text-[var(--text)] shadow" : "text-[var(--text-faint)]"
                  }`}
                >
                  Entire Day ({candidates.length})
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (Object.keys(selectedKeys).length === 0) {
                      const next: Record<string, boolean> = {};
                      candidates.forEach((c) => { next[candKey(c)] = c.tag === "core"; });
                      setSelectedKeys(next);
                    }
                    setScope("selective");
                  }}
                  className={`px-3 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                    scope === "selective" ? "bg-[var(--surface-solid)] text-[var(--text)] shadow" : "text-[var(--text-faint)]"
                  }`}
                >
                  Selective Pick
                </button>
              </div>
            </div>

            {scope === "selective" && (
              <div className="surface-inset p-2.5 space-y-2 max-h-44 overflow-y-auto">
                <div className="flex items-center justify-between text-[10.5px] pb-1 border-b border-[var(--border)]">
                  <span className="font-semibold text-[var(--text-muted)]">
                    Selected: {chosenCandidates.length}/{candidates.length}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        const next: Record<string, boolean> = {};
                        candidates.forEach((c) => { next[candKey(c)] = true; });
                        setSelectedKeys(next);
                      }}
                      className="font-bold text-sky-400 cursor-pointer"
                    >
                      All
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const next: Record<string, boolean> = {};
                        candidates.forEach((c) => { next[candKey(c)] = c.tag === "core"; });
                        setSelectedKeys(next);
                      }}
                      className="font-bold text-rose-400 cursor-pointer"
                    >
                      Core only
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedKeys({})}
                      className="font-bold text-[var(--text-faint)] cursor-pointer"
                    >
                      Clear
                    </button>
                  </div>
                </div>
                {candidates.map((c) => {
                  const ck = candKey(c);
                  const on = Boolean(selectedKeys[ck]);
                  return (
                    <label key={ck} className="flex items-start gap-2 text-[11.5px] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={on}
                        onChange={() => setSelectedKeys((p) => ({ ...p, [ck]: !on }))}
                        className="mt-0.5 accent-sky-400"
                      />
                      <span className="min-w-0 flex-1">
                        <span className="font-bold mr-1" style={{ color: c.owner === "binit" ? "var(--binit)" : "var(--arman)" }}>
                          {PARTNERS[c.owner].initial}:
                        </span>
                        <span className="font-mono text-[10px] text-[var(--text-faint)] mr-1">
                          [{c.kind === "program" ? "Prog" : "Topic"}·{c.tag.toUpperCase()}]
                        </span>
                        <span>{c.title}</span>
                      </span>
                    </label>
                  );
                })}
              </div>
            )}
          </div>

          {/* Split Span */}
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div>
              <div className="text-xs font-bold">Spread leftovers sequentially over:</div>
              <div className="text-[11px] text-[var(--text-faint)]">Topics first, then Programs — never scrambled.</div>
            </div>
            <div className="inline-flex gap-1 p-1 rounded-xl bg-[var(--surface-2)] border border-[var(--border)]">
              {[1, 2, 3, 4].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setSpanDays(n)}
                  className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                    spanDays === n ? "bg-[var(--surface-solid)] text-[var(--text)] shadow" : "text-[var(--text-faint)]"
                  }`}
                >
                  {n}d
                </button>
              ))}
            </div>
          </div>

          {/* Optional Park Know */}
          <label className="flex items-center gap-2.5 text-xs cursor-pointer surface-inset px-3 py-2.5">
            <input
              type="checkbox"
              checked={parkKnow}
              onChange={(e) => setParkKnow(e.target.checked)}
              className="accent-sky-400"
            />
            <span>
              Also park <b>KNOW (nice-to-know)</b> leftovers to the <b>Bonus Shelf</b> (protects Core interview skills)
            </span>
          </label>

          {/* Live Sequential Split Preview */}
          <div className="space-y-2">
            <div className="text-xs font-extrabold flex items-center gap-1.5">
              <ArrowRight className="w-3.5 h-3.5 text-sky-400" /> Sequential Split Preview ({toQueue.length} queued{toBonus.length ? `, ${toBonus.length} parked` : ""})
            </div>
            {toQueue.length === 0 ? (
              <div className="text-xs text-[var(--text-faint)] surface-inset p-3">
                No remaining unchecked items to queue for {dayDef.code}.
              </div>
            ) : (
              previewPlan.map(({ owner, chunks }) => (
                <div key={owner} className="surface-inset p-3 space-y-2">
                  <div className="text-[11px] font-bold" style={{ color: owner === "binit" ? "var(--binit)" : "var(--arman)" }}>
                    {PARTNERS[owner].name}&apos;s sequence:
                  </div>
                  {chunks.map((ch) => (
                    <div key={`${owner}-${ch.targetDayId}`} className="text-[11.5px] pl-2 border-l-2 border-[var(--border-strong)] space-y-0.5">
                      <div className="font-bold text-[var(--text)]">
                        → {DAYS[ch.targetDayIdx].code} ({formatShortDate(state.settings.sprintStartDate, ch.targetDayIdx)}): {ch.items.length} item(s)
                      </div>
                      {ch.items.map((it, i) => (
                        <div key={`${it.sourceDayId}-${it.itemKey}`} className="text-[var(--text-muted)] truncate">
                          {i + 1}. [{it.kind === "program" ? "Prog" : "Topic"} · {it.tag.toUpperCase()}] {it.title}
                        </div>
                      ))}
                    </div>
                  ))}
                </div>
              ))
            )}
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 px-5 py-3.5 border-t border-[var(--border)] bg-[var(--bg-elev)]/50">
          <button onClick={onClose} className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-[var(--surface-2)] border border-[var(--border)] cursor-pointer">
            Cancel
          </button>
          <button onClick={applyBreak} className="btn-brand px-4 py-2 rounded-xl text-xs font-bold cursor-pointer">
            Confirm &amp; Split in Sequence
          </button>
        </div>
      </motion.div>
    </div>
  );
}

/* ==================== MUTUAL TASK SWAP MODAL ==================== */
export function SwapModal({
  state,
  dayDef,
  defaultTargetTopicKey,
  defaultTargetOwner,
  defaultMode = "swap",
  defaultScope = "selective",
  onClose,
  onUpdate,
  onToast,
  onEmitLive
}: {
  state: SprintState;
  dayDef: DayDefinition;
  defaultTargetTopicKey?: string;
  defaultTargetOwner?: PartnerId;
  defaultMode?: "swap" | "takeover" | "give";
  defaultScope?: "selective" | "entire";
  onClose: () => void;
  onUpdate: (fn: (s: SprintState) => void) => void;
  onToast: (msg: string) => void;
  onEmitLive?: EmitFn;
}) {
  const active = state.settings.activeUser;
  const partner = otherPartner(active);

  const myTopics = useMemo(
    () => getEffectiveDayTopics(dayDef, state.swappedTopics, active),
    [dayDef, state.swappedTopics, active]
  );
  const partnerTopics = useMemo(
    () => getEffectiveDayTopics(dayDef, state.swappedTopics, partner),
    [dayDef, state.swappedTopics, partner]
  );

  const [mode, setMode] = useState<"swap" | "takeover" | "give">(defaultMode);
  const [scope, setScope] = useState<"selective" | "entire">(defaultScope);
  const [giveKeys, setGiveKeys] = useState<string[]>(() => {
    if (defaultTargetOwner === active && defaultTargetTopicKey) return [defaultTargetTopicKey];
    return myTopics[0] ? [myTopics[0].topicKey] : [];
  });
  const [takeKeys, setTakeKeys] = useState<string[]>(() => {
    if (defaultTargetOwner === partner && defaultTargetTopicKey) return [defaultTargetTopicKey];
    return partnerTopics[0] ? [partnerTopics[0].topicKey] : [];
  });
  const [note, setNote] = useState("");

  const toggleKey = (list: string[], key: string, setList: (next: string[]) => void) => {
    setList(list.includes(key) ? list.filter((k) => k !== key) : [...list, key]);
  };

  const chosenTake = scope === "entire" ? partnerTopics : partnerTopics.filter((t) => takeKeys.includes(t.topicKey));
  const chosenGive = scope === "entire" ? myTopics : myTopics.filter((t) => giveKeys.includes(t.topicKey));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if ((mode === "swap" || mode === "takeover") && chosenTake.length === 0) {
      onToast(`Pick at least 1 topic from ${PARTNERS[partner].name} to take.`);
      return;
    }
    if ((mode === "swap" || mode === "give") && chosenGive.length === 0) {
      onToast(mode === "give" ? "Pick at least 1 of your topics to give." : `Pick at least 1 of your topics to swap (or switch to Take-Over).`);
      return;
    }
    const reqId = uid("sw");
    const takeRefs =
      mode === "give"
        ? []
        : chosenTake.map((t) => ({
            sourceDayId: t.dayId,
            topicKey: t.topicKey,
            originalOwner: t.originalOwner,
            title: t.text,
            tag: t.tag
          }));
    const giveRefs =
      mode === "takeover"
        ? []
        : chosenGive.map((t) => ({
            sourceDayId: t.dayId,
            topicKey: t.topicKey,
            originalOwner: t.originalOwner,
            title: t.text,
            tag: t.tag
          }));

    const req: SwapRequest = {
      id: reqId,
      from: active,
      to: partner,
      mode,
      scope,
      giveItem: giveRefs[0],
      takeItem: mode === "give" ? giveRefs[0] : takeRefs[0],
      giveItems: giveRefs.length > 0 ? giveRefs : undefined,
      takeItems: takeRefs.length > 0 ? takeRefs : undefined,
      note: note.trim(),
      status: "pending",
      createdAt: new Date().toISOString()
    };

    onUpdate((s) => {
      if (!Array.isArray(s.swapRequests)) s.swapRequests = [];
      s.swapRequests.unshift(req);
    });

    const primaryList = mode === "give" ? giveRefs : takeRefs;
    const countLabel = scope === "entire" ? `ALL ${primaryList.length} topics` : `${primaryList.length} topic${primaryList.length > 1 ? "s" : ""}`;
    onEmitLive?.(
      "swap",
      mode === "give"
        ? `🎁 ${PARTNERS[active].name} wants to give you ${countLabel}`
        : `⇄ ${PARTNERS[active].name} requested a ${mode === "takeover" ? "take-over" : "mutual swap"} (${countLabel})`,
      mode === "give"
        ? `Offers to hand over: ${giveRefs.map((x) => x.title.slice(0, 36)).join(", ")}`
        : mode === "swap"
          ? `Take: ${takeRefs.map((x) => x.title.slice(0, 32)).join(", ")} ↔ Give: ${giveRefs.map((x) => x.title.slice(0, 32)).join(", ")}`
          : `Offers to cover ${countLabel}: ${takeRefs.map((x) => x.title.slice(0, 36)).join(", ")}`,
      "today",
      reqId
    );
    onToast(`Sent request to ${PARTNERS[partner].name}! Waiting for their OK.`);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-sm" onClick={onClose}>
      <motion.form
        initial={{ opacity: 0, scale: 0.96, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg rounded-2xl border border-[var(--border-strong)] bg-[var(--surface-solid)] shadow-2xl overflow-hidden max-h-[90vh] flex flex-col"
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--border)]">
          <div>
            <h2 className="font-extrabold text-base flex items-center gap-2">
              <ArrowLeftRight className="w-4 h-4 text-violet-400" /> Mutual Swap / Take-Over — {dayDef.code}
            </h2>
            <p className="text-[11.5px] text-[var(--text-faint)]">
              Nothing moves until <b>{PARTNERS[partner].name}</b> accepts. Original owners verify at Teach-Back!
            </p>
          </div>
          <button type="button" onClick={onClose} className="p-1.5 rounded-lg hover:bg-[var(--surface-hover)] cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 overflow-y-auto">
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => setMode("swap")}
              className="p-2.5 rounded-xl border text-left cursor-pointer"
              style={mode === "swap" ? { background: "var(--arman-soft)", borderColor: "var(--arman)" } : { background: "var(--surface-2)", borderColor: "var(--border)" }}
            >
              <div className="text-xs font-extrabold">⇄ Swap</div>
              <div className="text-[10.5px] text-[var(--text-muted)]">Trade both ways</div>
            </button>
            <button
              type="button"
              onClick={() => setMode("takeover")}
              className="p-2.5 rounded-xl border text-left cursor-pointer"
              style={mode === "takeover" ? { background: "var(--arman-soft)", borderColor: "var(--arman)" } : { background: "var(--surface-2)", borderColor: "var(--border)" }}
            >
              <div className="text-xs font-extrabold">🤝 Take</div>
              <div className="text-[10.5px] text-[var(--text-muted)]">Cover partner&apos;s</div>
            </button>
            <button
              type="button"
              onClick={() => setMode("give")}
              className="p-2.5 rounded-xl border text-left cursor-pointer"
              style={mode === "give" ? { background: "var(--binit-soft)", borderColor: "var(--binit)" } : { background: "var(--surface-2)", borderColor: "var(--border)" }}
            >
              <div className="text-xs font-extrabold">🎁 Give</div>
              <div className="text-[10.5px] text-[var(--text-muted)]">Hand over yours</div>
            </button>
          </div>

          {/* Scope Toggle: Selective vs Entire List */}
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span className="text-xs font-bold">How much?</span>
            <div className="inline-flex gap-1 p-0.5 rounded-xl bg-[var(--surface-2)] border border-[var(--border)]">
              <button
                type="button"
                onClick={() => setScope("selective")}
                className={`px-3 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                  scope === "selective" ? "bg-[var(--surface-solid)] text-[var(--text)] shadow" : "text-[var(--text-faint)]"
                }`}
              >
                Selective
              </button>
              <button
                type="button"
                onClick={() => setScope("entire")}
                className={`px-3 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                  scope === "entire" ? "bg-[var(--surface-solid)] text-[var(--text)] shadow" : "text-[var(--text-faint)]"
                }`}
              >
                Entire List ({mode === "give" ? myTopics.length : partnerTopics.length})
              </button>
            </div>
          </div>

          {(mode === "swap" || mode === "takeover") && (
            <div className="space-y-1.5">
              <label className="text-xs font-bold" style={{ color: partner === "binit" ? "var(--binit)" : "var(--arman)" }}>
                {scope === "entire"
                  ? `ALL ${partnerTopics.length} topic(s) from ${PARTNERS[partner].name}:`
                  : `Pick topic(s) to TAKE from ${PARTNERS[partner].name} (${chosenTake.length} selected):`}
              </label>
              <div className="surface-inset p-2.5 space-y-1.5 max-h-40 overflow-y-auto">
                {partnerTopics.map((tp) => {
                  const checked = scope === "entire" || takeKeys.includes(tp.topicKey);
                  return (
                    <label key={tp.swapSlotKey} className={`flex items-start gap-2 text-xs ${scope === "entire" ? "opacity-90" : "cursor-pointer"}`}>
                      <input
                        type="checkbox"
                        checked={checked}
                        disabled={scope === "entire"}
                        onChange={() => toggleKey(takeKeys, tp.topicKey, setTakeKeys)}
                        className="mt-0.5 accent-sky-400"
                      />
                      <span className="min-w-0">
                        <span className="font-mono text-[9.5px] text-[var(--text-faint)] mr-1">[{tp.tag.toUpperCase()}]</span>
                        {tp.text}
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>
          )}

          {(mode === "swap" || mode === "give") && (
            <div className="space-y-1.5">
              <label className="text-xs font-bold" style={{ color: active === "binit" ? "var(--binit)" : "var(--arman)" }}>
                {scope === "entire"
                  ? `ALL ${myTopics.length} of your topic(s) to GIVE:`
                  : `Pick your topic(s) to GIVE to ${PARTNERS[partner].name} (${chosenGive.length} selected):`}
              </label>
              <div className="surface-inset p-2.5 space-y-1.5 max-h-40 overflow-y-auto">
                {myTopics.map((tp) => {
                  const checked = scope === "entire" || giveKeys.includes(tp.topicKey);
                  return (
                    <label key={tp.swapSlotKey} className={`flex items-start gap-2 text-xs ${scope === "entire" ? "opacity-90" : "cursor-pointer"}`}>
                      <input
                        type="checkbox"
                        checked={checked}
                        disabled={scope === "entire"}
                        onChange={() => toggleKey(giveKeys, tp.topicKey, setGiveKeys)}
                        className="mt-0.5 accent-violet-400"
                      />
                      <span className="min-w-0">
                        <span className="font-mono text-[9.5px] text-[var(--text-faint)] mr-1">[{tp.tag.toUpperCase()}]</span>
                        {tp.text}
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>
          )}

          <div className="space-y-1">
            <label className="text-xs font-bold text-[var(--text-muted)]">Short note (optional)</label>
            <input
              type="text"
              className="input-ui text-xs"
              placeholder={`e.g. "I'm stronger at this today — ok to swap?"`}
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 px-5 py-3.5 border-t border-[var(--border)] bg-[var(--bg-elev)]/50">
          <button type="button" onClick={onClose} className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-[var(--surface-2)] border border-[var(--border)] cursor-pointer">
            Cancel
          </button>
          <button type="submit" className="btn-brand px-4 py-2 rounded-xl text-xs font-bold cursor-pointer">
            {mode === "give"
              ? `Send Give Request (${chosenGive.length})`
              : mode === "takeover"
                ? `Request Take-Over (${chosenTake.length})`
                : `Send Swap (${chosenTake.length} ↔ ${chosenGive.length})`}
          </button>
        </div>
      </motion.form>
    </div>
  );
}
