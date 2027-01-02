import { createClient, type RealtimeChannel, type SupabaseClient } from "@supabase/supabase-js";
import { PROJECTS } from "../data/projects";
import { DAYS, READINESS_ITEMS } from "../data/curriculum";
import { DEFAULT_START_DATE, getAutoDayIndex } from "./dates";
import { createDefaultBankState } from "./bank";
import { createDefaultPartnerPets } from "./pets";
import { createDefaultStreakMeta } from "./streaks";
import type { DayDefinition, DayState, QuizQuestion, SprintState } from "../types";

export const STORAGE_KEY = "ai_sprint_hub_pro_v7";
const OLD_KEYS = ["ai_sprint_hub_pro_v6", "ai_sprint_hub_pro_v5", "ai_sprint_hub_pro_v4", "ai_sprint_hub_pro_v3", "ai_sprint_hub_pro_v2", "ai_sprint_hub_pro_v1", "ai_sprint_hub_binit_arman_v1"];

const ENV_SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || "";
const ENV_SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY || "";
const ENV_ROOM_ID = import.meta.env.VITE_SPRINT_ROOM_ID || "";
const ENV_START_DATE = import.meta.env.VITE_SPRINT_START_DATE || "";

export function hasEnvSupabase(): boolean {
  return Boolean(ENV_SUPABASE_URL && ENV_SUPABASE_ANON_KEY);
}

