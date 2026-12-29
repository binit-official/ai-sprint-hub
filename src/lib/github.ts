import { DAYS } from "../data/curriculum";
import type { PartnerId } from "../types";

const TOKEN_KEY = "ai_sprint_gh_token_local_only";
const PR_STATE_KEY = "ai_sprint_gh_pr_states_v1";
const PR_CACHE_KEY = "ai_sprint_gh_pr_cache_v2";
const PR_RESET_KEY = "ai_sprint_gh_reset_at_v1";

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

interface PRCacheEntry {
  repo: string;
  etag?: string;
  fetchedAt: number;
  prs: GitHubPR[];
}

export function loadGitHubToken(): string {
  try { return localStorage.getItem(TOKEN_KEY) || ""; } catch { return ""; }
}

export function saveGitHubToken(token: string): void {
  try {
    const clean = token.trim();
    if (!clean) {
      localStorage.removeItem(TOKEN_KEY);
    } else {
      localStorage.setItem(TOKEN_KEY, clean);
      localStorage.removeItem(PR_RESET_KEY); // Immediately clear unauthenticated cooldown!
    }
  } catch { /* noop */ }
}

export function loadCachedPRs(repoInput: string): PRCacheEntry | null {
  try {
    const repo = normalizeRepoSlug(repoInput);
    const raw = localStorage.getItem(PR_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PRCacheEntry;
    if (parsed?.repo !== repo || !Array.isArray(parsed.prs)) return null;
    return parsed;
  } catch {
    return null;
  }
}

function saveCachedPRs(entry: PRCacheEntry): void {
  try { localStorage.setItem(PR_CACHE_KEY, JSON.stringify(entry)); } catch { /* noop */ }
}

function getRateLimitResetAt(): number {
  try { return Number(localStorage.getItem(PR_RESET_KEY) || "0"); } catch { return 0; }
}

function recordRateLimitHeaders(res: Response): void {
  const rem = res.headers.get("x-ratelimit-remaining");
  const reset = res.headers.get("x-ratelimit-reset");
  if ((res.status === 403 || res.status === 429 || (rem !== null && Number(rem) <= 2)) && reset) {
    const resetMs = Number(reset) * 1000;
    if (Number.isFinite(resetMs) && resetMs > Date.now()) {
      try { localStorage.setItem(PR_RESET_KEY, String(resetMs)); } catch { /* noop */ }
    }
  } else if (rem !== null && Number(rem) > 5) {
    try { localStorage.removeItem(PR_RESET_KEY); } catch { /* noop */ }
  }
}

export function formatRateResetTime(): string | null {
  const ms = getRateLimitResetAt();
  if (!ms || ms <= Date.now()) return null;
  return new Date(ms).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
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
  try { localStorage.setItem(PR_STATE_KEY, JSON.stringify(map)); } catch { /* noop */ }
}

export interface PRChangeAlert {
  prNumber: number;
  title: string;
  event: "opened" | "approved" | "changes_requested" | "merged";
  authorLogin: string;
  sig: string;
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

/**
 * Fetches GitHub PRs using ETag conditional requests (304 = 0 API quota used!),
 * shared local cache, strict rate-limit backoff, and detail fetches ONLY for
 * at most 3 changed open PRs. Prevents hitting GitHub's 60 req/hr limit!
 */
export async function fetchGitHubPRs(
  repoInput: string,
  token?: string,
  options?: { forceNetwork?: boolean }
): Promise<{ ok: boolean; prs: GitHubPR[]; error?: string; info?: string; repo: string; fromCache?: boolean }> {
  const repo = normalizeRepoSlug(repoInput);
  if (!repo) {
    return { ok: false, prs: [], repo: "", error: "Enter repo as owner/repo (e.g. binit-official/ai-capstone)." };
  }

  const cached = loadCachedPRs(repo);
  const hasToken = Boolean(token?.trim());
  const cacheTtlMs = hasToken ? 60_000 : 3 * 60_000;

  // Serve fresh cache without spending ANY GitHub quota!
  if (!options?.forceNetwork && cached && Date.now() - cached.fetchedAt < cacheTtlMs) {
    return { ok: true, prs: cached.prs, repo, fromCache: true };
  }

  // Respect active rate-limit backoff window — show cached data calmly!
  const resetAt = getRateLimitResetAt();
  if (resetAt > Date.now() && !hasToken) {
    const tStr = new Date(resetAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    return {
      ok: true,
      prs: cached?.prs || [],
      repo,
      fromCache: true,
      info: `GitHub free quota cooling down until ${tStr} (add a free read-only token in Repo Settings for 5,000 req/hr).`
    };
  }

  const headers: Record<string, string> = {
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28"
  };
  if (hasToken) headers.Authorization = `Bearer ${token!.trim()}`;
  if (cached?.etag) headers["If-None-Match"] = cached.etag;

  try {
    const res = await fetch(
      `https://api.github.com/repos/${repo}/pulls?state=all&per_page=20&sort=updated&direction=desc`,
      { headers }
    );
    recordRateLimitHeaders(res);

    // 304 Not Modified => ZERO rate limit quota consumed!
    if (res.status === 304 && cached) {
      saveCachedPRs({ ...cached, fetchedAt: Date.now() });
      return { ok: true, prs: cached.prs, repo, fromCache: true };
    }

    if (res.status === 404) {
      return {
        ok: false,
        prs: cached?.prs || [],
        repo,
        error: "Repo not found (if private, add a fine-grained read-only GitHub token in Repo Settings)."
      };
    }

    if (res.status === 401 || res.status === 403 || res.status === 429) {
      const resetStr = formatRateResetTime();
      return {
        ok: Boolean(cached),
        prs: cached?.prs || [],
        repo,
        fromCache: Boolean(cached),
        info: resetStr
          ? `Using cached PRs — GitHub free limit resets at ${resetStr}. Add a free read-only token for 5,000 req/hr!`
          : undefined,
        error: cached
          ? undefined
          : resetStr
            ? `GitHub free rate limit cooling down until ${resetStr}. Add a free read-only GitHub token (Pull requests: Read) for 5,000 req/hr.`
            : "Access denied — check your repo name or private read-only token."
      };
    }

    if (!res.ok) {
      return { ok: Boolean(cached), prs: cached?.prs || [], repo, error: cached ? undefined : `GitHub returned HTTP ${res.status}.` };
    }

    const etag = res.headers.get("etag") || undefined;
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

    const prevByNum = new Map((cached?.prs || []).map((x) => [x.number, x]));
    const remainingHeader = res.headers.get("x-ratelimit-remaining");
    const allowExtraDetails = remainingHeader === null || Number(remainingHeader) > (hasToken ? 5 : 15);
    let extraChecksUsed = 0;

    // Fetch reviews/CI ONLY for up to 3 OPEN PRs whose updated_at changed (cuts 21 reqs -> ~1 req!)
    const enriched = await Promise.all(
      rawList.map(async (p) => {
        const prev = prevByNum.get(p.number);
        let reviewState: ReviewSummary = prev?.reviewState || "waiting";
        let reviewers: string[] = prev?.reviewers || [];
        let ciState: CISummary = prev?.ciState || "none";

        const isOpen = p.state === "open" && !p.merged_at;
        const changed = !prev || prev.updatedAt !== p.updated_at;

        if (isOpen && changed && allowExtraDetails && extraChecksUsed < (hasToken ? 6 : 3)) {
          extraChecksUsed++;
          try {
            const revRes = await fetch(`https://api.github.com/repos/${repo}/pulls/${p.number}/reviews?per_page=15`, {
              headers: {
                Accept: "application/vnd.github+json",
                "X-GitHub-Api-Version": "2022-11-28",
                ...(hasToken ? { Authorization: `Bearer ${token!.trim()}` } : {})
              }
            });
            recordRateLimitHeaders(revRes);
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

            if (hasToken && p.head?.sha) {
              const chkRes = await fetch(`https://api.github.com/repos/${repo}/commits/${p.head.sha}/check-runs?per_page=15`, {
                headers: {
                  Accept: "application/vnd.github+json",
                  "X-GitHub-Api-Version": "2022-11-28",
                  Authorization: `Bearer ${token!.trim()}`
                }
              });
              recordRateLimitHeaders(chkRes);
              if (chkRes.ok) {
                const chkJson = (await chkRes.json()) as {
                  check_runs?: Array<{ status?: string; conclusion?: string | null }>;
                };
                const runs = chkJson.check_runs || [];
                if (runs.length > 0) {
                  if (runs.some((r) => r.conclusion === "failure" || r.conclusion === "timed_out" || r.conclusion === "cancelled")) ciState = "failure";
                  else if (runs.some((r) => r.status !== "completed")) ciState = "pending";
                  else ciState = "success";
                }
              }
            }
          } catch { /* keep defaults */ }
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

    saveCachedPRs({ repo, etag, fetchedAt: Date.now(), prs: enriched });
    return { ok: true, prs: enriched, repo };
  } catch (err) {
    return {
      ok: Boolean(cached),
      prs: cached?.prs || [],
      repo,
      fromCache: Boolean(cached),
      error: cached ? undefined : err instanceof Error ? err.message : "Network error contacting GitHub."
    };
  }
}

/**
 * Ultra-light background PR watcher (uses ETag 304 => 0 quota when unchanged!).
 */
export async function pollGitHubPRChanges(
  repoInput: string,
  token?: string
): Promise<{ ok: boolean; alerts: PRChangeAlert[]; openCount: number }> {
  const res = await fetchGitHubPRs(repoInput, token, { forceNetwork: false });
  if (!res.ok) return { ok: false, alerts: [], openCount: 0 };

  const openCount = res.prs.filter((p) => p.state === "open" && !p.merged).length;
  const prevSnap = loadPRStateSnapshot();
  const hadBaseline = Object.keys(prevSnap).length > 0;
  const nextSnap: Record<string, string> = { ...prevSnap };
  const alerts: PRChangeAlert[] = [];

  for (const p of res.prs) {
    const key = String(p.number);
    const old = prevSnap[key];
    const sig = p.merged ? `merged:${p.updatedAt}` : `${p.state}:${p.reviewState}:${p.updatedAt}`;
    nextSnap[key] = sig;

    if (!hadBaseline) continue;

    if (!old && p.state === "open" && !p.merged) {
      alerts.push({ prNumber: p.number, title: p.title, event: "opened", authorLogin: p.authorLogin, sig: `pr_${p.number}_opened` });
    } else if (old && !old.startsWith("merged:") && p.merged) {
      alerts.push({ prNumber: p.number, title: p.title, event: "merged", authorLogin: p.authorLogin, sig: `pr_${p.number}_merged` });
    } else if (old && p.reviewState === "approved" && !old.includes(":approved:")) {
      alerts.push({ prNumber: p.number, title: p.title, event: "approved", authorLogin: p.authorLogin, sig: `pr_${p.number}_approved_${p.updatedAt}` });
    } else if (old && p.reviewState === "changes_requested" && !old.includes(":changes_requested:")) {
      alerts.push({ prNumber: p.number, title: p.title, event: "changes_requested", authorLogin: p.authorLogin, sig: `pr_${p.number}_changes_${p.updatedAt}` });
    }
  }

  savePRStateSnapshot(nextSnap);
  return { ok: true, alerts, openCount };
}
