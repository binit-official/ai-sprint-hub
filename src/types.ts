export type PartnerId = "binit" | "arman";
export type ViewId = "today" | "focus" | "slate" | "setup" | "projects" | "work" | "doubts" | "teachback" | "roadmap" | "stories" | "jobs";

export type StudyCategory =
  | "Concepts"
  | "Coding"
  | "RAG / Agents"
  | "Debugging"
  | "Teach-Back"
  | "Interview Prep"
  | "Projects"
  | "DSA / SQL";

export interface StudyLogEntry {
  id: string;
  user: PartnerId;
  dayId: string;
  category: StudyCategory;
  note: string;
  mode: "stopwatch" | "pomodoro" | "manual";
  durationSec: number;
  startedAt: string;
  endedAt: string;
}

export type BankTxKind =
  | "credit"
  | "debit"
  | "atm_withdraw"
  | "atm_deposit"
  | "gift_in"
  | "gift_out"
  | "loan_in"
  | "loan_out"
  | "repay_in"
  | "repay_out";

export interface BankTransaction {
  id: string;
  user: PartnerId;
  kind: BankTxKind;
  amount: number;
  balanceAfter: number;
  walletAfter: number;
  title: string;
  ref: string;
  sourceKey?: string;
  createdAt: string;
}

export interface LoanAgreement {
  id: string;
  lender: PartnerId;
  borrower: PartnerId;
  principal: number;
  repaid: number;
  reason: string;
  dueLabel?: string;
  status: "pending" | "active" | "repaid" | "declined" | "cancelled";
  createdAt: string;
  resolvedAt?: string;
}

export interface PartnerBankAccount {
  accountNo: string;
  ifsc: string;
  bankBalance: number;
  walletCash: number;
  totalEarned: number;
  totalSpent: number;
}

export interface SprintBankState {
  accounts: Record<PartnerId, PartnerBankAccount>;
  transactions: BankTransaction[];
  loans: LoanAgreement[];
}
export type ProjectStatus = "planned" | "building" | "live" | "resume";
export type ProjectKind = "project" | "agent";

export interface ProjectStep {
  id: string;
  text: string;
}

export interface ProjectDefinition {
  id: string;
  kind: ProjectKind;
  tier: string;
  name: string;
  tagline: string;
  whyNotGeneric: string;
  builtOnDays: string;
  stack: string[];
  steps: ProjectStep[];
  resumeBullets: string[];
}

export interface ProjectUserState {
  status: ProjectStatus;
  repoUrl: string;
  liveUrl: string;
  impactMetric: string;
  checks: Record<string, boolean>;
}
export type SlateTag = "update" | "blocker" | "idea" | "ping" | "win";

export interface SlateMessage {
  id: string;
  author: PartnerId;
  tag: SlateTag;
  text: string;
  code?: string;
  pinned: boolean;
  createdAt: string;
}

export interface SharedSlate {
  pinnedBoard: string;
  pinnedUpdatedBy: PartnerId | null;
  pinnedUpdatedAt: string | null;
  messages: SlateMessage[];
}
export type TaskTag = "core" | "know";
export type MasteryRating = "pass" | "explain" | "fail" | null;
export type DoubtStatus = "open" | "replied" | "resolved";
export type AppStatus = "saved" | "applied" | "oa" | "interview" | "offer" | "rejected";

export interface DayTask {
  tag: TaskTag;
  text: string;
}

export interface StarterQuizItem {
  question: string;
  answerNote: string;
}

export interface ChecklistStep {
  id: string;
  tag: TaskTag;
  title: string;
  detail: string;
  estMin?: number;
}

export interface PracticeDrill {
  prompt: string;
  hint: string;
  answer: string;
}

export interface InterviewQA {
  q: string;
  a: string;
}

export interface DayPlaybook {
  folder: string;
  commands: string[];
  binitSteps: ChecklistStep[];
  armanSteps: ChecklistStep[];
  mergeSteps: ChecklistStep[];
  drills: PracticeDrill[];
  interviewQA: InterviewQA[];
}

export interface DayDefinition {
  id: string;
  code: string;
  phase: string;
  title: string;
  bothCore: boolean;
  swapTest: boolean;
  milestone: string;
  picksFirst: "Binit" | "Arman" | "Both";
  defaultContract: string;
  binit: DayTask[];
  arman: DayTask[];
  merged: string;
  interviewAngle: string;
  doneCriteria: string[];
  docsRef: string;
  jobAction: string;
  starterQuiz: StarterQuizItem[];
}

export interface DailyChecklist {
  skim: boolean;
  build: boolean;
  merge: boolean;
  teachback: boolean;
  log: boolean;
}

export interface ProofEntry {
  prUrl: string;
  demoUrl: string;
  summary: string;
  bugHit: string;
  bugFix: string;
  screenshotDataUrl: string;
  updatedAt: string;
}

