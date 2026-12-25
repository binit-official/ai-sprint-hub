import type { RealtimeChannel, SupabaseClient } from "@supabase/supabase-js";
import type { PartnerId } from "../types";

export type StudyStatus = "studying" | "building" | "online" | "break" | "call" | "idle";

export interface PresenceInfo {
  user: PartnerId;
  status: StudyStatus;
  viewLabel: string;
  dayCode: string;
  updatedAt: string;
}

export interface LiveEvent {
  id: string;
  from: PartnerId;
  kind: "online" | "status" | "topic" | "program" | "milestone" | "verify" | "proof" | "doubt" | "slate" | "test";
  title: string;
  detail: string;
  createdAt: string;
}

export const STATUS_META: Record<StudyStatus, { label: string; emoji: string; color: string; bg: string }> = {
  studying: { label: "Studying", emoji: "📚", color: "#34d399", bg: "rgba(52,211,153,0.16)" },
  building: { label: "Building", emoji: "💻", color: "#38bdf8", bg: "rgba(56,189,248,0.16)" },
  online: { label: "Online", emoji: "🟢", color: "#34d399", bg: "rgba(52,211,153,0.14)" },
  call: { label: "Ready for Call", emoji: "📞", color: "#a78bfa", bg: "rgba(167,139,250,0.18)" },
  break: { label: "On a Break", emoji: "☕", color: "#fbbf24", bg: "rgba(251,191,36,0.16)" },
  idle: { label: "Away", emoji: "🌙", color: "#94a3b8", bg: "rgba(148,163,184,0.14)" }
};

export function playNotifyChime(enabled: boolean) {
  if (!enabled) return;
  try {
    const ctx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(587.33, ctx.currentTime); // D5
    osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.12); // A5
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
  private lastPresence: PresenceInfo | null = null;
  private subscribed = false;

  private deliverEvent(ev: LiveEvent) {
    if (!ev || !ev.id || this.seenIds.has(ev.id)) return;
    this.seenIds.add(ev.id);
    if (this.seenIds.size > 120) {
      const first = this.seenIds.values().next().value;
      if (first) this.seenIds.delete(first);
    }
    if (ev.from === this.me) return; // Don't pop up own actions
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

    // 1) Local same-browser tab sync
    try {
      this.bc = new BroadcastChannel(`ai-sprint-live-${roomId}`);
      this.bc.onmessage = (e) => {
        const msg = e.data;
        if (!msg) return;
        if (msg.type === "event" && msg.payload) this.deliverEvent(msg.payload as LiveEvent);
        else if (msg.type === "presence" && msg.payload && msg.payload.user !== this.me) {
          this.onPresence?.({ [msg.payload.user]: msg.payload });
        }
      };
      this.bc.postMessage({ type: "presence", payload: initialPresence });
    } catch { /* noop */ }

    // 2) Cross-device Supabase Realtime Presence + Broadcast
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
          Object.entries(raw).forEach(([key, arr]) => {
            if ((key === "binit" || key === "arman") && key !== this.me && arr.length > 0) {
              others[key] = arr[arr.length - 1];
            }
          });
          this.onPresence?.(others);
        })
        .on("broadcast", { event: "activity" }, (msg) => {
          if (msg.payload) this.deliverEvent(msg.payload as LiveEvent);
        })
        .subscribe(async (status) => {
          if (status === "SUBSCRIBED" && this.channel && this.lastPresence) {
            this.subscribed = true;
            try { await this.channel.track(this.lastPresence); } catch { /* noop */ }
            if (onlineAnnouncement) this.emit(onlineAnnouncement);
          }
        });
    } else if (onlineAnnouncement) {
      this.emit(onlineAnnouncement);
    }
  }

  updatePresence(info: PresenceInfo) {
    this.lastPresence = info;
    try { this.bc?.postMessage({ type: "presence", payload: info }); } catch { /* noop */ }
    if (this.channel) {
      this.channel.track(info).catch(() => {});
    }
  }

  emit(ev: Omit<LiveEvent, "id" | "createdAt">) {
    const full: LiveEvent = {
      ...ev,
      id: `ev_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`,
      createdAt: new Date().toISOString()
    };
    this.seenIds.add(full.id);
    try { this.bc?.postMessage({ type: "event", payload: full }); } catch { /* noop */ }
    if (this.channel && this.subscribed) {
      this.channel.send({ type: "broadcast", event: "activity", payload: full }).catch(() => {});
    }
    return full;
  }

  disconnect() {
    this.subscribed = false;
    try { this.bc?.close(); } catch { /* noop */ }
    this.bc = null;
    if (this.client && this.channel) {
      try { this.client.removeChannel(this.channel); } catch { /* noop */ }
    }
    this.channel = null;
    this.client = null;
  }
}
