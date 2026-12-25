import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Code2, MessageSquare, Pin, Send, Trash2 } from "lucide-react";
import { PARTNERS } from "../data/curriculum";
import { uid } from "../lib/store";
import type { PartnerId, SlateTag, SprintState, ViewId } from "../types";
import { SLATE_EDIT_COOLDOWN_MS, type LiveEvent } from "../lib/presence";

const TAG_META: Record<SlateTag, { label: string; bg: string; color: string }> = {
  update: { label: "Update", bg: "var(--binit-soft)", color: "var(--binit)" },
  blocker: { label: "Blocker", bg: "var(--rose-soft)", color: "var(--rose)" },
  idea: { label: "Idea", bg: "var(--arman-soft)", color: "var(--arman)" },
  ping: { label: "Call / Ping", bg: "var(--amber-soft)", color: "var(--amber)" },
  win: { label: "Win", bg: "var(--green-soft)", color: "var(--green)" }
};

function fmtTime(iso: string | null) {
  if (!iso) return "Never edited";
  try {
    return new Date(iso).toLocaleString(undefined, { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
  } catch {
    return iso;
  }
}

export function SlateView({
  state,
  onUpdate,
  onToast,
  onEmitLive
}: {
  state: SprintState;
  onUpdate: (fn: (s: SprintState) => void) => void;
  onToast: (msg: string) => void;
  onEmitLive?: (kind: LiveEvent["kind"], title: string, detail: string, targetView?: ViewId, sourceId?: string) => void;
}) {
  const active: PartnerId = state.settings.activeUser;
  const partnerName = active === "binit" ? "Arman" : "Binit";
  const [text, setText] = useState("");
  const [code, setCode] = useState("");
  const [showCode, setShowCode] = useState(false);
  const [tag, setTag] = useState<SlateTag>("update");
  const [filter, setFilter] = useState<"all" | "pinned" | SlateTag>("all");

  const pinTimerRef = useRef<number | null>(null);
  const lastPinnedSentRef = useRef<string>(state.slate.pinnedBoard);
  const lastPinnedAtRef = useRef<number>(0);

  useEffect(() => {
    return () => {
      if (pinTimerRef.current) window.clearTimeout(pinTimerRef.current);
    };
  }, []);

  const { slate } = state;
  const pinnedMsgs = slate.messages.filter((m) => m.pinned);
  const visible = slate.messages.filter((m) => {
    if (filter === "pinned") return m.pinned;
    if (filter !== "all") return m.tag === filter;
    return true;
  });

  const handlePost = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = text.trim();
    if (!cleaned) return;
    const msgId = uid("sl");
    onUpdate((s) => {
      s.slate.messages.unshift({
        id: msgId,
        author: s.settings.activeUser,
        tag,
        text: cleaned,
        code: showCode && code.trim() ? code.trim() : undefined,
        pinned: tag === "blocker",
        createdAt: new Date().toISOString()
      });
    });
    setText("");
    setCode("");
    setShowCode(false);
    onEmitLive?.(
      "slate",
      `📌 ${PARTNERS[active].name} posted (${TAG_META[tag].label})`,
      cleaned.slice(0, 120),
      "slate",
      msgId
    );
    onToast(`Posted & notified ${partnerName}!`);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">Shared Slate &amp; Message Box</h1>
          <p className="text-sm text-[var(--text-muted)]">
            Your joint scratchpad + quick sticky-note feed. Both <b>Binit</b> &amp; <b>Arman</b> can write here freely — pinned notes also appear on <b>Today</b>!
          </p>
        </div>
        <span className="text-xs font-semibold px-3 py-1.5 rounded-full bg-[var(--surface-2)] border border-[var(--border)]">
          Posting as <b style={{ color: active === "binit" ? "var(--binit)" : "var(--arman)" }}>{PARTNERS[active].name}</b>
        </span>
      </div>

      {/* JOINT BLACKBOARD / SCRATCHPAD */}
      <section className="glass-card p-5 space-y-2.5">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div>
            <h2 className="font-bold text-sm">Joint Pinned Slate (Live Scratchpad — Both Can Edit)</h2>
            <p className="text-[11px] text-[var(--text-faint)]">
              Great for today&apos;s call time, repo links, API endpoint URLs, or shared brainstorming.
            </p>
          </div>
          <span className="text-[11px] text-[var(--text-faint)] font-mono">
            {slate.pinnedUpdatedBy ? `Last edit: ${PARTNERS[slate.pinnedUpdatedBy].name} · ${fmtTime(slate.pinnedUpdatedAt)}` : "Empty slate"}
          </span>
        </div>
        <textarea
          rows={4}
          className="input-ui font-mono text-[12.5px] resize-y"
          placeholder={`Example:\n• Tonight's Teach-Back call: 9:00 PM sharp\n• Shared GitHub repo: https://github.com/...\n• Today's agreed variable names: ...`}
          value={slate.pinnedBoard}
          onChange={(e) => {
            const val = e.target.value;
            onUpdate((s) => {
              s.slate.pinnedBoard = val;
              s.slate.pinnedUpdatedBy = s.settings.activeUser;
              s.slate.pinnedUpdatedAt = new Date().toISOString();
            });
            if (pinTimerRef.current) window.clearTimeout(pinTimerRef.current);
            pinTimerRef.current = window.setTimeout(() => {
              const trimmed = val.trim();
              if (!trimmed || val === lastPinnedSentRef.current) return;
              if (Date.now() - lastPinnedAtRef.current < SLATE_EDIT_COOLDOWN_MS) return;
              lastPinnedSentRef.current = val;
              lastPinnedAtRef.current = Date.now();
              const preview = trimmed.split("\n").find((ln) => ln.trim())?.trim().slice(0, 110) || "Updated shared notes.";
              onEmitLive?.(
                "slate",
                `📝 ${PARTNERS[active].name} updated Joint Pinned Slate`,
                preview,
                "slate"
              );
            }, 4000);
          }}
        />
      </section>

      {/* COMPOSER */}
      <section className="glass-card p-5">
        <form onSubmit={handlePost} className="space-y-3">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex flex-wrap gap-1.5">
              {(Object.keys(TAG_META) as SlateTag[]).map((k) => {
                const m = TAG_META[k];
                const on = tag === k;
                return (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setTag(k)}
                    className="px-2.5 py-1 rounded-full text-[11px] font-bold cursor-pointer border transition"
                    style={
                      on
                        ? { background: m.bg, color: m.color, borderColor: m.color }
                        : { background: "var(--surface-2)", color: "var(--text-muted)", borderColor: "var(--border)" }
                    }
                  >
                    {m.label}
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              onClick={() => setShowCode((v) => !v)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-[var(--surface-2)] border border-[var(--border)] cursor-pointer hover:bg-[var(--surface-hover)]"
            >
              <Code2 className="w-3.5 h-3.5" /> {showCode ? "Hide Code Box" : "Attach Snippet"}
            </button>
          </div>

          <textarea
            rows={2}
            required
            className="input-ui text-sm resize-y"
            placeholder={`Drop a quick note, update, link, or ping for ${active === "binit" ? "Arman" : "Binit"}...`}
            value={text}
            onChange={(e) => setText(e.target.value)}
          />

          {showCode && (
            <textarea
              rows={3}
              className="input-ui font-mono text-xs resize-y"
              placeholder="Paste optional code / command snippet..."
              value={code}
              onChange={(e) => setCode(e.target.value)}
            />
          )}

          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] text-[var(--text-faint)]">
              Tip: <b>Blocker</b> notes auto-pin to the top of <b>Today</b>!
            </span>
            <button type="submit" className="btn-brand inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold cursor-pointer">
              <Send className="w-3.5 h-3.5" /> Post Note
            </button>
          </div>
        </form>
      </section>

      {/* FILTER BAR */}
      <div className="flex items-center gap-1.5 flex-wrap">
        {([["all", `All (${slate.messages.length})`], ["pinned", `Pinned (${pinnedMsgs.length})`], ["blocker", "Blockers"], ["update", "Updates"], ["ping", "Pings"], ["idea", "Ideas"], ["win", "Wins"]] as const).map(([k, lbl]) => (
          <button
            key={k}
            onClick={() => setFilter(k)}
            className={`px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer transition border ${
              filter === k ? "bg-[var(--surface-solid)] text-[var(--text)] border-[var(--border-strong)]" : "bg-[var(--surface-2)] text-[var(--text-muted)] border-[var(--border)]"
            }`}
          >
            {lbl}
          </button>
        ))}
      </div>

      {/* MESSAGE FEED */}
      {visible.length === 0 ? (
        <div className="glass-card p-10 text-center border-dashed">
          <MessageSquare className="w-7 h-7 mx-auto mb-2 text-[var(--text-faint)]" />
          <h4 className="font-bold text-sm mb-1">Slate feed is clean</h4>
          <p className="text-xs text-[var(--text-muted)]">Post your first call ping, blocker, link, or quick win above.</p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {visible.map((m) => {
            const meta = TAG_META[m.tag] || TAG_META.update;
            const isB = m.author === "binit";
            const canDelete = m.author === active;
            return (
              <motion.article
                key={m.id}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                className="glass-card p-4 space-y-2"
                style={{ borderLeft: `3px solid ${isB ? "var(--binit)" : "var(--arman)"}` }}
              >
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[11px] font-bold" style={{ color: isB ? "var(--binit)" : "var(--arman)" }}>
                      {PARTNERS[m.author].name}
                    </span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full" style={{ background: meta.bg, color: meta.color }}>
                      {meta.label}
                    </span>
                    {m.pinned && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-400">
                        <Pin className="w-3 h-3" /> Pinned
                      </span>
                    )}
                    <span className="text-[11px] text-[var(--text-faint)]">{fmtTime(m.createdAt)}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => onUpdate((s) => {
                        const target = s.slate.messages.find((x) => x.id === m.id);
                        if (target) target.pinned = !target.pinned;
                      })}
                      className="p-1.5 rounded-lg hover:bg-[var(--surface-hover)] cursor-pointer text-[var(--text-faint)] hover:text-amber-400"
                      title={m.pinned ? "Unpin from Today" : "Pin to Today"}
                    >
                      <Pin className="w-3.5 h-3.5" />
                    </button>
                    {canDelete && (
                      <button
                        onClick={() => onUpdate((s) => { s.slate.messages = s.slate.messages.filter((x) => x.id !== m.id); })}
                        className="p-1.5 rounded-lg hover:bg-[var(--surface-hover)] cursor-pointer text-[var(--text-faint)] hover:text-rose-400"
                        title="Delete my note"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
                <p className="text-sm leading-relaxed whitespace-pre-wrap">{m.text}</p>
                {m.code && (
                  <pre className="rounded-xl p-3 text-xs font-mono overflow-x-auto" style={{ background: "var(--code-bg)", color: "#e2e8f0" }}>
                    {m.code}
                  </pre>
                )}
              </motion.article>
            );
          })}
        </div>
      )}
    </div>
  );
}
