import { DAYS } from "../data/curriculum";
import { PLAYBOOKS } from "../data/playbooks";
import type {
  CatchUpItem,
  DayDefinition,
  PartnerId,
  SprintState,
  SwappedTopicEntry,
  TaskTag
} from "../types";

export interface EffectiveTopic {
  swapSlotKey: string;       // `${dayId}:${originalOwner}:${topicKey}`
  dayId: string;
  topicKey: string;          // e.g. "topic_0"
  originalOwner: PartnerId;  // who originally owned it (and verifies after swap)
  currentOwner: PartnerId;   // who currently owns & checks it off
  checkOwner: PartnerId;     // taskChecks/partnerVerify bucket (kept on originalOwner for zero-loss compatibility)
  verifier: PartnerId;       // who marks ✓ Understood / ✗ Not Yet
  text: string;
  tag: TaskTag;
  seqIdx: number;
  isSwapped: boolean;
  swapId?: string;
}

export function swapSlotKeyOf(dayId: string, originalOwner: PartnerId, topicKey: string): string {
  return `${dayId}:${originalOwner}:${topicKey}`;
}

export function otherPartner(p: PartnerId): PartnerId {
  return p === "binit" ? "arman" : "binit";
}

/** Returns topics currently owned by `owner` on `dayDef`, in clean sequential order. */
export function getEffectiveDayTopics(
  dayDef: DayDefinition,
  swappedTopics: Record<string, SwappedTopicEntry> | undefined,
  owner: PartnerId
): EffectiveTopic[] {
  const map = swappedTopics || {};
  const list: EffectiveTopic[] = [];

  // 1) Own original topics not swapped away
  dayDef[owner].forEach((tp, idx) => {
    const topicKey = `topic_${idx}`;
    const slotKey = swapSlotKeyOf(dayDef.id, owner, topicKey);
    const sw = map[slotKey];
    if (sw && sw.owner !== owner) return; // swapped away!
    list.push({
      swapSlotKey: slotKey,
      dayId: dayDef.id,
      topicKey,
      originalOwner: owner,
      currentOwner: owner,
      checkOwner: owner,
      verifier: otherPartner(owner),
      text: tp.text,
      tag: tp.tag,
      seqIdx: idx,
      isSwapped: false
    });
  });

  // 2) Topics swapped IN from partner
  const from = otherPartner(owner);
  dayDef[from].forEach((tp, idx) => {
    const topicKey = `topic_${idx}`;
    const slotKey = swapSlotKeyOf(dayDef.id, from, topicKey);
    const sw = map[slotKey];
    if (!sw || sw.owner !== owner) return;
    list.push({
      swapSlotKey: slotKey,
      dayId: dayDef.id,
      topicKey,
      originalOwner: from,
      currentOwner: owner,
      checkOwner: from, // stored safely on original slot; edited by currentOwner!
      verifier: from,   // original owner verifies the partner understood it!
      text: tp.text,
      tag: tp.tag,
      seqIdx: 100 + idx,
      isSwapped: true,
      swapId: sw.swapId
    });
  });

  return list.sort((a, b) => a.seqIdx - b.seqIdx);
}

/** Returns topics `originalOwner` swapped away on `dayDef` (so they remember to hear them at Teach-Back). */
export function getSwappedAwayTopics(
  dayDef: DayDefinition,
  swappedTopics: Record<string, SwappedTopicEntry> | undefined,
  originalOwner: PartnerId
): { topicKey: string; text: string; tag: TaskTag; newOwner: PartnerId; swapId: string }[] {
  const map = swappedTopics || {};
  const out: { topicKey: string; text: string; tag: TaskTag; newOwner: PartnerId; swapId: string }[] = [];
  dayDef[originalOwner].forEach((tp, idx) => {
    const topicKey = `topic_${idx}`;
    const sw = map[swapSlotKeyOf(dayDef.id, originalOwner, topicKey)];
    if (sw && sw.owner !== originalOwner) {
      out.push({ topicKey, text: tp.text, tag: tp.tag, newOwner: sw.owner, swapId: sw.swapId });
    }
  });
  return out;
}

export interface LeftoverCandidate {
  sourceDayId: string;
  sourceDayIdx: number;
  itemKey: string;
  kind: "topic" | "program";
  title: string;
  tag: TaskTag;
  owner: PartnerId;
  checkOwner: PartnerId;
  seqOrder: number;
}

