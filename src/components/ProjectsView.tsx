import { useState } from "react";
import { motion } from "framer-motion";
import confetti from "canvas-confetti";
import {
  Bot,
  CheckCircle2,
  Circle,
  Copy,
  ExternalLink,
  Layers,
  Lock,
  Rocket,
  ShieldAlert,
  Sparkles
} from "lucide-react";
import { PARTNERS } from "../data/curriculum";
import { HIRING_EDGE_ITEMS, PROJECTS } from "../data/projects";
import { safeUrl } from "../lib/store";
import type { PartnerId, ProjectStatus, SprintState } from "../types";

const STATUS_META: Record<ProjectStatus, { label: string; bg: string; color: string }> = {
  planned: { label: "Planned", bg: "var(--surface-2)", color: "var(--text-muted)" },
  building: { label: "Building", bg: "var(--amber-soft)", color: "var(--amber)" },
  live: { label: "Live / Shipped", bg: "var(--binit-soft)", color: "var(--binit)" },
  resume: { label: "On Resume ✓", bg: "var(--green-soft)", color: "var(--green)" }
};

export function ProjectsView({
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
  const [filter, setFilter] = useState<"all" | "project" | "agent" | "resume">("all");
  const [expanded, setExpanded] = useState<Record<string, boolean>>({ docguard: true, "sentinel-ops": true });

  const myMap = state.projects[active] || {};
  const otherMap = state.projects[partner] || {};

  const filtered = PROJECTS.filter((p) => {
    if (filter === "project") return p.kind === "project";
    if (filter === "agent") return p.kind === "agent";
    if (filter === "resume") return myMap[p.id]?.status === "resume";
    return true;
  });

  const cntStatus = (st: ProjectStatus) => PROJECTS.filter((p) => (myMap[p.id]?.status || "planned") === st).length;
  const edgeDoneMe = HIRING_EDGE_ITEMS.filter((i) => state.hiringEdge[active]?.[i.id]).length;
  const edgeDonePartner = HIRING_EDGE_ITEMS.filter((i) => state.hiringEdge[partner]?.[i.id]).length;

  const copyBullet = async (txt: string) => {
    await navigator.clipboard.writeText(txt).catch(() => {});
    onToast("Resume bullet copied! Replace [X]/[Y]/[Z] with your real numbers.");
  };

  return (
    <div className="space-y-5">
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight flex items-center gap-2">
            <Rocket className="w-6 h-6 text-[var(--binit)]" /> Industry Projects &amp; Agents
          </h1>
          <p className="text-sm text-[var(--text-muted)] max-w-3xl">
            Zero generic &quot;Chat with PDF&quot; fluff. Pick <b>2–3 flagship builds</b> (start with <b>DocGuard AI</b> + <b>Sentinel Ops</b> + <b>MetricLens</b>) and ship them with real metrics, tests, and live URLs for your resume.
          </p>
        </div>
        <span className="text-xs font-semibold px-3 py-1.5 rounded-full bg-[var(--surface-2)] border border-[var(--border)]">
          Tracking <b style={{ color: active === "binit" ? "var(--binit)" : "var(--arman)" }}>{PARTNERS[active].name}&apos;s</b> Portfolio (view-only for {PARTNERS[partner].name})
        </span>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="glass-card p-4">
          <div className="text-[11px] uppercase tracking-wider font-bold text-[var(--text-faint)]">Portfolio Blueprints</div>
          <div className="text-2xl font-extrabold mt-1">{PROJECTS.length}</div>
          <div className="text-[11px] text-[var(--text-muted)]">3 projects · 3 agents</div>
        </div>
        <div className="glass-card p-4">
          <div className="text-[11px] uppercase tracking-wider font-bold text-[var(--text-faint)]">Building</div>
          <div className="text-2xl font-extrabold mt-1" style={{ color: "var(--amber)" }}>{cntStatus("building")}</div>
        </div>
        <div className="glass-card p-4">
          <div className="text-[11px] uppercase tracking-wider font-bold text-[var(--text-faint)]">Live / Shipped</div>
          <div className="text-2xl font-extrabold mt-1" style={{ color: "var(--binit)" }}>{cntStatus("live")}</div>
        </div>
        <div className="glass-card p-4">
          <div className="text-[11px] uppercase tracking-wider font-bold text-[var(--text-faint)]">On Resume</div>
          <div className="text-2xl font-extrabold mt-1" style={{ color: "var(--green)" }}>{cntStatus("resume")}</div>
        </div>
      </div>

      {/* Filters */}
      <div className="inline-flex gap-1 p-1 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] flex-wrap">
        {([
          ["all", `All (${PROJECTS.length})`],
          ["project", "Projects (3)"],
          ["agent", "Agents (3)"],
          ["resume", "On Resume"]
        ] as const).map(([k, lbl]) => (
          <button
            key={k}
            onClick={() => setFilter(k)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition ${
              filter === k ? "bg-[var(--surface-solid)] text-[var(--text)] shadow" : "text-[var(--text-muted)]"
            }`}
          >
            {lbl}
          </button>
        ))}
      </div>

      {/* Project Cards */}
      <div className="space-y-4">
        {filtered.length === 0 ? (
          <div className="glass-card p-10 text-center border-dashed">
            <h4 className="font-bold text-sm mb-1">No projects marked &quot;On Resume&quot; yet</h4>
            <p className="text-xs text-[var(--text-muted)]">Ship a project and switch its status to <b>On Resume ✓</b> to track it here.</p>
          </div>
        ) : (
          filtered.map((proj) => {
            const mine = myMap[proj.id] || { status: "planned" as ProjectStatus, repoUrl: "", liveUrl: "", impactMetric: "", checks: {} };
            const theirs = otherMap[proj.id] || { status: "planned" as ProjectStatus, repoUrl: "", liveUrl: "", impactMetric: "", checks: {} };
            const myDone = proj.steps.filter((s) => mine.checks[s.id]).length;
            const otherDone = proj.steps.filter((s) => theirs.checks[s.id]).length;
            const myPct = Math.round((myDone / proj.steps.length) * 100);
            const otherPct = Math.round((otherDone / proj.steps.length) * 100);
            const isOpen = expanded[proj.id] ?? false;
            const meta = STATUS_META[mine.status] || STATUS_META.planned;

            return (
              <motion.article
                key={proj.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="glass-card overflow-hidden"
                style={{ borderTop: `3px solid ${proj.kind === "agent" ? "var(--arman)" : "var(--binit)"}` }}
              >
                <div className="p-5 space-y-3">
                  <div className="flex items-start justify-between gap-3 flex-wrap">
                    <div className="space-y-1.5 flex-1 min-w-[260px]">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span
                          className="inline-flex items-center gap-1 text-[10.5px] font-bold px-2.5 py-0.5 rounded-full"
                          style={{
                            background: proj.kind === "agent" ? "var(--arman-soft)" : "var(--binit-soft)",
                            color: proj.kind === "agent" ? "var(--arman)" : "var(--binit)"
                          }}
                        >
                          {proj.kind === "agent" ? <Bot className="w-3 h-3" /> : <Layers className="w-3 h-3" />}
                          {proj.kind === "agent" ? "INDUSTRY AGENT" : "SYSTEMS PROJECT"}
                        </span>
                        <span className="text-[10.5px] font-semibold px-2 py-0.5 rounded-full bg-[var(--surface-2)] border border-[var(--border)] text-[var(--text-muted)]">
                          {proj.tier}
                        </span>
                        <span className="text-[10.5px] font-mono text-[var(--text-faint)]">Built: {proj.builtOnDays}</span>
                      </div>
                      <h2 className="text-lg font-extrabold tracking-tight">{proj.name}</h2>
                      <p className="text-sm text-[var(--text-muted)] leading-snug">{proj.tagline}</p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0 flex-wrap">
                      <select
                        value={mine.status}
                        onChange={(e) => {
                          const next = e.target.value as ProjectStatus;
                          onUpdate((s) => {
                            if (!s.projects[active][proj.id]) {
                              s.projects[active][proj.id] = { status: next, repoUrl: "", liveUrl: "", impactMetric: "", checks: {} };
                            } else {
                              s.projects[active][proj.id].status = next;
                            }
                          });
                          if (next === "live" || next === "resume") {
                            confetti({ particleCount: 70, spread: 75 });
                            onToast(next === "resume" ? `${proj.name} added to your resume!` : `${proj.name} is LIVE!`);
                          }
                        }}
                        className="rounded-lg px-2.5 py-1.5 text-xs font-bold border outline-none cursor-pointer"
                        style={{ background: meta.bg, color: meta.color, borderColor: "var(--border-strong)" }}
                      >
                        <option value="planned">Planned</option>
                        <option value="building">Building</option>
                        <option value="live">Live / Shipped</option>
                        <option value="resume">On Resume ✓</option>
                      </select>

                      <button
                        onClick={() => setExpanded((p) => ({ ...p, [proj.id]: !isOpen }))}
                        className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-[var(--surface-2)] hover:bg-[var(--surface-hover)] border border-[var(--border-strong)] cursor-pointer"
                      >
                        {isOpen ? "Collapse" : "Open Blueprint"}
                      </button>
                    </div>
                  </div>

                  {/* Stack pills */}
                  <div className="flex flex-wrap gap-1.5">
                    {proj.stack.map((tech) => (
                      <span key={tech} className="text-[10.5px] font-mono px-2 py-0.5 rounded-md bg-[var(--surface-2)] border border-[var(--border)] text-[var(--text-muted)]">
                        {tech}
                      </span>
                    ))}
                  </div>

                  {/* Dual progress bars */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                    <div>
                      <div className="flex justify-between text-[11px] font-bold mb-1" style={{ color: active === "binit" ? "var(--binit)" : "var(--arman)" }}>
                        <span>{PARTNERS[active].name} (You)</span>
                        <span className="font-mono">{myDone}/{proj.steps.length} ({myPct}%)</span>
                      </div>
                      <div className="h-1.5 rounded-full bg-[var(--surface-2)] overflow-hidden">
                        <div className="h-full rounded-full transition-all" style={{ width: `${myPct}%`, background: active === "binit" ? "var(--binit)" : "var(--arman)" }} />
                      </div>
                    </div>
                    <div>
                      <div className="flex justify-between text-[11px] font-bold mb-1 text-[var(--text-faint)]">
                        <span>{PARTNERS[partner].name} ({STATUS_META[theirs.status]?.label || "Planned"})</span>
                        <span className="font-mono">{otherDone}/{proj.steps.length} ({otherPct}%)</span>
                      </div>
                      <div className="h-1.5 rounded-full bg-[var(--surface-2)] overflow-hidden">
                        <div className="h-full rounded-full transition-all opacity-75" style={{ width: `${otherPct}%`, background: partner === "binit" ? "var(--binit)" : "var(--arman)" }} />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Expanded Blueprint */}
                {isOpen && (
                  <div className="px-5 pb-5 pt-4 border-t border-[var(--border)] space-y-4 bg-[var(--bg-elev)]/45">
                    <div className="surface-inset p-3.5 text-[13px] leading-relaxed">
                      <div className="flex items-center gap-1.5 text-xs font-bold mb-1" style={{ color: "var(--green)" }}>
                        <Sparkles className="w-3.5 h-3.5" /> Why Hiring Managers Care (Not Generic!)
                      </div>
                      {proj.whyNotGeneric}
                    </div>

                    {/* Build Checklist (Account-Locked!) */}
                    <div className="space-y-2">
                      <div className="text-xs font-bold uppercase tracking-wider text-[var(--text-faint)]">
                        {PARTNERS[active].name}&apos;s Implementation Checklist ({myDone}/{proj.steps.length})
                      </div>
                      {proj.steps.map((st, idx) => {
                        const checked = Boolean(mine.checks[st.id]);
                        const pChecked = Boolean(theirs.checks[st.id]);
                        return (
                          <button
                            key={st.id}
                            onClick={() => {
                              onUpdate((s) => {
                                if (!s.projects[active][proj.id]) {
                                  s.projects[active][proj.id] = { status: "building", repoUrl: "", liveUrl: "", impactMetric: "", checks: {} };
                                }
                                const next = !s.projects[active][proj.id].checks[st.id];
                                s.projects[active][proj.id].checks[st.id] = next;
                                if (next && s.projects[active][proj.id].status === "planned") {
                                  s.projects[active][proj.id].status = "building";
                                }
                              });
                            }}
                            className="w-full text-left surface-inset px-3 py-2.5 flex items-center gap-2.5 cursor-pointer transition hover:border-[var(--border-strong)]"
                            style={checked ? { background: "var(--green-soft)", borderColor: "rgba(52,211,153,0.4)" } : undefined}
                          >
                            {checked ? <CheckCircle2 className="w-4 h-4 shrink-0" style={{ color: "var(--green)" }} /> : <Circle className="w-4 h-4 shrink-0 text-[var(--text-faint)]" />}
                            <span className={`text-[13px] flex-1 ${checked ? "line-through opacity-80" : ""}`}>
                              <span className="font-mono text-[11px] text-[var(--text-faint)] mr-1.5">{idx + 1}.</span>
                              {st.text}
                            </span>
                            {pChecked && (
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0" style={{ background: partner === "binit" ? "var(--binit-soft)" : "var(--arman-soft)", color: partner === "binit" ? "var(--binit)" : "var(--arman)" }}>
                                {PARTNERS[partner].name} ✓
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>

                    {/* Links & Measured Metric (Own account editable) */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-[11px] font-semibold text-[var(--text-muted)] mb-1">My GitHub Repo URL</label>
                        <div className="flex gap-1.5">
                          <input
                            className="input-ui text-xs"
                            placeholder="https://github.com/..."
                            value={mine.repoUrl}
                            onChange={(e) => onUpdate((s) => {
                              if (!s.projects[active][proj.id]) s.projects[active][proj.id] = { status: "planned", repoUrl: "", liveUrl: "", impactMetric: "", checks: {} };
                              s.projects[active][proj.id].repoUrl = e.target.value;
                            })}
                          />
                          {safeUrl(mine.repoUrl) && (
                            <a href={safeUrl(mine.repoUrl)} target="_blank" rel="noopener noreferrer" className="p-2 rounded-lg bg-[var(--surface-2)] border border-[var(--border)]">
                              <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                          )}
                        </div>
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-[var(--text-muted)] mb-1">My Live Demo URL</label>
                        <div className="flex gap-1.5">
                          <input
                            className="input-ui text-xs"
                            placeholder="https://..."
                            value={mine.liveUrl}
                            onChange={(e) => onUpdate((s) => {
                              if (!s.projects[active][proj.id]) s.projects[active][proj.id] = { status: "planned", repoUrl: "", liveUrl: "", impactMetric: "", checks: {} };
                              s.projects[active][proj.id].liveUrl = e.target.value;
                            })}
                          />
                          {safeUrl(mine.liveUrl) && (
                            <a href={safeUrl(mine.liveUrl)} target="_blank" rel="noopener noreferrer" className="p-2 rounded-lg bg-[var(--surface-2)] border border-[var(--border)]">
                              <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                          )}
                        </div>
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-[var(--text-muted)] mb-1">Headline Metric (for Resume)</label>
                        <input
                          className="input-ui text-xs"
                          placeholder="e.g., 89% Recall@5, 1.2s TTFT"
                          value={mine.impactMetric}
                          onChange={(e) => onUpdate((s) => {
                            if (!s.projects[active][proj.id]) s.projects[active][proj.id] = { status: "planned", repoUrl: "", liveUrl: "", impactMetric: "", checks: {} };
                            s.projects[active][proj.id].impactMetric = e.target.value;
                          })}
                        />
                      </div>
                    </div>

                    {/* Ready-to-Copy Resume Bullets */}
                    <div className="space-y-2">
                      <div className="text-xs font-bold uppercase tracking-wider text-[var(--text-faint)]">
                        Copy-Paste Resume Bullets (Replace [X]/[Y]/[Z] With Your Measured Numbers!)
                      </div>
                      {proj.resumeBullets.map((b, idx) => (
                        <div key={idx} className="surface-inset p-3 flex items-start justify-between gap-3">
                          <p className="text-[12.5px] leading-relaxed text-[var(--text)] flex-1">• {b}</p>
                          <button
                            onClick={() => copyBullet(b)}
                            className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-[var(--bg-elev)] border border-[var(--border-strong)] cursor-pointer hover:bg-[var(--surface-hover)]"
                          >
                            <Copy className="w-3 h-3" /> Copy
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </motion.article>
            );
          })
        )}
      </div>

      {/* BONUS: Closes Every Remaining 33-Day Hiring Gap */}
      <section className="glass-card p-5 space-y-3" style={{ borderTop: "3px solid var(--amber)" }}>
        <div className="flex items-start justify-between gap-2 flex-wrap">
          <div>
            <h2 className="font-extrabold text-base flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-amber-400" />
              Extra Hiring-Gap Checklist (Don&apos;t Get Rejected on Non-AI Rounds!)
            </h2>
            <p className="text-xs text-[var(--text-muted)] mt-0.5">
              These 6 items are the real gaps left outside a 33-day AI curriculum. Check off your own progress as you close them!
            </p>
          </div>
          <div className="text-xs font-mono text-[var(--text-faint)]">
            {PARTNERS[active].name}: {edgeDoneMe}/{HIRING_EDGE_ITEMS.length} · {PARTNERS[partner].name}: {edgeDonePartner}/{HIRING_EDGE_ITEMS.length}
          </div>
        </div>

        <div className="space-y-2">
          {HIRING_EDGE_ITEMS.map((item) => {
            const mineOn = Boolean(state.hiringEdge[active]?.[item.id]);
            const partnerOn = Boolean(state.hiringEdge[partner]?.[item.id]);
            return (
              <div
                key={item.id}
                className="surface-inset px-3.5 py-2.5 flex items-start justify-between gap-3 flex-wrap"
                style={mineOn ? { background: "var(--green-soft)", borderColor: "rgba(52,211,153,0.4)" } : undefined}
              >
                <button
                  onClick={() => onUpdate((s) => { s.hiringEdge[active][item.id] = !mineOn; })}
                  className="flex items-start gap-2.5 text-left flex-1 min-w-[240px] cursor-pointer"
                >
                  {mineOn ? <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" style={{ color: "var(--green)" }} /> : <Circle className="w-4 h-4 shrink-0 mt-0.5 text-[var(--text-faint)]" />}
                  <span>
                    <span className={`block text-[13px] font-semibold ${mineOn ? "line-through opacity-80" : ""}`}>{item.title}</span>
                    <span className="block text-[12px] text-[var(--text-muted)]">{item.why}</span>
                  </span>
                </button>
                <span className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-[var(--text-faint)] shrink-0">
                  {partnerOn ? <span style={{ color: partner === "binit" ? "var(--binit)" : "var(--arman)" }}>{PARTNERS[partner].name} ✓</span> : <><Lock className="w-3 h-3" /> {PARTNERS[partner].name}</>}
                </span>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
