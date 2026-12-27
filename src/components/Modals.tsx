import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import { DAYS, PARTNERS } from "../data/curriculum";
import { hashPassword } from "../lib/auth";
import { compressImage, uid } from "../lib/store";
import type { AppStatus, PartnerId, SprintState } from "../types";

function ModalShell({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <AnimatePresence>
      <motion.div
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-sm"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
      >
        <motion.div
          className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-2xl border border-[var(--border-strong)] bg-[var(--surface-solid)] shadow-2xl"
          initial={{ opacity: 0, scale: 0.96, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: 12 }}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="sticky top-0 z-10 flex items-center justify-between px-5 py-3.5 border-b border-[var(--border)] bg-[var(--surface-solid)]">
            <h3 className="font-bold text-base">{title}</h3>
            <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-[var(--surface-hover)] text-[var(--text-muted)] cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="p-5">{children}</div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}

export function ProofModal({
  state, dayId, partnerId, onClose, onSave
}: {
  state: SprintState;
  dayId: string;
  partnerId: PartnerId;
  onClose: () => void;
  onSave: (data: { prUrl: string; demoUrl: string; summary: string; bugHit: string; bugFix: string; screenshotDataUrl: string }) => void;
}) {
  const dayDef = DAYS.find((d) => d.id === dayId)!;
  const ex = state.days[dayId].proofs[partnerId];
  const [prUrl, setPrUrl] = useState(ex?.prUrl || "");
  const [demoUrl, setDemoUrl] = useState(ex?.demoUrl || "");
  const [summary, setSummary] = useState(ex?.summary || "");
  const [bugHit, setBugHit] = useState(ex?.bugHit || "");
  const [bugFix, setBugFix] = useState(ex?.bugFix || "");
  const [img, setImg] = useState(ex?.screenshotDataUrl || "");

  return (
    <ModalShell title={`Submit Proof — ${dayDef.code} (${PARTNERS[partnerId].name})`} onClose={onClose}>
      <form
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          if (!summary.trim()) return;
          onSave({ prUrl: prUrl.trim(), demoUrl: demoUrl.trim(), summary: summary.trim(), bugHit: bugHit.trim(), bugFix: bugFix.trim(), screenshotDataUrl: img });
        }}
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-[var(--text-muted)] mb-1">GitHub PR / Commit URL</label>
            <input className="input-ui text-xs" placeholder="https://github.com/..." value={prUrl} onChange={(e) => setPrUrl(e.target.value)} />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[var(--text-muted)] mb-1">Live Demo URL (optional)</label>
            <input className="input-ui text-xs" placeholder="https://..." value={demoUrl} onChange={(e) => setDemoUrl(e.target.value)} />
          </div>
        </div>
        <div>
          <label className="block text-xs font-semibold text-[var(--text-muted)] mb-1">3-Line Summary</label>
          <textarea className="input-ui text-xs min-h-[78px]" required placeholder="What you built + key concept + trade-off..." value={summary} onChange={(e) => setSummary(e.target.value)} />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[var(--text-muted)] mb-1">1 Bug Hit (Auto-saves to STAR Interview Bank!)</label>
          <textarea className="input-ui text-xs min-h-[62px]" placeholder="What broke or surprised you?" value={bugHit} onChange={(e) => setBugHit(e.target.value)} />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[var(--text-muted)] mb-1">Why It Broke &amp; How You Fixed It</label>
          <textarea className="input-ui text-xs min-h-[62px]" placeholder="Root cause + exact fix..." value={bugFix} onChange={(e) => setBugFix(e.target.value)} />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[var(--text-muted)] mb-1">Screenshot (optional, auto-compressed)</label>
          <input
            type="file"
            accept="image/*"
            className="input-ui text-xs"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              if (f) setImg(await compressImage(f));
            }}
          />
          {img && (
            <div className="mt-2">
              <img src={img} alt="preview" className="max-h-40 rounded-lg border border-[var(--border)]" />
              <button type="button" onClick={() => setImg("")} className="block mt-1 text-xs text-rose-400 cursor-pointer">Remove image</button>
            </div>
          )}
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl text-xs font-semibold bg-[var(--surface-2)] border border-[var(--border)] cursor-pointer">Cancel</button>
          <button type="submit" className="btn-brand px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer">Save Proof</button>
        </div>
      </form>
    </ModalShell>
  );
}

