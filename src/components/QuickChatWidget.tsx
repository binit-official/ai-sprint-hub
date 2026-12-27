import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import type { RealtimeChannel, SupabaseClient } from "@supabase/supabase-js";
import {
  Check,
  CheckCheck,
  MessageCircle,
  Phone,
  Pin,
  Send,
  Trash2,
  Video,
  X
} from "lucide-react";
import { PARTNERS } from "../data/curriculum";
import { STATUS_META, type PresenceInfo } from "../lib/presence";
import { uid } from "../lib/store";
import type { PartnerId, QuickChatMessage, SprintState } from "../types";

const QUICK_CHIPS = [
  "Padh raha hai kya? 📚",
  "Kya kar raha hai? 👀",
  "5 min break? ☕",
  "Call pe aaja 📞",
  "Ho gaya! ✅",
  "Aa raha hu 🏃"
];

const REACTIONS = ["👍", "😂", "🔥", "❤️", "💀"];

function fmtShortTime(iso: string) {
  try {
    return new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  } catch {
    return "";
  }
}

function loadChatClearedAt(me: PartnerId): string {
  try { return localStorage.getItem(`ai_sprint_qchat_cleared_${me}`) || ""; } catch { return ""; }
}

function saveChatClearedAt(me: PartnerId, iso: string) {
  try { localStorage.setItem(`ai_sprint_qchat_cleared_${me}`, iso); } catch { /* noop */ }
}

