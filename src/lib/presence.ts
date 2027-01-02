import type { RealtimeChannel, SupabaseClient } from "@supabase/supabase-js";
import type { ActivityKind, ActivityLogEntry, PartnerId, ViewId } from "../types";

export type StudyStatus = "studying" | "building" | "online" | "break" | "call" | "idle";

export const PRESENCE_STALE_MS = 55 * 1000;      // Treat partner offline if no heartbeat for 55s
export const PRESENCE_HEARTBEAT_MS = 20 * 1000;  // Refresh heartbeat every 20s while active
export const IDLE_AWAY_MS = 3 * 60 * 1000;       // Auto-drop to Away after 3m of inactivity (no timer)

export interface PresenceInfo {
  user: PartnerId;
  status: StudyStatus;
  viewLabel: string;
  dayCode: string;
  updatedAt: string;
  offline?: boolean;
}

export function isPresenceFresh(info: PresenceInfo | undefined, nowMs = Date.now()): boolean {
  if (!info || info.offline) return false;
  const ts = new Date(info.updatedAt).getTime();
  if (!Number.isFinite(ts)) return false;
  return nowMs - ts <= PRESENCE_STALE_MS;
}

export type LiveEvent = ActivityLogEntry & { kind: ActivityKind; targetView?: ViewId };

export const STATUS_META: Record<StudyStatus, { label: string; emoji: string; color: string; bg: string }> = {
  studying: { label: "Studying", emoji: "📚", color: "#34d399", bg: "rgba(52,211,153,0.16)" },
  building: { label: "Building", emoji: "💻", color: "#38bdf8", bg: "rgba(56,189,248,0.16)" },
  online: { label: "Online", emoji: "🟢", color: "#34d399", bg: "rgba(52,211,153,0.14)" },
  call: { label: "Ready for Call", emoji: "📞", color: "#a78bfa", bg: "rgba(167,139,250,0.18)" },
  break: { label: "On a Break", emoji: "☕", color: "#fbbf24", bg: "rgba(251,191,36,0.16)" },
  idle: { label: "Away", emoji: "🌙", color: "#94a3b8", bg: "rgba(148,163,184,0.14)" }
};

// Smart anti-spam cooldowns (ms)
export const ONLINE_COOLDOWN_MS = 5 * 60 * 1000;   // 5 min: opening/refreshing 10x in 2 min => ONLY 1 pop-up!
export const STATUS_COOLDOWN_MS = 45 * 1000;       // 45s between casual status pop-ups
export const CALL_COOLDOWN_MS = 20 * 1000;         // 20s for urgent "Ready for Call" pings
export const SLATE_EDIT_COOLDOWN_MS = 60 * 1000;   // 60s cooldown for Joint Pinned Slate edit alerts
export const BATCH_WINDOW_MS = 6 * 1000;           // 6s: rapid checks merge into ONE pop-up!

export function loadSeenEventIds(me: PartnerId): Set<string> {
  try {
    const raw = localStorage.getItem(`ai_sprint_seen_evs_${me}`);
    const arr = raw ? JSON.parse(raw) : [];
    return new Set(Array.isArray(arr) ? arr.slice(-250) : []);
  } catch {
    return new Set();
  }
}

export function saveSeenEventIds(me: PartnerId, ids: Set<string>) {
  try {
    localStorage.setItem(`ai_sprint_seen_evs_${me}`, JSON.stringify(Array.from(ids).slice(-250)));
  } catch { /* noop */ }
}

export function loadLastSeenActivityAt(me: PartnerId): string {
  try {
    return localStorage.getItem(`ai_sprint_last_seen_at_${me}`) || "";
  } catch {
    return "";
  }
}

export function saveLastSeenActivityAt(me: PartnerId, iso: string) {
  try {
    localStorage.setItem(`ai_sprint_last_seen_at_${me}`, iso);
  } catch { /* noop */ }
}

export function loadClearedActivityAt(me: PartnerId): string {
  try {
    return localStorage.getItem(`ai_sprint_cleared_at_${me}`) || "";
  } catch {
    return "";
  }
}

export function saveClearedActivityAt(me: PartnerId, iso: string) {
  try {
    localStorage.setItem(`ai_sprint_cleared_at_${me}`, iso);
  } catch { /* noop */ }
}

