import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  BookOpen,
  Briefcase,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Command,
  HelpCircle,
  Laptop,
  LogOut,
  Map,
  Menu,
  MessageSquareText,
  Mic,
  Moon,
  Rocket,
  Settings,
  Sun,
  Timer,
  Upload,
  X
} from "lucide-react";
import { DAILY_STEPS, DAYS, PARTNERS } from "./data/curriculum";
import { clearSession, getSavedSession, saveSession } from "./lib/auth";
import {
  createDefaultState,
  loadLocalState,
  mergeWithDefaults,
  RealtimeRoom,
  saveLocalState,
  uid
} from "./lib/store";
import { buildSprintICS, daysUntilDate, formatShortDate, getAutoDayIndex } from "./lib/dates";
import type { ActivityLogEntry, BankTxKind, PartnerId, QuickChatMessage, SprintState, StudyCategory, StudyLogEntry, SyncStatus, ViewId } from "./types";
import { LoginScreen } from "./components/LoginScreen";
import { TodayView } from "./components/TodayView";
import { SlateView } from "./components/SlateView";
import { VscodeSetupView } from "./components/VscodeSetupView";
import { ProjectsView } from "./components/ProjectsView";
import { DoubtsView, TeachBackView, WorkView } from "./components/CollabViews";
import { JobsView, RoadmapView, StoriesView } from "./components/CareerViews";
import { CommandPalette } from "./components/CommandPalette";
import { AppModal, DoubtModal, MetricModal, ProofModal, SettingsModal } from "./components/Modals";
import { ActivityBellButton, LivePopupStack, MyStatusSelector, PartnerPresencePill } from "./components/LiveBanner";
import { CallHeaderButtons, CallOverlay } from "./components/CallOverlay";
import { QuickChatWidget } from "./components/QuickChatWidget";
import {
  computeElapsedSec,
  FocusLabView,
  loadActiveTimer,
  saveActiveTimer,
  TimerHeaderPill,
  type ActiveTimerState
} from "./components/FocusLabView";
import {
  BankBalanceHeaderPill,
  BankSmsStack,
  buildBankSmsText,
  type BankSmsAlert
} from "./components/BankView";
import {
  createDefaultBankState,
  getStreakMultiplier,
  isIncomingTx,
  PAY_RATES,
  playBankChime,
  pushBankTx
} from "./lib/bank";
import { BADGES, computePartnerStats, getActiveTitle } from "./lib/achievements";
import { computeHistoricalBest, computePartnerStreak, ensureStreakMeta, MAX_FREEZE_SHIELDS, STREAK_FREEZE_PRICE } from "./lib/streaks";
import { StreakHeaderPill } from "./components/StreakWidget";
import { generateBankRef } from "./lib/bank";
import { PET_TREATS, computeLivePetStats, ensurePartnerPets, getActiveScreenPets } from "./lib/pets";
import { ScreenPetsOverlay } from "./components/ScreenPetsOverlay";
import { WebRTCCallController, type CallSnapshot } from "./lib/webrtc";
import { loadGitHubToken, pollGitHubPRChanges } from "./lib/github";
import {
  BATCH_WINDOW_MS,
  getNotificationPermission,
  IDLE_AWAY_MS,
  isPresenceFresh,
  LiveCoStudyHub,
  loadClearedActivityAt,
  loadLastSeenActivityAt,
  loadSeenEventIds,
  playNotifyChime,
  PRESENCE_HEARTBEAT_MS,
  requestDesktopNotifications,
  saveClearedActivityAt,
  saveLastSeenActivityAt,
  saveSeenEventIds,
  showDesktopPopup,
  STATUS_META,
  type LiveEvent,
  type PresenceInfo,
  type StudyStatus
} from "./lib/presence";

const SLATE_TAG_LABEL: Record<string, string> = {
  update: "Update",
  blocker: "Blocker",
  idea: "Idea",
  ping: "Call / Ping",
  win: "Win"
};

function mergeActivityLogs(prevLog?: ActivityLogEntry[], remoteLog?: ActivityLogEntry[]): ActivityLogEntry[] {
  const map = new globalThis.Map<string, ActivityLogEntry>();
  for (const item of prevLog || []) if (item?.id) map.set(item.id, item);
  for (const item of remoteLog || []) if (item?.id) map.set(item.id, item);
  return Array.from(map.values())
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 40);
}

function mergeQuickChat(prev?: QuickChatMessage[], remote?: QuickChatMessage[]): QuickChatMessage[] {
  const map = new globalThis.Map<string, QuickChatMessage>();
  for (const m of prev || []) if (m?.id) map.set(m.id, m);
  for (const m of remote || []) if (m?.id) map.set(m.id, m);
  return Array.from(map.values())
    .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
    .slice(-100);
}

function mergeStudyLogs(prev?: StudyLogEntry[], remote?: StudyLogEntry[]): StudyLogEntry[] {
  const map = new globalThis.Map<string, StudyLogEntry>();
  for (const l of prev || []) if (l?.id) map.set(l.id, l);
  for (const l of remote || []) if (l?.id) map.set(l.id, l);
  return Array.from(map.values())
    .sort((a, b) => new Date(b.endedAt).getTime() - new Date(a.endedAt).getTime())
    .slice(0, 300);
}

function buildCombinedActivity(
  state: SprintState,
  ephemeral: LiveEvent[],
  clearedAt: string
): LiveEvent[] {
  const map = new globalThis.Map<string, LiveEvent>();
  const coveredSlateIds = new Set<string>();

  for (const ev of state.activityLog || []) {
    if (!ev?.id) continue;
    map.set(ev.id, ev);
    if (ev.sourceId) coveredSlateIds.add(ev.sourceId);
  }

  // Also synthesize any Shared Slate notes posted before activityLog existed (so zero notes are missed!)
  for (const m of state.slate.messages || []) {
    if (!m?.id || coveredSlateIds.has(m.id)) continue;
    const synthId = `slate_msg_${m.id}`;
    if (map.has(synthId)) continue;
    const label = SLATE_TAG_LABEL[m.tag] || "Note";
    map.set(synthId, {
      id: synthId,
      from: m.author,
      kind: "slate",
      title: `📌 ${PARTNERS[m.author].name} posted (${label})`,
      detail: m.text.slice(0, 120),
      targetView: "slate",
      sourceId: m.id,
      createdAt: m.createdAt
    });
  }

  for (const ev of ephemeral) {
    if (ev?.id && !map.has(ev.id)) map.set(ev.id, ev);
  }

  const cutoff = clearedAt ? new Date(clearedAt).getTime() : 0;
  return Array.from(map.values())
    .filter((ev) => !cutoff || new Date(ev.createdAt).getTime() > cutoff)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 40);
}

