import type { RealtimeChannel, SupabaseClient } from "@supabase/supabase-js";
import type { PartnerId } from "../types";

export type CallMode = "audio" | "video";
export type CallPhase = "idle" | "calling" | "ringing" | "connecting" | "connected" | "ended" | "error";

export interface CallSnapshot {
  phase: CallPhase;
  mode: CallMode;
  peer: PartnerId | null;
  callId: string | null;
  micOn: boolean;
  camOn: boolean;
  screenOn: boolean;
  remoteCamOn: boolean;
  remoteScreenOn: boolean;
  startedAt: number | null;
  notice: string | null;
  error: string | null;
  missed: boolean;
  localStream: MediaStream | null;
  remoteStream: MediaStream | null;
}

type SignalPayload =
  | { type: "ring"; callId: string; from: PartnerId; to: PartnerId; mode: CallMode; sentAt: number }
  | { type: "accept"; callId: string; from: PartnerId; to: PartnerId; mode: CallMode }
  | { type: "decline"; callId: string; from: PartnerId; to: PartnerId; reason?: string }
  | { type: "hangup"; callId: string; from: PartnerId; to: PartnerId; missed?: boolean }
  | { type: "offer"; callId: string; from: PartnerId; to: PartnerId; sdp: RTCSessionDescriptionInit; renegotiate?: boolean }
  | { type: "answer"; callId: string; from: PartnerId; to: PartnerId; sdp: RTCSessionDescriptionInit }
  | { type: "ice"; callId: string; from: PartnerId; to: PartnerId; candidate: RTCIceCandidateInit }
  | { type: "media-state"; callId: string; from: PartnerId; to: PartnerId; camOn: boolean; screenOn: boolean };

const TURN_STORAGE_KEY = "ai_sprint_custom_turn_v1";
const RING_EXPIRE_MS = 40_000;
const ICE_RESTART_MS = 10_000;
const CONNECT_TIMEOUT_MS = 18_000;

function getIceServers(): RTCIceServer[] {
  const servers: RTCIceServer[] = [
    { urls: "stun:stun.l.google.com:19302" },
    { urls: "stun:stun1.l.google.com:19302" },
    { urls: "stun:stun.cloudflare.com:3478" }
  ];
  // Optional user-supplied TURN relay (e.g. free Metered.ca / Cloudflare TURN stored in localStorage)
  try {
    const raw = localStorage.getItem(TURN_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as RTCIceServer | RTCIceServer[];
      if (Array.isArray(parsed)) servers.push(...parsed);
      else if (parsed?.urls) servers.push(parsed);
    }
  } catch { /* noop */ }
  return servers;
}

const INITIAL_SNAPSHOT: CallSnapshot = {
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
};

export function buildBackupMeetUrl(roomId: string): string {
  const clean = (roomId || "binit-arman-ai-2026").replace(/[^a-zA-Z0-9-]/g, "").slice(0, 40) || "aisprinthub";
  return `https://meet.jit.si/ai-sprint-hub-${clean}-room`;
}

function playBeep(freqs: number[], durationSec = 0.16, vol = 0.05) {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AudioCtx();
    freqs.forEach((f, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = f;
      const start = ctx.currentTime + i * (durationSec + 0.05);
      gain.gain.setValueAtTime(vol, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + durationSec);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + durationSec);
    });
  } catch { /* noop */ }
}

export class WebRTCCallController {
  private client: SupabaseClient | null = null;
  private channel: RealtimeChannel | null = null;
  private bc: BroadcastChannel | null = null;
  private subscribed = false;
  private me: PartnerId | null = null;
  private roomId = "";
  private soundEnabled = true;

  private pc: RTCPeerConnection | null = null;
  private localStream: MediaStream | null = null;
  private remoteStream: MediaStream | null = null;
  private screenTrack: MediaStreamTrack | null = null;
  private cameraTrack: MediaStreamTrack | null = null;
  private pendingIce: RTCIceCandidateInit[] = [];
  private pendingSignals: SignalPayload[] = [];
  private iceRestartTried = false;

  private ringTimer: number | null = null;
  private timeoutTimer: number | null = null;
  private iceRestartTimer: number | null = null;
  private connectTimer: number | null = null;
  private endedClearTimer: number | null = null;

  private state: CallSnapshot = { ...INITIAL_SNAPSHOT };
  private onState: (snap: CallSnapshot) => void;
  private onIncomingAlert?: (from: PartnerId, mode: CallMode) => void;
  private onMissedCall?: (peer: PartnerId, mode: CallMode, direction: "out" | "in") => void;