export function QuickChatWidget({
  state,
  open,
  onToggleOpen,
  supabaseClient,
  partnerPresence,
  onUpdate,
  onToast,
  onStartCall,
  onSendChatNotify
}: {
  state: SprintState;
  open: boolean;
  onToggleOpen: (next: boolean) => void;
  supabaseClient: SupabaseClient | null;
  partnerPresence?: PresenceInfo;
  onUpdate: (fn: (s: SprintState) => void) => void;
  onToast: (msg: string) => void;
  onStartCall: (peer: PartnerId, mode: "audio" | "video") => void;
  onSendChatNotify?: (msg: QuickChatMessage) => void;
}) {
  const active: PartnerId = state.settings.activeUser;
  const partner: PartnerId = active === "binit" ? "arman" : "binit";
  const roomId = state.settings.roomId || "binit-arman-2026";

  const [draft, setDraft] = useState("");
  const [partnerTyping, setPartnerTyping] = useState(false);
  const [reactPickerId, setReactPickerId] = useState<string | null>(null);
  const [clearedAt, setClearedAt] = useState<string>(() => loadChatClearedAt(active));

  const endRef = useRef<HTMLDivElement | null>(null);
  const typingTimerRef = useRef<number | null>(null);
  const lastTypingEmitRef = useRef(0);
  const channelRef = useRef<RealtimeChannel | null>(null);
  const bcRef = useRef<BroadcastChannel | null>(null);

  useEffect(() => {
    setClearedAt(loadChatClearedAt(active));
  }, [active]);

  // Lightweight live typing channel (independent of DB writes!)
  useEffect(() => {
    try {
      const bc = new BroadcastChannel(`ai-sprint-typing-${roomId}`);
      bcRef.current = bc;
      bc.onmessage = (e) => {
        if (e.data?.from === partner) {
          setPartnerTyping(true);
          if (typingTimerRef.current) window.clearTimeout(typingTimerRef.current);
          typingTimerRef.current = window.setTimeout(() => setPartnerTyping(false), 3000);
        }
      };
    } catch { /* noop */ }

    if (supabaseClient) {
      const ch = supabaseClient.channel(`typing:${roomId}`, { config: { broadcast: { self: false } } });
      channelRef.current = ch;
      ch.on("broadcast", { event: "typing" }, (msg) => {
        if (msg.payload?.from === partner) {
          setPartnerTyping(true);
          if (typingTimerRef.current) window.clearTimeout(typingTimerRef.current);
          typingTimerRef.current = window.setTimeout(() => setPartnerTyping(false), 3000);
        }
      }).subscribe();
    }

    return () => {
      if (typingTimerRef.current) window.clearTimeout(typingTimerRef.current);
      try { bcRef.current?.close(); } catch { /* noop */ }
      bcRef.current = null;
      if (supabaseClient && channelRef.current) {
        try { supabaseClient.removeChannel(channelRef.current); } catch { /* noop */ }
      }
      channelRef.current = null;
    };
  }, [supabaseClient, roomId, partner]);

  const emitTyping = () => {
    const now = Date.now();
    if (now - lastTypingEmitRef.current < 1600) return;
    lastTypingEmitRef.current = now;
    try { bcRef.current?.postMessage({ from: active }); } catch { /* noop */ }
    channelRef.current?.send({ type: "broadcast", event: "typing", payload: { from: active } }).catch(() => {});
  };

  const allMsgs = state.quickChat || [];
  const visibleMsgs = useMemo(() => {
    const cutoff = clearedAt ? new Date(clearedAt).getTime() : 0;
    return allMsgs
      .filter((m) => !cutoff || new Date(m.createdAt).getTime() > cutoff)
      .slice(-100);
  }, [allMsgs, clearedAt]);

  const mySeenAt = state.quickChatSeenAt?.[active] || "";
  const partnerSeenAt = state.quickChatSeenAt?.[partner] || "";

  const unreadCount = useMemo(() => {
    const seenMs = mySeenAt ? new Date(mySeenAt).getTime() : 0;
    return visibleMsgs.filter((m) => m.author === partner && new Date(m.createdAt).getTime() > seenMs).length;
  }, [visibleMsgs, partner, mySeenAt]);

  // Mark partner's messages as seen whenever chat is open & newest message changes
  const latestMsgId = visibleMsgs[visibleMsgs.length - 1]?.id || "";
  useEffect(() => {
    if (!open || visibleMsgs.length === 0) return;
    const latestPartnerMsg = [...visibleMsgs].reverse().find((m) => m.author === partner);
    if (!latestPartnerMsg) return;
    const prevMs = mySeenAt ? new Date(mySeenAt).getTime() : 0;
    if (new Date(latestPartnerMsg.createdAt).getTime() > prevMs) {
      const seenIso = latestPartnerMsg.createdAt;
      onUpdate((s) => {
        if (!s.quickChatSeenAt) s.quickChatSeenAt = {};
        s.quickChatSeenAt[active] = seenIso;
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, latestMsgId, partner, active]);

  // Auto-scroll to bottom on open or new message
  useEffect(() => {
    if (open) {
      endRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [open, visibleMsgs.length, partnerTyping]);

  const sendText = (rawText: string) => {
    const clean = rawText.trim();
    if (!clean) return;
    const msg: QuickChatMessage = {
      id: uid("qc"),
      author: active,
      text: clean.slice(0, 500),
      reactions: {},
      createdAt: new Date().toISOString()
    };
    onUpdate((s) => {
      if (!Array.isArray(s.quickChat)) s.quickChat = [];
      s.quickChat.push(msg);
      if (s.quickChat.length > 100) s.quickChat = s.quickChat.slice(-100);
      if (!s.quickChatSeenAt) s.quickChatSeenAt = {};
      s.quickChatSeenAt[active] = msg.createdAt;
    });
    setDraft("");
    onSendChatNotify?.(msg);
  };

  const toggleReaction = (msgId: string, emoji: string) => {
    onUpdate((s) => {
      const target = (s.quickChat || []).find((m) => m.id === msgId);
      if (!target) return;
      if (!target.reactions) target.reactions = {};
      if (target.reactions[active] === emoji) delete target.reactions[active];
      else target.reactions[active] = emoji;
    });
    setReactPickerId(null);
  };

  const promoteToSlate = (msg: QuickChatMessage) => {
    onUpdate((s) => {
      s.slate.messages.unshift({
        id: uid("sl"),
        author: msg.author,
        tag: "update",
        text: msg.text,
        pinned: false,
        createdAt: new Date().toISOString()
      });
    });
    onToast("Saved message to Shared Slate!");
  };

  const pMeta = partnerPresence ? STATUS_META[partnerPresence.status] : null;
  const partnerSeenMs = partnerSeenAt ? new Date(partnerSeenAt).getTime() : 0;

  return (
    <div className="fixed bottom-4 left-4 md:left-[272px] z-40">
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 14, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.96 }}
            transition={{ type: "spring", stiffness: 360, damping: 30 }}
            className="mb-2.5 w-[min(345px,calc(100vw-2rem))] h-[450px] max-h-[calc(100vh-110px)] rounded-2xl border border-[var(--border-strong)] bg-[var(--surface-solid)]/95 backdrop-blur-xl shadow-2xl flex flex-col overflow-hidden"
          >
            {/* Header */}
            <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 border-b border-[var(--border)] bg-[var(--surface-2)]">
              <div className="flex items-center gap-2 min-w-0">
                <div className="relative shrink-0">
                  <div
                    className="w-8 h-8 rounded-full flex items-center justify-center font-extrabold text-xs text-white"
                    style={{
                      background: partner === "binit" ? "linear-gradient(135deg,#0ea5e9,#38bdf8)" : "linear-gradient(135deg,#7c3aed,#a78bfa)"
                    }}
                  >
                    {PARTNERS[partner].initial}
                  </div>
                  <span
                    className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-[var(--surface-solid)]"
                    style={{ background: pMeta ? pMeta.color : "#64748b" }}
                  />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-extrabold leading-tight truncate">{PARTNERS[partner].name} · Quick Chat</div>
                  <div className="text-[10.5px] text-[var(--text-faint)] truncate">
                    {partnerTyping ? (
                      <span className="text-emerald-400 font-semibold">typing…</span>
                    ) : pMeta ? (
                      `${pMeta.emoji} ${pMeta.label}`
                    ) : (
                      "Offline · messages save"
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  onClick={() => onStartCall(partner, "audio")}
                  className="p-1.5 rounded-lg hover:bg-[var(--surface-hover)] text-[var(--text-muted)] hover:text-emerald-400 cursor-pointer"
                  title={`Audio call ${PARTNERS[partner].name}`}
                >
                  <Phone className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => onStartCall(partner, "video")}
                  className="p-1.5 rounded-lg hover:bg-[var(--surface-hover)] text-[var(--text-muted)] hover:text-sky-400 cursor-pointer"
                  title={`Video call ${PARTNERS[partner].name}`}
                >
                  <Video className="w-3.5 h-3.5" />
                </button>
                {visibleMsgs.length > 0 && (
                  <button
                    onClick={() => {
                      const iso = new Date().toISOString();
                      setClearedAt(iso);
                      saveChatClearedAt(active, iso);
                      onToast("Cleared your chat view!");
                    }}
                    className="p-1.5 rounded-lg hover:bg-[var(--surface-hover)] text-[var(--text-faint)] hover:text-rose-400 cursor-pointer"
                    title="Clear my chat view"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
                <button
                  onClick={() => onToggleOpen(false)}
                  className="p-1.5 rounded-lg hover:bg-[var(--surface-hover)] text-[var(--text-faint)] hover:text-[var(--text)] cursor-pointer"
                  aria-label="Close quick chat"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-3 space-y-2">
              {visibleMsgs.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center px-4 text-xs text-[var(--text-faint)] gap-1.5">
                  <MessageCircle className="w-6 h-6 opacity-50" />
                  <span className="font-semibold text-[var(--text-muted)]">Small-talk space!</span>
                  <span>Tap a quick chip below or say <b>“Padh raha hai kya?”</b> — study notes stay clean in Shared Slate.</span>
                </div>
              ) : (
                visibleMsgs.map((m) => {
                  const isMine = m.author === active;
                  const seenByPartner = isMine && partnerSeenMs >= new Date(m.createdAt).getTime();
                  const rxEntries = Object.entries(m.reactions || {}).filter(([, em]) => Boolean(em));
                  return (
                    <div key={m.id} className={`flex flex-col ${isMine ? "items-end" : "items-start"} group`}>
                      <div className="relative flex items-end gap-1 max-w-[85%]">
                        {isMine && (
                          <div className="hidden group-hover:flex items-center gap-0.5 pb-1">
                            <button
                              onClick={() => setReactPickerId((id) => (id === m.id ? null : m.id))}
                              className="text-[11px] px-1 rounded hover:bg-[var(--surface-hover)] cursor-pointer"
                              title="React"
                            >
                              😊
                            </button>
                            <button
                              onClick={() => promoteToSlate(m)}
                              className="p-0.5 text-[var(--text-faint)] hover:text-amber-400 cursor-pointer"
                              title="Save to Shared Slate"
                            >
                              <Pin className="w-3 h-3" />
                            </button>
                          </div>
                        )}
                        <div
                          className="px-3 py-1.5 rounded-2xl text-[12.5px] leading-snug whitespace-pre-wrap break-words shadow-sm"
                          style={
                            isMine
                              ? {
                                  background: active === "binit" ? "linear-gradient(135deg,#0284c7,#38bdf8)" : "linear-gradient(135deg,#7c3aed,#a78bfa)",
                                  color: "#fff",
                                  borderBottomRightRadius: 4
                                }
                              : {
                                  background: "var(--surface-2)",
                                  border: "1px solid var(--border)",
                                  color: "var(--text)",
                                  borderBottomLeftRadius: 4
                                }
                          }
                        >
                          {m.text}
                        </div>
                        {!isMine && (
                          <div className="hidden group-hover:flex items-center gap-0.5 pb-1">
                            <button
                              onClick={() => setReactPickerId((id) => (id === m.id ? null : m.id))}
                              className="text-[11px] px-1 rounded hover:bg-[var(--surface-hover)] cursor-pointer"
                              title="React"
                            >
                              😊
                            </button>
                            <button
                              onClick={() => promoteToSlate(m)}
                              className="p-0.5 text-[var(--text-faint)] hover:text-amber-400 cursor-pointer"
                              title="Save to Shared Slate"
                            >
                              <Pin className="w-3 h-3" />
                            </button>
                          </div>
                        )}
                      </div>

                      {reactPickerId === m.id && (
                        <div className="flex gap-1 mt-1 px-2 py-1 rounded-full bg-[var(--surface-2)] border border-[var(--border-strong)] shadow-lg">
                          {REACTIONS.map((em) => (
                            <button
                              key={em}
                              onClick={() => toggleReaction(m.id, em)}
                              className="text-sm hover:scale-125 transition cursor-pointer"
                            >
                              {em}
                            </button>
                          ))}
                        </div>
                      )}

                      <div className="flex items-center gap-1.5 mt-0.5 px-1">
                        {rxEntries.length > 0 && (
                          <span className="inline-flex items-center gap-0.5 text-[10.5px] px-1.5 py-0.5 rounded-full bg-[var(--surface-2)] border border-[var(--border)]">
                            {rxEntries.map(([who, em]) => (
                              <span key={who} title={PARTNERS[who as PartnerId].name}>{em}</span>
                            ))}
                          </span>
                        )}
                        <span className="text-[9.5px] text-[var(--text-faint)]">{fmtShortTime(m.createdAt)}</span>
                        {isMine && (
                          seenByPartner
                            ? <CheckCheck className="w-3 h-3 text-sky-400" />
                            : <Check className="w-3 h-3 text-[var(--text-faint)]" />
                        )}
                      </div>
                    </div>
                  );
                })
              )}
              {partnerTyping && (
                <div className="text-[11px] text-emerald-400 font-medium px-2">
                  {PARTNERS[partner].name} is typing…
                </div>
              )}
              <div ref={endRef} />
            </div>

            {/* 1-Tap Quick Chips */}
            <div className="px-2.5 pt-2 pb-1 flex gap-1 overflow-x-auto border-t border-[var(--border)] bg-[var(--bg-elev)]/50">
              {QUICK_CHIPS.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => sendText(chip)}
                  className="shrink-0 px-2.5 py-1 rounded-full text-[10.5px] font-semibold bg-[var(--surface-2)] hover:bg-[var(--surface-hover)] border border-[var(--border)] cursor-pointer transition whitespace-nowrap"
                >
                  {chip}
                </button>
              ))}
            </div>

            {/* Input */}
            <form
              onSubmit={(e) => { e.preventDefault(); sendText(draft); }}
              className="flex items-center gap-1.5 p-2.5 border-t border-[var(--border)] bg-[var(--surface-2)]"
            >
              <input
                className="input-ui text-xs py-1.5 px-3 flex-1 rounded-full"
                placeholder={`Text ${PARTNERS[partner].name}...`}
                value={draft}
                onChange={(e) => {
                  setDraft(e.target.value);
                  if (e.target.value.trim()) emitTyping();
                }}
              />
              <button
                type="submit"
                disabled={!draft.trim()}
                className="btn-brand p-2 rounded-full cursor-pointer disabled:opacity-40"
                aria-label="Send message"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating Launcher Pill */}
      <button
        onClick={() => onToggleOpen(!open)}
        className="relative inline-flex items-center gap-2 px-3.5 py-2.5 rounded-full font-bold text-xs shadow-2xl border border-[var(--border-strong)] cursor-pointer transition hover:scale-[1.03]"
        style={{
          background: open ? "var(--surface-solid)" : "linear-gradient(135deg,#0ea5e9,#6366f1)",
          color: open ? "var(--text)" : "#fff"
        }}
        title="Quick small-talk chat"
      >
        {open ? <X className="w-4 h-4" /> : <MessageCircle className="w-4 h-4" />}
        <span>{open ? "Close Chat" : "Chat"}</span>
        {!open && unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-extrabold flex items-center justify-center bg-rose-500 text-white shadow">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>
    </div>
  );
}