export function App() {
  const [state, setState] = useState<SprintState>(() => loadLocalState());
  const [sessionUser, setSessionUser] = useState<PartnerId | null>(() => getSavedSession());
  const [view, setView] = useState<ViewId>("today");
  const [openGHPRCount, setOpenGHPRCount] = useState(0);
  const lastPRPollRef = useRef(0);
  const activityLogRef = useRef(state.activityLog);
  activityLogRef.current = state.activityLog;
  const [mobileMenu, setMobileMenu] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [proofModal, setProofModal] = useState<{ dayId: string; partnerId: PartnerId } | null>(null);
  const [doubtModalDay, setDoubtModalDay] = useState<string | null>(null);
  const [appModalOpen, setAppModalOpen] = useState(false);
  const [metricModalOpen, setMetricModalOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>({ mode: "local", text: "Local" });
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [countdown, setCountdown] = useState("--h --m");

  const roomRef = useRef<RealtimeRoom>(new RealtimeRoom());
  const liveHubRef = useRef<LiveCoStudyHub>(new LiveCoStudyHub());
  const pushTimerRef = useRef<number | null>(null);
  const suppressRemoteRef = useRef(false);

  // Live Co-Study Presence & Activity Popup state (start as "online", never falsely "studying"!)
  const [myStatus, setMyStatus] = useState<StudyStatus>("online");
  const myStatusRef = useRef<StudyStatus>("online");
  myStatusRef.current = myStatus;
  const activeTimerRunningRef = useRef(false);
  const lastActivityRef = useRef(Date.now());
  const [othersPresence, setOthersPresence] = useState<Partial<Record<PartnerId, PresenceInfo>>>({});
  const [livePopups, setLivePopups] = useState<LiveEvent[]>([]);
  const [ephemeralEvents, setEphemeralEvents] = useState<LiveEvent[]>([]);
  const [bellOpen, setBellOpen] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const chatOpenRef = useRef(false);
  chatOpenRef.current = chatOpen;

  // Persistent Focus Timer (survives page navigation & tab reloads!)
  const [activeTimer, setActiveTimer] = useState<ActiveTimerState | null>(() => (sessionUser ? loadActiveTimer(sessionUser) : null));
  const [focusSubTab, setFocusSubTab] = useState<{ tab: "timer" | "bank" | "badges" | "pets"; nonce: number }>({ tab: "timer", nonce: 0 });
  const [activeFocusSubTab, setActiveFocusSubTab] = useState<"timer" | "bank" | "badges" | "pets">("timer");
  const [petMenuOpen, setPetMenuOpen] = useState(false);
  const [bankSmsAlerts, setBankSmsAlerts] = useState<BankSmsAlert[]>([]);
  const [timerNow, setTimerNow] = useState(() => Date.now());
  const elapsedSec = computeElapsedSec(activeTimer, timerNow);

  useEffect(() => {
    if (!sessionUser) { setActiveTimer(null); return; }
    setActiveTimer(loadActiveTimer(sessionUser));
  }, [sessionUser]);

  useEffect(() => {
    activeTimerRunningRef.current = Boolean(activeTimer?.running);
    if (!activeTimer?.running) return;
    setTimerNow(Date.now());
    const id = window.setInterval(() => setTimerNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [activeTimer?.running]);
  const [lastSeenAt, setLastSeenAt] = useState<string>(() => (sessionUser ? loadLastSeenActivityAt(sessionUser) : ""));
  const [clearedAt, setClearedAt] = useState<string>(() => (sessionUser ? loadClearedActivityAt(sessionUser) : ""));
  const seenIdsRef = useRef<Set<string>>(sessionUser ? loadSeenEventIds(sessionUser) : new Set());
  const [desktopPerm, setDesktopPerm] = useState<NotificationPermission | "unsupported">(() => getNotificationPermission());
  const soundEnabledRef = useRef(state.settings.soundEnabled);
  soundEnabledRef.current = state.settings.soundEnabled;

  // WebRTC Peer-to-Peer Audio / Video / Screen Share Call state
  const [callSnap, setCallSnap] = useState<CallSnapshot>({
    phase: "idle",
    mode: "audio",
    peer: null,
    callId: null,
    micOn: true,
    camOn: false,
    screenOn: false,
    remoteCamOn: false,
    remoteScreenOn: false,
    startedAt: null,
    notice: null,
    error: null,
    missed: false,
    localStream: null,
    remoteStream: null
  });
  const callCtrlRef = useRef<WebRTCCallController | null>(null);

  // Reload per-user notification read/seen cursors when switching accounts
  useEffect(() => {
    if (!sessionUser) return;
    seenIdsRef.current = loadSeenEventIds(sessionUser);
    setLastSeenAt(loadLastSeenActivityAt(sessionUser));
    setClearedAt(loadClearedActivityAt(sessionUser));
    setEphemeralEvents([]);
    setLivePopups([]);
    setBellOpen(false);
  }, [sessionUser]);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
  }, []);

  useEffect(() => {
    if (!toastMsg) return;
    const t = setTimeout(() => setToastMsg(null), 2600);
    return () => clearTimeout(t);
  }, [toastMsg]);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", state.settings.theme);
  }, [state.settings.theme]);

  const updateState = useCallback((fn: (draft: SprintState) => void, pushRemote = true) => {
    setState((prev) => {
      const next = structuredClone(prev);
      fn(next);
      next.updatedAt = new Date().toISOString();
      saveLocalState(next);
      if (pushRemote && !suppressRemoteRef.current && next.settings.supabaseUrl && next.settings.supabaseAnonKey && next.settings.roomId) {
        setSyncStatus({ mode: "syncing", text: "Syncing…" });
        if (pushTimerRef.current) window.clearTimeout(pushTimerRef.current);
        pushTimerRef.current = window.setTimeout(() => {
          roomRef.current.push(next)
            .then(() => setSyncStatus({ mode: "live", text: "Live" }))
            .catch(() => setSyncStatus({ mode: "error", text: "Sync err" }));
        }, 350);
      }
      return next;
    });
  }, []);

  const showLivePopup = useCallback((ev: LiveEvent) => {
    if (ev.kind === "chat" && chatOpenRef.current) return; // Silent when chat drawer is already open!

    const canBatch = ev.kind === "topic" || ev.kind === "program";
    const isChatReplace = ev.kind === "chat";
    const now = Date.now();
    let mergedAsBatch = false;

    setLivePopups((prev) => {
      if (prev.some((x) => x.id === ev.id)) return prev;
      if (isChatReplace) {
        const idx = prev.findIndex((x) => x.from === ev.from && x.kind === "chat");
        if (idx >= 0) {
          const existing = prev[idx];
          const nextCount = (existing.count || 1) + 1;
          const copy = [...prev];
          copy[idx] = { ...ev, count: nextCount };
          return copy;
        }
      }
      if (canBatch) {
        const idx = prev.findIndex(
          (x) => x.from === ev.from && x.kind === ev.kind && now - new Date(x.createdAt).getTime() < BATCH_WINDOW_MS
        );
        if (idx >= 0) {
          mergedAsBatch = true;
          const existing = prev[idx];
          const nextCount = (existing.count || 1) + 1;
          const updated: LiveEvent = {
            ...existing,
            title:
              ev.kind === "program"
                ? `💻 ${PARTNERS[ev.from].name} completed ${nextCount} programs`
                : `✅ ${PARTNERS[ev.from].name} covered ${nextCount} topics`,
            detail: `Latest: ${ev.detail}`,
            count: nextCount,
            createdAt: ev.createdAt
          };
          const copy = [...prev];
          copy[idx] = updated;
          return copy;
        }
      }
      return [ev, ...prev].slice(0, 3);
    });

    if (!mergedAsBatch) {
      playNotifyChime(soundEnabledRef.current);
      if (
        document.hidden ||
        ev.kind === "slate" ||
        ev.kind === "chat" ||
        ev.kind === "break" ||
        ev.kind === "swap" ||
        ev.kind === "pr" ||
        ev.kind === "nudge" ||
        ev.kind === "milestone" ||
        ev.kind === "test" ||
        ev.kind === "doubt" ||
        ev.kind === "proof" ||
        (ev.kind === "status" && ev.title.toLowerCase().includes("call"))
      ) {
        showDesktopPopup(ev);
      }
    }

    window.setTimeout(() => {
      setLivePopups((prev) => prev.filter((x) => x.id !== ev.id));
    }, 6500);
  }, []);

  const handleIncomingLive = useCallback((ev: LiveEvent) => {
    if (sessionUser) {
      if (seenIdsRef.current.has(ev.id)) return;
      seenIdsRef.current.add(ev.id);
      saveSeenEventIds(sessionUser, seenIdsRef.current);
    }

    const canBatch = ev.kind === "topic" || ev.kind === "program";
    const now = Date.now();
    setEphemeralEvents((prev) => {
      if (prev.some((x) => x.id === ev.id)) return prev;
      if (canBatch && prev.length > 0 && prev[0].from === ev.from && prev[0].kind === ev.kind && now - new Date(prev[0].createdAt).getTime() < BATCH_WINDOW_MS) {
        const nextCount = (prev[0].count || 1) + 1;
        return [{
          ...prev[0],
          title:
            ev.kind === "program"
              ? `💻 ${PARTNERS[ev.from].name} completed ${nextCount} programs`
              : `✅ ${PARTNERS[ev.from].name} covered ${nextCount} topics`,
          detail: `Latest: ${ev.detail}`,
          count: nextCount,
          createdAt: ev.createdAt
        }, ...prev.slice(1)];
      }
      return [ev, ...prev].slice(0, 30);
    });

    showLivePopup(ev);
  }, [sessionUser, showLivePopup]);

  const pushBankSms = useCallback((kind: BankTxKind, amount: number, title: string, ref: string, bal: number, wallet?: number) => {
    const accNo = (state.bank?.accounts?.[sessionUser || "binit"]?.accountNo) || (sessionUser === "arman" ? "7392" : "4821");
    const inc = isIncomingTx(kind) || kind === "atm_deposit";
    const id = uid("sms");
    setBankSmsAlerts((prev) => [
      { id, incoming: inc, text: buildBankSmsText(accNo, kind, amount, title, bal, wallet), ref, createdAt: new Date().toISOString() },
      ...prev
    ].slice(0, 2));
    playBankChime(soundEnabledRef.current, inc);
    window.setTimeout(() => {
      setBankSmsAlerts((prev) => prev.filter((x) => x.id !== id));
    }, 6500);
  }, [sessionUser, state.bank?.accounts]);

  const currentStreakRef = useRef(0);
  const curDayRef = useRef("P1");

  const awardBankCredit = useCallback((user: PartnerId, baseAmount: number, title: string, sourceKey?: string, applyMult = true) => {
    let created: { ref: string; amount: number; bal: number } | null = null;
    const mult = applyMult ? getStreakMultiplier(currentStreakRef.current) : 1;
    const finalAmt = Math.round(baseAmount * mult);
    if (finalAmt <= 0) return;

    updateState((s) => {
      const tx = pushBankTx(s, {
        user,
        kind: "credit",
        amount: finalAmt,
        title: mult > 1 ? `${title} (${mult}× streak)` : title,
        sourceKey
      });
      if (tx) created = { ref: tx.ref, amount: tx.amount, bal: tx.balanceAfter };
    });

    if (created && user === sessionUser) {
      const c = created as { ref: string; amount: number; bal: number };
      pushBankSms("credit", c.amount, title, c.ref, c.bal);
    }
  }, [updateState, sessionUser, pushBankSms]);

  const emitLive = useCallback((
    kind: LiveEvent["kind"],
    title: string,
    detail: string,
    targetView?: ViewId,
    sourceId?: string
  ) => {
    if (!sessionUser) return;
    const ev: LiveEvent = {
      id: uid("ev"),
      from: sessionUser,
      kind,
      title,
      detail,
      targetView,
      sourceId,
      createdAt: new Date().toISOString()
    };

    seenIdsRef.current.add(ev.id);
    saveSeenEventIds(sessionUser, seenIdsRef.current);

    // 1) Instant live delivery via Supabase Broadcast + BroadcastChannel
    liveHubRef.current.emit(ev);

    // 2) Persist important events to synced Supabase state.activityLog (never lost if partner is offline!)
    const isPersistent =
      kind !== "online" &&
      (kind !== "status" || title.toLowerCase().includes("call"));

    if (isPersistent) {
      const canBatch = kind === "topic" || kind === "program";
      updateState((s) => {
        if (!Array.isArray(s.activityLog)) s.activityLog = [];
        const top = s.activityLog[0];
        if (
          canBatch &&
          top &&
          top.from === ev.from &&
          top.kind === ev.kind &&
          Date.now() - new Date(top.createdAt).getTime() < BATCH_WINDOW_MS
        ) {
          const nextCount = (top.count || 1) + 1;
          s.activityLog[0] = {
            ...top,
            title:
              ev.kind === "program"
                ? `💻 ${PARTNERS[ev.from].name} completed ${nextCount} programs`
                : `✅ ${PARTNERS[ev.from].name} covered ${nextCount} topics`,
            detail: `Latest: ${ev.detail}`,
            count: nextCount,
            createdAt: ev.createdAt
          };
        } else {
          s.activityLog.unshift(ev);
          if (s.activityLog.length > 40) s.activityLog = s.activityLog.slice(0, 40);
        }
      });
    } else {
      // Keep ephemeral casual status changes in the sender's own bell too
      setEphemeralEvents((prev) => [ev, ...prev].slice(0, 30));
    }

    // 3) Automatic ₹ INR Sprint Bank Paychecks (idempotent per day/action!)
    // Note: Streak is strictly computed from REAL logged study time (≥15m/day in studyLogs) — never faked by PRs/bank credits!
    const dayBucket = curDayRef.current;
    if (kind === "topic") {
      awardBankCredit(sessionUser, PAY_RATES.topicDone, `Topic Covered (${dayBucket})`, `topic_${dayBucket}_${detail.slice(0, 40)}`);
    } else if (kind === "program") {
      awardBankCredit(sessionUser, PAY_RATES.programDone, `Program Completed (${dayBucket})`, `prog_${dayBucket}_${detail.slice(0, 40)}`);
    } else if (kind === "milestone" && !sourceId?.startsWith("badge_")) {
      awardBankCredit(sessionUser, 1000, `All Programs Bonus (${dayBucket})`, `mile_${dayBucket}`);
    } else if (kind === "verify" && title.includes("Understood")) {
      const teacher: PartnerId = sessionUser === "binit" ? "arman" : "binit";
      awardBankCredit(teacher, PAY_RATES.topicVerified, `Verified by ${PARTNERS[sessionUser].name} (${dayBucket})`);
    } else if (kind === "proof") {
      awardBankCredit(sessionUser, PAY_RATES.proofSubmitted, `Proof & Bug Log (${dayBucket})`, `proof_${dayBucket}`);
    } else if (kind === "test") {
      const pctMatch = /(\d+)%/.exec(detail);
      const pctVal = pctMatch ? Number(pctMatch[1]) : 50;
      const taker: PartnerId = title.includes("Arman") ? "arman" : "binit";
      if (pctVal >= 80) awardBankCredit(taker, PAY_RATES.testPass80, `Daily Test Ace ${pctVal}% (${dayBucket})`, `test_${dayBucket}_${taker}`);
      else if (pctVal >= 50) awardBankCredit(taker, PAY_RATES.testPass50, `Daily Test Pass ${pctVal}% (${dayBucket})`, `test_${dayBucket}_${taker}`);
    } else if (kind === "pr" && title.includes("Merged")) {
      awardBankCredit(sessionUser, PAY_RATES.prMerged, `PR Merged on GitHub`, sourceId || `pr_merge_${Date.now()}`);
    }
  }, [sessionUser, updateState, awardBankCredit]);

  const combinedActivity = useMemo(
    () => buildCombinedActivity(state, ephemeralEvents, clearedAt),
    [state, ephemeralEvents, clearedAt]
  );

  // Guaranteed offline-proof catch-up: any unseen partner event arriving via Supabase DB sync pops up ONCE!
  useEffect(() => {
    if (!sessionUser) return;
    const now = Date.now();
    const unseenPartner = combinedActivity.filter((ev) => {
      if (ev.from === sessionUser) return false;
      if (seenIdsRef.current.has(ev.id)) return false;
      return true;
    });
    if (unseenPartner.length === 0) return;

    // Mark ALL unseen IDs as seen immediately so refreshes never replay pop-ups!
    for (const ev of unseenPartner) seenIdsRef.current.add(ev.id);
    saveSeenEventIds(sessionUser, seenIdsRef.current);

    // Pop up at most the 2 newest recent items (prevents popup floods after being offline for days)
    const highPriorityKinds = new Set(["slate", "chat", "break", "swap", "pr", "nudge", "doubt", "proof", "test", "milestone", "verify", "status"]);
    const toPopup = unseenPartner
      .filter((ev) => {
        const ageMs = now - new Date(ev.createdAt).getTime();
        if (highPriorityKinds.has(ev.kind)) return ageMs < 24 * 60 * 60 * 1000;
        return ageMs < 10 * 60 * 1000;
      })
      .slice(0, 2)
      .reverse();

    toPopup.forEach((ev) => showLivePopup(ev));
  }, [sessionUser, combinedActivity, showLivePopup]);

  const unreadCount = useMemo(() => {
    if (!sessionUser) return 0;
    const seenCutoff = lastSeenAt ? new Date(lastSeenAt).getTime() : 0;
    return combinedActivity.filter(
      (ev) => ev.from !== sessionUser && new Date(ev.createdAt).getTime() > seenCutoff
    ).length;
  }, [sessionUser, combinedActivity, lastSeenAt]);

  const handleSelectLiveEvent = useCallback((ev: LiveEvent) => {
    if (ev.kind === "chat") {
      setChatOpen(true);
    } else if (ev.kind === "pr") {
      setView("work");
    } else if (ev.targetView) {
      setView(ev.targetView);
    }
    setLivePopups((prev) => prev.filter((x) => x.id !== ev.id));
    setBellOpen(false);
    if (sessionUser) {
      const nowIso = new Date().toISOString();
      setLastSeenAt(nowIso);
      saveLastSeenActivityAt(sessionUser, nowIso);
    }
  }, [sessionUser]);

  // Auto-connect Supabase on startup if saved
  useEffect(() => {
    const { supabaseUrl, supabaseAnonKey, roomId } = state.settings;
    if (!supabaseUrl || !supabaseAnonKey || !roomId) return;
    roomRef.current.connect(
      supabaseUrl,
      supabaseAnonKey,
      roomId,
      state,
      (remote) => {
        suppressRemoteRef.current = true;
        setState((prev) => {
          const merged = mergeWithDefaults(
            {
              ...remote,
              activityLog: mergeActivityLogs(prev.activityLog, remote.activityLog),
              quickChat: mergeQuickChat(prev.quickChat, remote.quickChat),
              studyLogs: mergeStudyLogs(prev.studyLogs, remote.studyLogs),
              quickChatSeenAt: {
                ...(prev.quickChatSeenAt || {}),
                ...(remote.quickChatSeenAt || {})
              },
              settings: {
                ...prev.settings,
                sprintStartDate: remote.settings?.sprintStartDate ?? prev.settings.sprintStartDate,
                teachBackTime: remote.settings?.teachBackTime ?? prev.settings.teachBackTime
              }
            },
            { preserveCurrentDay: true }
          );
          saveLocalState(merged);
          return merged;
        });
        suppressRemoteRef.current = false;
      },
      (mode, text) => setSyncStatus({ mode, text })
    );
    return () => { roomRef.current.disconnect(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const selectDay = useCallback((idx: number) => {
    const clamped = Math.max(0, Math.min(DAYS.length - 1, idx));
    // Local-only navigation: never triggers a Supabase echo or hijacks partner's view!
    updateState((s) => { s.settings.currentDayIndex = clamped; }, false);
  }, [updateState]);

  // Keyboard shortcuts: Ctrl/Cmd+K, [ / ]
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      const typing = tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCmdOpen((o) => !o);
      } else if (!typing && e.key === "[") {
        selectDay(state.settings.currentDayIndex - 1);
      } else if (!typing && e.key === "]") {
        selectDay(state.settings.currentDayIndex + 1);
      } else if (e.altKey && (e.key === "p" || e.key === "P")) {
        e.preventDefault();
        const curUser = sessionUser || state.settings.activeUser;
        const owned = state.pets?.[curUser]?.ownedPets || [];
        if (owned.length === 0) return;
        const anyOut = owned.some((p) => p.location === "screen");
        updateState((s) => {
          const ps = ensurePartnerPets(s, curUser);
          ps.ownedPets.forEach((p) => { p.location = anyOut ? "house" : "screen"; });
        });
        showToast(anyOut ? "All pets sent to Pet House 🏠" : "All pets brought out to your screen 🐾");
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selectDay, state.settings.currentDayIndex, sessionUser, state.settings.activeUser, state.pets, updateState, showToast]);

  // Countdown to tonight's Teach-Back
  useEffect(() => {
    const tick = () => {
      const [hh, mm] = (state.settings.teachBackTime || "21:00").split(":").map(Number);
      const now = new Date();
      const target = new Date();
      target.setHours(hh || 21, mm || 0, 0, 0);
      if (target <= now) target.setDate(target.getDate() + 1);
      const sec = Math.floor((target.getTime() - now.getTime()) / 1000);
      setCountdown(`${String(Math.floor(sec / 3600)).padStart(2, "0")}h ${String(Math.floor((sec % 3600) / 60)).padStart(2, "0")}m`);
    };
    tick();
    const id = setInterval(tick, 30000);
    return () => clearInterval(id);
  }, [state.settings.teachBackTime]);

  const curDay = DAYS[Math.max(0, Math.min(DAYS.length - 1, state.settings.currentDayIndex))];
  curDayRef.current = curDay.code;

  // Smart Streak (auto-credits real work, supports Freeze Shields & Break days!)
  const streakInfo = useMemo(
    () => computePartnerStreak(state, sessionUser || state.settings.activeUser),
    [state, sessionUser]
  );
  const currentStreak = streakInfo.current;
  currentStreakRef.current = currentStreak;

  // One-time cleanup of old credit-based fake streaks + refund wrongly consumed complimentary Freeze Shield!
  useEffect(() => {
    if (!sessionUser) return;
    const needsReconcile =
      !state.streaks?.binit?.reconciledV2 || !state.streaks?.arman?.reconciledV2;
    if (!needsReconcile) return;

    updateState((s) => {
      (["binit", "arman"] as PartnerId[]).forEach((pid) => {
        const m = ensureStreakMeta(s, pid);
        if (m.reconciledV2) return;
        const realActive = computePartnerStreak({ ...s, streaks: { ...s.streaks, [pid]: { ...m, reconciledV2: true, frozenDates: [] } } }, pid).activeDates;
        m.activeDates = [];
        m.frozenDates = [];
        m.freezesAvailable = Math.max(1, m.freezesAvailable);
        m.bestStreak = computeHistoricalBest(realActive, []);
        m.lastRewardMilestone = 0;
        m.reconciledV2 = true;
      });
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionUser, state.streaks?.binit?.reconciledV2, state.streaks?.arman?.reconciledV2]);

  // Auto-apply Streak Freeze Shield if yesterday was missed + grant +1 free Shield every 7d
  useEffect(() => {
    if (!sessionUser) return;
    const meta = state.streaks?.[sessionUser];
    if (!meta || !meta.reconciledV2) return;

    const now = new Date();
    const yest = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
    const yestISO = `${yest.getFullYear()}-${String(yest.getMonth() + 1).padStart(2, "0")}-${String(yest.getDate()).padStart(2, "0")}`;

    const needsBestUpdate = streakInfo.best > (meta.bestStreak || 0);
    const milestone = Math.floor(streakInfo.current / 7) * 7;
    const earnsFreeze = milestone >= 7 && milestone > (meta.lastRewardMilestone || 0) && meta.freezesAvailable < MAX_FREEZE_SHIELDS;
    const canAutoFreeze =
      !streakInfo.activeDates.has(yestISO) &&
      !(meta.frozenDates || []).includes(yestISO) &&
      meta.freezesAvailable > 0 &&
      streakInfo.activeDates.size > 0 &&
      (() => {
        const twoDaysAgo = new Date(yest);
        twoDaysAgo.setDate(twoDaysAgo.getDate() - 1);
        const tdaISO = `${twoDaysAgo.getFullYear()}-${String(twoDaysAgo.getMonth() + 1).padStart(2, "0")}-${String(twoDaysAgo.getDate()).padStart(2, "0")}`;
        return streakInfo.activeDates.has(tdaISO) || (meta.frozenDates || []).includes(tdaISO);
      })();

    if (!needsBestUpdate && !earnsFreeze && !canAutoFreeze) return;

    updateState((s) => {
      const m = ensureStreakMeta(s, sessionUser);
      if (streakInfo.best > m.bestStreak) m.bestStreak = streakInfo.best;
      if (earnsFreeze) {
        m.freezesAvailable = Math.min(MAX_FREEZE_SHIELDS, m.freezesAvailable + 1);
        m.lastRewardMilestone = milestone;
      }
      if (canAutoFreeze) {
        m.freezesAvailable = Math.max(0, m.freezesAvailable - 1);
        m.frozenDates.push(yestISO);
      }
    });
    if (canAutoFreeze) showToast("🧊 Streak Freeze Shield saved yesterday's streak!");
    else if (earnsFreeze) showToast(`🧊 Earned a free Streak Freeze Shield (${milestone}d milestone)!`);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionUser, streakInfo.current, streakInfo.best, streakInfo.activeDates.size, state.streaks?.[sessionUser || "binit"]?.reconciledV2]);

  const stats = useMemo(() => {
    const total = DAYS.length * DAILY_STEPS.length;
    let bDone = 0, aDone = 0, proofs = 0, bugs = 0;
    DAYS.forEach((d) => {
      const ds = state.days[d.id];
      DAILY_STEPS.forEach((st) => {
        if (ds.checklist.binit[st.id]) bDone++;
        if (ds.checklist.arman[st.id]) aDone++;
      });
      if (ds.proofs.binit) { proofs++; if (ds.proofs.binit.bugHit?.trim()) bugs++; }
      if (ds.proofs.arman) { proofs++; if (ds.proofs.arman.bugHit?.trim()) bugs++; }
    });
    bugs += (state.starBugs || []).length;
    const d21Idx = DAYS.findIndex((d) => d.id === "D21");
    const daysLeft = daysUntilDate(state.settings.sprintStartDate, d21Idx);
    return {
      bPct: Math.round((bDone / total) * 100),
      aPct: Math.round((aDone / total) * 100),
      allPct: Math.round(((bDone + aDone) / (total * 2)) * 100),
      proofs,
      bugs,
      openDoubts: state.doubts.filter((d) => d.status !== "resolved").length,
      daysLeft
    };
  }, [state]);

  // Keep activeUser strictly synced to the logged-in account
  useEffect(() => {
    if (sessionUser && state.settings.activeUser !== sessionUser) {
      updateState((s) => { s.settings.activeUser = sessionUser; }, false);
    }
  }, [sessionUser, state.settings.activeUser, updateState]);

  // Connect Live Co-Study Presence + Activity Broadcast whenever logged in or Supabase connects
  useEffect(() => {
    if (!sessionUser) {
      liveHubRef.current.disconnect();
      setOthersPresence({});
      return;
    }
    const client = roomRef.current.getClient();
    const viewLabel = view === "today" ? `Today (${curDay.code})` : view.charAt(0).toUpperCase() + view.slice(1);
    liveHubRef.current.connect(
      client,
      state.settings.roomId || "binit-arman-2026",
      sessionUser,
      { user: sessionUser, status: myStatus, viewLabel, dayCode: curDay.code, updatedAt: new Date().toISOString() },
      (others) => setOthersPresence((prev) => ({ ...prev, ...others })),
      handleIncomingLive,
      {
        from: sessionUser,
        kind: "online",
        title: `${PARTNERS[sessionUser].name} is online!`,
        detail: `Just jumped in on ${curDay.code} (${STATUS_META[myStatus].label}).`
      }
    );
    return () => { liveHubRef.current.disconnect(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionUser, syncStatus.mode === "live", state.settings.roomId]);

  // Keep WebRTC sound setting synced
  useEffect(() => {
    callCtrlRef.current?.setSoundEnabled(state.settings.soundEnabled);
  }, [state.settings.soundEnabled]);

  // Initialize & connect WebRTC Call signaling over existing Supabase Realtime
  useEffect(() => {
    if (!sessionUser) {
      callCtrlRef.current?.destroy();
      callCtrlRef.current = null;
      return;
    }
    if (!callCtrlRef.current) {
      callCtrlRef.current = new WebRTCCallController(
        (snap) => setCallSnap(snap),
        {
          onIncomingAlert: (from, mode) => {
            showDesktopPopup({
              id: `ring_${Date.now()}`,
              from,
              kind: "status",
              title: `📞 ${PARTNERS[from].name} is calling!`,
              detail: mode === "video" ? "Incoming Video Call — click to answer!" : "Incoming Audio Call — click to answer!",
              createdAt: new Date().toISOString()
            });
          },
          onMissedCall: (peer, mode, dir) => {
            const label = mode === "video" ? "Video Call" : "Audio Call";
            const timeStr = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
            if (dir === "in") {
              showToast(`📵 Missed ${label} from ${PARTNERS[peer].name} (${timeStr})`);
            } else {
              // Persist ONLY the final Missed Call outcome (never stale "Ringing…"!)
              emitLive(
                "status",
                `📵 Missed ${label} from ${PARTNERS[sessionUser].name}`,
                `Called at ${timeStr} while on ${curDay.code} — ping back when free!`,
                "today"
              );
            }
          }
        }
      );
      callCtrlRef.current.setSoundEnabled(soundEnabledRef.current);
    }
    callCtrlRef.current.connect(
      roomRef.current.getClient(),
      state.settings.roomId || "binit-arman-2026",
      sessionUser
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionUser, syncStatus.mode === "live", state.settings.roomId]);

  useEffect(() => {
    return () => {
      callCtrlRef.current?.destroy();
      callCtrlRef.current = null;
    };
  }, []);

  // Update presence live when user changes status, view, or day
  useEffect(() => {
    if (!sessionUser) return;
    const viewLabel = view === "today" ? `Today (${curDay.code})` : view.charAt(0).toUpperCase() + view.slice(1);
    liveHubRef.current.updatePresence({
      user: sessionUser,
      status: myStatus,
      viewLabel,
      dayCode: curDay.code,
      updatedAt: new Date().toISOString()
    });
  }, [sessionUser, myStatus, view, curDay.code]);

  // Automatic background GitHub PR watcher (works on ANY page, zero backend needed!)
  useEffect(() => {
    const repo = state.settings.githubRepo?.trim();
    if (!sessionUser || !repo) return;
    const token = loadGitHubToken();
    const intervalMs = token ? 90_000 : 300_000; // ETag 304 + 5m unauth interval => never hits 60/hr limit!

    const runPoll = async (force = false) => {
      if (document.hidden && !force) return;
      if (!force && Date.now() - lastPRPollRef.current < 30_000) return;
      lastPRPollRef.current = Date.now();
      const res = await pollGitHubPRChanges(repo, token);
      if (!res.ok) return;
      setOpenGHPRCount(res.openCount);

      for (const al of res.alerts) {
        // Avoid duplicating an alert already logged in Supabase by the other partner!
        const alreadyLogged = (activityLogRef.current || []).some((e) => e.sourceId === al.sig);
        if (alreadyLogged) continue;

        const title =
          al.event === "opened"
            ? `🔀 New PR #${al.prNumber} opened by @${al.authorLogin}`
            : al.event === "merged"
              ? `🟣 PR #${al.prNumber} Merged on GitHub!`
              : al.event === "approved"
                ? `✅ PR #${al.prNumber} Approved on GitHub`
                : `⚠️ Changes requested on PR #${al.prNumber}`;

        emitLive("pr", title, al.title, "work", al.sig);
        // Also pop up directly on THIS screen since GitHub is external!
        showLivePopup({
          id: `gh_${al.sig}`,
          from: sessionUser === "binit" ? "arman" : "binit",
          kind: "pr",
          title,
          detail: al.title,
          targetView: "work",
          sourceId: al.sig,
          createdAt: new Date().toISOString()
        });
      }
    };

    runPoll(true);
    const id = window.setInterval(() => runPoll(false), intervalMs);
    const onVis = () => { if (!document.hidden) runPoll(false); };
    document.addEventListener("visibilitychange", onVis);
    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [sessionUser, state.settings.githubRepo, emitLive, showLivePopup]);

  // Presence heartbeat (every 20s while active) + stale receiver sweeper + unload cleanup!
  useEffect(() => {
    if (!sessionUser) return;
    const pushPresenceNow = (st: StudyStatus) => {
      const viewLabel = view === "today" ? `Today (${curDay.code})` : view.charAt(0).toUpperCase() + view.slice(1);
      liveHubRef.current.updatePresence({
        user: sessionUser,
        status: st,
        viewLabel,
        dayCode: curDay.code,
        updatedAt: new Date().toISOString()
      });
    };

    const hb = window.setInterval(() => {
      if (document.hidden && !activeTimerRunningRef.current) return;
      // Drop idle users from "studying" -> "idle" if no interaction for 3+ min and no running timer
      if (
        !activeTimerRunningRef.current &&
        myStatusRef.current !== "break" &&
        myStatusRef.current !== "idle" &&
        Date.now() - lastActivityRef.current > IDLE_AWAY_MS
      ) {
        setMyStatus("idle");
        pushPresenceNow("idle");
        return;
      }
      pushPresenceNow(myStatusRef.current);
    }, PRESENCE_HEARTBEAT_MS);

    // Clear stale partner presence entries if heartbeat expires (> 55s)
    const sweeper = window.setInterval(() => {
      setOthersPresence((prev) => {
        let changed = false;
        const next: Partial<Record<PartnerId, PresenceInfo>> = {};
        (["binit", "arman"] as PartnerId[]).forEach((pid) => {
          const info = prev[pid];
          if (info && isPresenceFresh(info)) next[pid] = info;
          else if (info) changed = true;
        });
        return changed ? next : prev;
      });
    }, 15_000);

    const onUserActivity = () => {
      lastActivityRef.current = Date.now();
      if (!document.hidden && myStatusRef.current === "idle") {
        setMyStatus(activeTimerRunningRef.current ? "studying" : "online");
      }
    };
    const onUnload = () => { liveHubRef.current.announceLeave(); };

    window.addEventListener("pointerdown", onUserActivity, { passive: true });
    window.addEventListener("keydown", onUserActivity, { passive: true });
    window.addEventListener("scroll", onUserActivity, { passive: true });
    window.addEventListener("pagehide", onUnload);
    window.addEventListener("beforeunload", onUnload);
    return () => {
      window.clearInterval(hb);
      window.clearInterval(sweeper);
      window.removeEventListener("pointerdown", onUserActivity);
      window.removeEventListener("keydown", onUserActivity);
      window.removeEventListener("scroll", onUserActivity);
      window.removeEventListener("pagehide", onUnload);
      window.removeEventListener("beforeunload", onUnload);
    };
  }, [sessionUser, view, curDay.code]);

  // Auto-switch status to Away when browser tab is hidden (unless Break or active Timer)
  useEffect(() => {
    if (!sessionUser) return;
    const onVis = () => {
      if (document.hidden) {
        if (activeTimerRunningRef.current || myStatusRef.current === "break") return;
        setMyStatus("idle");
        const viewLabel = view === "today" ? `Today (${curDay.code})` : view.charAt(0).toUpperCase() + view.slice(1);
        liveHubRef.current.updatePresence({
          user: sessionUser,
          status: "idle",
          viewLabel,
          dayCode: curDay.code,
          updatedAt: new Date().toISOString()
        });
      } else {
        lastActivityRef.current = Date.now();
        setMyStatus((prev) => (prev === "idle" ? (activeTimerRunningRef.current ? "studying" : "online") : prev));
      }
    };
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, [sessionUser, view, curDay.code]);

  const handleStartTimer = useCallback((cfg: { mode: "stopwatch" | "pomodoro"; targetMin: number; dayId: string; category: StudyCategory; note: string }) => {
    if (!sessionUser) return;
    const now = Date.now();
    const next: ActiveTimerState = {
      running: true,
      mode: cfg.mode,
      targetMin: cfg.targetMin,
      accumulatedSec: 0,
      segmentStartedAt: now,
      firstStartedAt: new Date(now).toISOString(),
      dayId: cfg.dayId,
      category: cfg.category,
      note: cfg.note
    };
    saveActiveTimer(sessionUser, next);
    setActiveTimer(next);
    setTimerNow(now);
    setMyStatus("studying");
    emitLive("status", `⏱️ ${PARTNERS[sessionUser].name} started studying (${cfg.category})`, cfg.note.trim() || `${cfg.mode === "pomodoro" ? `${cfg.targetMin}m Deep Work` : "Focus Stopwatch"}`, "focus");
    showToast(`Timer started — ${cfg.category}!`);
  }, [sessionUser, emitLive, showToast]);

  const handleTogglePauseTimer = useCallback(() => {
    if (!sessionUser || !activeTimer) return;
    const now = Date.now();
    const next: ActiveTimerState = activeTimer.running
      ? { ...activeTimer, running: false, accumulatedSec: computeElapsedSec(activeTimer, now), segmentStartedAt: null }
      : { ...activeTimer, running: true, segmentStartedAt: now };
    saveActiveTimer(sessionUser, next);
    setActiveTimer(next);
    setTimerNow(now);
  }, [sessionUser, activeTimer]);

  const handleStopAndSaveTimer = useCallback(() => {
    if (!sessionUser || !activeTimer) return;
    const totalSec = computeElapsedSec(activeTimer, Date.now());
    if (totalSec < 60) {
      saveActiveTimer(sessionUser, null);
      setActiveTimer(null);
      showToast("Session under 1 min wasn't saved (anti-spam).");
      return;
    }
    const entry: StudyLogEntry = {
      id: uid("slg"),
      user: sessionUser,
      dayId: activeTimer.dayId,
      category: activeTimer.category,
      note: activeTimer.note.trim() || `${activeTimer.category} focus session`,
      mode: activeTimer.mode,
      durationSec: totalSec,
      startedAt: activeTimer.firstStartedAt,
      endedAt: new Date().toISOString()
    };
    updateState((s) => {
      if (!Array.isArray(s.studyLogs)) s.studyLogs = [];
      s.studyLogs.unshift(entry);
    });
    saveActiveTimer(sessionUser, null);
    setActiveTimer(null);
    const mins = Math.round(totalSec / 60);
    emitLive("status", `✅ ${PARTNERS[sessionUser].name} logged ${mins}m (${activeTimer.category})`, entry.note, "focus");
    if (mins >= 5) {
      const studyPay = mins * PAY_RATES.studyPerMin + (activeTimer.mode === "pomodoro" && activeTimer.targetMin >= 50 && mins >= 45 ? PAY_RATES.pomodoro50Bonus : 0);
      awardBankCredit(sessionUser, studyPay, `Deep Work (${mins}m · ${activeTimer.category})`, `study_${entry.id}`);
    }
    showToast(`Saved ${mins}m study session!`);
  }, [sessionUser, activeTimer, updateState, emitLive, awardBankCredit, showToast]);

  const handleDiscardTimer = useCallback(() => {
    if (!sessionUser) return;
    saveActiveTimer(sessionUser, null);
    setActiveTimer(null);
    showToast("Timer discarded.");
  }, [sessionUser, showToast]);

  const handleUpdateTimerMeta = useCallback((patch: Partial<Pick<ActiveTimerState, "dayId" | "category" | "note">>) => {
    if (!sessionUser || !activeTimer) return;
    const next = { ...activeTimer, ...patch };
    saveActiveTimer(sessionUser, next);
    setActiveTimer(next);
  }, [sessionUser, activeTimer]);

  // Notify once when a Pomodoro countdown reaches 00:00
  useEffect(() => {
    if (!activeTimer?.running || activeTimer.mode !== "pomodoro") return;
    if (elapsedSec >= activeTimer.targetMin * 60) {
      playNotifyChime(soundEnabledRef.current);
      if (sessionUser) {
        showDesktopPopup({
          id: `pomo_${Date.now()}`,
          from: sessionUser,
          kind: "status",
          title: `⏱️ ${activeTimer.targetMin}m Deep Work Done!`,
          detail: `Click Stop & Save to log your ${activeTimer.category} session.`,
          createdAt: new Date().toISOString()
        });
      }
      handleStopAndSaveTimer();
    }
  }, [activeTimer, elapsedSec, sessionUser, handleStopAndSaveTimer]);

  const navItems: { id: ViewId; label: string; icon: React.ReactNode; badge?: string | number; warn?: boolean }[] = [
    { id: "today", label: "Today", icon: <Calendar className="w-4 h-4" />, badge: curDay.code.replace("Day ", "D") },
    { id: "focus", label: "Focus Lab", icon: <Timer className="w-4 h-4" />, badge: activeTimer?.running ? "LIVE" : undefined, warn: Boolean(activeTimer?.running) },
    { id: "setup", label: "VS Code & Jupyter", icon: <Laptop className="w-4 h-4" />, badge: "16" },
    { id: "slate", label: "Shared Slate", icon: <MessageSquareText className="w-4 h-4" />, badge: state.slate.messages.length, warn: state.slate.messages.some((m) => m.pinned && m.tag === "blocker") },
    { id: "projects", label: "Projects & Agents", icon: <Rocket className="w-4 h-4" />, badge: 6 },
    { id: "work", label: "Share Work", icon: <Upload className="w-4 h-4" />, badge: openGHPRCount > 0 ? `${openGHPRCount} PR` : stats.proofs, warn: openGHPRCount > 0 },
    { id: "doubts", label: "Doubts", icon: <HelpCircle className="w-4 h-4" />, badge: stats.openDoubts, warn: stats.openDoubts > 0 },
    { id: "teachback", label: "Teach-Back", icon: <Mic className="w-4 h-4" /> },
    { id: "roadmap", label: "Roadmap", icon: <Map className="w-4 h-4" /> },
    { id: "stories", label: "STAR Bugs", icon: <BookOpen className="w-4 h-4" />, badge: stats.bugs },
    { id: "jobs", label: "Job Hub", icon: <Briefcase className="w-4 h-4" />, badge: state.applications.length }
  ];

  const active = sessionUser || state.settings.activeUser;
  const activeTitle = useMemo(() => getActiveTitle(state, active), [state, active]);

  // Auto-unlock badges watcher (fires confetti + partner broadcast once per new badge!)
  useEffect(() => {
    if (!sessionUser) return;
    const bStats = computePartnerStats(state, "binit");
    const aStats = computePartnerStats(state, "arman");
    const both = { binit: bStats, arman: aStats };
    const saved = new Set(state.unlockedBadges?.[sessionUser] || []);
    const newlyUnlocked = BADGES.filter((bd) => bd.evalFn(both[sessionUser], both).unlocked && !saved.has(bd.id));
    if (newlyUnlocked.length === 0) return;

    updateState((s) => {
      if (!s.unlockedBadges) s.unlockedBadges = {};
      const cur = new Set(s.unlockedBadges[sessionUser] || []);
      for (const bd of newlyUnlocked) cur.add(bd.id);
      s.unlockedBadges[sessionUser] = Array.from(cur);
    });
    const first = newlyUnlocked[0];
    emitLive("milestone", `🏆 ${PARTNERS[sessionUser].name} unlocked ${first.icon} ${first.name}!`, first.desc, "focus", `badge_${first.id}`);
    showToast(`🏆 Badge Unlocked: ${first.icon} ${first.name}!`);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionUser, state.studyLogs?.length, state.bank?.accounts?.binit?.totalEarned, state.bank?.accounts?.arman?.totalEarned, state.applications.length, currentStreak]);

  if (!sessionUser) {
    return (
      <LoginScreen
        passwordHashes={state.settings.passwordHashes}
        onLogin={(user) => {
          saveSession(user);
          setSessionUser(user);
          updateState((s) => { s.settings.activeUser = user; }, false);
          showToast(`Welcome back, ${PARTNERS[user].name}!`);
        }}
      />
    );
  }

  const sidebarContent = (
    <div className="flex flex-col h-full p-3.5">
      <div className="flex items-center gap-2.5 px-2 pb-4">
        <div
          className="w-9 h-9 rounded-xl flex items-center justify-center font-extrabold text-sm text-white shadow-lg"
          style={{ background: "linear-gradient(135deg,#38bdf8,#6366f1,#a855f7)" }}
        >
          BA
        </div>
        <div>
          <div className="font-extrabold text-[15px] leading-tight tracking-tight">AI Sprint Hub</div>
          <div className="text-[11px] text-[var(--text-faint)]">Binit × Arman · {DAYS.length} Days</div>
        </div>
      </div>

      {/* Logged-In Account Card (Locked — Logout to switch!) */}
      <div
        className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl mb-3 border"
        style={{
          background: active === "binit" ? "var(--binit-soft)" : "var(--arman-soft)",
          borderColor: active === "binit" ? "var(--binit-border)" : "var(--arman-border)"
        }}
      >
        <div className="flex items-center gap-2 min-w-0">
          <div
            className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-extrabold text-white shrink-0"
            style={{ background: active === "binit" ? "linear-gradient(135deg,#0ea5e9,#38bdf8)" : "linear-gradient(135deg,#7c3aed,#a78bfa)" }}
          >
            {PARTNERS[active].initial}
          </div>
          <div className="min-w-0">
            <div className="text-xs font-extrabold truncate" style={{ color: active === "binit" ? "var(--binit)" : "var(--arman)" }}>
              {PARTNERS[active].name}
            </div>
            <div className="text-[10px] text-amber-300 font-semibold truncate">{activeTitle}</div>
          </div>
        </div>
        <button
          onClick={() => {
            clearSession();
            setSessionUser(null);
            showToast("Signed out cleanly.");
          }}
          className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[10.5px] font-bold bg-[var(--bg-elev)]/80 hover:bg-[var(--bg-elev)] border border-[var(--border)] cursor-pointer text-[var(--text-muted)] hover:text-[var(--text)]"
          title="Log out to switch account"
        >
          <LogOut className="w-3 h-3" /> Out
        </button>
      </div>

      {/* My Live Study Status Selector */}
      <MyStatusSelector
        status={myStatus}
        onChange={(next) => {
          setMyStatus(next);
          const meta = STATUS_META[next];
          emitLive("status", `${PARTNERS[active].name}: ${meta.emoji} ${meta.label}`, `Updated status while on ${curDay.code}.`, "today");
          showToast(`Status set to ${meta.emoji} ${meta.label}`);
        }}
      />

      {/* Quick Command Search */}
      <button
        onClick={() => setCmdOpen(true)}
        className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-xs text-[var(--text-faint)] bg-[var(--bg-elev)] border border-[var(--border)] hover:border-[var(--border-strong)] mb-3 cursor-pointer transition"
      >
        <span className="inline-flex items-center gap-1.5"><Command className="w-3.5 h-3.5" /> Quick jump...</span>
        <kbd className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-[var(--surface-2)] border border-[var(--border)]">Ctrl K</kbd>
      </button>

      {/* Nav */}
      <nav className="flex-1 space-y-0.5">
        {navItems.map((item) => {
          const on = view === item.id;
          return (
            <button
              key={item.id}
              onClick={() => { setView(item.id); setMobileMenu(false); }}
              className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-[13px] font-medium cursor-pointer transition ${
                on ? "bg-[var(--surface-2)] text-[var(--text)] font-semibold border border-[var(--border)]" : "text-[var(--text-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--text)] border border-transparent"
              }`}
            >
              {item.icon}
              <span>{item.label}</span>
              {item.badge !== undefined && (
                <span
                  className="ml-auto text-[10.5px] font-bold px-2 py-0.5 rounded-full"
                  style={
                    item.warn
                      ? { background: "var(--amber-soft)", color: "var(--amber)" }
                      : on
                        ? { background: "var(--binit-soft)", color: "var(--binit)" }
                        : { background: "var(--surface-hover)", color: "var(--text-muted)" }
                  }
                >
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Progress Footer */}
      <div className="mt-3 space-y-2.5">
        <div className="surface-inset p-3">
          <div className="flex justify-between text-xs font-bold mb-2">
            <span>Sprint Progress</span>
            <span>{stats.allPct}%</span>
          </div>
          <div className="space-y-1.5">
            {([["B", stats.bPct, "var(--binit)"], ["A", stats.aPct, "var(--arman)"]] as const).map(([lbl, pct, col]) => (
              <div key={lbl} className="flex items-center gap-2">
                <span className="text-[10px] font-bold w-3" style={{ color: col }}>{lbl}</span>
                <div className="flex-1 h-1.5 rounded-full bg-[var(--bg-elev)] overflow-hidden">
                  <div className="h-full rounded-full transition-all duration-300" style={{ width: `${pct}%`, background: col }} />
                </div>
                <span className="text-[10px] font-mono text-[var(--text-faint)] w-7 text-right">{pct}%</span>
              </div>
            ))}
          </div>
          <div className="text-[10.5px] text-[var(--text-faint)] mt-2">
            {stats.daysLeft > 0 ? `${stats.daysLeft}d to Day 21 (${formatShortDate(state.settings.sprintStartDate, DAYS.findIndex((d) => d.id === "D21"))})` : stats.daysLeft === 0 ? "Day 21: Deploy & Apply!" : "Post-Launch · Apply Daily!"}
          </div>
        </div>

        <div className="flex gap-1.5">
          <button
            onClick={() => setSettingsOpen(true)}
            className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-semibold bg-[var(--surface-2)] hover:bg-[var(--surface-hover)] border border-[var(--border)] cursor-pointer transition"
          >
            <Settings className="w-3.5 h-3.5" /> Sync &amp; Settings
          </button>
          <button
            onClick={() => updateState((s) => { s.settings.theme = s.settings.theme === "dark" ? "light" : "dark"; }, false)}
            className="p-2 rounded-xl bg-[var(--surface-2)] hover:bg-[var(--surface-hover)] border border-[var(--border)] cursor-pointer transition"
            title="Toggle theme"
          >
            {state.settings.theme === "dark" ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-indigo-500" />}
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen">
      {/* Desktop Sidebar */}
      <aside className="hidden md:block w-[256px] shrink-0 fixed inset-y-0 left-0 z-30 border-r border-[var(--border)] bg-[var(--bg-elev)]/90 backdrop-blur-xl">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileMenu && (
          <>
            <motion.div className="fixed inset-0 z-40 bg-black/60 md:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setMobileMenu(false)} />
            <motion.aside
              className="fixed inset-y-0 left-0 z-50 w-[264px] border-r border-[var(--border)] bg-[var(--bg-elev)] md:hidden"
              initial={{ x: -270 }}
              animate={{ x: 0 }}
              exit={{ x: -270 }}
              transition={{ type: "spring", stiffness: 360, damping: 32 }}
            >
              <button onClick={() => setMobileMenu(false)} className="absolute top-3 right-3 p-1.5 rounded-lg text-[var(--text-muted)]">
                <X className="w-4 h-4" />
              </button>
              {sidebarContent}
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* Main Column */}
      <div className="flex-1 md:ml-[256px] min-w-0 flex flex-col">
        <header className="sticky top-0 z-20 h-[62px] px-4 sm:px-6 flex items-center justify-between gap-3 border-b border-[var(--border)] bg-[var(--bg)]/75 backdrop-blur-xl">
          <div className="flex items-center gap-2 min-w-0">
            <button onClick={() => setMobileMenu(true)} className="md:hidden p-2 rounded-lg hover:bg-[var(--surface-hover)]">
              <Menu className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-1 p-1 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] min-w-0 overflow-hidden max-w-[220px] sm:max-w-[290px]">
              <button
                onClick={() => selectDay(state.settings.currentDayIndex - 1)}
                className="p-1.5 rounded-lg hover:bg-[var(--surface-hover)] cursor-pointer shrink-0"
                title="Previous day ([)"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <div className="relative flex items-center flex-1 min-w-0 overflow-hidden px-1.5 py-1 rounded-lg hover:bg-[var(--surface-hover)] cursor-pointer">
                <span className="truncate whitespace-nowrap text-xs sm:text-[13px] font-bold pointer-events-none block w-full">
                  {curDay.code} · {formatShortDate(state.settings.sprintStartDate, state.settings.currentDayIndex)} — {curDay.title}
                </span>
                <select
                  aria-label="Select sprint day"
                  className="opacity-0 absolute inset-0 w-full h-full cursor-pointer"
                  value={state.settings.currentDayIndex}
                  onChange={(e) => selectDay(Number(e.target.value))}
                >
                  {DAYS.map((d, idx) => (
                    <option key={d.id} value={idx} className="bg-[var(--surface-solid)] text-[var(--text)]">
                      {d.code} · {formatShortDate(state.settings.sprintStartDate, idx)} — {d.title}
                    </option>
                  ))}
                </select>
              </div>
              <button
                onClick={() => selectDay(state.settings.currentDayIndex + 1)}
                className="p-1.5 rounded-lg hover:bg-[var(--surface-hover)] cursor-pointer shrink-0"
                title="Next day (])"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
            {state.settings.currentDayIndex !== getAutoDayIndex(state.settings.sprintStartDate) && (
              <button
                onClick={() => selectDay(getAutoDayIndex(state.settings.sprintStartDate))}
                className="hidden sm:inline-flex items-center px-2.5 py-1.5 rounded-lg text-[11px] font-bold cursor-pointer border border-[var(--binit-border)] bg-[var(--binit-soft)] text-[var(--binit)] hover:brightness-110 transition"
                title="Jump back to today's date"
              >
                Today
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <StreakHeaderPill
              state={state}
              onBuyFreeze={() => {
                const bal = state.bank?.accounts?.[active]?.bankBalance || 0;
                const meta = state.streaks?.[active];
                if (bal < STREAK_FREEZE_PRICE) {
                  showToast(`Need ${STREAK_FREEZE_PRICE.toLocaleString("en-IN")} INR in Sprint Bank.`);
                  return;
                }
                if ((meta?.freezesAvailable || 0) >= MAX_FREEZE_SHIELDS) {
                  showToast("Freeze Shields already maxed (3/3).");
                  return;
                }
                const ref = generateBankRef();
                const balAfter = bal - STREAK_FREEZE_PRICE;
                updateState((s) => {
                  const tx = pushBankTx(s, {
                    user: active,
                    kind: "debit",
                    amount: STREAK_FREEZE_PRICE,
                    title: "Streak Freeze Shield"
                  });
                  if (!tx) return;
                  const m = ensureStreakMeta(s, active);
                  m.freezesAvailable = Math.min(MAX_FREEZE_SHIELDS, m.freezesAvailable + 1);
                });
                pushBankSms("debit", STREAK_FREEZE_PRICE, "Streak Freeze Shield", ref, balAfter, state.bank?.accounts?.[active]?.walletCash);
                showToast("🧊 Bought 1 Streak Freeze Shield!");
              }}
            />
            <BankBalanceHeaderPill
              balance={state.bank?.accounts?.[active]?.bankBalance ?? createDefaultBankState().accounts[active].bankBalance}
              onOpenBank={() => {
                setFocusSubTab((p) => ({ tab: "bank", nonce: p.nonce + 1 }));
                setView("focus");
              }}
            />
            <TimerHeaderPill
              timer={activeTimer}
              elapsedSec={elapsedSec}
              onOpenFocus={() => {
                setFocusSubTab((p) => ({ tab: "timer", nonce: p.nonce + 1 }));
                setView("focus");
              }}
              onTogglePause={handleTogglePauseTimer}
              onStopAndSave={handleStopAndSaveTimer}
            />
            {/* Quick Borderless 3D Pets Toggle Pill */}
            {(state.pets?.[active]?.ownedPets?.length || 0) > 0 && (
              <div className="relative">
                <button
                  onClick={() => setPetMenuOpen((v) => !v)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full text-xs font-bold border cursor-pointer transition ${
                    getActiveScreenPets(state.pets?.[active]).length > 0
                      ? "bg-amber-500/15 border-amber-400/40 text-amber-200 hover:bg-amber-500/25"
                      : "bg-[var(--surface-2)] border-[var(--border)] text-[var(--text-muted)] hover:bg-[var(--surface-hover)]"
                  }`}
                  title="3D Roaming Pets (Alt+P toggles Screen/House)"
                >
                  <span>🐾</span>
                  <span className="hidden sm:inline">{getActiveScreenPets(state.pets?.[active]).length}</span>
                </button>
                {petMenuOpen && (
                  <>
                    <div className="fixed inset-0 z-40" onClick={() => setPetMenuOpen(false)} />
                    <div className="absolute right-0 mt-2 w-52 rounded-2xl bg-[var(--surface-solid)] border border-[var(--border-strong)] shadow-2xl p-2 z-50 space-y-1 text-xs">
                      <div className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-[var(--text-faint)]">
                        Screen Pets (Alt+P)
                      </div>
                      <button
                        onClick={() => {
                          updateState((s) => { ensurePartnerPets(s, active).roamMode = "playful"; });
                          setPetMenuOpen(false);
                          showToast("Pets set to Playful mode 🎾");
                        }}
                        className={`w-full text-left px-2.5 py-1.5 rounded-lg font-semibold cursor-pointer flex items-center justify-between ${
                          (state.pets?.[active]?.roamMode || "playful") === "playful" ? "bg-amber-500/20 text-amber-200" : "hover:bg-[var(--surface-hover)]"
                        }`}
                      >
                        <span>🎾 Playful Roam</span>
                        {(state.pets?.[active]?.roamMode || "playful") === "playful" && <span>✓</span>}
                      </button>
                      <button
                        onClick={() => {
                          updateState((s) => { ensurePartnerPets(s, active).roamMode = "calm"; });
                          setPetMenuOpen(false);
                          showToast("Pets set to Calm mode 💤");
                        }}
                        className={`w-full text-left px-2.5 py-1.5 rounded-lg font-semibold cursor-pointer flex items-center justify-between ${
                          state.pets?.[active]?.roamMode === "calm" ? "bg-sky-500/20 text-sky-200" : "hover:bg-[var(--surface-hover)]"
                        }`}
                      >
                        <span>🧘 Calm Sit</span>
                        {state.pets?.[active]?.roamMode === "calm" && <span>✓</span>}
                      </button>
                      <div className="border-t border-[var(--border)] my-1" />
                      <button
                        onClick={() => {
                          updateState((s) => {
                            ensurePartnerPets(s, active).ownedPets.forEach((p) => { p.location = "screen"; });
                          });
                          setPetMenuOpen(false);
                          showToast("Brought all pets onto screen 🐾");
                        }}
                        className="w-full text-left px-2.5 py-1.5 rounded-lg font-semibold hover:bg-[var(--surface-hover)] cursor-pointer"
                      >
                        🟢 Keep All on Screen
                      </button>
                      <button
                        onClick={() => {
                          updateState((s) => {
                            ensurePartnerPets(s, active).ownedPets.forEach((p) => { p.location = "house"; });
                          });
                          setPetMenuOpen(false);
                          showToast("Sent all pets to Pet House 🏠");
                        }}
                        className="w-full text-left px-2.5 py-1.5 rounded-lg font-semibold hover:bg-[var(--surface-hover)] cursor-pointer"
                      >
                        🏠 Send All to House
                      </button>
                      <button
                        onClick={() => {
                          setPetMenuOpen(false);
                          setFocusSubTab((p) => ({ tab: "pets", nonce: p.nonce + 1 }));
                          setView("focus");
                        }}
                        className="w-full text-left px-2.5 py-1.5 rounded-lg font-bold text-emerald-300 hover:bg-[var(--surface-hover)] cursor-pointer"
                      >
                        ↗ Open 3D Habitat &amp; Shop
                      </button>
                    </div>
                  </>
                )}
              </div>
            )}
            <PartnerPresencePill
              partnerId={active === "binit" ? "arman" : "binit"}
              presence={othersPresence[active === "binit" ? "arman" : "binit"]}
            />
            <CallHeaderButtons
              partnerId={active === "binit" ? "arman" : "binit"}
              partnerOnline={Boolean(othersPresence[active === "binit" ? "arman" : "binit"])}
              inCall={callSnap.phase !== "idle" && callSnap.phase !== "ended" && callSnap.phase !== "error"}
              onStartCall={(peer, mode) => {
                // Only live-ring via WebRTC signaling (do NOT persist "Ringing…" into activityLog!)
                callCtrlRef.current?.startCall(peer, mode);
              }}
            />
            <ActivityBellButton
              activeUser={active}
              history={combinedActivity}
              unreadCount={unreadCount}
              open={bellOpen}
              desktopPerm={desktopPerm}
              onEnableDesktop={async () => {
                const perm = await requestDesktopNotifications();
                setDesktopPerm(perm);
                showToast(perm === "granted" ? "Desktop pop-ups enabled!" : "Browser blocked pop-ups — in-app pop-ups still work!");
              }}
              onToggle={() => {
                setBellOpen((o) => {
                  const nextOpen = !o;
                  if (nextOpen && sessionUser) {
                    const nowIso = new Date().toISOString();
                    setLastSeenAt(nowIso);
                    saveLastSeenActivityAt(sessionUser, nowIso);
                  }
                  return nextOpen;
                });
              }}
              onClear={() => {
                const nowIso = new Date().toISOString();
                setClearedAt(nowIso);
                setEphemeralEvents([]);
                if (sessionUser) {
                  saveClearedActivityAt(sessionUser, nowIso);
                  setLastSeenAt(nowIso);
                  saveLastSeenActivityAt(sessionUser, nowIso);
                }
              }}
              onSelectEvent={handleSelectLiveEvent}
            />
            <div className="hidden xl:flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-mono font-semibold bg-[var(--surface-2)] border border-[var(--border)] text-[var(--text-muted)]">
              <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
              Teach-Back {countdown}
            </div>
            <button
              onClick={() => setSettingsOpen(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-[var(--surface-2)] hover:bg-[var(--surface-hover)] border border-[var(--border)] cursor-pointer transition"
            >
              <span
                className="w-2 h-2 rounded-full"
                style={{
                  background:
                    syncStatus.mode === "live" ? "var(--green)"
                      : syncStatus.mode === "syncing" ? "var(--amber)"
                        : syncStatus.mode === "error" ? "var(--rose)"
                          : "var(--text-faint)"
                }}
              />
              {syncStatus.text}
            </button>
          </div>
        </header>

        <main className="p-4 sm:p-6 max-w-6xl w-full mx-auto flex-1">
          <AnimatePresence mode="wait">
            <motion.div
              key={view}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.16 }}
            >
              {view === "today" && (
                <TodayView
                  state={state}
                  dayDef={curDay}
                  onUpdate={updateState}
                  onOpenProof={(dayId, partnerId) => setProofModal({ dayId, partnerId })}
                  onOpenDoubt={(dayId) => setDoubtModalDay(dayId)}
                  onNavigate={setView}
                  onSelectDay={selectDay}
                  onToast={showToast}
                  onEmitLive={emitLive}
                  onStartCall={(peer, mode) => callCtrlRef.current?.startCall(peer, mode)}
                />
              )}
              {view === "focus" && (
                <FocusLabView
                  state={state}
                  curDayId={curDay.id}
                  initialSubTab={focusSubTab.tab}
                  subTabNonce={focusSubTab.nonce}
                  streakDays={currentStreak}
                  timer={activeTimer}
                  elapsedSec={elapsedSec}
                  onStartTimer={handleStartTimer}
                  onTogglePause={handleTogglePauseTimer}
                  onStopAndSave={handleStopAndSaveTimer}
                  onDiscardTimer={handleDiscardTimer}
                  onUpdateTimerMeta={handleUpdateTimerMeta}
                  onUpdate={updateState}
                  onToast={showToast}
                  onEmitLive={emitLive}
                  onBankSms={pushBankSms}
                  onSubTabChange={setActiveFocusSubTab}
                />
              )}
              {view === "setup" && (
                <VscodeSetupView state={state} onUpdate={updateState} onToast={showToast} />
              )}
              {view === "slate" && (
                <SlateView state={state} onUpdate={updateState} onToast={showToast} onEmitLive={emitLive} />
              )}
              {view === "projects" && (
                <ProjectsView state={state} onUpdate={updateState} onToast={showToast} />
              )}
              {view === "work" && (
                <WorkView
                  state={state}
                  curDay={curDay}
                  onUpdate={updateState}
                  onOpenProof={(dayId, partnerId) => setProofModal({ dayId, partnerId })}
                  onToast={showToast}
                  onEmitLive={emitLive}
                />
              )}
              {view === "doubts" && (
                <DoubtsView
                  state={state}
                  onUpdate={updateState}
                  onOpenDoubt={() => setDoubtModalDay(curDay.id)}
                  onToast={showToast}
                />
              )}
              {view === "teachback" && (
                <TeachBackView
                  state={state}
                  dayDef={curDay}
                  onUpdate={updateState}
                  onToast={showToast}
                  onEmitLive={emitLive}
                />
              )}
              {view === "roadmap" && (
                <RoadmapView
                  state={state}
                  onUpdate={updateState}
                  onSelectDay={selectDay}
                  onNavigate={setView}
                />
              )}
              {view === "stories" && (
                <StoriesView state={state} onUpdate={updateState} onNavigate={setView} onToast={showToast} />
              )}
              {view === "jobs" && (
                <JobsView
                  state={state}
                  onUpdate={updateState}
                  onOpenApp={() => setAppModalOpen(true)}
                  onOpenMetric={() => setMetricModalOpen(true)}
                  onToast={showToast}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      {/* Command Palette */}
      <CommandPalette
        open={cmdOpen}
        startDate={state.settings.sprintStartDate}
        onClose={() => setCmdOpen(false)}
        onNavigate={setView}
        onSelectDay={selectDay}
        onOpenProof={() => setProofModal({ dayId: curDay.id, partnerId: active })}
        onOpenDoubt={() => setDoubtModalDay(curDay.id)}
      />

      {/* Modals */}
      {proofModal && (
        <ProofModal
          state={state}
          dayId={proofModal.dayId}
          partnerId={proofModal.partnerId}
          onClose={() => setProofModal(null)}
          onSave={(data) => {
            updateState((s) => {
              s.days[proofModal.dayId].proofs[proofModal.partnerId] = { ...data, updatedAt: new Date().toISOString() };
              s.days[proofModal.dayId].checklist[proofModal.partnerId].build = true;
            });
            setProofModal(null);
            emitLive("proof", `📤 ${PARTNERS[proofModal.partnerId].name} posted Proof!`, `Submitted work for ${DAYS.find((x) => x.id === proofModal.dayId)?.code || proofModal.dayId}.`, "work");
            showToast("Proof saved! Bug auto-added to STAR Bank.");
          }}
        />
      )}

      {doubtModalDay && (
        <DoubtModal
          defaultDayId={doubtModalDay}
          author={active}
          onClose={() => setDoubtModalDay(null)}
          onSave={(d) => {
            updateState((s) => {
              s.doubts.unshift({
                id: uid("doubt"),
                ...d,
                author: s.settings.activeUser,
                status: "open",
                savedAsQuiz: false,
                createdAt: new Date().toISOString(),
                replies: []
              });
            });
            setDoubtModalDay(null);
            setView("doubts");
            emitLive("doubt", `❓ ${PARTNERS[active].name} raised a Doubt`, `${d.topic} (${DAYS.find((x) => x.id === d.dayId)?.code || d.dayId})`, "doubts");
            showToast("Doubt posted!");
          }}
        />
      )}

      {appModalOpen && (
        <AppModal
          onClose={() => setAppModalOpen(false)}
          onSave={(d) => {
            updateState((s) => {
              s.applications.unshift({
                id: uid("app"),
                owner: s.settings.activeUser,
                appliedDate: new Date().toISOString().slice(0, 10),
                ...d
              });
            });
            setAppModalOpen(false);
            showToast("Application logged!");
          }}
        />
      )}

      {metricModalOpen && (
        <MetricModal
          defaultDay={curDay.code}
          onClose={() => setMetricModalOpen(false)}
          onSave={(m) => {
            updateState((s) => { s.metrics.push(m); });
            setMetricModalOpen(false);
            showToast("Benchmark logged!");
          }}
        />
      )}

      {settingsOpen && (
        <SettingsModal
          state={state}
          onClose={() => setSettingsOpen(false)}
          onSaveSettings={async (u) => {
            const nextIdx = u.autoSelectToday ? getAutoDayIndex(u.sprintStartDate) : state.settings.currentDayIndex;
            updateState((s) => { s.settings = { ...s.settings, ...u, currentDayIndex: nextIdx }; }, true);
            if (u.supabaseUrl && u.supabaseAnonKey && u.roomId) {
              const res = await roomRef.current.connect(
                u.supabaseUrl,
                u.supabaseAnonKey,
                u.roomId,
                { ...state, settings: { ...state.settings, ...u, currentDayIndex: nextIdx } },
                (remote) => {
                  suppressRemoteRef.current = true;
                  setState((prev) => {
                    const merged = mergeWithDefaults(
                      {
                        ...remote,
                        activityLog: mergeActivityLogs(prev.activityLog, remote.activityLog),
                        settings: { ...prev.settings }
                      },
                      { preserveCurrentDay: true }
                    );
                    saveLocalState(merged);
                    return merged;
                  });
                  suppressRemoteRef.current = false;
                },
                (mode, text) => setSyncStatus({ mode, text })
              );
              showToast(res.message);
            } else {
              showToast("Schedule & settings saved!");
            }
            setSettingsOpen(false);
          }}
          onChangePassword={(newHash) => {
            updateState((s) => { s.settings.passwordHashes[active] = newHash; });
            showToast(`Updated password for ${PARTNERS[active].name}!`);
          }}
          onDisconnect={async () => {
            await roomRef.current.disconnect();
            updateState((s) => { s.settings.supabaseUrl = ""; s.settings.supabaseAnonKey = ""; }, false);
            setSyncStatus({ mode: "local", text: "Local" });
            showToast("Switched to Local mode");
            setSettingsOpen(false);
          }}
          onExport={() => {
            const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
            const a = document.createElement("a");
            a.href = URL.createObjectURL(blob);
            a.download = `ai-sprint-hub-${new Date().toISOString().slice(0, 10)}.json`;
            a.click();
            showToast("JSON backup exported!");
          }}
          onExportICS={() => {
            const ics = buildSprintICS(state.settings.sprintStartDate, state.settings.teachBackTime);
            const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
            const a = document.createElement("a");
            a.href = URL.createObjectURL(blob);
            a.download = `binit-arman-ai-${DAYS.length}-days-${state.settings.sprintStartDate}.ics`;
            a.click();
            showToast(`${DAYS.length}-day calendar (.ics) downloaded! Import into Google Calendar.`);
          }}
          onImport={(text) => {
            try {
              const merged = mergeWithDefaults(JSON.parse(text));
              setState(merged);
              saveLocalState(merged);
              showToast("Backup imported!");
              setSettingsOpen(false);
            } catch {
              showToast("Invalid JSON backup");
            }
          }}
          onReset={() => {
            if (confirm("Reset all local sprint progress back to P1?")) {
              const clean = createDefaultState();
              setState(clean);
              saveLocalState(clean);
              showToast("Reset to clean start!");
              setSettingsOpen(false);
            }
          }}
        />
      )}

      {/* Realistic Bank SMS Credit / Debit Alerts */}
      <BankSmsStack
        alerts={bankSmsAlerts}
        onDismiss={(id) => setBankSmsAlerts((prev) => prev.filter((x) => x.id !== id))}
      />

      {/* Live Partner Activity Popups */}
      <LivePopupStack
        popups={livePopups}
        onDismiss={(id) => setLivePopups((prev) => prev.filter((x) => x.id !== id))}
        onSelect={handleSelectLiveEvent}
      />

      {/* Floating Quick Small-Talk Chat Drawer */}
      <QuickChatWidget
        state={state}
        open={chatOpen}
        onToggleOpen={setChatOpen}
        supabaseClient={roomRef.current.getClient()}
        partnerPresence={othersPresence[active === "binit" ? "arman" : "binit"]}
        onUpdate={updateState}
        onToast={showToast}
        onStartCall={(peer, mode) => callCtrlRef.current?.startCall(peer, mode)}
        onSendChatNotify={(msg) => {
          emitLive("chat", `💬 ${PARTNERS[active].name}`, msg.text.slice(0, 120), undefined, msg.id);
        }}
      />

      {/* WebRTC Audio / Video / Screen Share Call Overlay */}
      <CallOverlay
        snap={callSnap}
        roomId={state.settings.roomId || "binit-arman-2026"}
        onAnswer={(mode) => callCtrlRef.current?.answerCall(mode)}
        onDecline={() => callCtrlRef.current?.declineCall()}
        onHangUp={() => callCtrlRef.current?.hangUp()}
        onToggleMic={() => callCtrlRef.current?.toggleMic()}
        onToggleCam={() => callCtrlRef.current?.toggleCamera()}
        onToggleScreen={() => callCtrlRef.current?.toggleScreenShare()}
        onDismiss={() => callCtrlRef.current?.dismissEnded()}
        onCallBack={(peer, mode) => callCtrlRef.current?.startCall(peer, mode)}
        onShareBackupRoom={(url) => {
          updateState((s) => {
            s.slate.messages.unshift({
              id: uid("sl"),
              author: active,
              tag: "ping",
              text: `Direct P2P call was blocked by Wi-Fi — join our free Backup Call Room here:\n${url}`,
              pinned: false,
              createdAt: new Date().toISOString()
            });
          });
          emitLive("slate", `📞 ${PARTNERS[active].name} shared a Backup Call Room`, url, "slate");
          showToast("Sent Backup Room link to Shared Slate & notified partner!");
        }}
      />

      {/* Borderless Free-Roaming 3D Living Pets Overlay (follows you across pages!) */}
      <ScreenPetsOverlay
        state={state}
        currentView={view}
        studying={Boolean(activeTimer?.running)}
        hiddenOnHabitat={view === "focus" && activeFocusSubTab === "pets"}
        onPetClick={(petId) => {
          updateState((s) => {
            const ps = ensurePartnerPets(s, active);
            const p = ps.ownedPets.find((x) => x.id === petId);
            if (!p) return;
            p.mood = Math.min(100, Math.round(computeLivePetStats(p).mood + 10));
            p.lastUpdatedAt = new Date().toISOString();
          });
        }}
        onFeedQuick={(petId) => {
          const inv = state.pets?.[active]?.treatInventory || {};
          const avail = PET_TREATS.find((t) => (inv[t.id] || 0) > 0);
          if (!avail) {
            showToast("No treats left! Buy treats with ATM Cash in Shop.");
            setFocusSubTab((p) => ({ tab: "pets", nonce: p.nonce + 1 }));
            setView("focus");
            return;
          }
          updateState((s) => {
            const ps = ensurePartnerPets(s, active);
            const p = ps.ownedPets.find((x) => x.id === petId);
            if (!p || (ps.treatInventory[avail.id] || 0) <= 0) return;
            ps.treatInventory[avail.id] = (ps.treatInventory[avail.id] || 0) - 1;
            const cur = computeLivePetStats(p);
            p.hunger = Math.min(100, cur.hunger + avail.hungerGain);
            p.mood = Math.min(100, cur.mood + avail.moodGain);
            p.energy = Math.min(100, cur.energy + avail.energyGain);
            p.lastUpdatedAt = new Date().toISOString();
          });
          showToast(`Fed ${avail.icon} ${avail.name}!`);
        }}
        onSendHome={(petId) => {
          updateState((s) => {
            const ps = ensurePartnerPets(s, active);
            const p = ps.ownedPets.find((x) => x.id === petId);
            if (p) p.location = "house";
          });
          showToast("Sent pet to rest in the Pet House 🏠");
        }}
        onOpenHabitat={() => {
          setFocusSubTab((p) => ({ tab: "pets", nonce: p.nonce + 1 }));
          setView("focus");
        }}
      />

      {/* Toast */}
      <AnimatePresence>
        {toastMsg && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            className="fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-xl text-sm font-semibold shadow-2xl border border-[var(--border-strong)] bg-[var(--surface-solid)]"
          >
            {toastMsg}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
export default App;