  constructor(
    onState: (snap: CallSnapshot) => void,
    callbacks?: {
      onIncomingAlert?: (from: PartnerId, mode: CallMode) => void;
      onMissedCall?: (peer: PartnerId, mode: CallMode, direction: "out" | "in") => void;
    }
  ) {
    this.onState = onState;
    this.onIncomingAlert = callbacks?.onIncomingAlert;
    this.onMissedCall = callbacks?.onMissedCall;
  }

  setSoundEnabled(enabled: boolean) {
    this.soundEnabled = enabled;
  }

  private emitState(patch: Partial<CallSnapshot>) {
    this.state = { ...this.state, ...patch };
    this.onState({ ...this.state });
  }

  connect(client: SupabaseClient | null, roomId: string, me: PartnerId) {
    if (this.me === me && this.roomId === roomId && this.client === client && this.channel) {
      return;
    }
    this.disconnectSignaling();
    this.me = me;
    this.roomId = roomId || "binit-arman-2026";
    this.client = client;

    try {
      this.bc = new BroadcastChannel(`ai-sprint-call-${this.roomId}`);
      this.bc.onmessage = (e) => {
        if (e.data) this.handleSignal(e.data as SignalPayload);
      };
    } catch { /* noop */ }

    if (client) {
      this.channel = client.channel(`call:${this.roomId}`, {
        config: { broadcast: { self: false } }
      });
      this.channel
        .on("broadcast", { event: "signal" }, (msg) => {
          if (msg.payload) this.handleSignal(msg.payload as SignalPayload);
        })
        .subscribe((status) => {
          this.subscribed = status === "SUBSCRIBED";
          if (this.subscribed && this.pendingSignals.length > 0) {
            const q = [...this.pendingSignals];
            this.pendingSignals = [];
            for (const sig of q) {
              // Never flush stale ring signals!
              if (sig.type === "ring" && Date.now() - sig.sentAt > RING_EXPIRE_MS) continue;
              this.channel?.send({ type: "broadcast", event: "signal", payload: sig }).catch(() => {});
            }
          }
        });
    }
  }

  private sendSignal(payload: SignalPayload) {
    try { this.bc?.postMessage(payload); } catch { /* noop */ }
    if (this.channel && this.subscribed) {
      this.channel.send({ type: "broadcast", event: "signal", payload }).catch(() => {});
    } else if (this.channel) {
      this.pendingSignals = [...this.pendingSignals.slice(-19), payload];
    }
  }

  private clearTimers() {
    if (this.ringTimer) { window.clearInterval(this.ringTimer); this.ringTimer = null; }
    if (this.timeoutTimer) { window.clearTimeout(this.timeoutTimer); this.timeoutTimer = null; }
    if (this.iceRestartTimer) { window.clearTimeout(this.iceRestartTimer); this.iceRestartTimer = null; }
    if (this.connectTimer) { window.clearTimeout(this.connectTimer); this.connectTimer = null; }
    if (this.endedClearTimer) { window.clearTimeout(this.endedClearTimer); this.endedClearTimer = null; }
  }

  private clearConnectWatchdogs() {
    if (this.iceRestartTimer) { window.clearTimeout(this.iceRestartTimer); this.iceRestartTimer = null; }
    if (this.connectTimer) { window.clearTimeout(this.connectTimer); this.connectTimer = null; }
  }

  private startConnectWatchdogs(isCaller: boolean) {
    this.clearConnectWatchdogs();
    this.iceRestartTried = false;

    this.iceRestartTimer = window.setTimeout(() => {
      if (this.state.phase !== "connecting" || !this.pc || this.iceRestartTried) return;
      this.iceRestartTried = true;
      this.emitState({ notice: "Slow network — retrying connection (ICE restart)…" });
      if (isCaller) {
        this.renegotiateOffer(true);
      }
    }, ICE_RESTART_MS);

    this.connectTimer = window.setTimeout(() => {
      if (this.state.phase !== "connecting") return;
      this.teardown(
        "Direct P2P call was blocked by Wi-Fi / mobile hotspot NAT. Use the Backup Room below — it works 100% of the time!",
        "error"
      );
    }, CONNECT_TIMEOUT_MS);
  }

  private startRingSound(kind: "incoming" | "outgoing") {
    if (this.ringTimer) window.clearInterval(this.ringTimer);
    const play = () => {
      if (!this.soundEnabled) return;
      if (kind === "incoming") playBeep([659, 880, 1046], 0.14, 0.06);
      else playBeep([440], 0.25, 0.035);
    };
    play();
    this.ringTimer = window.setInterval(play, kind === "incoming" ? 2400 : 3200);
  }

