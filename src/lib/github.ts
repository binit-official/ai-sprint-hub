import { DAYS } from "../data/curriculum";
import type { PartnerId } from "../types";

const TOKEN_KEY = "ai_sprint_gh_token_local_only";
const PR_STATE_KEY = "ai_sprint_gh_pr_states_v1";

export type ReviewSummary = "approved" | "changes_requested" | "commented" | "waiting";
export type CISummary = "success" | "failure" | "pending" | "none";

export interface GitHubPR {
  number: number;
  title: string;
  htmlUrl: string;
  diffUrl: string;
  state: "open" | "closed";
  draft: boolean;
  merged: boolean;
  mergedAt: string | null;
  createdAt: string;
  updatedAt: string;
  authorLogin: string;
  authorAvatar: string;
  headRef: string;
  baseRef: string;
  additions?: number;
  deletions?: number;
  changedFiles?: number;
  comments: number;
  reviewState: ReviewSummary;
  reviewers: string[];
  ciState: CISummary;
  matchedDayId: string | null;
  matchedPartner: PartnerId | null;
}

export function loadGitHubToken(): string {
  try {
    return localStorage.getItem(TOKEN_KEY) || "";
  } catch {
    return "";
  }
}

export function saveGitHubToken(token: string): void {
  try {
    const clean = token.trim();
    if (!clean) localStorage.removeItem(TOKEN_KEY);
    else localStorage.setItem(TOKEN_KEY, clean);
  } catch { /* noop */ }
}