/** Collects unchecked items for `owner` on `dayDef` in STRICT learning order: Topics first, then Programs. */
export function collectOrderedLeftovers(
  state: SprintState,
  dayDef: DayDefinition,
  dayIdx: number,
  owner: PartnerId,
  includePrograms = true,
  skipAlreadyQueued = true
): LeftoverCandidate[] {
  const ds = state.days[dayDef.id];
  const existingKeys = new Set(
    (state.catchUpQueue || [])
      .filter((q) => !q.parkedBonus && q.owner === owner)
      .map((q) => `${q.sourceDayId}:${q.itemKey}`)
  );

  const items: LeftoverCandidate[] = [];

  // 1) Topics currently assigned to `owner` (sequential order, preserving original sequence)
  const topics = getEffectiveDayTopics(dayDef, state.swappedTopics, owner);
  topics.forEach((tp, idx) => {
    if (ds.taskChecks[tp.checkOwner]?.[tp.topicKey]) return;
    if (skipAlreadyQueued && existingKeys.has(`${dayDef.id}:${tp.topicKey}`)) return;
    items.push({
      sourceDayId: dayDef.id,
      sourceDayIdx: dayIdx,
      itemKey: tp.topicKey,
      kind: "topic",
      title: tp.text,
      tag: tp.tag,
      owner,
      checkOwner: tp.checkOwner,
      seqOrder: dayIdx * 1000 + idx
    });
  });

  // 2) Programs (in build order after topics!)
  if (includePrograms) {
    const pb = PLAYBOOKS[dayDef.id];
    const progs = [...(pb?.binitSteps || []), ...(pb?.armanSteps || [])];
    progs.forEach((st, idx) => {
      if (ds.taskChecks[owner]?.[st.id]) return;
      if (skipAlreadyQueued && existingKeys.has(`${dayDef.id}:${st.id}`)) return;
      items.push({
        sourceDayId: dayDef.id,
        sourceDayIdx: dayIdx,
        itemKey: st.id,
        kind: "program",
        title: st.title,
        tag: st.tag,
        owner,
        checkOwner: owner,
        seqOrder: dayIdx * 1000 + 500 + idx
      });
    });
  }

  return items.sort((a, b) => a.seqOrder - b.seqOrder);
}

/**
 * Splits items into CONTIGUOUS SEQUENTIAL chunks across `spanDays` starting after `fromDayIdx`.
 * Deadline stays strictly FIXED (capped at DAYS.length - 1 = Jan 26).
 */
export function buildSequentialSplitPlan(
  items: LeftoverCandidate[],
  fromDayIdx: number,
  spanDays: number
): { targetDayId: string; targetDayIdx: number; items: LeftoverCandidate[] }[] {
  const ordered = [...items].sort((a, b) => a.seqOrder - b.seqOrder);
  if (ordered.length === 0) return [];

  const maxIdx = DAYS.length - 1;
  const availableSpan = Math.max(1, Math.min(spanDays, Math.max(1, maxIdx - fromDayIdx)));
  const chunkSize = Math.ceil(ordered.length / availableSpan);

  const plan: { targetDayId: string; targetDayIdx: number; items: LeftoverCandidate[] }[] = [];
  for (let i = 0; i < availableSpan; i++) {
    const slice = ordered.slice(i * chunkSize, (i + 1) * chunkSize);
    if (slice.length === 0) continue;
    const targetIdx = Math.min(maxIdx, fromDayIdx + 1 + i);
    const existing = plan.find((p) => p.targetDayIdx === targetIdx);
    if (existing) existing.items.push(...slice);
    else plan.push({ targetDayId: DAYS[targetIdx].id, targetDayIdx: targetIdx, items: slice });
  }
  return plan;
}

export function isCatchUpDone(state: SprintState, item: CatchUpItem): boolean {
  return Boolean(state.days[item.sourceDayId]?.taskChecks?.[item.checkOwner]?.[item.itemKey]);
}

/** Returns the earliest unchecked item before `item` in the same owner's sequence, if any. */
export function findEarlierPendingPrereq(
  state: SprintState,
  queue: CatchUpItem[],
  item: CatchUpItem
): CatchUpItem | null {
  const earlier = queue
    .filter((q) => !q.parkedBonus && q.owner === item.owner && q.seqOrder < item.seqOrder && !isCatchUpDone(state, q))
    .sort((a, b) => a.seqOrder - b.seqOrder);
  return earlier[0] || null;
}

export function getFlowSummary(state: SprintState) {
  const breaks = state.breaks || [];
  const swaps = (state.swapRequests || []).filter((s) => s.status === "accepted");
  let binitTook = 0;
  let armanTook = 0;
  for (const s of swaps) {
    if (s.mode === "revert") continue;
    if (s.mode === "swap") {
      binitTook++;
      armanTook++;
    } else if (s.mode === "give") {
      if (s.to === "binit") binitTook++;
      else armanTook++;
    } else if (s.from === "binit") binitTook++;
    else armanTook++;
  }
  return {
    soloBreaks: breaks.filter((b) => b.mode === "solo").length,
    jointBreaks: breaks.filter((b) => b.mode === "joint").length,
    liteDays: breaks.filter((b) => b.mode === "lite").length,
    totalBreaks: breaks.length,
    acceptedSwaps: swaps.length,
    binitTook,
    armanTook,
    pendingSwaps: (state.swapRequests || []).filter((s) => s.status === "pending").length
  };
}