export function canEmitOnlineNow(me: PartnerId): boolean {
  try {
    const key = `ai_sprint_last_online_emit_${me}`;
    const last = Number(localStorage.getItem(key) || "0");
    if (Date.now() - last < ONLINE_COOLDOWN_MS) return false;
    localStorage.setItem(key, String(Date.now()));
    return true;
  } catch {
    return true;
  }
}

export function getNotificationPermission(): NotificationPermission | "unsupported" {
  if (typeof window === "undefined" || !("Notification" in window)) return "unsupported";
  return Notification.permission;
}

export async function requestDesktopNotifications(): Promise<NotificationPermission | "unsupported"> {
  if (typeof window === "undefined" || !("Notification" in window)) return "unsupported";
  if (Notification.permission === "granted") return "granted";
  try {
    return await Notification.requestPermission();
  } catch {
    return "denied";
  }
}

/** Shows a real OS-level desktop pop-up (great when coding inside VS Code!) */
export function showDesktopPopup(ev: LiveEvent) {
  if (typeof window === "undefined" || !("Notification" in window)) return;
  if (Notification.permission !== "granted") return;
  try {
    const n = new Notification(ev.title, {
      body: ev.detail,
      icon: "/favicon.svg",
      tag: `${ev.from}-${ev.kind}` // Replaces rapid duplicates instead of stacking 10 OS alerts!
    });
    n.onclick = () => {
      window.focus();
      n.close();
    };
  } catch { /* noop */ }
}

export function playNotifyChime(enabled: boolean) {
  if (!enabled) return;
  try {
    const ctx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(587.33, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.12);
    gain.gain.setValueAtTime(0.06, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.28);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.28);
  } catch { /* noop */ }
}

/**
 * Unified Live Presence & Activity Broadcast hub.
 * Uses Supabase Realtime Presence + Broadcast when connected,
 * plus BroadcastChannel for instant multi-tab updates in the same browser.
 */
export class LiveCoStudyHub {
  private channel: RealtimeChannel | null = null;
  private client: SupabaseClient | null = null;
  private bc: BroadcastChannel | null = null;
  private me: PartnerId | null = null;
  private onPresence: ((others: Partial<Record<PartnerId, PresenceInfo>>) => void) | null = null;
  private onEvent: ((ev: LiveEvent) => void) | null = null;
  private seenIds = new Set<string>();
  private lastByBucket = new Map<string, number>();
  private lastPresence: PresenceInfo | null = null;
  private pendingBroadcasts: LiveEvent[] = [];
  private subscribed = false;

  private shouldDeliver(ev: LiveEvent): boolean {
    if (!ev || !ev.id || this.seenIds.has(ev.id)) return false;
    this.seenIds.add(ev.id);
    if (this.seenIds.size > 150) {
      const first = this.seenIds.values().next().value;
      if (first) this.seenIds.delete(first);
    }
    if (ev.from === this.me) return false;

    const now = Date.now();
    // Receiver-side anti-spam guard for open/close/refresh bursts
    if (ev.kind === "online") {
      const k = `${ev.from}:online`;
      const prev = this.lastByBucket.get(k) || 0;
      if (now - prev < ONLINE_COOLDOWN_MS) return false;
      this.lastByBucket.set(k, now);
    } else if (ev.kind === "status") {
      const isCall = ev.title.toLowerCase().includes("call");
      const k = `${ev.from}:${isCall ? "call" : "status"}`;
      const prev = this.lastByBucket.get(k) || 0;
      const limit = isCall ? CALL_COOLDOWN_MS : STATUS_COOLDOWN_MS;
      if (now - prev < limit) return false;
      this.lastByBucket.set(k, now);
    }
    return true;
  }

  private deliverEvent(ev: LiveEvent) {
    if (!this.shouldDeliver(ev)) return;
    this.onEvent?.(ev);
  }