export interface QuizQuestion {
  id: string;
  askedBy: PartnerId;
  question: string;
  answerNote: string;
  sourceDoubtId?: string;
}

export interface DailyTestAttempt {
  seed: number;
  answers: Record<string, string>; // questionId -> typed response
  grades: Record<string, "correct" | "partial" | "wrong">; // questionId -> grade
  revealed: Record<string, boolean>;
  completed: boolean;
}

export interface DayState {
  contract: string;
  contractLocked: boolean;
  lockedBy: PartnerId | null;
  checklist: Record<PartnerId, DailyChecklist>;
  taskChecks: {
    binit: Record<string, boolean>;
    arman: Record<string, boolean>;
    merge: Record<string, boolean>;
    done: Record<string, boolean>;
  };
  partnerVerify: {
    // Arman verifies Binit's items; Binit verifies Arman's items
    binit: Record<string, "yes" | "no">;
    arman: Record<string, "yes" | "no">;
  };
  dailyTests: Record<PartnerId, DailyTestAttempt>;
  proofs: Record<PartnerId, ProofEntry | null>;
  reviews: Record<PartnerId, { ranLocally: boolean; docsChecked: boolean }>;
  quiz: {
    binitScore: number | null;
    armanScore: number | null;
    binitReExplain: boolean;
    armanReExplain: boolean;
    binitRating: MasteryRating;
    armanRating: MasteryRating;
    questions: QuizQuestion[];
  };
  notes: Record<PartnerId, string>;
  swapTest: {
    binitReimpl: boolean;
    armanReimpl: boolean;
  };
}

export interface DoubtReply {
  id: string;
  author: PartnerId;
  text: string;
  createdAt: string;
}

export interface DoubtItem {
  id: string;
  dayId: string;
  topic: string;
  author: PartnerId;
  status: DoubtStatus;
  solo15mDone: boolean;
  tried: string;
  code: string;
  errorLog: string;
  imageDataUrl: string;
  savedAsQuiz: boolean;
  createdAt: string;
  replies: DoubtReply[];
}

export interface ReadinessItem {
  id: string;
  cat: string;
  text: string;
}

export interface ReadinessState {
  binitVerifiedByArman: boolean;
  armanVerifiedByBinit: boolean;
}

export interface MetricSnapshot {
  id: string;
  label: string;
  date: string;
  recallAtK: number;
  mrr: number;
  faithfulness: number;
  ttftMs: number;
  tokensPerSec: number;
  costPer1k: number;
  notes: string;
}

export interface JobApplication {
  id: string;
  owner: PartnerId;
  company: string;
  role: string;
  url: string;
  demoSent: boolean;
  appliedDate: string;
  status: AppStatus;
  notes: string;
}

export interface SprintSettings {
  activeUser: PartnerId;
  currentDayIndex: number;
  sprintStartDate: string; // YYYY-MM-DD (default: 2026-12-25)
  autoSelectToday: boolean;
  teachBackTime: string;
  theme: "dark" | "light";
  soundEnabled: boolean;
  supabaseUrl: string;
  supabaseAnonKey: string;
  roomId: string;
  githubRepo?: string;
  passwordHashes: Record<PartnerId, string>;
}

export type ActivityKind = "online" | "status" | "topic" | "program" | "milestone" | "verify" | "proof" | "doubt" | "slate" | "test" | "break" | "swap" | "pr" | "nudge" | "chat";

export interface QuickChatMessage {
  id: string;
  author: PartnerId;
  text: string;
  reactions?: Partial<Record<PartnerId, string>>;
  createdAt: string;
}

export type NudgeStatus = "open" | "working" | "done_pending" | "resolved";

export interface NudgeReply {
  id: string;
  author: PartnerId;
  text: string;
  createdAt: string;
}

export interface PartnerNudge {
  id: string;
  dayId: string;
  itemKey: string;          // e.g. "topic_0", program step.id, "pr_12", "block_build"
  itemType: "topic" | "program" | "pr" | "block";
  checkOwner?: PartnerId;   // taskChecks bucket for auto-detected completion hint
  itemTitle: string;
  from: PartnerId;
  to: PartnerId;
  reason: string;
  note: string;
  eta?: string;
  status: NudgeStatus;
  replies: NudgeReply[];
  createdAt: string;
  updatedAt: string;
}

export type DayBreakMode = "solo" | "joint" | "lite";

export interface DayBreakRecord {
  id: string;
  dayId: string;
  mode: DayBreakMode;
  by: PartnerId;
  reason: string;
  splitDays?: number;
  createdAt: string;
}

export type CatchUpItemKind = "topic" | "program";

export interface CatchUpItem {
  id: string;
  sourceDayId: string;
  sourceDayIdx: number;
  itemKey: string;
  kind: CatchUpItemKind;
  title: string;
  tag: TaskTag;
  owner: PartnerId;
  checkOwner: PartnerId;
  targetDayId: string;
  seqOrder: number;
  parkedBonus: boolean;
  createdAt: string;
}

