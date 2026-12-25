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
  startedAt: number | null; // epoch ms when connected
  notice: string | null;
  error: string | null;
  localStream: MediaStream | null;
  remoteStream: MediaStream | null;
}

type SignalPayload =
  | { type: "ring"; callId: string; from: PartnerId; to: PartnerId; mode: CallMode }
  | { type: "accept"; callId: string; from: PartnerId; to: PartnerId; mode: CallMode }
  | { type: "decline"; callId: string; from: PartnerId; to: PartnerId; reason?: string }
  | { type: "hangup"; callId: string; from: PartnerId; to: PartnerId }
  | { type: "offer"; callId: string; from: PartnerId; to: PartnerId; sdp: RTCSessionDescriptionInit; renegotiate?: boolean }
  | { type: "answer"; callId: string; from: PartnerId; to: PartnerId; sdp: RTCSessionDescriptionInit }
  | { type: "ice"; callId: string; from: PartnerId; to: PartnerId; candidate: RTCIceCandidateInit }
  | { type: "media-state"; callId: string; from: PartnerId; to: PartnerId; camOn: boolean; screenOn: boolean };

const ICE_SERVERS: RTCIceServer[] = [
  { urls: "stun:stun.l.google.com:19302" },
  { urls: "stun:stun1.l.google.com:19302" },
  { urls: "stun:stun2.l.google.com:19302" },
  { urls: "stun:stun.cloudflare.com:3478" }
];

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
  private ringTimer: number | null = null;
  private timeoutTimer: number | null = null;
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
        });
    }
  }

  private sendSignal(payload: SignalPayload) {
    try { this.bc?.postMessage(payload); } catch { /* noop */ }
    if (this.channel && this.subscribed) {
      this.channel.send({ type: "broadcast", event: "signal", payload }).catch(() => {});
    }
  }

  private clearTimers() {
    if (this.ringTimer) { window.clearInterval(this.ringTimer); this.ringTimer = null; }
    if (this.timeoutTimer) { window.clearTimeout(this.timeoutTimer); this.timeoutTimer = null; }
    if (this.endedClearTimer) { window.clearTimeout(this.endedClearTimer); this.endedClearTimer = null; }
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
        // Friendly fallback to audio-only if camera missing or denied!
        const audioOnly = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
        this.cameraTrack = null;
        return { stream: audioOnly, camActive: false, notice: "Camera unavailable — joined with audio only." };
      }
    }
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
    this.cameraTrack = null;
    return { stream, camActive: false, notice: null };
  }

  private createPeerConnection(peer: PartnerId, callId: string): RTCPeerConnection {
    if (this.pc) {
      try { this.pc.close(); } catch { /* noop */ }
    }
    const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });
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

    pc.onconnectionstatechange = () => {
      if (pc.connectionState === "connected") {
        this.clearTimers();
        this.emitState({
          phase: "connected",
          startedAt: this.state.startedAt || Date.now(),
          error: null
        });
      } else if (pc.connectionState === "failed") {
        this.emitState({
          phase: "error",
          error: "P2P connection failed (strict Wi-Fi/NAT?). Try the Backup Room link below."
        });
      } else if (pc.connectionState === "closed") {
        // Handled by hangup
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
        localStream: stream,
        remoteStream: null
      });

      this.sendSignal({ type: "ring", callId, from: this.me, to: peer, mode });
      this.startRingSound("outgoing");

      this.timeoutTimer = window.setTimeout(() => {
        if (this.state.phase === "calling" && this.state.callId === callId) {
          this.onMissedCall?.(peer, mode, "out");
          this.sendSignal({ type: "hangup", callId, from: this.me!, to: peer });
          this.teardown("No answer — partner may be offline or away.");
        }
      }, 45000);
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
        localStream: stream
      });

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
      this.sendSignal({ type: "hangup", callId: this.state.callId, from: this.me, to: this.state.peer });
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

    // If turning OFF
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

    // Turning ON: reuse existing camera track or request a new one!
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
        // Only push camera to peer if not currently screen-sharing
        if (!this.state.screenOn && this.pc) {
          const sender = this.pc.getSenders().find((s) => s.track?.kind === "video");
          if (sender) {
            await sender.replaceTrack(track);
          } else {
            this.pc.addTrack(track, this.localStream || camStream);
            await this.renegotiateOffer();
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

      sTrack.onended = () => {
        this.stopScreenShare();
      };

      const sender = this.pc.getSenders().find((s) => s.track?.kind === "video");
      if (sender) {
        await sender.replaceTrack(sTrack);
      } else {
        this.pc.addTrack(sTrack, this.localStream || displayStream);
        await this.renegotiateOffer();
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
    } catch {
      // User cancelled share picker — ignore quietly
    }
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

  private async renegotiateOffer() {
    if (!this.pc || !this.me || !this.state.peer || !this.state.callId) return;
    try {
      const offer = await this.pc.createOffer();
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
      // Ignore if already busy on another call
      if (this.state.phase !== "idle" && this.state.phase !== "ended" && this.state.phase !== "error") {
        this.sendSignal({ type: "decline", callId: sig.callId, from: this.me, to: sig.from, reason: "Busy on another call" });
        return;
      }
      this.clearTimers();
      this.emitState({
        phase: "ringing",
        mode: sig.mode,
        peer: sig.from,
        callId: sig.callId,
        remoteCamOn: sig.mode === "video",
        remoteScreenOn: false,
        notice: null,
        error: null
      });
      this.startRingSound("incoming");
      this.onIncomingAlert?.(sig.from, sig.mode);
      return;
    }

    if (sig.callId !== this.state.callId) return;

    if (sig.type === "accept") {
      this.clearTimers();
      this.emitState({ phase: "connecting", remoteCamOn: sig.mode === "video" });
      const pc = this.createPeerConnection(sig.from, sig.callId);
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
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

  private teardown(message: string | null, endPhase: "ended" | "error" | "idle" = message ? "ended" : "idle") {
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

    if (endPhase === "idle") {
      this.emitState({ ...INITIAL_SNAPSHOT });
      return;
    }

    this.emitState({
      ...INITIAL_SNAPSHOT,
      phase: endPhase,
      notice: endPhase === "ended" ? message : null,
      error: endPhase === "error" ? message : null
    });

    if (endPhase === "ended") {
      this.endedClearTimer = window.setTimeout(() => {
        if (this.state.phase === "ended") this.emitState({ ...INITIAL_SNAPSHOT });
      }, 2800);
    }
  }

  dismissEnded() {
    this.clearTimers();
    this.emitState({ ...INITIAL_SNAPSHOT });
  }

  disconnectSignaling() {
    this.subscribed = false;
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