export function normalizeRepoSlug(raw: string): string {
  const s = (raw || "").trim()
    .replace(/^https?:\/\/github\.com\//i, "")
    .replace(/\.git$/i, "")
    .replace(/\/+$/, "");
  const parts = s.split("/").filter(Boolean);
  if (parts.length < 2) return "";
  return `${parts[0]}/${parts[1]}`;
}

export function extractDayIdFromPR(title: string, branch: string): string | null {
  const hay = `${title} ${branch}`.toUpperCase();
  const prep = /\b(P[1-3])\b/.exec(hay);
  if (prep) return prep[1];
  const dCode = /\b(?:DAY[\s_-]*|D)(\d{1,2})\b/.exec(hay);
  if (dCode) {
    const n = Number(dCode[1]);
    if (n >= 1 && n <= 30) {
      const id = `D${String(n).padStart(2, "0")}`;
      if (DAYS.some((d) => d.id === id)) return id;
    }
  }
  return null;
}

export function inferPartnerFromPR(title: string, branch: string, authorLogin: string): PartnerId | null {
  const hay = `${title} ${branch} ${authorLogin}`.toLowerCase();
  if (hay.includes("binit")) return "binit";
  if (hay.includes("arman")) return "arman";
  return null;
}

export function loadPRStateSnapshot(): Record<string, string> {
  try {
    const raw = localStorage.getItem(PR_STATE_KEY);
    return raw ? (JSON.parse(raw) as Record<string, string>) : {};
  } catch {
    return {};
  }
}

export function savePRStateSnapshot(map: Record<string, string>) {
  try {
    localStorage.setItem(PR_STATE_KEY, JSON.stringify(map));
  } catch { /* noop */ }
}

export interface PRChangeAlert {
  prNumber: number;
  title: string;
  event: "opened" | "approved" | "changes_requested" | "merged";
  authorLogin: string;
  sig: string;
}

/**
 * Lightweight background poller (1 list call per tick + reviews only for changed open PRs).
 * Safely stays under GitHub's free 60 req/hr limit when no token is configured.
 */
export async function pollGitHubPRChanges(
  repoInput: string,
  token?: string
): Promise<{ ok: boolean; alerts: PRChangeAlert[]; openCount: number }> {
  const repo = normalizeRepoSlug(repoInput);
  if (!repo) return { ok: false, alerts: [], openCount: 0 };

  const headers: Record<string, string> = {
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28"
  };
  if (token?.trim()) headers.Authorization = `Bearer ${token.trim()}`;

  try {
    const res = await fetch(
      `https://api.github.com/repos/${repo}/pulls?state=all&per_page=15&sort=updated&direction=desc`,
      { headers }
    );
    if (!res.ok) return { ok: false, alerts: [], openCount: 0 };

    const rawList = (await res.json()) as Array<{
      number: number;
      title: string;
      state: "open" | "closed";
      draft: boolean;
      merged_at: string | null;
      updated_at: string;
      user?: { login?: string };
    }>;

    const prevSnap = loadPRStateSnapshot();
    const hadBaseline = Object.keys(prevSnap).length > 0;
    const nextSnap: Record<string, string> = { ...prevSnap };
    const alerts: PRChangeAlert[] = [];
    let openCount = 0;

    for (const p of rawList) {
      if (p.state === "open" && !p.merged_at) openCount++;
      const key = String(p.number);
      const old = prevSnap[key];

      // Determine review state only when an open PR is new or changed timestamp
      let reviewState: ReviewSummary = "waiting";
      const prevReviewPart = old?.split(":")[1];
      if (p.state === "open" && !p.merged_at) {
        const shouldCheckReviews = !old || !old.endsWith(p.updated_at);
        if (shouldCheckReviews && rawList.indexOf(p) < 6) {
          try {
            const revRes = await fetch(
              `https://api.github.com/repos/${repo}/pulls/${p.number}/reviews?per_page=15`,
              { headers }
            );
            if (revRes.ok) {
              const revs = (await revRes.json()) as Array<{ user?: { login?: string }; state?: string }>;
              const latest = new Map<string, string>();
              for (const r of revs) {
                const login = r.user?.login || "";
                if (!login || login === p.user?.login) continue;
                if (r.state === "APPROVED" || r.state === "CHANGES_REQUESTED") latest.set(login, r.state);
              }
              const vals = Array.from(latest.values());
              if (vals.includes("CHANGES_REQUESTED")) reviewState = "changes_requested";
              else if (vals.includes("APPROVED")) reviewState = "approved";
            }
          } catch { /* keep waiting */ }
        } else if (
          prevReviewPart === "approved" ||
          prevReviewPart === "changes_requested" ||
          prevReviewPart === "waiting"
        ) {
          reviewState = prevReviewPart;
        }
      }

      const sig = p.merged_at ? `merged:${p.updated_at}` : `${p.state}:${reviewState}:${p.updated_at}`;
      nextSnap[key] = sig;

      if (!hadBaseline) continue; // First sync establishes baseline quietly (no 15-popup flood!)

      const authorLogin = p.user?.login || "partner";
      if (!old && p.state === "open" && !p.merged_at) {
        alerts.push({ prNumber: p.number, title: p.title, event: "opened", authorLogin, sig: `pr_${p.number}_opened` });
      } else if (old && !old.startsWith("merged:") && p.merged_at) {
        alerts.push({ prNumber: p.number, title: p.title, event: "merged", authorLogin, sig: `pr_${p.number}_merged` });
      } else if (old && reviewState === "approved" && !old.includes(":approved:")) {
        alerts.push({ prNumber: p.number, title: p.title, event: "approved", authorLogin, sig: `pr_${p.number}_approved_${p.updated_at}` });
      } else if (old && reviewState === "changes_requested" && !old.includes(":changes_requested:")) {
        alerts.push({ prNumber: p.number, title: p.title, event: "changes_requested", authorLogin, sig: `pr_${p.number}_changes_${p.updated_at}` });
      }
    }

    savePRStateSnapshot(nextSnap);
    return { ok: true, alerts, openCount };
  } catch {
    return { ok: false, alerts: [], openCount: 0 };
  }
}

export function buildPRBranchAndTitle(dayId: string, dayTitle: string, partner: PartnerId): { branch: string; title: string } {
  const slug = dayTitle
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 26);
  const name = partner === "binit" ? "Binit" : "Arman";
  return {
    branch: `${dayId.toLowerCase()}-${partner}-${slug}`,
    title: `[${dayId}][${name}] ${dayTitle}`
  };
}