  private async waitForSignaling(maxMs = 3000): Promise<boolean> {
    if (this.subscribed || !this.channel) return true;
    const start = Date.now();
    while (Date.now() - start < maxMs) {
      if (this.subscribed) return true;
      await new Promise((r) => setTimeout(r, 150));
    }
    return this.subscribed;
  }

  private async acquireMedia(mode: CallMode): Promise<{ stream: MediaStream; camActive: boolean; notice: string | null }> {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      throw new Error("Your browser blocked camera/mic (requires HTTPS or localhost).");
    }
    if (mode === "video") {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: true });
        this.cameraTrack = stream.getVideoTracks()[0] || null;
        return { stream, camActive: Boolean(this.cameraTrack), notice: null };
      } catch {
        const audioOnly = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
        this.cameraTrack = null;
        return { stream: audioOnly, camActive: false, notice: "Camera unavailable — joined with audio only." };
      }
    }
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
    this.cameraTrack = null;
    return { stream, camActive: false, notice: null };
  }

  private markConnected() {
    this.clearTimers();
    this.emitState({
      phase: "connected",
      startedAt: this.state.startedAt || Date.now(),
      notice: null,
      error: null,
      missed: false
    });
  }

  private createPeerConnection(peer: PartnerId, callId: string): RTCPeerConnection {
    if (this.pc) {
      try { this.pc.close(); } catch { /* noop */ }
    }
    const pc = new RTCPeerConnection({ iceServers: getIceServers() });
    this.pc = pc;
    this.pendingIce = [];
    this.remoteStream = new MediaStream();

    pc.onicecandidate = (e) => {
      if (e.candidate && this.me) {
        this.sendSignal({
          type: "ice",
          callId,
          from: this.me,
          to: peer,
          candidate: e.candidate.toJSON()
        });
      }
    };

    pc.ontrack = (e) => {
      const stream = new MediaStream(this.remoteStream ? this.remoteStream.getTracks() : []);
      if (!stream.getTracks().some((t) => t.id === e.track.id)) {
        stream.addTrack(e.track);
      }
      e.track.onended = () => {
        if (this.remoteStream) {
          this.remoteStream.removeTrack(e.track);
          this.emitState({ remoteStream: new MediaStream(this.remoteStream.getTracks()) });
        }
      };
      this.remoteStream = stream;
      this.emitState({ remoteStream: stream });
    };

    pc.oniceconnectionstatechange = () => {
      if (pc.iceConnectionState === "connected" || pc.iceConnectionState === "completed") {
        this.markConnected();
      } else if (pc.iceConnectionState === "failed") {
        this.clearConnectWatchdogs();
        this.teardown(
          "Direct P2P call failed (strict Wi-Fi / mobile hotspot NAT). Use the Backup Room below — works everywhere!",
          "error"
        );
      }
    };

    pc.onconnectionstatechange = () => {
      if (pc.connectionState === "connected") {
        this.markConnected();
      } else if (pc.connectionState === "failed") {
        this.clearConnectWatchdogs();
        this.teardown(
          "Direct P2P call failed (strict Wi-Fi / mobile hotspot NAT). Use the Backup Room below — works everywhere!",
          "error"
        );
      }
    };

    if (this.localStream) {
      for (const track of this.localStream.getTracks()) {
        pc.addTrack(track, this.localStream);
      }
    }

    return pc;
  }

  private async drainPendingIce() {
    if (!this.pc || !this.pc.remoteDescription) return;
    const queue = [...this.pendingIce];
    this.pendingIce = [];
    for (const c of queue) {
      try { await this.pc.addIceCandidate(new RTCIceCandidate(c)); } catch { /* noop */ }
    }
  }

  async startCall(peer: PartnerId, mode: CallMode) {
    if (!this.me) return;
    if (this.state.phase !== "idle" && this.state.phase !== "ended" && this.state.phase !== "error") return;
    this.clearTimers();

    if (this.channel && !this.subscribed) {
      const ok = await this.waitForSignaling(3000);
      if (!ok) {
        this.teardown("Live connection is still reconnecting — please retry in 2 seconds.", "error");
        return;
      }
    }

    const callId = `call_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
    try {
      const { stream, camActive, notice } = await this.acquireMedia(mode);
      this.localStream = stream;
      this.emitState({
        phase: "calling",
        mode,
        peer,
        callId,
        micOn: true,
        camOn: camActive,
        screenOn: false,
        remoteCamOn: false,
        remoteScreenOn: false,
        startedAt: null,
        notice,
        error: null,
        missed: false,
        localStream: stream,
        remoteStream: null
      });

      this.sendSignal({ type: "ring", callId, from: this.me, to: peer, mode, sentAt: Date.now() });
      this.startRingSound("outgoing");

      this.timeoutTimer = window.setTimeout(() => {
        if (this.state.phase === "calling" && this.state.callId === callId) {
          this.onMissedCall?.(peer, mode, "out");
          this.sendSignal({ type: "hangup", callId, from: this.me!, to: peer, missed: true });
          this.teardown("No answer — partner missed the call.", "ended", true);
        }
      }, RING_EXPIRE_MS);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Could not access microphone/camera.";
      this.teardown(msg, "error");
    }
  }

  async answerCall(modeOverride?: CallMode) {
    if (!this.me || !this.state.peer || !this.state.callId || this.state.phase !== "ringing") return;
    this.clearTimers();
    const peer = this.state.peer;
    const callId = this.state.callId;
    const desiredMode = modeOverride || this.state.mode;

    try {
      const { stream, camActive, notice } = await this.acquireMedia(desiredMode);
      this.localStream = stream;
      this.createPeerConnection(peer, callId);

      this.emitState({
        phase: "connecting",
        mode: desiredMode,
        micOn: true,
        camOn: camActive,
        screenOn: false,
        notice,
        error: null,
        missed: false,
        localStream: stream
      });

      this.startConnectWatchdogs(false);
      this.sendSignal({ type: "accept", callId, from: this.me, to: peer, mode: desiredMode });
      this.sendSignal({ type: "media-state", callId, from: this.me, to: peer, camOn: camActive, screenOn: false });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Microphone permission denied.";
      this.sendSignal({ type: "decline", callId, from: this.me, to: peer, reason: "Mic/camera blocked" });
      this.teardown(msg, "error");
    }
  }

  declineCall() {
    if (this.me && this.state.peer && this.state.callId) {
      this.sendSignal({ type: "decline", callId: this.state.callId, from: this.me, to: this.state.peer });
    }
    this.teardown(null);
  }

  hangUp() {
    if (this.me && this.state.peer && this.state.callId) {
      const wasUnanswered = this.state.phase === "calling";
      if (wasUnanswered) {
        this.onMissedCall?.(this.state.peer, this.state.mode, "out");
      }
      this.sendSignal({ type: "hangup", callId: this.state.callId, from: this.me, to: this.state.peer, missed: wasUnanswered });
    }
    this.teardown("Call ended.");
  }

  toggleMic() {
    if (!this.localStream) return;
    const next = !this.state.micOn;
    this.localStream.getAudioTracks().forEach((t) => { t.enabled = next; });
    this.emitState({ micOn: next });
  }

  async toggleCamera() {
    if (!this.me || !this.state.peer || !this.state.callId) return;
    const next = !this.state.camOn;

    if (!next) {
      if (this.cameraTrack) this.cameraTrack.enabled = false;
      this.emitState({ camOn: false });
      this.sendSignal({
        type: "media-state",
        callId: this.state.callId,
        from: this.me,
        to: this.state.peer,
        camOn: false,
        screenOn: this.state.screenOn
      });
      return;
    }

    try {
      if (!this.cameraTrack || this.cameraTrack.readyState === "ended") {
        const camStream = await navigator.mediaDevices.getUserMedia({ video: true });
        const track = camStream.getVideoTracks()[0];
        if (!track) throw new Error("No camera detected.");
        this.cameraTrack = track;
        if (this.localStream) {
          this.localStream.getVideoTracks().forEach((old) => {
            if (old !== this.screenTrack) { this.localStream!.removeTrack(old); old.stop(); }
          });
          this.localStream.addTrack(track);
        }
        if (!this.state.screenOn && this.pc) {
          const sender = this.pc.getSenders().find((s) => s.track?.kind === "video");
          if (sender) await sender.replaceTrack(track);
          else {
            this.pc.addTrack(track, this.localStream || camStream);
            await this.renegotiateOffer(false);
          }
        }
      } else {
        this.cameraTrack.enabled = true;
      }

      this.emitState({
        camOn: true,
        localStream: this.localStream ? new MediaStream(this.localStream.getTracks()) : null,
        notice: null
      });
      this.sendSignal({
        type: "media-state",
        callId: this.state.callId,
        from: this.me,
        to: this.state.peer,
        camOn: true,
        screenOn: this.state.screenOn
      });
    } catch {
      this.emitState({ notice: "Camera unavailable or blocked." });
    }
  }

  async toggleScreenShare() {
    if (!this.me || !this.state.peer || !this.state.callId || !this.pc) return;
    if (this.state.screenOn) {
      await this.stopScreenShare();
      return;
    }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getDisplayMedia) {
      this.emitState({ notice: "Screen sharing is not supported on this browser/device." });
      return;
    }
    try {
      const displayStream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: false });
      const sTrack = displayStream.getVideoTracks()[0];
      if (!sTrack) return;
      this.screenTrack = sTrack;
      sTrack.onended = () => { this.stopScreenShare(); };

      const sender = this.pc.getSenders().find((s) => s.track?.kind === "video");
      if (sender) await sender.replaceTrack(sTrack);
      else {
        this.pc.addTrack(sTrack, this.localStream || displayStream);
        await this.renegotiateOffer(false);
      }

      const previewStream = new MediaStream([
        ...(this.localStream ? this.localStream.getAudioTracks() : []),
        sTrack
      ]);
      this.emitState({ screenOn: true, localStream: previewStream, notice: null });
      this.sendSignal({
        type: "media-state",
        callId: this.state.callId,
        from: this.me,
        to: this.state.peer,
        camOn: this.state.camOn,
        screenOn: true
      });
    } catch { /* cancelled share picker */ }
  }

  private async stopScreenShare() {
    if (this.screenTrack) {
      try { this.screenTrack.onended = null; this.screenTrack.stop(); } catch { /* noop */ }
      this.screenTrack = null;
    }
    if (this.pc) {
      const sender = this.pc.getSenders().find((s) => s.track?.kind === "video");
      if (sender) {
        if (this.cameraTrack && this.cameraTrack.readyState === "live" && this.state.camOn) {
          await sender.replaceTrack(this.cameraTrack).catch(() => {});
        } else {
          await sender.replaceTrack(null).catch(() => {});
        }
      }
    }
    const restored = new MediaStream([
      ...(this.localStream ? this.localStream.getAudioTracks() : []),
      ...(this.cameraTrack && this.cameraTrack.readyState === "live" ? [this.cameraTrack] : [])
    ]);
    this.emitState({ screenOn: false, localStream: restored });
    if (this.me && this.state.peer && this.state.callId) {
      this.sendSignal({
        type: "media-state",
        callId: this.state.callId,
        from: this.me,
        to: this.state.peer,
        camOn: this.state.camOn,
        screenOn: false
      });
    }
  }

  private async renegotiateOffer(iceRestart = false) {
    if (!this.pc || !this.me || !this.state.peer || !this.state.callId) return;
    try {
      const offer = await this.pc.createOffer(iceRestart ? { iceRestart: true } : undefined);
      await this.pc.setLocalDescription(offer);
      this.sendSignal({
        type: "offer",
        callId: this.state.callId,
        from: this.me,
        to: this.state.peer,
        sdp: offer,
        renegotiate: true
      });
    } catch { /* noop */ }
  }

  private async handleSignal(sig: SignalPayload) {
    if (!this.me || sig.to !== this.me) return;

    if (sig.type === "ring") {
      // Ignore stale ring signals delivered late after reconnect/sleep!
      if (sig.sentAt && Date.now() - sig.sentAt > RING_EXPIRE_MS) {
        this.onMissedCall?.(sig.from, sig.mode, "in");
        return;
      }
      if (this.state.phase !== "idle" && this.state.phase !== "ended" && this.state.phase !== "error") {
        this.sendSignal({ type: "decline", callId: sig.callId, from: this.me, to: sig.from, reason: "Busy on another call" });
        return;
      }
      this.clearTimers();
      const ringCallId = sig.callId;
      this.emitState({
        phase: "ringing",
        mode: sig.mode,
        peer: sig.from,
        callId: ringCallId,
        remoteCamOn: sig.mode === "video",
        remoteScreenOn: false,
        notice: null,
        error: null,
        missed: false
      });
      this.startRingSound("incoming");
      this.onIncomingAlert?.(sig.from, sig.mode);

      // Receiver-side auto-expire so ringing NEVER gets stuck forever if hangup drops!
      this.timeoutTimer = window.setTimeout(() => {
        if (this.state.phase === "ringing" && this.state.callId === ringCallId) {
          this.onMissedCall?.(sig.from, sig.mode, "in");
          this.teardown(`Missed ${sig.mode === "video" ? "video" : "audio"} call.`, "ended", true);
        }
      }, RING_EXPIRE_MS);
      return;
    }

    if (sig.callId !== this.state.callId) return;

    if (sig.type === "accept") {
      this.clearTimers();
      this.emitState({ phase: "connecting", remoteCamOn: sig.mode === "video", notice: null });
      const pc = this.createPeerConnection(sig.from, sig.callId);
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      this.startConnectWatchdogs(true);
      this.sendSignal({ type: "offer", callId: sig.callId, from: this.me, to: sig.from, sdp: offer });
      this.sendSignal({
        type: "media-state",
        callId: sig.callId,
        from: this.me,
        to: sig.from,
        camOn: this.state.camOn,
        screenOn: this.state.screenOn
      });
      return;
    }

    if (sig.type === "decline") {
      this.teardown(sig.reason || "Call declined.");
      return;
    }

    if (sig.type === "hangup") {
      if (this.state.phase === "ringing" && this.state.peer) {
        this.onMissedCall?.(this.state.peer, this.state.mode, "in");
        this.teardown(`Missed ${this.state.mode === "video" ? "video" : "audio"} call.`, "ended", true);
        return;
      }
      this.teardown("Partner ended the call.");
      return;
    }

    if (sig.type === "offer") {
      const pc = this.pc || this.createPeerConnection(sig.from, sig.callId);
      await pc.setRemoteDescription(new RTCSessionDescription(sig.sdp));
      await this.drainPendingIce();
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);
      this.sendSignal({ type: "answer", callId: sig.callId, from: this.me, to: sig.from, sdp: answer });
      return;
    }

    if (sig.type === "answer") {
      if (!this.pc) return;
      await this.pc.setRemoteDescription(new RTCSessionDescription(sig.sdp));
      await this.drainPendingIce();
      return;
    }

    if (sig.type === "ice") {
      if (this.pc && this.pc.remoteDescription) {
        try { await this.pc.addIceCandidate(new RTCIceCandidate(sig.candidate)); } catch { /* noop */ }
      } else {
        this.pendingIce.push(sig.candidate);
      }
      return;
    }

    if (sig.type === "media-state") {
      this.emitState({ remoteCamOn: sig.camOn, remoteScreenOn: sig.screenOn });
    }
  }

  private teardown(
    message: string | null,
    endPhase: "ended" | "error" | "idle" = message ? "ended" : "idle",
    missed = false
  ) {
    const lastPeer = this.state.peer;
    const lastMode = this.state.mode;
    this.clearTimers();
    if (this.screenTrack) { try { this.screenTrack.onended = null; this.screenTrack.stop(); } catch { /* noop */ } this.screenTrack = null; }
    if (this.cameraTrack) { try { this.cameraTrack.stop(); } catch { /* noop */ } this.cameraTrack = null; }
    if (this.localStream) {
      this.localStream.getTracks().forEach((t) => { try { t.stop(); } catch { /* noop */ } });
      this.localStream = null;
    }
    if (this.pc) { try { this.pc.close(); } catch { /* noop */ } this.pc = null; }
    this.remoteStream = null;
    this.pendingIce = [];
    this.iceRestartTried = false;

    if (endPhase === "idle") {
      this.emitState({ ...INITIAL_SNAPSHOT });
      return;
    }

    this.emitState({
      ...INITIAL_SNAPSHOT,
      peer: lastPeer,
      mode: lastMode,
      phase: endPhase,
      missed,
      notice: endPhase === "ended" ? message : null,
      error: endPhase === "error" ? message : null
    });

    if (endPhase === "ended" && !missed) {
      this.endedClearTimer = window.setTimeout(() => {
        if (this.state.phase === "ended" && !this.state.missed) this.emitState({ ...INITIAL_SNAPSHOT });
      }, 2800);
    }
  }

  dismissEnded() {
    this.clearTimers();
    this.emitState({ ...INITIAL_SNAPSHOT });
  }

  disconnectSignaling() {
    this.subscribed = false;
    this.pendingSignals = [];
    try { this.bc?.close(); } catch { /* noop */ }
    this.bc = null;
    if (this.client && this.channel) {
      try { this.client.removeChannel(this.channel); } catch { /* noop */ }
    }
    this.channel = null;
    this.client = null;
  }

  destroy() {
    this.teardown(null, "idle");
    this.disconnectSignaling();
  }
}