export function DoubtModal({
  defaultDayId,
  author,
  onClose,
  onSave
}: {
  defaultDayId: string;
  author: PartnerId;
  onClose: () => void;
  onSave: (d: { dayId: string; topic: string; tried: string; code: string; errorLog: string; solo15mDone: boolean; imageDataUrl: string }) => void;
}) {
  const [dayId, setDayId] = useState(defaultDayId);
  const [topic, setTopic] = useState("");
  const [tried, setTried] = useState("");
  const [code, setCode] = useState("");
  const [errorLog, setErrorLog] = useState("");
  const [solo15mDone, setSolo15mDone] = useState(true);
  const [img, setImg] = useState("");

  return (
    <ModalShell title={`Raise a Doubt (as ${PARTNERS[author].name})`} onClose={onClose}>
      <form
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          if (!topic.trim() || !errorLog.trim()) return;
          onSave({ dayId, topic: topic.trim(), tried: tried.trim(), code: code.trim(), errorLog: errorLog.trim(), solo15mDone, imageDataUrl: img });
        }}
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-[var(--text-muted)] mb-1">Day</label>
            <select className="input-ui text-xs" value={dayId} onChange={(e) => setDayId(e.target.value)}>
              {DAYS.map((d) => <option key={d.id} value={d.id}>{d.code} — {d.title}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[var(--text-muted)] mb-1">Topic / Concept</label>
            <input className="input-ui text-xs" required placeholder="e.g., RRF fusion math" value={topic} onChange={(e) => setTopic(e.target.value)} />
          </div>
        </div>
        <div>
          <label className="block text-xs font-semibold text-[var(--text-muted)] mb-1">What I Already Tried</label>
          <textarea className="input-ui text-xs min-h-[60px]" required value={tried} onChange={(e) => setTried(e.target.value)} />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[var(--text-muted)] mb-1">Code Snippet (optional)</label>
          <textarea className="input-ui font-mono text-xs min-h-[70px]" value={code} onChange={(e) => setCode(e.target.value)} />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[var(--text-muted)] mb-1">Error / Exact Question</label>
          <textarea className="input-ui text-xs min-h-[60px]" required value={errorLog} onChange={(e) => setErrorLog(e.target.value)} />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[var(--text-muted)] mb-1">Screenshot (optional)</label>
          <input type="file" accept="image/*" className="input-ui text-xs" onChange={async (e) => { const f = e.target.files?.[0]; if (f) setImg(await compressImage(f)); }} />
        </div>
        <label className="flex items-center gap-2 text-xs cursor-pointer">
          <input type="checkbox" checked={solo15mDone} onChange={(e) => setSolo15mDone(e.target.checked)} />
          I tried 15 minutes solo first (Bug Timebox Rule)
        </label>
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl text-xs font-semibold bg-[var(--surface-2)] border border-[var(--border)] cursor-pointer">Cancel</button>
          <button type="submit" className="btn-brand px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer">Post Doubt</button>
        </div>
      </form>
    </ModalShell>
  );
}

