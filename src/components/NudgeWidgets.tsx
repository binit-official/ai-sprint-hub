import { useState } from "react";
import { motion } from "framer-motion";
import {
  Check,
  CheckCircle2,
  Clock,
  Flag,
  HelpCircle,
  MessageSquare,
  Phone,
  Send,
  X
} from "lucide-react";
import { DAYS, PARTNERS } from "../data/curriculum";
import type { LiveEvent } from "../lib/presence";
import { uid } from "../lib/store";
import type { PartnerId, PartnerNudge, SprintState, ViewId } from "../types";

type EmitFn = (kind: LiveEvent["kind"], title: string, detail: string, targetView?: ViewId, sourceId?: string) => void;

const QUICK_REASONS = [
  "Forgot to finish?",
  "Need it for PR/merge",
  "Explain at Teach-Back",
  "Blocked / stuck?",
  "Quick update?"
];

const ETA_CHIPS = ["Doing now", "By 6 PM", "Before Teach-Back", "Tonight"];

/* ==================== NUDGE / CALLOUT COMPOSER MODAL ==================== */
export function NudgeModal({
  state,
  target,
  onClose,
  onUpdate,
  onToast,
  onEmitLive
}: {
  state: SprintState;
  target: {
    dayId: string;
    itemKey: string;
    itemType: PartnerNudge["itemType"];
    checkOwner?: PartnerId;
    itemTitle: string;
    to: PartnerId;
  };
  onClose: () => void;
  onUpdate: (fn: (s: SprintState) => void) => void;
  onToast: (msg: string) => void;
  onEmitLive?: EmitFn;
}) {
  const active = state.settings.activeUser;
  const [reason, setReason] = useState(QUICK_REASONS[0]);
  const [note, setNote] = useState("");
  const dayCode = DAYS.find((d) => d.id === target.dayId)?.code || target.dayId;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const recent = (state.nudges || []).find(
      (n) =>
        n.dayId === target.dayId &&
        n.itemKey === target.itemKey &&
        n.to === target.to &&
        n.status !== "resolved" &&
        Date.now() - new Date(n.createdAt).getTime() < 30 * 60 * 1000
    );
    if (recent) {
      onToast(`Already nudged ${PARTNERS[target.to].name} on this item within 30 min.`);
      onClose();
      return;
    }

    const nid = uid("ndg");
    const nowIso = new Date().toISOString();
    onUpdate((s) => {
      if (!Array.isArray(s.nudges)) s.nudges = [];
      s.nudges.unshift({
        id: nid,
        dayId: target.dayId,
        itemKey: target.itemKey,
        itemType: target.itemType,
        checkOwner: target.checkOwner,
        itemTitle: target.itemTitle,
        from: active,
        to: target.to,
        reason,
        note: note.trim(),
        status: "open",
        replies: [],
        createdAt: nowIso,
        updatedAt: nowIso
      });
    });

    onEmitLive?.(
      "nudge",
      `⚑ ${PARTNERS[active].name} pointed out an item (${dayCode})`,
      `${reason} — ${target.itemTitle.slice(0, 90)}`,
      "today",
      nid
    );
    onToast(`Sent alert to ${PARTNERS[target.to].name}!`);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-sm" onClick={onClose}>
      <motion.form
        initial={{ opacity: 0, scale: 0.96, y: 8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        onSubmit={submit}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-2xl border border-[var(--border-strong)] bg-[var(--surface-solid)] shadow-2xl overflow-hidden"
      >
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-[var(--border)]">
          <div>
            <h2 className="font-extrabold text-sm flex items-center gap-1.5">
              <Flag className="w-4 h-4 text-amber-400" /> Point Out to {PARTNERS[target.to].name}
            </h2>
            <p className="text-[11px] text-[var(--text-faint)]">{dayCode} · Sends instant pop-up &amp; persists offline</p>
          </div>
          <button type="button" onClick={onClose} className="p-1 rounded-lg hover:bg-[var(--surface-hover)] cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-3.5">
          <div className="surface-inset px-3 py-2 text-xs font-semibold leading-snug">
            {target.itemTitle}
          </div>

          <div className="space-y-1.5">
            <label className="text-[11px] font-bold text-[var(--text-muted)]">Quick reason</label>
            <div className="flex flex-wrap gap-1.5">
              {QUICK_REASONS.map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setReason(r)}
                  className="px-2.5 py-1 rounded-full text-[11px] font-semibold border cursor-pointer transition"
                  style={
                    reason === r
                      ? { background: "var(--amber-soft)", borderColor: "var(--amber)", color: "var(--amber)" }
                      : { background: "var(--surface-2)", borderColor: "var(--border)", color: "var(--text-muted)" }
                  }
                >
                  {r}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-[11px] font-bold text-[var(--text-muted)]">Short note (optional)</label>
            <textarea
              rows={2}
              className="input-ui text-xs resize-y"
              placeholder={`e.g. "Let's knock this out before tonight's PR merge!"`}
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 px-5 py-3 border-t border-[var(--border)] bg-[var(--bg-elev)]/50">
          <button type="button" onClick={onClose} className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-[var(--surface-2)] border border-[var(--border)] cursor-pointer">
            Cancel
          </button>
          <button type="submit" className="btn-brand px-4 py-1.5 rounded-xl text-xs font-bold cursor-pointer">
            Send Alert to {PARTNERS[target.to].name}
          </button>
        </div>
      </motion.form>
    </div>
  );
}

/* ==================== INLINE NUDGES / CALLOUT STRIP ==================== */
export function NudgesStrip({
  state,
  curDayId,
  onUpdate,
  onToast,
  onEmitLive,
  onOpenDoubt,
  onStartCall
}: {
  state: SprintState;
  curDayId: string;
  onUpdate: (fn: (s: SprintState) => void) => void;
  onToast: (msg: string) => void;
  onEmitLive?: EmitFn;
  onOpenDoubt: (dayId: string) => void;
  onStartCall?: (peer: PartnerId, mode: "audio" | "video") => void;
}) {
  const active = state.settings.activeUser;
  const [showAllDays, setShowAllDays] = useState(false);
  const [replyText, setReplyText] = useState<Record<string, string>>({});
  const [openEtaId, setOpenEtaId] = useState<string | null>(null);

  const openNudges = (state.nudges || []).filter((n) => n.status !== "resolved");
  const visible = showAllDays ? openNudges : openNudges.filter((n) => n.dayId === curDayId || n.to === active);

  if (openNudges.length === 0) return null;

  const isLinkedItemChecked = (n: PartnerNudge): boolean => {
    if (!n.checkOwner) return false;
    return Boolean(state.days[n.dayId]?.taskChecks?.[n.checkOwner]?.[n.itemKey]);
  };

  const setStatus = (n: PartnerNudge, status: PartnerNudge["status"], eta?: string) => {
    if (status === "resolved" && n.from !== active) {
      onToast(`Only ${PARTNERS[n.from].name} (who flagged this) can close it.`);
      return;
    }
    const dayCode = DAYS.find((d) => d.id === n.dayId)?.code || n.dayId;
    onUpdate((s) => {
      const target = (s.nudges || []).find((x) => x.id === n.id);
      if (!target) return;
      target.status = status;
      if (eta !== undefined) target.eta = eta;
      target.updatedAt = new Date().toISOString();
    });
    setOpenEtaId(null);

    if (status === "working") {
      onEmitLive?.("nudge", `⏳ ${PARTNERS[active].name}: Working on it${eta ? ` (${eta})` : ""}`, `${dayCode} · ${n.itemTitle.slice(0, 80)}`, "today", n.id);
      onToast(`Updated status${eta ? ` — ${eta}` : ""}!`);
    } else if (status === "done_pending") {
      onEmitLive?.("nudge", `✅ ${PARTNERS[active].name} says: Done — Recheck!`, `${dayCode} · ${n.itemTitle.slice(0, 80)}`, "today", n.id);
      onToast(`Pinged ${PARTNERS[n.from].name} to verify & close!`);
    } else if (status === "resolved") {
      onEmitLive?.("nudge", `✓ ${PARTNERS[active].name} closed the alert`, `${dayCode} · ${n.itemTitle.slice(0, 80)}`, "today", n.id);
      onToast("Alert verified & closed!");
    }
  };

  const sendReply = (n: PartnerNudge) => {
    const txt = (replyText[n.id] || "").trim();
    if (!txt) return;
    onUpdate((s) => {
      const target = (s.nudges || []).find((x) => x.id === n.id);
      if (!target) return;
      target.replies.push({ id: uid("nr"), author: active, text: txt, createdAt: new Date().toISOString() });
      target.updatedAt = new Date().toISOString();
    });
    setReplyText((p) => ({ ...p, [n.id]: "" }));
    onEmitLive?.("nudge", `💬 ${PARTNERS[active].name} replied on alert`, txt.slice(0, 90), "today", n.id);
  };

  const forMeCount = openNudges.filter((n) => n.to === active).length;

  return (
    <div className="glass-card p-4 space-y-2.5" style={{ borderColor: "rgba(251,191,36,0.45)", background: "rgba(251,191,36,0.06)" }}>
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2 flex-wrap">
          <Flag className="w-4 h-4 text-amber-400" />
          <span className="text-xs font-extrabold">
            Action Alerts ({openNudges.length})
          </span>
          {forMeCount > 0 && (
            <span className="text-[10.5px] font-bold px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-300">
              {forMeCount} needs your response
            </span>
          )}
        </div>
        {openNudges.length > visible.length || showAllDays ? (
          <button
            onClick={() => setShowAllDays((v) => !v)}
            className="text-[11px] font-semibold text-[var(--text-muted)] hover:text-[var(--text)] cursor-pointer"
          >
            {showAllDays ? "This day & mine" : `Show all days (${openNudges.length})`}
          </button>
        ) : null}
      </div>

      <div className="space-y-2">
        {visible.map((n) => {
          const isTarget = n.to === active;
          const isFlagger = n.from === active;
          const checkedNow = isLinkedItemChecked(n);
          const dayCode = DAYS.find((d) => d.id === n.dayId)?.code || n.dayId;

          return (
            <div key={n.id} className="surface-inset p-3 space-y-2">
              <div className="flex items-start justify-between gap-2 flex-wrap">
                <div className="min-w-0 flex-1 space-y-0.5">
                  <div className="flex items-center gap-1.5 flex-wrap text-[11px]">
                    <span className="font-mono font-bold px-1.5 py-0.5 rounded bg-[var(--surface-solid)] border border-[var(--border)]">
                      {dayCode}
                    </span>
                    <span className="font-bold" style={{ color: n.from === "binit" ? "var(--binit)" : "var(--arman)" }}>
                      {PARTNERS[n.from].name}
                    </span>
                    <span className="text-[var(--text-faint)]">→</span>
                    <span className="font-bold" style={{ color: n.to === "binit" ? "var(--binit)" : "var(--arman)" }}>
                      {PARTNERS[n.to].name}
                    </span>
                    <span className="px-1.5 py-0.5 rounded-full text-[9.5px] font-bold bg-amber-500/15 text-amber-300">
                      {n.reason}
                    </span>
                    {n.status === "working" && (
                      <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[9.5px] font-bold bg-sky-500/20 text-sky-300">
                        <Clock className="w-2.5 h-2.5" /> Working{n.eta ? ` · ${n.eta}` : ""}
                      </span>
                    )}
                    {n.status === "done_pending" && (
                      <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[9.5px] font-bold bg-emerald-500/20 text-emerald-300">
                        <CheckCircle2 className="w-2.5 h-2.5" /> Marked Done — Recheck!
                      </span>
                    )}
                    {checkedNow && (
                      <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[9.5px] font-bold bg-emerald-500/20 text-emerald-300">
                        Item checked ✓ · Ready to close
                      </span>
                    )}
                  </div>
                  <div className="text-xs font-bold leading-snug">{n.itemTitle}</div>
                  {n.note && <div className="text-[11.5px] text-[var(--text-muted)] break-all">{n.note}</div>}
                </div>

                {/* Action Buttons */}
                <div className="flex items-center gap-1.5 flex-wrap shrink-0">
                  {isTarget && (
                    <>
                      <button
                        onClick={() => setOpenEtaId((id) => (id === n.id ? null : n.id))}
                        className="px-2 py-1 rounded-lg text-[10.5px] font-bold bg-sky-500/15 text-sky-300 border border-sky-500/30 cursor-pointer"
                      >
                        Working on it
                      </button>
                      <button
                        onClick={() => setStatus(n, "done_pending")}
                        className="px-2 py-1 rounded-lg text-[10.5px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/35 cursor-pointer"
                      >
                        Done — Recheck
                      </button>
                      <button
                        onClick={() => onOpenDoubt(n.dayId)}
                        className="inline-flex items-center gap-0.5 px-2 py-1 rounded-lg text-[10.5px] font-semibold bg-[var(--surface-2)] border border-[var(--border)] cursor-pointer"
                        title="Open Doubt form"
                      >
                        <HelpCircle className="w-3 h-3" /> Doubt
                      </button>
                      {onStartCall && (
                        <button
                          onClick={() => onStartCall(n.from, "audio")}
                          className="inline-flex items-center gap-0.5 px-2 py-1 rounded-lg text-[10.5px] font-semibold bg-[var(--surface-2)] border border-[var(--border)] cursor-pointer"
                          title={`Call ${PARTNERS[n.from].name}`}
                        >
                          <Phone className="w-3 h-3" /> Call
                        </button>
                      )}
                    </>
                  )}
                  {isFlagger && (
                    <button
                      onClick={() => setStatus(n, "resolved")}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10.5px] font-bold bg-emerald-500 hover:bg-emerald-400 text-slate-950 cursor-pointer"
                    >
                      <Check className="w-3 h-3" /> Close
                    </button>
                  )}
                </div>
              </div>

              {/* ETA Quick Chips */}
              {openEtaId === n.id && (
                <div className="flex items-center gap-1.5 flex-wrap pt-1">
                  <span className="text-[10.5px] text-[var(--text-faint)]">When?</span>
                  {ETA_CHIPS.map((eta) => (
                    <button
                      key={eta}
                      onClick={() => setStatus(n, "working", eta)}
                      className="px-2 py-0.5 rounded-full text-[10.5px] font-bold bg-[var(--surface-solid)] border border-[var(--border-strong)] hover:border-sky-400 cursor-pointer"
                    >
                      {eta}
                    </button>
                  ))}
                </div>
              )}

              {/* Inline Reply Thread */}
              {n.replies.length > 0 && (
                <div className="space-y-1 pl-2 border-l-2 border-[var(--border)]">
                  {n.replies.map((r) => (
                    <div key={r.id} className="text-[11px]">
                      <strong className="mr-1" style={{ color: r.author === "binit" ? "var(--binit)" : "var(--arman)" }}>
                        {PARTNERS[r.author].name}:
                      </strong>
                      <span className="text-[var(--text-muted)]">{r.text}</span>
                    </div>
                  ))}
                </div>
              )}

              <div className="flex items-center gap-1.5 pt-1">
                <MessageSquare className="w-3 h-3 text-[var(--text-faint)] shrink-0" />
                <input
                  className="input-ui text-[11px] py-1 px-2 flex-1"
                  placeholder="Quick reply..."
                  value={replyText[n.id] || ""}
                  onChange={(e) => setReplyText((p) => ({ ...p, [n.id]: e.target.value }))}
                  onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); sendReply(n); } }}
                />
                <button
                  type="button"
                  onClick={() => sendReply(n)}
                  className="p-1.5 rounded-lg bg-[var(--surface-2)] hover:bg-[var(--surface-hover)] border border-[var(--border)] cursor-pointer"
                  aria-label="Send reply"
                >
                  <Send className="w-3 h-3" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