  connect(
    client: SupabaseClient | null,
    roomId: string,
    me: PartnerId,
    initialPresence: PresenceInfo,
    onPresence: (others: Partial<Record<PartnerId, PresenceInfo>>) => void,
    onEvent: (ev: LiveEvent) => void,
    onlineAnnouncement?: Omit<LiveEvent, "id" | "createdAt">
  ) {
    this.disconnect();
    this.me = me;
    this.subscribed = false;
    this.lastPresence = initialPresence;
    this.onPresence = onPresence;
    this.onEvent = onEvent;

    try {
      this.bc = new BroadcastChannel(`ai-sprint-live-${roomId}`);
      this.bc.onmessage = (e) => {
        const msg = e.data;
        if (!msg) return;
        if (msg.type === "event" && msg.payload) this.deliverEvent(msg.payload as LiveEvent);
        else if (msg.type === "presence" && msg.payload && msg.payload.user !== this.me) {
          const p = msg.payload as PresenceInfo;
          this.onPresence?.(p.offline ? { [p.user]: undefined } : { [p.user]: p });
        }
      };
      this.bc.postMessage({ type: "presence", payload: initialPresence });
    } catch { /* noop */ }

    if (client && roomId) {
      this.client = client;
      this.channel = client.channel(`presence:${roomId}`, {
        config: { presence: { key: me }, broadcast: { self: false } }
      });

      this.channel
        .on("presence", { event: "sync" }, () => {
          if (!this.channel) return;
          const raw = this.channel.presenceState<PresenceInfo>();
          const others: Partial<Record<PartnerId, PresenceInfo>> = {};
          const nowMs = Date.now();
          Object.entries(raw).forEach(([key, arr]) => {
            if ((key === "binit" || key === "arman") && key !== this.me && arr.length > 0) {
              // Pick the newest fresh heartbeat entry (prevents ghost "studying" from stale tabs!)
              const newest = arr
                .slice()
                .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())[0];
              if (isPresenceFresh(newest, nowMs)) others[key] = newest;
            }
          });
          this.onPresence?.(others);
        })
        .on("broadcast", { event: "presence_leave" }, (msg) => {
          const user = msg.payload?.user as PartnerId | undefined;
          if (user && user !== this.me) {
            this.onPresence?.({ [user]: undefined });
          }
        })
        .on("broadcast", { event: "activity" }, (msg) => {
          if (msg.payload) this.deliverEvent(msg.payload as LiveEvent);
        })
        .subscribe(async (status) => {
          if (status === "SUBSCRIBED" && this.channel && this.lastPresence) {
            this.subscribed = true;
            try { await this.channel.track(this.lastPresence); } catch { /* noop */ }
            if (this.pendingBroadcasts.length > 0) {
              const queued = [...this.pendingBroadcasts];
              this.pendingBroadcasts = [];
              for (const q of queued) {
                this.channel.send({ type: "broadcast", event: "activity", payload: q }).catch(() => {});
              }
            }
            if (onlineAnnouncement && canEmitOnlineNow(me)) {
              this.emit(onlineAnnouncement);
            }
          }
        });
    } else if (onlineAnnouncement && canEmitOnlineNow(me)) {
      this.emit(onlineAnnouncement);
    }
  }

  updatePresence(info: PresenceInfo) {
    this.lastPresence = info;
    try { this.bc?.postMessage({ type: "presence", payload: info }); } catch { /* noop */ }
    if (this.channel && this.subscribed) {
      this.channel.track(info).catch(() => {});
    }
  }

  emit(ev: Omit<LiveEvent, "id" | "createdAt"> & { id?: string; createdAt?: string }) {
    const full: LiveEvent = {
      ...ev,
      id: ev.id || `ev_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`,
      createdAt: ev.createdAt || new Date().toISOString()
    };
    this.seenIds.add(full.id);
    try { this.bc?.postMessage({ type: "event", payload: full }); } catch { /* noop */ }
    if (this.channel && this.subscribed) {
      this.channel.send({ type: "broadcast", event: "activity", payload: full }).catch(() => {});
    } else if (ev.kind !== "online") {
      this.pendingBroadcasts = [...this.pendingBroadcasts.slice(-9), full];
    }
    return full;
  }

  announceLeave() {
    if (this.me && this.lastPresence) {
      const offlineMsg: PresenceInfo = {
        ...this.lastPresence,
        status: "idle",
        offline: true,
        updatedAt: new Date().toISOString()
      };
      try { this.bc?.postMessage({ type: "presence", payload: offlineMsg }); } catch { /* noop */ }
      if (this.channel && this.subscribed) {
        try { this.channel.send({ type: "broadcast", event: "presence_leave", payload: { user: this.me } }); } catch { /* noop */ }
        try { this.channel.untrack(); } catch { /* noop */ }
      }
    }
  }

  disconnect() {
    this.announceLeave();
    this.subscribed = false;
    this.pendingBroadcasts = [];
    try { this.bc?.close(); } catch { /* noop */ }
    this.bc = null;
    if (this.client && this.channel) {
      try { this.client.removeChannel(this.channel); } catch { /* noop */ }
    }
    this.channel = null;
    this.client = null;
  }
}