export function AppModal({ onClose, onSave }: { onClose: () => void; onSave: (d: { company: string; role: string; url: string; status: AppStatus; notes: string; demoSent: boolean }) => void }) {
  const [company, setCompany] = useState("");
  const [role, setRole] = useState("");
  const [url, setUrl] = useState("");
  const [status, setStatus] = useState<AppStatus>("applied");
  const [notes, setNotes] = useState("");
  const [demoSent, setDemoSent] = useState(true);
  return (
    <ModalShell title="Log Job Application" onClose={onClose}>
      <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); if (!company.trim() || !role.trim()) return; onSave({ company: company.trim(), role: role.trim(), url: url.trim(), status, notes: notes.trim(), demoSent }); }}>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div><label className="block text-xs font-semibold text-[var(--text-muted)] mb-1">Company</label><input className="input-ui text-xs" required value={company} onChange={(e) => setCompany(e.target.value)} /></div>
          <div><label className="block text-xs font-semibold text-[var(--text-muted)] mb-1">Role</label><input className="input-ui text-xs" required placeholder="AI Engineer / GenAI Intern" value={role} onChange={(e) => setRole(e.target.value)} /></div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div><label className="block text-xs font-semibold text-[var(--text-muted)] mb-1">Job URL</label><input className="input-ui text-xs" placeholder="https://..." value={url} onChange={(e) => setUrl(e.target.value)} /></div>
          <div>
            <label className="block text-xs font-semibold text-[var(--text-muted)] mb-1">Status</label>
            <select className="input-ui text-xs" value={status} onChange={(e) => setStatus(e.target.value as AppStatus)}>
              {(["saved", "applied", "oa", "interview", "offer", "rejected"] as AppStatus[]).map((s) => <option key={s} value={s}>{s.toUpperCase()}</option>)}
            </select>
          </div>
        </div>
        <div><label className="block text-xs font-semibold text-[var(--text-muted)] mb-1">Notes</label><textarea className="input-ui text-xs" value={notes} onChange={(e) => setNotes(e.target.value)} /></div>
        <label className="flex items-center gap-2 text-xs cursor-pointer"><input type="checkbox" checked={demoSent} onChange={(e) => setDemoSent(e.target.checked)} /> Sent live capstone URL + eval metrics</label>
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl text-xs font-semibold bg-[var(--surface-2)] border border-[var(--border)] cursor-pointer">Cancel</button>
          <button type="submit" className="btn-brand px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer">Save</button>
        </div>
      </form>
    </ModalShell>
  );
}

export function MetricModal({ defaultDay, onClose, onSave }: { defaultDay: string; onClose: () => void; onSave: (m: { id: string; label: string; date: string; recallAtK: number; mrr: number; faithfulness: number; ttftMs: number; tokensPerSec: number; costPer1k: number; notes: string }) => void }) {
  const [label, setLabel] = useState("");
  const [date, setDate] = useState(defaultDay);
  const [recallAtK, setRecall] = useState("0.78");
  const [mrr, setMrr] = useState("0.64");
  const [faithfulness, setFaith] = useState("0.82");
  const [ttftMs, setTtft] = useState("1200");
  const [tokensPerSec, setTps] = useState("45");
  const [costPer1k, setCost] = useState("0.42");
  const [notes, setNotes] = useState("");

  return (
    <ModalShell title="Log Capstone Benchmark" onClose={onClose}>
      <form className="space-y-3" onSubmit={(e) => {
        e.preventDefault();
        if (!label.trim()) return;
        onSave({ id: uid("m"), label: label.trim(), date, recallAtK: Number(recallAtK), mrr: Number(mrr), faithfulness: Number(faithfulness), ttftMs: Number(ttftMs), tokensPerSec: Number(tokensPerSec), costPer1k: Number(costPer1k), notes });
      }}>
        <div className="grid grid-cols-2 gap-3">
          <div><label className="block text-xs font-semibold text-[var(--text-muted)] mb-1">Version Label</label><input className="input-ui text-xs" required placeholder="v2 Hybrid + Rerank" value={label} onChange={(e) => setLabel(e.target.value)} /></div>
          <div><label className="block text-xs font-semibold text-[var(--text-muted)] mb-1">Day</label><input className="input-ui text-xs" value={date} onChange={(e) => setDate(e.target.value)} /></div>
        </div>
        <div className="grid grid-cols-3 gap-2">
          <div><label className="block text-xs font-semibold text-[var(--text-muted)] mb-1">Recall@k</label><input className="input-ui text-xs" type="number" step="0.01" min="0" max="1" value={recallAtK} onChange={(e) => setRecall(e.target.value)} /></div>
          <div><label className="block text-xs font-semibold text-[var(--text-muted)] mb-1">MRR</label><input className="input-ui text-xs" type="number" step="0.01" min="0" max="1" value={mrr} onChange={(e) => setMrr(e.target.value)} /></div>
          <div><label className="block text-xs font-semibold text-[var(--text-muted)] mb-1">Faithfulness</label><input className="input-ui text-xs" type="number" step="0.01" min="0" max="1" value={faithfulness} onChange={(e) => setFaith(e.target.value)} /></div>
        </div>
        <div className="grid grid-cols-3 gap-2">
          <div><label className="block text-xs font-semibold text-[var(--text-muted)] mb-1">TTFT (ms)</label><input className="input-ui text-xs" type="number" value={ttftMs} onChange={(e) => setTtft(e.target.value)} /></div>
          <div><label className="block text-xs font-semibold text-[var(--text-muted)] mb-1">Tokens/s</label><input className="input-ui text-xs" type="number" value={tokensPerSec} onChange={(e) => setTps(e.target.value)} /></div>
          <div><label className="block text-xs font-semibold text-[var(--text-muted)] mb-1">$/1k Qs</label><input className="input-ui text-xs" type="number" step="0.01" value={costPer1k} onChange={(e) => setCost(e.target.value)} /></div>
        </div>
        <div><label className="block text-xs font-semibold text-[var(--text-muted)] mb-1">Notes</label><input className="input-ui text-xs" placeholder="What changed?" value={notes} onChange={(e) => setNotes(e.target.value)} /></div>
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl text-xs font-semibold bg-[var(--surface-2)] border border-[var(--border)] cursor-pointer">Cancel</button>
          <button type="submit" className="btn-brand px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer">Save Snapshot</button>
        </div>
      </form>
    </ModalShell>
  );
}