export async function fetchGitHubPRs(
  repoInput: string,
  token?: string
): Promise<{ ok: boolean; prs: GitHubPR[]; error?: string; repo: string }> {
  const repo = normalizeRepoSlug(repoInput);
  if (!repo) {
    return { ok: false, prs: [], repo: "", error: "Enter repo as owner/repo (e.g. binit-official/ai-capstone)." };
  }

  const headers: Record<string, string> = {
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28"
  };
  if (token?.trim()) {
    headers.Authorization = `Bearer ${token.trim()}`;
  }

  try {
    const res = await fetch(`https://api.github.com/repos/${repo}/pulls?state=all&per_page=20&sort=updated&direction=desc`, { headers });
    if (res.status === 404) {
      return {
        ok: false,
        prs: [],
        repo,
        error: "Repo not found (if private, add a fine-grained read-only GitHub token in local settings)."
      };
    }
    if (res.status === 401 || res.status === 403) {
      const rem = res.headers.get("x-ratelimit-remaining");
      return {
        ok: false,
        prs: [],
        repo,
        error: rem === "0"
          ? "GitHub API rate limit reached. Add a read-only token or retry in a few minutes."
          : "Access denied — check your private repo token permissions (Pull requests: Read)."
      };
    }
    if (!res.ok) {
      return { ok: false, prs: [], repo, error: `GitHub returned HTTP ${res.status}.` };
    }

    const rawList = (await res.json()) as Array<{
      number: number;
      title: string;
      html_url: string;
      state: "open" | "closed";
      draft: boolean;
      merged_at: string | null;
      created_at: string;
      updated_at: string;
      user?: { login?: string; avatar_url?: string };
      head?: { ref?: string; sha?: string };
      base?: { ref?: string };
      comments?: number;
      review_comments?: number;
      additions?: number;
      deletions?: number;
      changed_files?: number;
    }>;

    // Fetch reviews & CI checks for up to 10 most recent PRs to stay well under rate limits
    const enriched = await Promise.all(
      rawList.map(async (p, idx) => {
        let reviewState: ReviewSummary = "waiting";
        let reviewers: string[] = [];
        let ciState: CISummary = "none";

        if (idx < 10) {
          try {
            const [revRes, chkRes] = await Promise.all([
              fetch(`https://api.github.com/repos/${repo}/pulls/${p.number}/reviews?per_page=20`, { headers }),
              p.head?.sha
                ? fetch(`https://api.github.com/repos/${repo}/commits/${p.head.sha}/check-runs?per_page=20`, { headers })
                : Promise.resolve(null)
            ]);

            if (revRes.ok) {
              const revs = (await revRes.json()) as Array<{ user?: { login?: string }; state?: string }>;
              const latestByUser = new Map<string, string>();
              for (const r of revs) {
                const login = r.user?.login || "";
                if (!login || login === p.user?.login) continue;
                if (r.state === "APPROVED" || r.state === "CHANGES_REQUESTED" || r.state === "COMMENTED") {
                  latestByUser.set(login, r.state);
                }
              }
              reviewers = Array.from(latestByUser.keys());
              const states = Array.from(latestByUser.values());
              if (states.includes("CHANGES_REQUESTED")) reviewState = "changes_requested";
              else if (states.includes("APPROVED")) reviewState = "approved";
              else if (states.includes("COMMENTED")) reviewState = "commented";
            }

            if (chkRes && chkRes.ok) {
              const chkJson = (await chkRes.json()) as {
                check_runs?: Array<{ status?: string; conclusion?: string | null }>;
              };
              const runs = chkJson.check_runs || [];
              if (runs.length > 0) {
                if (runs.some((r) => r.conclusion === "failure" || r.conclusion === "timed_out" || r.conclusion === "cancelled")) {
                  ciState = "failure";
                } else if (runs.some((r) => r.status !== "completed")) {
                  ciState = "pending";
                } else {
                  ciState = "success";
                }
              }
            }
          } catch { /* keep defaults on secondary fetch error */ }
        }

        const headRef = p.head?.ref || "";
        const authorLogin = p.user?.login || "unknown";
        return {
          number: p.number,
          title: p.title,
          htmlUrl: p.html_url,
          diffUrl: `${p.html_url}/files`,
          state: p.state,
          draft: Boolean(p.draft),
          merged: Boolean(p.merged_at),
          mergedAt: p.merged_at,
          createdAt: p.created_at,
          updatedAt: p.updated_at,
          authorLogin,
          authorAvatar: p.user?.avatar_url || "",
          headRef,
          baseRef: p.base?.ref || "main",
          additions: p.additions,
          deletions: p.deletions,
          changedFiles: p.changed_files,
          comments: (p.comments || 0) + (p.review_comments || 0),
          reviewState,
          reviewers,
          ciState,
          matchedDayId: extractDayIdFromPR(p.title, headRef),
          matchedPartner: inferPartnerFromPR(p.title, headRef, authorLogin)
        } satisfies GitHubPR;
      })
    );

    return { ok: true, prs: enriched, repo };
  } catch (err) {
    return {
      ok: false,
      prs: [],
      repo,
      error: err instanceof Error ? err.message : "Network error contacting GitHub."
    };
  }
}
