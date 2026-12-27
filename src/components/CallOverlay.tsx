import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ExternalLink,
  Maximize2,
  Mic,
  MicOff,
  Minimize2,
  Monitor,
  MonitorOff,
  Phone,
  PhoneOff,
  Video,
  VideoOff,
  X
} from "lucide-react";
import { PARTNERS } from "../data/curriculum";
import { buildBackupMeetUrl, type CallMode, type CallSnapshot } from "../lib/webrtc";
import type { PartnerId } from "../types";

function fmtTimer(startedAt: number | null, now: number) {
  if (!startedAt) return "00:00";
  const sec = Math.max(0, Math.floor((now - startedAt) / 1000));
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

/* ==================== TOPBAR AUDIO / VC BUTTONS ==================== */
export function CallHeaderButtons({
  partnerId,
  partnerOnline,
  inCall,
  onStartCall
}: {
  partnerId: PartnerId;
  partnerOnline: boolean;
  inCall: boolean;
  onStartCall: (peer: PartnerId, mode: CallMode) => void;
}) {
  const name = PARTNERS[partnerId].name;
  return (
    <div className="flex items-center gap-1">
      <button
        disabled={inCall}
        onClick={() => onStartCall(partnerId, "audio")}
        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full text-[11.5px] font-bold border transition cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
        style={
          partnerOnline && !inCall
            ? { background: "rgba(52,211,153,0.14)", borderColor: "rgba(52,211,153,0.45)", color: "#34d399" }
            : { background: "var(--surface-2)", borderColor: "var(--border)", color: "var(--text-muted)" }
        }
        title={`Start free Audio Call with ${name}`}
        aria-label={`Audio call ${name}`}
      >
        <Phone className="w-3.5 h-3.5" />
        <span className="hidden md:inline">Call</span>
      </button>
      <button
        disabled={inCall}
        onClick={() => onStartCall(partnerId, "video")}
        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full text-[11.5px] font-bold border transition cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
        style={
          partnerOnline && !inCall
            ? { background: "rgba(56,189,248,0.14)", borderColor: "rgba(56,189,248,0.45)", color: "#38bdf8" }
            : { background: "var(--surface-2)", borderColor: "var(--border)", color: "var(--text-muted)" }
        }
        title={`Start free Video Call with ${name}`}
        aria-label={`Video call ${name}`}
      >
        <Video className="w-3.5 h-3.5" />
        <span className="hidden md:inline">VC</span>
      </button>
    </div>
  );
}

/* ==================== INCOMING RING & FLOATING ACTIVE CALL WINDOW ==================== */
export function CallOverlay({
  snap,
  roomId,
  onAnswer,
  onDecline,
  onHangUp,
  onToggleMic,
  onToggleCam,
  onToggleScreen,
  onDismiss,
  onCallBack,
  onShareBackupRoom
}: {
  snap: CallSnapshot;
  roomId: string;
  onAnswer: (mode: CallMode) => void;
  onDecline: () => void;
  onHangUp: () => void;
  onToggleMic: () => void;
  onToggleCam: () => void;
  onToggleScreen: () => void;
  onDismiss: () => void;
  onCallBack?: (peer: PartnerId, mode: CallMode) => void;
  onShareBackupRoom?: (url: string) => void;
}) {
  const remoteVideoRef = useRef<HTMLVideoElement | null>(null);
  const localVideoRef = useRef<HTMLVideoElement | null>(null);
  const [size, setSize] = useState<"mini" | "normal" | "theater">("normal");
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (snap.phase !== "connected" || !snap.startedAt) return;
    const t = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, [snap.phase, snap.startedAt]);

  useEffect(() => {
    if (remoteVideoRef.current && snap.remoteStream) {
      if (remoteVideoRef.current.srcObject !== snap.remoteStream) {
        remoteVideoRef.current.srcObject = snap.remoteStream;
      }
      remoteVideoRef.current.play().catch(() => {});
    }
  }, [snap.remoteStream, size, snap.phase]);

  useEffect(() => {
    if (localVideoRef.current && snap.localStream) {
      if (localVideoRef.current.srcObject !== snap.localStream) {
        localVideoRef.current.srcObject = snap.localStream;
      }
      localVideoRef.current.play().catch(() => {});
    }
  }, [snap.localStream, size, snap.camOn, snap.screenOn]);

  // Auto-expand cleanly when partner starts screen-sharing so code is crisp!
  useEffect(() => {
    if (snap.remoteScreenOn && size === "mini") setSize("normal");
  }, [snap.remoteScreenOn, size]);

  if (snap.phase === "idle") return null;

  const peerId = snap.peer || "arman";
  const peerName = PARTNERS[peerId].name;
  const isB = peerId === "binit";
  const accent = isB ? "var(--binit)" : "var(--arman)";
  const hasRemoteVideo = Boolean(snap.remoteStream?.getVideoTracks().some((t) => t.readyState === "live")) && (snap.remoteCamOn || snap.remoteScreenOn);
  const backupUrl = buildBackupMeetUrl(roomId);

  /* ---- 1) INCOMING CALL POP-UP ---- */
  if (snap.phase === "ringing") {
    return (
      <AnimatePresence>
        <motion.div
          initial={{ opacity: 0, y: -20, scale: 0.94 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -20, scale: 0.94 }}
          className="fixed top-[72px] left-1/2 -translate-x-1/2 z-[60] w-[min(390px,calc(100vw-2rem))] rounded-2xl border p-4 bg-[var(--surface-solid)]/95 backdrop-blur-xl shadow-2xl space-y-3"
          style={{ borderColor: accent, boxShadow: "0 20px 60px rgba(0,0,0,0.6)" }}
        >
          <div className="flex items-center gap-3">
            <div className="relative">
              <span className="animate-ping absolute inset-0 rounded-full opacity-50" style={{ background: accent }} />
              <div
                className="relative w-12 h-12 rounded-full flex items-center justify-center font-extrabold text-base text-white"
                style={{ background: isB ? "linear-gradient(135deg,#0ea5e9,#38bdf8)" : "linear-gradient(135deg,#7c3aed,#a78bfa)" }}
              >
                {PARTNERS[peerId].initial}
              </div>
            </div>
            <div className="min-w-0 flex-1">
              <div className="font-extrabold text-sm">{peerName} is calling…</div>
              <div className="text-xs text-[var(--text-muted)]">
                {snap.mode === "video" ? "Incoming Video Call (P2P · Free)" : "Incoming Audio Call (P2P · Free)"}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <button
              onClick={() => onAnswer("audio")}
              className="inline-flex items-center justify-center gap-1 py-2 px-2 rounded-xl text-xs font-bold bg-emerald-500 hover:bg-emerald-400 text-slate-950 cursor-pointer"
            >
              <Phone className="w-3.5 h-3.5" /> Audio
            </button>
            <button
              onClick={() => onAnswer("video")}
              className="inline-flex items-center justify-center gap-1 py-2 px-2 rounded-xl text-xs font-bold bg-sky-500 hover:bg-sky-400 text-slate-950 cursor-pointer"
            >
              <Video className="w-3.5 h-3.5" /> Video
            </button>
            <button
              onClick={onDecline}
              className="inline-flex items-center justify-center gap-1 py-2 px-2 rounded-xl text-xs font-bold bg-rose-500 hover:bg-rose-400 text-white cursor-pointer"
            >
              <PhoneOff className="w-3.5 h-3.5" /> Decline
            </button>
          </div>
        </motion.div>
      </AnimatePresence>
    );
  }

  /* ---- 2) ENDED / MISSED / ERROR COMPACT CARD ---- */
  if (snap.phase === "ended" || snap.phase === "error") {
    return (
      <div
        className="fixed bottom-5 right-5 z-[60] w-[min(360px,calc(100vw-2rem))] rounded-2xl border bg-[var(--surface-solid)] shadow-2xl p-4 space-y-2.5"
        style={{
          borderColor:
            snap.phase === "error"
              ? "rgba(251,113,133,0.5)"
              : snap.missed
                ? "rgba(251,191,36,0.55)"
                : "var(--border-strong)"
        }}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="text-xs font-bold leading-snug" style={{ color: snap.phase === "error" ? "var(--rose)" : snap.missed ? "var(--amber)" : "var(--text)" }}>
            {snap.phase === "error" ? snap.error : snap.missed ? `📵 ${snap.notice || `Missed call from ${peerName}`}` : snap.notice || "Call ended"}
          </div>
          <button onClick={onDismiss} className="p-0.5 text-[var(--text-faint)] hover:text-[var(--text)] cursor-pointer shrink-0">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        {snap.missed && snap.peer && onCallBack && (
          <button
            onClick={() => { onDismiss(); onCallBack(snap.peer!, snap.mode); }}
            className="btn-brand inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer"
          >
            <Phone className="w-3.5 h-3.5" /> Call {peerName} Back
          </button>
        )}

        {snap.phase === "error" && (
          <div className="flex items-center gap-2 flex-wrap pt-0.5">
            <a
              href={backupUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-brand inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-[11px] font-bold"
            >
              Open Backup Room <ExternalLink className="w-3 h-3" />
            </a>
            {onShareBackupRoom && (
              <button
                onClick={() => { onShareBackupRoom(backupUrl); onDismiss(); }}
                className="px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-[var(--surface-2)] border border-[var(--border)] hover:bg-[var(--surface-hover)] cursor-pointer"
              >
                Send Link to {peerName}
              </button>
            )}
          </div>
        )}
      </div>
    );
  }

  /* ---- 3) ACTIVE / CALLING FLOATING WINDOW ---- */
  const widthClass =
    size === "theater"
      ? "fixed inset-4 sm:inset-8 z-[60] flex flex-col"
      : size === "mini"
        ? "fixed bottom-4 right-4 z-[60] w-[280px]"
        : "fixed bottom-4 right-4 z-[60] w-[min(380px,calc(100vw-2rem))]";

  return (
    <motion.div
      initial={{ opacity: 0, y: 20, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      className={`${widthClass} rounded-2xl border bg-[#070b14]/95 backdrop-blur-xl shadow-2xl overflow-hidden flex flex-col`}
      style={{ borderColor: snap.phase === "connected" ? "#34d399" : accent, boxShadow: "0 20px 60px rgba(0,0,0,0.65)" }}
    >
      {/* Hidden audio element ensures remote voice always plays even when minimized! */}
      <audio
        autoPlay
        playsInline
        ref={(el) => {
          if (el && snap.remoteStream && el.srcObject !== snap.remoteStream) {
            el.srcObject = snap.remoteStream;
            el.play().catch(() => {});
          }
        }}
      />

      {/* Header */}
      <div className="flex items-center justify-between gap-2 px-3 py-2 border-b border-white/10 bg-white/5 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <span
            className="w-2 h-2 rounded-full shrink-0"
            style={{ background: snap.phase === "connected" ? "#34d399" : "#fbbf24" }}
          />
          <span className="text-xs font-extrabold truncate text-white">{peerName}</span>
          <span className="text-[10.5px] font-mono text-slate-400 shrink-0">
            {snap.phase === "connected"
              ? fmtTimer(snap.startedAt, now)
              : snap.phase === "calling"
                ? "Calling…"
                : "Connecting…"}
          </span>
          {snap.remoteScreenOn && (
            <span className="text-[9.5px] font-bold px-1.5 py-0.5 rounded bg-sky-500/20 text-sky-300 shrink-0">
              Screen
            </span>
          )}
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <button
            onClick={() => setSize((s) => (s === "mini" ? "normal" : "mini"))}
            className="p-1 rounded hover:bg-white/10 text-slate-300 cursor-pointer"
            title={size === "mini" ? "Expand" : "Minimize"}
          >
            <Minimize2 className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => setSize((s) => (s === "theater" ? "normal" : "theater"))}
            className="p-1 rounded hover:bg-white/10 text-slate-300 cursor-pointer"
            title={size === "theater" ? "Exit large view" : "Large view (best for screen share)"}
          >
            <Maximize2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Stage (hidden when minimized) */}
      {size !== "mini" && (
        <div className={`relative bg-slate-950 flex items-center justify-center ${size === "theater" ? "flex-1 min-h-0" : "h-[220px]"}`}>
          <video
            ref={remoteVideoRef}
            autoPlay
            playsInline
            muted
            className={`w-full h-full ${snap.remoteScreenOn ? "object-contain" : "object-cover"} ${hasRemoteVideo ? "block" : "hidden"}`}
          />
          {!hasRemoteVideo && (
            <div className="flex flex-col items-center gap-2 text-center px-4">
              <div
                className={`w-16 h-16 rounded-full flex items-center justify-center font-extrabold text-xl text-white ${snap.phase !== "connected" ? "animate-pulse" : ""}`}
                style={{ background: isB ? "linear-gradient(135deg,#0ea5e9,#38bdf8)" : "linear-gradient(135deg,#7c3aed,#a78bfa)" }}
              >
                {PARTNERS[peerId].initial}
              </div>
              <div className="text-xs text-slate-300 font-semibold">
                {snap.phase === "calling"
                  ? `Ringing ${peerName}…`
                  : snap.phase === "connecting"
                    ? "Setting up peer-to-peer stream…"
                    : "Voice connected (cam off)"}
              </div>
              {snap.notice && <div className="text-[11px] text-amber-300">{snap.notice}</div>}
            </div>
          )}

          {/* Local PiP Preview */}
          {(snap.camOn || snap.screenOn) && (
            <video
              ref={localVideoRef}
              autoPlay
              playsInline
              muted
              className={`absolute bottom-2 right-2 rounded-lg border border-white/25 bg-black shadow-lg ${
                size === "theater" ? "w-44 h-28" : "w-24 h-16"
              } ${snap.screenOn ? "object-contain" : "object-cover scale-x-[-1]"}`}
            />
          )}
        </div>
      )}

      {/* Controls Bar */}
      <div className="flex items-center justify-between gap-2 px-3 py-2.5 bg-white/5 border-t border-white/10 shrink-0">
        <div className="flex items-center gap-1.5">
          <button
            onClick={onToggleMic}
            className={`p-2 rounded-xl cursor-pointer transition ${
              snap.micOn ? "bg-white/10 hover:bg-white/20 text-white" : "bg-rose-500/90 text-white"
            }`}
            title={snap.micOn ? "Mute Mic" : "Unmute Mic"}
          >
            {snap.micOn ? <Mic className="w-4 h-4" /> : <MicOff className="w-4 h-4" />}
          </button>
          <button
            onClick={onToggleCam}
            className={`p-2 rounded-xl cursor-pointer transition ${
              snap.camOn ? "bg-sky-500/90 text-slate-950" : "bg-white/10 hover:bg-white/20 text-white"
            }`}
            title={snap.camOn ? "Turn Camera Off" : "Turn Camera On"}
          >
            {snap.camOn ? <Video className="w-4 h-4" /> : <VideoOff className="w-4 h-4" />}
          </button>
          <button
            onClick={onToggleScreen}
            className={`p-2 rounded-xl cursor-pointer transition ${
              snap.screenOn ? "bg-emerald-500/90 text-slate-950" : "bg-white/10 hover:bg-white/20 text-white"
            }`}
            title={snap.screenOn ? "Stop Screen Share" : "Share Screen (VS Code / Jupyter)"}
          >
            {snap.screenOn ? <MonitorOff className="w-4 h-4" /> : <Monitor className="w-4 h-4" />}
          </button>
          <a
            href={backupUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="hidden sm:inline-flex items-center gap-1 px-2 py-2 rounded-xl bg-white/5 hover:bg-white/15 text-[10.5px] font-semibold text-slate-300"
            title="Backup free Jitsi room (if strict Wi-Fi blocks P2P)"
          >
            <ExternalLink className="w-3 h-3" /> Backup
          </a>
        </div>
        <button
          onClick={onHangUp}
          className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold cursor-pointer transition"
          title="End Call"
        >
          <PhoneOff className="w-4 h-4" /> End
        </button>
      </div>
    </motion.div>
  );
}