export function SettingsModal({
  state,
  onClose,
  onSaveSettings,
  onChangePassword,
  onDisconnect,
  onExport,
  onExportICS,
  onImport,
  onReset
}: {
  state: SprintState;
  onClose: () => void;
  onSaveSettings: (u: { sprintStartDate: string; autoSelectToday: boolean; teachBackTime: string; soundEnabled: boolean; supabaseUrl: string; supabaseAnonKey: string; roomId: string; githubRepo: string }) => void;
  onChangePassword: (newHash: string) => void;
  onDisconnect: () => void;
  onExport: () => void;
  onExportICS: () => void;
  onImport: (text: string) => void;
  onReset: () => void;
}) {
  const [startDate, setStartDate] = useState(state.settings.sprintStartDate || "2026-12-25");
  const [autoToday, setAutoToday] = useState(state.settings.autoSelectToday ?? true);
  const [tbTime, setTbTime] = useState(state.settings.teachBackTime || "21:00");
  const [sound, setSound] = useState(state.settings.soundEnabled);
  const [url, setUrl] = useState(state.settings.supabaseUrl || "");
  const [key, setKey] = useState(state.settings.supabaseAnonKey || "");
  const [room, setRoom] = useState(state.settings.roomId || "binit-arman-2026");
  const [ghRepo, setGhRepo] = useState(state.settings.githubRepo || "");
  const [newPw, setNewPw] = useState("");
  const [pwMsg, setPwMsg] = useState("");

  return (
    <ModalShell title="Schedule, Live Sync & Backup" onClose={onClose}>
      <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); onSaveSettings({ sprintStartDate: startDate, autoSelectToday: autoToday, teachBackTime: tbTime, soundEnabled: sound, supabaseUrl: url.trim(), supabaseAnonKey: key.trim(), roomId: room.trim(), githubRepo: ghRepo.trim() }); }}>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-[var(--text-muted)] mb-1">Sprint Start Date (P1)</label>
            <input className="input-ui text-xs" type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[var(--text-muted)] mb-1">Night Teach-Back Time</label>
            <input className="input-ui text-xs" type="time" value={tbTime} onChange={(e) => setTbTime(e.target.value)} />
          </div>
        </div>
        <div className="flex flex-wrap gap-4 pt-1">
          <label className="flex items-center gap-2 text-xs cursor-pointer"><input type="checkbox" checked={autoToday} onChange={(e) => setAutoToday(e.target.checked)} /> Auto-open today&apos;s date on load</label>
          <label className="flex items-center gap-2 text-xs cursor-pointer"><input type="checkbox" checked={sound} onChange={(e) => setSound(e.target.checked)} /> Timer chime sound</label>
        </div>

        <hr className="border-[var(--border)] my-3" />
        <h4 className="font-bold text-sm">Live 2-Person Sync (Supabase Free Tier)</h4>
        <p className="text-[11.5px] text-[var(--text-faint)]">Run <code>supabase/schema.sql</code> in Supabase SQL Editor. Set <code>VITE_SUPABASE_URL</code>, <code>VITE_SUPABASE_ANON_KEY</code> &amp; <code>VITE_SPRINT_ROOM_ID</code> in Vercel/Netlify to auto-connect everyone, or paste below.</p>
        <div><label className="block text-xs font-semibold text-[var(--text-muted)] mb-1">Supabase URL</label><input className="input-ui text-xs" placeholder="https://xyz.supabase.co" value={url} onChange={(e) => setUrl(e.target.value)} /></div>
        <div><label className="block text-xs font-semibold text-[var(--text-muted)] mb-1">Anon Public Key</label><input className="input-ui text-xs" placeholder="eyJhbGciOi..." value={key} onChange={(e) => setKey(e.target.value)} /></div>
        <div><label className="block text-xs font-semibold text-[var(--text-muted)] mb-1">Shared Room ID</label><input className="input-ui font-mono text-xs" value={room} onChange={(e) => setRoom(e.target.value)} /></div>
        <div><label className="block text-xs font-semibold text-[var(--text-muted)] mb-1">Shared GitHub Repo (for real PR sync)</label><input className="input-ui font-mono text-xs" placeholder="owner/repo (e.g. binit-official/ai-capstone)" value={ghRepo} onChange={(e) => setGhRepo(e.target.value)} /></div>

        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onDisconnect} className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-[var(--surface-2)] border border-[var(--border)] cursor-pointer">Local Only</button>
          <button type="submit" className="btn-brand px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer">Save &amp; Connect</button>
        </div>
      </form>

      <hr className="border-[var(--border)] my-4" />
      <h4 className="font-bold text-sm mb-1.5">Change My Password ({PARTNERS[state.settings.activeUser].name})</h4>
      <form
        className="flex gap-2 items-center mb-1"
        onSubmit={async (e) => {
          e.preventDefault();
          if (newPw.length < 4) { setPwMsg("Use at least 4 characters."); return; }
          const hashed = await hashPassword(newPw);
          onChangePassword(hashed);
          setNewPw("");
          setPwMsg("Password updated!");
        }}
      >
        <input className="input-ui text-xs flex-1" type="password" placeholder="New password (min 4 chars)" value={newPw} onChange={(e) => setNewPw(e.target.value)} />
        <button type="submit" className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-[var(--surface-2)] border border-[var(--border-strong)] cursor-pointer hover:bg-[var(--surface-hover)]">Update</button>
      </form>
      {pwMsg && <p className="text-[11px] mb-1" style={{ color: "var(--green)" }}>{pwMsg}</p>}
      <p className="text-[10.5px] text-[var(--text-faint)]">Client-side login keeps each partner&apos;s workspace cleanly separated. For server-enforced security on a public site, enable Supabase Auth with RLS.</p>

      <hr className="border-[var(--border)] my-4" />
      <h4 className="font-bold text-xs uppercase tracking-wider text-[var(--text-faint)] mb-2">Calendar &amp; Backup</h4>
      <div className="flex flex-wrap gap-2">
        <button onClick={onExportICS} className="px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer" style={{ background: "var(--binit-soft)", color: "var(--binit)", border: "1px solid var(--binit-border)" }}>Export 33-Day Calendar (.ics)</button>
        <button onClick={onExport} className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-[var(--surface-2)] border border-[var(--border)] cursor-pointer hover:bg-[var(--surface-hover)]">Export JSON</button>
        <label className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-[var(--surface-2)] border border-[var(--border)] cursor-pointer hover:bg-[var(--surface-hover)]">
          Import JSON
          <input type="file" accept=".json" className="hidden" onChange={(e) => {
            const f = e.target.files?.[0];
            if (!f) return;
            const r = new FileReader();
            r.onload = () => onImport(String(r.result || ""));
            r.readAsText(f);
          }} />
        </label>
        <button onClick={onReset} className="px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer" style={{ background: "var(--rose-soft)", color: "var(--rose)", border: "1px solid rgba(251,113,133,0.35)" }}>Reset All</button>
      </div>
    </ModalShell>
  );
}