export function uid(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

function starterQuestionsFor(def: DayDefinition): QuizQuestion[] {
  return def.starterQuiz.map((item, idx) => ({
    id: `starter_${def.id}_${idx}`,
    askedBy: idx % 2 === 0 ? "binit" : "arman",
    question: item.question,
    answerNote: item.answerNote
  }));
}

function emptyTestAttempt(seed: number) {
  return { seed, answers: {}, grades: {}, revealed: {}, completed: false };
}

function emptyDay(def: DayDefinition): DayState {
  return {
    contract: def.defaultContract,
    contractLocked: false,
    lockedBy: null,
    checklist: {
      binit: { skim: false, build: false, merge: false, teachback: false, log: false },
      arman: { skim: false, build: false, merge: false, teachback: false, log: false }
    },
    taskChecks: {
      binit: {},
      arman: {},
      merge: {},
      done: {}
    },
    partnerVerify: {
      binit: {},
      arman: {}
    },
    dailyTests: {
      binit: emptyTestAttempt(11),
      arman: emptyTestAttempt(29)
    },
    proofs: { binit: null, arman: null },
    reviews: {
      binit: { ranLocally: false, docsChecked: false },
      arman: { ranLocally: false, docsChecked: false }
    },
    quiz: {
      binitScore: null,
      armanScore: null,
      binitReExplain: false,
      armanReExplain: false,
      binitRating: null,
      armanRating: null,
      questions: starterQuestionsFor(def)
    },
    notes: { binit: "", arman: "" },
    swapTest: { binitReimpl: false, armanReimpl: false }
  };
}

export function createDefaultState(): SprintState {
  const startDate =
    ENV_START_DATE && ENV_START_DATE !== "2026-12-25" && ENV_START_DATE !== "2026-12-28"
      ? ENV_START_DATE
      : DEFAULT_START_DATE;
  const days: Record<string, DayState> = {};
  for (const d of DAYS) days[d.id] = emptyDay(d);
  const readiness: SprintState["readiness"] = {};
  for (const r of READINESS_ITEMS) {
    readiness[r.id] = { binitVerifiedByArman: false, armanVerifiedByBinit: false };
  }
  const emptyProjMap = () =>
    Object.fromEntries(PROJECTS.map((p) => [p.id, { status: "planned" as const, repoUrl: "", liveUrl: "", impactMetric: "", checks: {} }]));
  return {
    version: 7,
    updatedAt: new Date().toISOString(),
    settings: {
      activeUser: "binit",
      currentDayIndex: getAutoDayIndex(startDate),
      sprintStartDate: startDate,
      autoSelectToday: true,
      teachBackTime: "21:00",
      theme: "dark",
      soundEnabled: true,
      supabaseUrl: ENV_SUPABASE_URL,
      supabaseAnonKey: ENV_SUPABASE_ANON_KEY,
      roomId: ENV_ROOM_ID || "binit-arman-2026",
      githubRepo: "",
      passwordHashes: { binit: "", arman: "" }
    },
    day0: { binit: {}, arman: {} },
    days,
    doubts: [],
    starBugs: [],
    streaks: {
      binit: createDefaultStreakMeta(),
      arman: createDefaultStreakMeta()
    },
    readiness,
    metrics: [],
    applications: [],
    slate: {
      pinnedBoard: "",
      pinnedUpdatedBy: null,
      pinnedUpdatedAt: null,
      messages: []
    },
    activityLog: [],
    breaks: [],
    catchUpQueue: [],
    swapRequests: [],
    swappedTopics: {},
    nudges: [],
    quickChat: [],
    quickChatSeenAt: {},
    studyLogs: [],
    bank: createDefaultBankState(),
    equippedTitles: {},
    unlockedBadges: { binit: [], arman: [] },
    pets: {
      binit: createDefaultPartnerPets(),
      arman: createDefaultPartnerPets()
    },
    projects: {
      binit: emptyProjMap(),
      arman: emptyProjMap()
    },
    hiringEdge: {
      binit: {},
      arman: {}
    },
    vscodeChecks: {
      binit: {},
      arman: {}
    }
  };
}

export function mergeWithDefaults(
  loaded: Partial<SprintState> | null | undefined,
  options?: { preserveCurrentDay?: boolean }
): SprintState {
  const base = createDefaultState();
  if (!loaded || typeof loaded !== "object") return base;
  const rawStartDate = loaded.settings?.sprintStartDate || base.settings.sprintStartDate;
  // One-time schedule shift: old Dec 25 / Dec 28 start -> new Dec 31 start so Day 02 lands on Sat, Jan 2, 2027
  const startDate = rawStartDate === "2026-12-25" || rawStartDate === "2026-12-28"
    ? DEFAULT_START_DATE
    : rawStartDate;
  const autoSelect = loaded.settings?.autoSelectToday ?? true;
  const hasExplicitDay = typeof loaded.settings?.currentDayIndex === "number";

  const merged: SprintState = {
    ...base,
    ...loaded,
    settings: {
      ...base.settings,
      ...(loaded.settings || {}),
      sprintStartDate: startDate,
      autoSelectToday: autoSelect,
      // Always let Vercel/Netlify env vars populate blank local credentials
      supabaseUrl: loaded.settings?.supabaseUrl || ENV_SUPABASE_URL,
      supabaseAnonKey: loaded.settings?.supabaseAnonKey || ENV_SUPABASE_ANON_KEY,
      roomId: loaded.settings?.roomId || ENV_ROOM_ID || "binit-arman-2026",
      githubRepo: loaded.settings?.githubRepo ?? "",
      passwordHashes: {
        binit: loaded.settings?.passwordHashes?.binit || "",
        arman: loaded.settings?.passwordHashes?.arman || ""
      },
      currentDayIndex: options?.preserveCurrentDay && hasExplicitDay
        ? loaded.settings!.currentDayIndex!
        : autoSelect
          ? getAutoDayIndex(startDate)
          : (hasExplicitDay ? loaded.settings!.currentDayIndex! : 0)
    },
    day0: {
      binit: { ...base.day0.binit, ...(loaded.day0?.binit || {}) },
      arman: { ...base.day0.arman, ...(loaded.day0?.arman || {}) }
    },
    days: { ...base.days },
    readiness: { ...base.readiness },
    doubts: Array.isArray(loaded.doubts) ? loaded.doubts : [],
    starBugs: Array.isArray(loaded.starBugs) ? loaded.starBugs : [],
    streaks: {
      binit: (() => {
        const incoming = loaded.streaks?.binit;
        const base = incoming ? { ...createDefaultStreakMeta(), ...incoming } : createDefaultStreakMeta();
        if (!incoming?.reconciledV3) {
          return { ...base, activeDates: [], frozenDates: [], freezesAvailable: Math.max(1, incoming?.freezesAvailable ?? 1), bestStreak: 0, lastRewardMilestone: 0, reconciledV2: true, reconciledV3: true };
        }
        return base;
      })(),
      arman: (() => {
        const incoming = loaded.streaks?.arman;
        const base = incoming ? { ...createDefaultStreakMeta(), ...incoming } : createDefaultStreakMeta();
        if (!incoming?.reconciledV3) {
          return { ...base, activeDates: [], frozenDates: [], freezesAvailable: Math.max(1, incoming?.freezesAvailable ?? 1), bestStreak: 0, lastRewardMilestone: 0, reconciledV2: true, reconciledV3: true };
        }
        return base;
      })()
    },
    metrics: Array.isArray(loaded.metrics) ? loaded.metrics : [],
    applications: Array.isArray(loaded.applications) ? loaded.applications : [],
    slate: {
      pinnedBoard: loaded.slate?.pinnedBoard || "",
      pinnedUpdatedBy: loaded.slate?.pinnedUpdatedBy || null,
      pinnedUpdatedAt: loaded.slate?.pinnedUpdatedAt || null,
      messages: Array.isArray(loaded.slate?.messages) ? loaded.slate!.messages : []
    },
    activityLog: Array.isArray(loaded.activityLog) ? loaded.activityLog : [],
    breaks: Array.isArray(loaded.breaks) ? loaded.breaks : [],
    catchUpQueue: Array.isArray(loaded.catchUpQueue) ? loaded.catchUpQueue : [],
    swapRequests: Array.isArray(loaded.swapRequests) ? loaded.swapRequests : [],
    swappedTopics: loaded.swappedTopics && typeof loaded.swappedTopics === "object" ? loaded.swappedTopics : {},
    nudges: Array.isArray(loaded.nudges) ? loaded.nudges : [],
    quickChat: Array.isArray(loaded.quickChat) ? loaded.quickChat : [],
    quickChatSeenAt: loaded.quickChatSeenAt && typeof loaded.quickChatSeenAt === "object" ? loaded.quickChatSeenAt : {},
    studyLogs: Array.isArray(loaded.studyLogs) ? loaded.studyLogs : [],
    bank: loaded.bank && loaded.bank.accounts ? {
      accounts: {
        binit: { ...createDefaultBankState().accounts.binit, ...(loaded.bank.accounts.binit || {}) },
        arman: { ...createDefaultBankState().accounts.arman, ...(loaded.bank.accounts.arman || {}) }
      },
      transactions: Array.isArray(loaded.bank.transactions) ? loaded.bank.transactions : [],
      loans: Array.isArray(loaded.bank.loans) ? loaded.bank.loans : []
    } : createDefaultBankState(),
    equippedTitles: loaded.equippedTitles && typeof loaded.equippedTitles === "object" ? loaded.equippedTitles : {},
    unlockedBadges: loaded.unlockedBadges && typeof loaded.unlockedBadges === "object" ? loaded.unlockedBadges : { binit: [], arman: [] },
    pets: {
      binit: loaded.pets?.binit ? { ...createDefaultPartnerPets(), ...loaded.pets.binit } : createDefaultPartnerPets(),
      arman: loaded.pets?.arman ? { ...createDefaultPartnerPets(), ...loaded.pets.arman } : createDefaultPartnerPets()
    },
    projects: {
      binit: { ...base.projects.binit, ...(loaded.projects?.binit || {}) },
      arman: { ...base.projects.arman, ...(loaded.projects?.arman || {}) }
    },
    hiringEdge: {
      binit: { ...base.hiringEdge.binit, ...(loaded.hiringEdge?.binit || {}) },
      arman: { ...base.hiringEdge.arman, ...(loaded.hiringEdge?.arman || {}) }
    },
    vscodeChecks: {
      binit: { ...base.vscodeChecks.binit, ...(loaded.vscodeChecks?.binit || {}) },
      arman: { ...base.vscodeChecks.arman, ...(loaded.vscodeChecks?.arman || {}) }
    }
  };

  for (const d of DAYS) {
    const ex = loaded.days?.[d.id];
    const em = emptyDay(d);
    if (ex) {
      merged.days[d.id] = {
        ...em,
        ...ex,
        checklist: {
          binit: { ...em.checklist.binit, ...(ex.checklist?.binit || {}) },
          arman: { ...em.checklist.arman, ...(ex.checklist?.arman || {}) }
        },
        taskChecks: {
          binit: { ...(ex.taskChecks?.binit || {}) },
          arman: { ...(ex.taskChecks?.arman || {}) },
          merge: { ...(ex.taskChecks?.merge || {}) },
          done: { ...(ex.taskChecks?.done || {}) }
        },
        partnerVerify: {
          binit: { ...(ex.partnerVerify?.binit || {}) },
          arman: { ...(ex.partnerVerify?.arman || {}) }
        },
        dailyTests: {
          binit: { ...emptyTestAttempt(11), ...(ex.dailyTests?.binit || {}) },
          arman: { ...emptyTestAttempt(29), ...(ex.dailyTests?.arman || {}) }
        },
        proofs: { binit: ex.proofs?.binit || null, arman: ex.proofs?.arman || null },
        reviews: {
          binit: { ...em.reviews.binit, ...(ex.reviews?.binit || {}) },
          arman: { ...em.reviews.arman, ...(ex.reviews?.arman || {}) }
        },
        quiz: {
          ...em.quiz,
          ...(ex.quiz || {}),
          questions:
            d.starterQuiz.length === 0 && d.id === "P1"
              ? []
              : Array.isArray(ex.quiz?.questions) && ex.quiz.questions.length > 0
                ? ex.quiz.questions
                : em.quiz.questions
        },
        notes: { ...em.notes, ...(ex.notes || {}) },
        swapTest: { ...em.swapTest, ...(ex.swapTest || {}) }
      };
    }
  }
  for (const r of READINESS_ITEMS) {
    merged.readiness[r.id] = {
      binitVerifiedByArman: false,
      armanVerifiedByBinit: false,
      ...(loaded.readiness?.[r.id] || {})
    };
  }
  return merged;
}

export function loadLocalState(): SprintState {
  // Automatically clear older demo/v1 keys so the app starts 100% clean
  try {
    OLD_KEYS.forEach((k) => localStorage.removeItem(k));
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return mergeWithDefaults(JSON.parse(raw));
  } catch (e) {
    console.warn("Failed to read state:", e);
  }
  const clean = createDefaultState();
  saveLocalState(clean);
  return clean;
}

export function saveLocalState(state: SprintState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (e) {
    console.warn("localStorage quota exceeded:", e);
  }
}

export class RealtimeRoom {
  private client: SupabaseClient | null = null;
  private channel: RealtimeChannel | null = null;
  private roomId = "";

  async connect(
    url: string,
    anonKey: string,
    roomId: string,
    localState: SprintState,
    onRemoteState: (remote: Partial<SprintState>) => void,
    onStatus: (mode: "live" | "syncing" | "error" | "local", text: string) => void
  ): Promise<{ ok: boolean; message: string }> {
    try {
      onStatus("syncing", "Connecting…");
      await this.disconnect();
      this.client = createClient(url.trim(), anonKey.trim());
      this.roomId = roomId.trim();

      const { data, error } = await this.client
        .from("sprint_rooms")
        .select("state, updated_at")
        .eq("room_id", this.roomId)
        .maybeSingle();

      if (error) throw error;

      if (data?.state) {
        onRemoteState(data.state as Partial<SprintState>);
      } else {
        await this.push(localState);
      }

      this.channel = this.client
        .channel(`room:${this.roomId}`)
        .on(
          "postgres_changes",
          { event: "*", schema: "public", table: "sprint_rooms", filter: `room_id=eq.${this.roomId}` },
          (change) => {
            const next = change.new as { state?: Partial<SprintState>; updated_at?: string } | undefined;
            if (next?.state && next.updated_at !== localState.updatedAt) {
              onRemoteState(next.state);
              onStatus("live", "Live");
            }
          }
        )
        .subscribe((status) => {
          if (status === "SUBSCRIBED") onStatus("live", "Live");
        });

      onStatus("live", "Live");
      return { ok: true, message: `Live sync connected: "${this.roomId}"` };
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Could not connect to Supabase";
      onStatus("error", "Sync err");
      return { ok: false, message: msg };
    }
  }

  async push(state: SprintState): Promise<void> {
    if (!this.client || !this.roomId) return;
    const payload = {
      version: state.version,
      updatedAt: state.updatedAt,
      day0: state.day0,
      days: state.days,
      doubts: state.doubts,
      starBugs: state.starBugs || [],
      streaks: state.streaks || {
        binit: createDefaultStreakMeta(),
        arman: createDefaultStreakMeta()
      },
      readiness: state.readiness,
      metrics: state.metrics,
      applications: state.applications,
      slate: state.slate,
      activityLog: state.activityLog || [],
      breaks: state.breaks || [],
      catchUpQueue: state.catchUpQueue || [],
      swapRequests: state.swapRequests || [],
      swappedTopics: state.swappedTopics || {},
      nudges: state.nudges || [],
      quickChat: state.quickChat || [],
      quickChatSeenAt: state.quickChatSeenAt || {},
      studyLogs: state.studyLogs || [],
      bank: state.bank || createDefaultBankState(),
      equippedTitles: state.equippedTitles || {},
      unlockedBadges: state.unlockedBadges || { binit: [], arman: [] },
      pets: state.pets || {
        binit: createDefaultPartnerPets(),
        arman: createDefaultPartnerPets()
      },
      projects: state.projects,
      hiringEdge: state.hiringEdge,
      vscodeChecks: state.vscodeChecks,
      settings: {
        sprintStartDate: state.settings.sprintStartDate,
        teachBackTime: state.settings.teachBackTime,
        githubRepo: state.settings.githubRepo || "",
        passwordHashes: state.settings.passwordHashes
      }
    };
    const { error } = await this.client.from("sprint_rooms").upsert({
      room_id: this.roomId,
      state: payload,
      updated_at: state.updatedAt,
      updated_by: state.settings.activeUser
    });
    if (error) throw error;
  }

  getClient(): SupabaseClient | null {
    return this.client;
  }

  async disconnect(): Promise<void> {
    if (this.client && this.channel) {
      try { await this.client.removeChannel(this.channel); } catch { /* noop */ }
    }
    this.channel = null;
    this.client = null;
    this.roomId = "";
  }
}

export function compressImage(file: File, maxW = 900, quality = 0.72): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxW / img.width);
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext("2d");
        if (!ctx) return reject(new Error("Canvas unavailable"));
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", quality));
      };
      img.onerror = reject;
      img.src = String(e.target?.result || "");
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export function safeUrl(url?: string): string {
  if (!url) return "";
  const t = url.trim();
  return /^https?:\/\//i.test(t) ? t : "";
}
