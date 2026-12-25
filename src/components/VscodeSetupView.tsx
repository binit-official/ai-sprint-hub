import { useState } from "react";
import { motion } from "framer-motion";
import {
  CheckCircle2,
  Circle,
  Copy,
  FileCode2,
  Laptop,
  Lock,
  Sparkles,
  Wrench
} from "lucide-react";
import { PARTNERS } from "../data/curriculum";
import {
  VISUAL_WORKFLOW_CARDS,
  VSCODE_EXTENSIONS,
  VSCODE_EXTENSIONS_JSON,
  VSCODE_SETTINGS_JSON
} from "../data/vscodeSetup";
import type { PartnerId, SprintState } from "../types";

export function VscodeSetupView({
  state,
  onUpdate,
  onToast
}: {
  state: SprintState;
  onUpdate: (fn: (s: SprintState) => void) => void;
  onToast: (msg: string) => void;
}) {
  const active: PartnerId = state.settings.activeUser;
  const partner: PartnerId = active === "binit" ? "arman" : "binit";
  const [catFilter, setCatFilter] = useState<string>("All");

  const cats = ["All", "Core Python", "Jupyter & Data", "API & Databases", "Git & Quality"];
  const visible = catFilter === "All" ? VSCODE_EXTENSIONS : VSCODE_EXTENSIONS.filter((e) => e.category === catFilter);

  const meDone = VSCODE_EXTENSIONS.filter((e) => state.vscodeChecks[active]?.[e.id]).length;
  const partnerDone = VSCODE_EXTENSIONS.filter((e) => state.vscodeChecks[partner]?.[e.id]).length;
  const mePct = Math.round((meDone / VSCODE_EXTENSIONS.length) * 100);

  const copy = async (text: string, msg = "Copied!") => {
    await navigator.clipboard.writeText(text).catch(() => {});
    onToast(msg);
  };

  return (
    <div className="space-y-5">
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight flex items-center gap-2">
            <Laptop className="w-6 h-6 text-[var(--binit)]" /> VS Code &amp; Jupyter Setup Lab
          </h1>
          <p className="text-sm text-[var(--text-muted)] max-w-3xl">
            Everything in our 33-day sprint runs visually inside <b>VS Code + Jupyter Notebooks (<code>.ipynb</code>)</b> — plus <b>Google Colab T4 GPU</b> for Day 23 fine-tuning. No memorizing CLI commands!
          </p>
        </div>
        <span className="text-xs font-bold font-mono px-3 py-1.5 rounded-full" style={{ background: "var(--green-soft)", color: "var(--green)" }}>
          {PARTNERS[active].name}: {meDone}/{VSCODE_EXTENSIONS.length} ({mePct}%)
        </span>
      </div>

      {/* Visual Workflow Cheat Sheet */}
      <section className="glass-card p-5 space-y-3">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-amber-400" />
          <h2 className="font-bold text-sm">How You Code Every Day (Zero CLI Memorizing!)</h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {VISUAL_WORKFLOW_CARDS.map((card) => (
            <div key={card.title} className="surface-inset p-3.5 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-[13px]">{card.title}</span>
                <kbd className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[var(--bg-elev)] border border-[var(--border-strong)] text-[var(--binit)] shrink-0">
                  {card.shortcut}
                </kbd>
              </div>
              <p className="text-[12px] text-[var(--text-muted)] leading-snug">{card.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Extension Checklist */}
      <section className="glass-card p-5 space-y-3">
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div>
            <h2 className="font-bold text-base flex items-center gap-2">
              <Wrench className="w-4 h-4 text-[var(--arman)]" />
              Required VS Code Extensions ({VSCODE_EXTENSIONS.length})
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              Check off each extension once installed on your laptop. Partner progress shows read-only.
            </p>
          </div>
          <div className="text-xs font-mono text-[var(--text-faint)]">
            {PARTNERS[active].name}: {meDone}/{VSCODE_EXTENSIONS.length} · {PARTNERS[partner].name}: {partnerDone}/{VSCODE_EXTENSIONS.length}
          </div>
        </div>

        <div className="h-2 rounded-full bg-[var(--surface-2)] overflow-hidden">
          <div className="h-full rounded-full transition-all duration-300" style={{ width: `${mePct}%`, background: "linear-gradient(90deg,#38bdf8,#a78bfa,#34d399)" }} />
        </div>

        <div className="flex flex-wrap gap-1.5">
          {cats.map((c) => (
            <button
              key={c}
              onClick={() => setCatFilter(c)}
              className={`px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer border transition ${
                catFilter === c ? "bg-[var(--surface-solid)] text-[var(--text)] border-[var(--border-strong)]" : "bg-[var(--surface-2)] text-[var(--text-muted)] border-[var(--border)]"
              }`}
            >
              {c}
            </button>
          ))}
        </div>

        <div className="space-y-2">
          {visible.map((ext) => {
            const mineOn = Boolean(state.vscodeChecks[active]?.[ext.id]);
            const partnerOn = Boolean(state.vscodeChecks[partner]?.[ext.id]);
            return (
              <motion.div
                key={ext.id}
                layout
                className="surface-inset px-3.5 py-2.5 flex items-start justify-between gap-3 flex-wrap"
                style={mineOn ? { background: "var(--green-soft)", borderColor: "rgba(52,211,153,0.4)" } : undefined}
              >
                <button
                  onClick={() => onUpdate((s) => { s.vscodeChecks[active][ext.id] = !mineOn; })}
                  className="flex items-start gap-2.5 text-left flex-1 min-w-[240px] cursor-pointer"
                >
                  {mineOn ? <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" style={{ color: "var(--green)" }} /> : <Circle className="w-4 h-4 shrink-0 mt-0.5 text-[var(--text-faint)]" />}
                  <span>
                    <span className="flex items-center gap-2 flex-wrap">
                      <span className={`text-[13px] font-bold ${mineOn ? "line-through opacity-80" : ""}`}>{ext.name}</span>
                      <code className="text-[10.5px] font-mono px-1.5 py-0.5 rounded bg-[var(--bg-elev)] border border-[var(--border)] text-[var(--text-muted)]">{ext.extId}</code>
                      <span className="text-[10px] font-semibold text-[var(--text-faint)]">{ext.usedOn}</span>
                    </span>
                    <span className="block text-[12px] text-[var(--text-muted)] mt-0.5">{ext.why}</span>
                  </span>
                </button>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => copy(ext.extId, `Copied ID: ${ext.extId}`)}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[10.5px] font-semibold bg-[var(--bg-elev)] border border-[var(--border)] cursor-pointer hover:bg-[var(--surface-hover)]"
                  >
                    <Copy className="w-3 h-3" /> ID
                  </button>
                  <span className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-[var(--text-faint)]">
                    {partnerOn ? <span style={{ color: partner === "binit" ? "var(--binit)" : "var(--arman)" }}>{PARTNERS[partner].name} ✓</span> : <><Lock className="w-3 h-3" /> {PARTNERS[partner].name}</>}
                  </span>
                </div>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* Ready-to-Copy Config Files for Arman */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <section className="glass-card p-5 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-bold text-sm flex items-center gap-1.5">
              <FileCode2 className="w-4 h-4 text-[var(--binit)]" /> <code>.vscode/extensions.json</code>
            </h3>
            <button onClick={() => copy(VSCODE_EXTENSIONS_JSON, "Copied extensions.json!")} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-[var(--surface-2)] border border-[var(--border)] cursor-pointer">
              <Copy className="w-3 h-3" /> Copy
            </button>
          </div>
          <p className="text-[11.5px] text-[var(--text-faint)]">Drop this into your repo — VS Code asks Arman to install all 17 extensions in 1 click!</p>
          <pre className="rounded-xl p-3 text-[11px] font-mono overflow-x-auto max-h-60" style={{ background: "var(--code-bg)", color: "#e2e8f0" }}>
            {VSCODE_EXTENSIONS_JSON}
          </pre>
        </section>

        <section className="glass-card p-5 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-bold text-sm flex items-center gap-1.5">
              <FileCode2 className="w-4 h-4 text-[var(--arman)]" /> <code>.vscode/settings.json</code>
            </h3>
            <button onClick={() => copy(VSCODE_SETTINGS_JSON, "Copied settings.json!")} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-[var(--surface-2)] border border-[var(--border)] cursor-pointer">
              <Copy className="w-3 h-3" /> Copy
            </button>
          </div>
          <p className="text-[11.5px] text-[var(--text-faint)]">Auto-selects your <code>.venv</code> kernel, auto-formats with Ruff on save, and configures Jupyter cleanly.</p>
          <pre className="rounded-xl p-3 text-[11px] font-mono overflow-x-auto max-h-60" style={{ background: "var(--code-bg)", color: "#e2e8f0" }}>
            {VSCODE_SETTINGS_JSON}
          </pre>
        </section>
      </div>
    </div>
  );
}
