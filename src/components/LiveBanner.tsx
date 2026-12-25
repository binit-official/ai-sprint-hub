import { AnimatePresence, motion } from "framer-motion";
import { Bell, X } from "lucide-react";
import { PARTNERS } from "../data/curriculum";
import { STATUS_META, type LiveEvent, type PresenceInfo, type StudyStatus } from "../lib/presence";
import type { PartnerId } from "../types";

function fmtAgo(iso: string) {
  try {
    const sec = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
    if (sec < 10) return "just now";
    if (sec < 60) return `${sec}s ago`;
    const min = Math.floor(sec / 60);
    if (min < 60) return `${min}m ago`;
    return `${Math.floor(min / 60)}h ago`;
  } catch {
    return "";
  }
}

/* ==================== TOPBAR PARTNER LIVE PILL ==================== */
export function PartnerPresencePill({
  partnerId,
  presence
}: {
  partnerId: PartnerId;
  presence?: PresenceInfo;
}) {
  const name = PARTNERS[partnerId].name;
  const meta = presence ? STATUS_META[presence.status] : null;

  if (!presence || !meta) {
    return (
      <div
        className="hidden lg:flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-[11.5px] font-semibold bg-[var(--surface-2)] border border-[var(--border)] text-[var(--text-faint)]"
        title={`${name} is currently offline`}
      >
        <span className="w-2 h-2 rounded-full bg-slate-500/70" />
        <span>{name} offline</span>
      </div>
    );
  }

  return (
    <div
      className="flex items-center gap-2 px-3 py-1.5 rounded-full text-[11.5px] font-bold border transition"
      style={{ background: meta.bg, borderColor: meta.color, color: meta.color }}
      title={`${name} is on ${presence.viewLabel} (${presence.dayCode})`}
    >
      <span className="relative flex h-2 w-2">
        {presence.status !== "idle" && presence.status !== "break" && (
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full opacity-75" style={{ background: meta.color }} />
        )}
        <span className="relative inline-flex rounded-full h-2 w-2" style={{ background: meta.color }} />
      </span>
      <span className="whitespace-nowrap">
        {meta.emoji} {name}: {meta.label}
        <span className="hidden xl:inline opacity-75 font-medium"> · {presence.dayCode}</span>
      </span>
    </div>
  );
}

/* ==================== SIDEBAR MY STATUS SELECTOR ==================== */
export function MyStatusSelector({
  status,
  onChange
}: {
  status: StudyStatus;
  onChange: (next: StudyStatus) => void;
}) {
  const choices: StudyStatus[] = ["studying", "building", "call", "break"];
  return (
    <div className="grid grid-cols-2 gap-1 mb-3">
      {choices.map((st) => {
        const meta = STATUS_META[st];
        const on = status === st;
        return (
          <button
            key={st}
            onClick={() => onChange(st)}
            className="flex items-center justify-center gap-1 py-1 px-1.5 rounded-lg text-[10.5px] font-bold cursor-pointer border transition"
            style={
              on
                ? { background: meta.bg, borderColor: meta.color, color: meta.color }
                : { background: "var(--surface-2)", borderColor: "var(--border)", color: "var(--text-faint)" }
            }
            title={`Set my live status to ${meta.label}`}
          >
            <span>{meta.emoji}</span>
            <span className="truncate">{st === "call" ? "Call?" : meta.label.replace("On a ", "")}</span>
          </button>
        );
      })}
    </div>
  );
}