export interface SwapItemRef {
  sourceDayId: string;
  topicKey: string;
  originalOwner: PartnerId;
  title: string;
  tag: TaskTag;
}

export interface SwapRequest {
  id: string;
  from: PartnerId;
  to: PartnerId;
  mode: "swap" | "takeover" | "give" | "revert";
  scope?: "selective" | "entire";
  revertSwapId?: string;
  giveItem?: SwapItemRef;
  takeItem: SwapItemRef;
  giveItems?: SwapItemRef[];
  takeItems?: SwapItemRef[];
  note: string;
  status: "pending" | "accepted" | "declined" | "cancelled" | "reverted";
  createdAt: string;
  resolvedAt?: string;
}

export interface SwappedTopicEntry {
  owner: PartnerId;
  originalOwner: PartnerId;
  swapId: string;
  title: string;
  tag: TaskTag;
  dayId: string;
  topicKey: string;
}

export interface ActivityLogEntry {
  id: string;
  from: PartnerId;
  kind: ActivityKind;
  title: string;
  detail: string;
  count?: number;
  targetView?: ViewId;
  sourceId?: string;
  createdAt: string;
}

export type PetSpeciesId =
  | "squirrel"
  | "mouse"
  | "cat"
  | "dog"
  | "owl"
  | "fox"
  | "bot"
  | "dragon";

export type PetAccessoryId =
  | "shades"
  | "headphones"
  | "gradcap"
  | "goldchain"
  | "crown";

export type PetRoomId = "desk" | "forest" | "neon" | "lunar";

export type PetTreatId = "acorn" | "cheese" | "ramen" | "thermal";

export interface OwnedPet {
  id: string;
  species: PetSpeciesId;
  nickname: string;
  location: "screen" | "house";
  hunger: number;        // 0..100
  mood: number;          // 0..100
  energy: number;        // 0..100
  accessories: PetAccessoryId[];
  adoptedAt: string;
  lastUpdatedAt: string;
  lastFedAt?: string;
  lastPlayedAt?: string;
}

export interface PartnerPetState {
  starterClaimed: boolean;
  ownedPets: OwnedPet[];
  primaryPetId: string | null;
  activeRoom: PetRoomId;
  ownedRooms: PetRoomId[];
  ownedAccessories: PetAccessoryId[];
  treatInventory: Partial<Record<PetTreatId, number>>;
  dockMinimized?: boolean;
  roamMode?: "playful" | "calm";
  totalPetsCount?: number;
  totalFeedsCount?: number;
}

export interface StarBugEntry {
  id: string;
  owner: PartnerId;
  dayId?: string;
  title: string;
  category: string;
  situation: string;
  task: string;
  action: string;
  result: string;
  keyLearning: string;
  createdAt: string;
}

export interface PartnerStreakMeta {
  freezesAvailable: number;      // Max 3 shields
  frozenDates: string[];         // YYYY-MM-DD dates saved by a freeze
  activeDates: string[];         // YYYY-MM-DD dates (legacy/manual override if needed)
  bestStreak: number;
  lastRewardMilestone: number;   // Last 7-day milestone that granted a free freeze
  reconciledV2?: boolean;
  reconciledV3?: boolean;        // Deterministic migration inside mergeWithDefaults
}

export interface SprintState {
  version: number;
  updatedAt: string;
  settings: SprintSettings;
  day0: Record<PartnerId, Record<string, boolean>>;
  days: Record<string, DayState>;
  doubts: DoubtItem[];
  starBugs?: StarBugEntry[];
  streaks?: Partial<Record<PartnerId, PartnerStreakMeta>>;
  readiness: Record<string, ReadinessState>;
  metrics: MetricSnapshot[];
  applications: JobApplication[];
  slate: SharedSlate;
  activityLog?: ActivityLogEntry[];
  breaks?: DayBreakRecord[];
  catchUpQueue?: CatchUpItem[];
  swapRequests?: SwapRequest[];
  swappedTopics?: Record<string, SwappedTopicEntry>;
  nudges?: PartnerNudge[];
  quickChat?: QuickChatMessage[];
  quickChatSeenAt?: Partial<Record<PartnerId, string>>;
  studyLogs?: StudyLogEntry[];
  bank?: SprintBankState;
  equippedTitles?: Partial<Record<PartnerId, string>>;
  unlockedBadges?: Partial<Record<PartnerId, string[]>>;
  pets?: Partial<Record<PartnerId, PartnerPetState>>;
  projects: Record<PartnerId, Record<string, ProjectUserState>>;
  hiringEdge: Record<PartnerId, Record<string, boolean>>;
  vscodeChecks: Record<PartnerId, Record<string, boolean>>;
}

export interface SyncStatus {
  mode: "local" | "syncing" | "live" | "error";
  text: string;
}
