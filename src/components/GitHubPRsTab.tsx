import { useCallback, useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  Flag,
  GitMerge,
  GitPullRequest,
  KeyRound,
  MessageSquare,
  RefreshCw,
  XCircle
} from "lucide-react";
import { DAYS, PARTNERS } from "../data/curriculum";
import {
  fetchGitHubPRs,
  loadCachedPRs,
  loadGitHubToken,
  loadPRStateSnapshot,
  normalizeRepoSlug,
  saveGitHubToken,
  savePRStateSnapshot,
  type GitHubPR
} from "../lib/github";
import type { LiveEvent } from "../lib/presence";
import { otherPartner } from "../lib/sprintFlow";
import { uid } from "../lib/store";
import type { PartnerId, SprintState, ViewId } from "../types";

type EmitFn = (kind: LiveEvent["kind"], title: string, detail: string, targetView?: ViewId, sourceId?: string) => void;

function fmtWhen(iso: string) {
  try {
    return new Date(iso).toLocaleString(undefined, { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
  } catch {
    return "";
  }
}

export function GitHubPRsTab({
  state,
  onUpdate,
  onToast,
  onEmitLive,
  onPRsLoaded
}: {
  state: SprintState;
  onUpdate: (fn: (s: SprintState) => void) => void;
  onToast: (msg: string) => void;
  onEmitLive?: EmitFn;
  onPRsLoaded?: (prs: GitHubPR[]) => void;
}) {
  const active: PartnerId = state.settings.activeUser;
  const savedRepo = state.settings.githubRepo || "";
  const [repoInput, setRepoInput] = useState(savedRepo);
  const [tokenInput, setTokenInput] = useState(() => loadGitHubToken());
  const [showSetup, setShowSetup] = useState(!savedRepo);
  const [prs, setPrs] = useState<GitHubPR[]>(() => (savedRepo ? loadCachedPRs(savedRepo)?.prs || [] : []));
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);
  const [filter, setFilter] = useState<"all" | "open" | "approved" | "changes" | "merged">("all");
  const [lastSynced, setLastSynced] = useState<string | null>(null);

  useEffect(() => {
    if (savedRepo && !repoInput) setRepoInput(savedRepo);
  }, [savedRepo, repoInput]);

  const loadPRs = useCallback(async (repoToUse: string, tokenToUse: string, notifyChanges = false, forceNetwork = false) => {
    if (!repoToUse.trim()) return;
    setLoading(true);
    setError(null);
    setInfoMsg(null);
    const res = await fetchGitHubPRs(repoToUse, tokenToUse, { forceNetwork });
    setLoading(false);
    if (!res.ok) {
      setError(res.error || "Failed to fetch GitHub PRs.");
      return;
    }
    if (res.info) setInfoMsg(res.info);
    setPrs(res.prs);
    onPRsLoaded?.(res.prs);
    setLastSynced(new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) + (res.fromCache ? " (cached)" : ""));

    // Detect real PR transitions (including brand-new opened PRs!) and alert cleanly
    const prevSnap = loadPRStateSnapshot();
    const hadBaseline = Object.keys(prevSnap).length > 0;
    const nextSnap: Record<string, string> = { ...prevSnap };
    for (const pr of res.prs) {
      const sig = pr.merged ? `merged:${pr.updatedAt}` : `${pr.state}:${pr.reviewState}:${pr.updatedAt}`;
      nextSnap[String(pr.number)] = sig;
      const old = prevSnap[String(pr.number)];
      if (notifyChanges && hadBaseline) {
        if (!old && pr.state === "open" && !pr.merged) {
          onEmitLive?.("pr", `🔀 New PR #${pr.number} opened by @${pr.authorLogin}`, pr.title, "work", `pr_${pr.number}_opened`);
        } else if (old && !old.startsWith("merged:") && pr.merged) {
          onEmitLive?.("pr", `🟣 PR #${pr.number} Merged on GitHub!`, pr.title, "work", `pr_${pr.number}_merged`);
        } else if (old && pr.reviewState === "approved" && !old.includes(":approved:")) {
          onEmitLive?.("pr", `✅ PR #${pr.number} Approved on GitHub`, pr.title, "work", `pr_${pr.number}_approved_${pr.updatedAt}`);
        } else if (old && pr.reviewState === "changes_requested" && !old.includes(":changes_requested:")) {
          onEmitLive?.("pr", `⚠️ Changes requested on PR #${pr.number}`, pr.title, "work", `pr_${pr.number}_changes_${pr.updatedAt}`);
        }
      }
    }
    savePRStateSnapshot(nextSnap);
  }, [onEmitLive, onPRsLoaded]);

  useEffect(() => {
    if (savedRepo) {
      loadPRs(savedRepo, loadGitHubToken(), false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [savedRepo]);

  const handleSaveRepo = (e: React.FormEvent) => {
    e.preventDefault();
    const slug = normalizeRepoSlug(repoInput);
    if (!slug) {
      onToast("Enter a valid GitHub repo like owner/repo");
      return;
    }
    saveGitHubToken(tokenInput);
    onUpdate((s) => { s.settings.githubRepo = slug; });
    setRepoInput(slug);
    setShowSetup(false);
    loadPRs(slug, tokenInput, false, true);
    onToast(tokenInput.trim() ? `Connected ${slug} with read-only token (5,000 req/hr)!` : `Connected GitHub repo: ${slug}`);
  };

  const syncMergedToToday = (pr: GitHubPR) => {
    if (!pr.matchedDayId) {
      onToast("No day code found (put D15 or P1 in PR title/branch to auto-link!).");
      return;
    }
    const targetOwner = pr.matchedPartner || active;
    onUpdate((s) => {
      const ds = s.days[pr.matchedDayId!];
      if (ds) ds.checklist[targetOwner].merge = true;
    });
    const code = DAYS.find((d) => d.id === pr.matchedDayId)?.code || pr.matchedDayId;
    onToast(`Marked Merge & PR done for ${PARTNERS[targetOwner].name} on ${code}!`);
  };

  const nudgeReviewerForPR = (pr: GitHubPR) => {
    const target = otherPartner(active);
    const dayId = pr.matchedDayId || DAYS[state.settings.currentDayIndex]?.id || "P1";
    const key = `pr_${pr.number}`;
    const existing = (state.nudges || []).find(
      (n) => n.itemKey === key && n.status !== "resolved" && Date.now() - new Date(n.createdAt).getTime() < 30 * 60 * 1000
    );
    if (existing) {
      onToast("Already nudged on this PR within the last 30 min.");
      return;
    }
    const nid = uid("ndg");
    onUpdate((s) => {
      if (!Array.isArray(s.nudges)) s.nudges = [];
      s.nudges.unshift({
        id: nid,
        dayId,
        itemKey: key,
        itemType: "pr",
        itemTitle: `PR #${pr.number}: ${pr.title}`,
        from: active,
        to: target,
        reason: pr.reviewState === "changes_requested" ? "Updated? Ready to re-review" : "Need PR review for merge",
        note: pr.htmlUrl,
        status: "open",
        replies: [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      });
    });
    onEmitLive?.("nudge", `⚑ ${PARTNERS[active].name} flagged PR #${pr.number}`, `Please review: ${pr.title}`, "today", nid);
    onToast(`Nudged ${PARTNERS[target].name} to review PR #${pr.number}!`);
  };

  const visible = prs.filter((pr) => {
    if (filter === "open") return pr.state === "open" && !pr.merged;
    if (filter === "approved") return pr.reviewState === "approved" && !pr.merged;
    if (filter === "changes") return pr.reviewState === "changes_requested" && !pr.merged;
    if (filter === "merged") return pr.merged;
    return true;
  });

  return (
    <div className="space-y-4">
      {/* Top Toolbar */}
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="inline-flex gap-1 p-1 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] flex-wrap">
          {([
            ["all", `All (${prs.length})`],
            ["open", `Open (${prs.filter((p) => p.state === "open" && !p.merged).length})`],
            ["approved", "Approved"],
            ["changes", "Changes Req."],
            ["merged", `Merged (${prs.filter((p) => p.merged).length})`]
          ] as const).map(([k, lbl]) => (
            <button
              key={k}
              onClick={() => setFilter(k)}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition ${
                filter === k ? "bg-[var(--surface-solid)] text-[var(--text)] shadow" : "text-[var(--text-muted)] hover:text-[var(--text)]"
              }`}
            >
              {lbl}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          {lastSynced && <span className="text-[11px] font-mono text-[var(--text-faint)]">Synced {lastSynced}</span>}
          {savedRepo && (
            <button
              onClick={() => loadPRs(savedRepo, loadGitHubToken(), true, true)}
              disabled={loading}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-[var(--surface-2)] hover:bg-[var(--surface-hover)] border border-[var(--border-strong)] cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} /> Refresh PRs
            </button>
          )}
          <button
            onClick={() => setShowSetup((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-[var(--surface-2)] border border-[var(--border)] cursor-pointer"
          >
            <KeyRound className="w-3.5 h-3.5" /> {savedRepo ? "Repo Settings" : "Connect Repo"}
          </button>
        </div>
      </div>

      {/* Repo Connection Box */}
      {showSetup && (
        <form onSubmit={handleSaveRepo} className="glass-card p-4 space-y-3 border-[var(--binit-border)]">
          <div>
            <h3 className="font-bold text-sm">Connect Your Real GitHub Repository</h3>
            <p className="text-[11.5px] text-[var(--text-faint)]">
              Pulls real PRs, reviews, CI checks &amp; merge status directly from GitHub. Public repos need <b>no token</b>; private repos store your read-only token <b>strictly in this browser only</b> (never sent to Supabase!).
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-[var(--text-muted)] mb-1">Repository (owner/repo or URL)</label>
              <input
                className="input-ui font-mono text-xs"
                placeholder="e.g. binit-official/ai-33-days-capstone"
                value={repoInput}
                onChange={(e) => setRepoInput(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-[var(--text-muted)] mb-1">Optional Read-Only Token (private repo only)</label>
              <input
                type="password"
                className="input-ui font-mono text-xs"
                placeholder="github_pat_... (stored in localStorage only)"
                value={tokenInput}
                onChange={(e) => setTokenInput(e.target.value)}
              />
            </div>
          </div>
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span className="text-[11px] text-[var(--text-faint)]">
              Tip: Name PRs like <code>[D15][Binit] RAG ingestion</code> so they auto-link to Today!
            </span>
            <div className="flex gap-2">
              {savedRepo && (
                <button type="button" onClick={() => setShowSetup(false)} className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-[var(--surface-2)] border border-[var(--border)] cursor-pointer">
                  Close
                </button>
              )}
              <button type="submit" className="btn-brand px-4 py-1.5 rounded-xl text-xs font-bold cursor-pointer">
                Save &amp; Sync PRs
              </button>
            </div>
          </div>
        </form>
      )}

      {infoMsg && (
        <div className="rounded-xl px-4 py-2.5 text-xs border" style={{ background: "var(--amber-soft)", borderColor: "rgba(251,191,36,0.4)", color: "var(--amber)" }}>
          {infoMsg}
        </div>
      )}

      {error && (
        <div className="rounded-xl px-4 py-3 text-xs border" style={{ background: "var(--rose-soft)", borderColor: "rgba(251,113,133,0.4)", color: "var(--rose)" }}>
          {error}
        </div>
      )}

      {/* PR List */}
      {!savedRepo ? null : visible.length === 0 && !loading ? (
        <div className="glass-card p-10 text-center border-dashed space-y-1.5">
          <GitPullRequest className="w-7 h-7 mx-auto text-[var(--text-faint)]" />
          <h4 className="font-bold text-sm">No matching pull requests in <code className="font-mono">{savedRepo}</code></h4>
          <p className="text-xs text-[var(--text-muted)]">Open a real PR on GitHub (e.g. <code>[P1][Binit] CLI Calculator</code>) and hit <b>Refresh PRs</b>.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {visible.map((pr) => {
            const isMerged = pr.merged;
            const dayObj = pr.matchedDayId ? DAYS.find((d) => d.id === pr.matchedDayId) : null;
            const alreadyTicked =
              pr.matchedDayId && pr.matchedPartner
                ? Boolean(state.days[pr.matchedDayId]?.checklist?.[pr.matchedPartner]?.merge)
                : false;

            return (
              <motion.article
                key={pr.number}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                className="glass-card p-4 space-y-3"
                style={{
                  borderLeft: `3px solid ${
                    isMerged ? "#a78bfa" : pr.reviewState === "approved" ? "var(--green)" : pr.reviewState === "changes_requested" ? "var(--rose)" : "var(--binit)"
                  }`
                }}
              >
                <div className="flex items-start justify-between gap-3 flex-wrap">
                  <div className="space-y-1 min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      {isMerged ? (
                        <span className="inline-flex items-center gap-1 text-[10.5px] font-bold px-2 py-0.5 rounded-full bg-violet-500/20 text-violet-300">
                          <GitMerge className="w-3 h-3" /> Merged
                        </span>
                      ) : pr.state === "closed" ? (
                        <span className="inline-flex items-center gap-1 text-[10.5px] font-bold px-2 py-0.5 rounded-full bg-slate-500/20 text-slate-300">
                          Closed
                        </span>
                      ) : pr.draft ? (
                        <span className="text-[10.5px] font-bold px-2 py-0.5 rounded-full bg-slate-500/20 text-slate-300">Draft</span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[10.5px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300">
                          <GitPullRequest className="w-3 h-3" /> Open
                        </span>
                      )}

                      {!isMerged && pr.reviewState === "approved" && (
                        <span className="inline-flex items-center gap-1 text-[10.5px] font-bold px-2 py-0.5 rounded-full" style={{ background: "var(--green-soft)", color: "var(--green)" }}>
                          <CheckCircle2 className="w-3 h-3" /> Approved
                        </span>
                      )}
                      {!isMerged && pr.reviewState === "changes_requested" && (
                        <span className="inline-flex items-center gap-1 text-[10.5px] font-bold px-2 py-0.5 rounded-full" style={{ background: "var(--rose-soft)", color: "var(--rose)" }}>
                          <XCircle className="w-3 h-3" /> Changes Requested
                        </span>
                      )}
                      {!isMerged && pr.state === "open" && pr.reviewState === "waiting" && (
                        <span className="inline-flex items-center gap-1 text-[10.5px] font-bold px-2 py-0.5 rounded-full" style={{ background: "var(--amber-soft)", color: "var(--amber)" }}>
                          <Clock className="w-3 h-3" /> Needs Review
                        </span>
                      )}

                      {pr.ciState !== "none" && (
                        <span
                          className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded-full"
                          style={{
                            background: pr.ciState === "success" ? "var(--green-soft)" : pr.ciState === "failure" ? "var(--rose-soft)" : "var(--amber-soft)",
                            color: pr.ciState === "success" ? "var(--green)" : pr.ciState === "failure" ? "var(--rose)" : "var(--amber)"
                          }}
                        >
                          CI: {pr.ciState === "success" ? "✓" : pr.ciState === "failure" ? "✗" : "…"}
                        </span>
                      )}

                      {dayObj && (
                        <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-[var(--surface-2)] border border-[var(--border)]">
                          {dayObj.code}
                        </span>
                      )}
                    </div>

                    <div className="font-bold text-sm leading-snug">
                      <span className="font-mono text-[var(--text-faint)] mr-1.5">#{pr.number}</span>
                      {pr.title}
                    </div>
                    <div className="flex items-center gap-2.5 flex-wrap text-[11px] text-[var(--text-faint)] font-mono">
                      <span>by @{pr.authorLogin}</span>
                      <span>{pr.headRef} → {pr.baseRef}</span>
                      <span><MessageSquare className="w-3 h-3 inline mr-0.5" />{pr.comments}</span>
                      <span>{fmtWhen(pr.updatedAt)}</span>
                      {pr.reviewers.length > 0 && (
                        <span className="text-[var(--text-muted)]">Reviewed: {pr.reviewers.join(", ")}</span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 flex-wrap pt-2 border-t border-[var(--border)]">
                  <a
                    href={pr.htmlUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-brand inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold"
                  >
                    Open on GitHub <ExternalLink className="w-3 h-3" />
                  </a>
                  <a
                    href={pr.diffUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-[var(--surface-2)] border border-[var(--border)] hover:bg-[var(--surface-hover)]"
                  >
                    Review Diff <ExternalLink className="w-3 h-3" />
                  </a>
                  <button
                    onClick={async () => {
                      await navigator.clipboard.writeText(pr.htmlUrl).catch(() => {});
                      onToast(`Copied PR #${pr.number} link!`);
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-[var(--surface-2)] border border-[var(--border)] hover:bg-[var(--surface-hover)] cursor-pointer"
                  >
                    <Copy className="w-3 h-3" /> Copy Link
                  </button>
                  {!isMerged && pr.state === "open" && (
                    <button
                      onClick={() => nudgeReviewerForPR(pr)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold border border-amber-500/40 bg-amber-500/10 text-amber-300 hover:bg-amber-500/20 cursor-pointer"
                    >
                      <Flag className="w-3 h-3" /> Nudge Reviewer
                    </button>
                  )}
                  {isMerged && pr.matchedDayId && (
                    <button
                      disabled={alreadyTicked}
                      onClick={() => syncMergedToToday(pr)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold border cursor-pointer disabled:opacity-60 disabled:cursor-default"
                      style={{
                        background: alreadyTicked ? "var(--green-soft)" : "var(--binit-soft)",
                        borderColor: alreadyTicked ? "rgba(52,211,153,0.4)" : "var(--binit-border)",
                        color: alreadyTicked ? "var(--green)" : "var(--binit)"
                      }}
                    >
                      <CheckCircle2 className="w-3 h-3" /> {alreadyTicked ? `Synced to ${dayObj?.code}` : `Sync to ${dayObj?.code}`}
                    </button>
                  )}
                </div>
              </motion.article>
            );
          })}
        </div>
      )}
    </div>
  );
}