/* ==================== FLOATING LIVE ACTIVITY POPUPS ==================== */
export function LivePopupStack({
  popups,
  onDismiss
}: {
  popups: LiveEvent[];
  onDismiss: (id: string) => void;
}) {
  return (
    <div className="fixed top-[72px] right-4 z-50 flex flex-col gap-2.5 w-[min(350px,calc(100vw-2rem))] pointer-events-none">
      <AnimatePresence>
        {popups.slice(0, 3).map((ev) => {
          const isB = ev.from === "binit";
          const accent = isB ? "var(--binit)" : "var(--arman)";
          return (
            <motion.div
              key={ev.id}
              initial={{ opacity: 0, x: 48, scale: 0.95 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: 48, scale: 0.95 }}
              transition={{ type: "spring", stiffness: 360, damping: 28 }}
              className="pointer-events-auto relative overflow-hidden rounded-2xl p-3.5 shadow-2xl border bg-[var(--surface-solid)]/95 backdrop-blur-xl flex items-start gap-3"
              style={{ borderColor: accent, boxShadow: `0 14px 36px rgba(0,0,0,0.48)` }}
            >
              <div
                className="w-9 h-9 rounded-full flex items-center justify-center text-xs font-extrabold text-white shrink-0"
                style={{ background: isB ? "linear-gradient(135deg,#0ea5e9,#38bdf8)" : "linear-gradient(135deg,#7c3aed,#a78bfa)" }}
              >
                {PARTNERS[ev.from].initial}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-xs font-extrabold leading-tight" style={{ color: accent }}>
                    {ev.title}
                  </span>
                  {ev.count && ev.count > 1 && (
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-white/10 text-[var(--text)]">
                      ×{ev.count}
                    </span>
                  )}
                </div>
                <div className="text-[12px] text-[var(--text)] mt-0.5 leading-snug">{ev.detail}</div>
                <div className="text-[10px] text-[var(--text-faint)] mt-1">{fmtAgo(ev.createdAt)}</div>
              </div>
              <button
                onClick={() => onDismiss(ev.id)}
                className="p-1 rounded-lg text-[var(--text-faint)] hover:text-[var(--text)] hover:bg-[var(--surface-hover)] cursor-pointer"
                aria-label="Dismiss notification"
              >
                <X className="w-3.5 h-3.5" />
              </button>
              <motion.div
                initial={{ scaleX: 1 }}
                animate={{ scaleX: 0 }}
                transition={{ duration: 6.5, ease: "linear" }}
                className="h-0.5 origin-left absolute bottom-0 left-0 right-0"
                style={{ background: accent, opacity: 0.7 }}
              />
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}

/* ==================== ACTIVITY BELL POPOVER ==================== */
export function ActivityBellButton({
  history,
  open,
  desktopPerm,
  onEnableDesktop,
  onToggle,
  onClear
}: {
  history: LiveEvent[];
  open: boolean;
  desktopPerm: NotificationPermission | "unsupported";
  onEnableDesktop: () => void;
  onToggle: () => void;
  onClear: () => void;
}) {
  return (
    <div className="relative">
      <button
        onClick={onToggle}
        className="relative p-2 rounded-full bg-[var(--surface-2)] hover:bg-[var(--surface-hover)] border border-[var(--border)] cursor-pointer transition"
        title="Partner Live Pop-ups & History"
        aria-label="Partner activity feed"
      >
        <Bell className="w-3.5 h-3.5 text-[var(--text-muted)]" />
        {history.length > 0 && (
          <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full text-[9.5px] font-bold flex items-center justify-center text-white bg-rose-500">
            {Math.min(9, history.length)}
          </span>
        )}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 6, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.96 }}
            className="fixed sm:absolute right-4 sm:right-0 top-[62px] sm:top-11 w-[min(330px,calc(100vw-2rem))] rounded-2xl border border-[var(--border-strong)] bg-[var(--surface-solid)] shadow-2xl overflow-hidden z-50"
          >
            <div className="flex items-center justify-between px-3.5 py-2.5 border-b border-[var(--border)]">
              <span className="text-xs font-extrabold">Live Pop-ups &amp; Activity</span>
              {history.length > 0 && (
                <button onClick={onClear} className="text-[11px] font-semibold text-[var(--text-faint)] hover:text-[var(--text)] cursor-pointer">
                  Clear
                </button>
              )}
            </div>
            {desktopPerm !== "unsupported" && (
              <div className="px-3.5 py-2 border-b border-[var(--border)] bg-[var(--surface-2)] flex items-center justify-between gap-2">
                <span className="text-[11px] text-[var(--text-muted)]">
                  {desktopPerm === "granted" ? "✓ Desktop pop-ups ON (even in VS Code!)" : desktopPerm === "denied" ? "Desktop pop-ups blocked in browser" : "Get pop-ups while coding in VS Code"}
                </span>
                {desktopPerm === "default" && (
                  <button
                    onClick={onEnableDesktop}
                    className="px-2 py-1 rounded-md text-[10.5px] font-bold btn-brand cursor-pointer shrink-0"
                  >
                    Enable
                  </button>
                )}
              </div>
            )}
            <div className="max-h-72 overflow-y-auto divide-y divide-[var(--border)]">
              {history.length === 0 ? (
                <div className="p-6 text-center text-xs text-[var(--text-faint)]">
                  Events pop up live on-screen (smartly rate-limited so refreshing won&apos;t spam!). Recent ones save here too.
                </div>
              ) : (
                history.slice(0, 20).map((ev) => (
                  <div key={ev.id} className="px-3.5 py-2.5 text-xs">
                    <div className="flex justify-between gap-2">
                      <strong style={{ color: ev.from === "binit" ? "var(--binit)" : "var(--arman)" }}>
                        {ev.title}{ev.count && ev.count > 1 ? ` ×${ev.count}` : ""}
                      </strong>
                      <span className="text-[10px] text-[var(--text-faint)] shrink-0">{fmtAgo(ev.createdAt)}</span>
                    </div>
                    <div className="text-[var(--text-muted)] mt-0.5 leading-snug">{ev.detail}</div>
                  </div>
                ))
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
