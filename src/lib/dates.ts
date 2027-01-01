import { DAYS } from "../data/curriculum";

export const DEFAULT_START_DATE = "2026-12-31"; // P1–P3 Dec 31, Day 1 Jan 1, Day 2 Jan 2, 2027 (31 days total)

function parseISODate(iso: string): Date {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || DEFAULT_START_DATE);
  if (!m) {
    const [y, mo, d] = DEFAULT_START_DATE.split("-").map(Number);
    return new Date(y, mo - 1, d);
  }
  return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
}

export function getDayDate(startDateISO: string, index: number): Date {
  const d = parseISODate(startDateISO);
  d.setDate(d.getDate() + index);
  return d;
}

export function toISODate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function formatShortDate(startDateISO: string, index: number): string {
  return getDayDate(startDateISO, index).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric"
  });
}

export function formatFullDate(startDateISO: string, index: number): string {
  return getDayDate(startDateISO, index).toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric"
  });
}

export function getAutoDayIndex(startDateISO: string): number {
  const start = parseISODate(startDateISO);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diffDays = Math.floor((today.getTime() - start.getTime()) / 86400000);
  if (diffDays <= 0) return 0;
  if (diffDays >= DAYS.length - 1) return DAYS.length - 1;
  return diffDays;
}

export function isSprintBeforeStart(startDateISO: string): boolean {
  const start = parseISODate(startDateISO);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return today.getTime() < start.getTime();
}

export function daysUntilDate(startDateISO: string, targetIndex: number): number {
  const target = getDayDate(startDateISO, targetIndex);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.ceil((target.getTime() - today.getTime()) / 86400000);
}

/** Generate an importable .ics calendar for Google/Apple/Outlook with all sprint days + nightly Teach-Backs */
export function buildSprintICS(startDateISO: string, teachBackTime: string): string {
  const [hh, mm] = (teachBackTime || "21:00").split(":").map((x) => Number(x) || 0);
  const pad = (n: number) => String(n).padStart(2, "0");
  const stamp = `${new Date().getUTCFullYear()}${pad(new Date().getUTCMonth() + 1)}${pad(new Date().getUTCDate())}T${pad(new Date().getUTCHours())}${pad(new Date().getUTCMinutes())}00Z`;

  const escapeICS = (s: string) => s.replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/,/g, "\\,").replace(/;/g, "\\;");

  const lines: string[] = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//AI Sprint Hub//Binit x Arman 31 Days//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "X-WR-CALNAME:AI Engineer Sprint (Binit × Arman)"
  ];

  DAYS.forEach((d, idx) => {
    const dt = getDayDate(startDateISO, idx);
    const nextDt = getDayDate(startDateISO, idx + 1);
    const ymd = `${dt.getFullYear()}${pad(dt.getMonth() + 1)}${pad(dt.getDate())}`;
    const ymdNext = `${nextDt.getFullYear()}${pad(nextDt.getMonth() + 1)}${pad(nextDt.getDate())}`;

    // All-day sprint milestone
    const summary = `${d.code}: ${d.title}${d.milestone ? ` [${d.milestone}]` : ""}`;
    const desc = [
      `Phase: ${d.phase}`,
      `Binit: ${d.binit.map((t) => t.text).join("; ")}`,
      `Arman: ${d.arman.map((t) => t.text).join("; ")}`,
      `Merged: ${d.merged}`,
      d.jobAction ? `Job Action: ${d.jobAction}` : ""
    ].filter(Boolean).join("\n");

    lines.push(
      "BEGIN:VEVENT",
      `UID:sprint-${d.id}-${ymd}@aisprinthub`,
      `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${ymd}`,
      `DTEND;VALUE=DATE:${ymdNext}`,
      `SUMMARY:${escapeICS(summary)}`,
      `DESCRIPTION:${escapeICS(desc)}`,
      "END:VEVENT"
    );

    // Nightly 60-min Teach-Back block (local floating time)
    const endHour = hh + 1;
    lines.push(
      "BEGIN:VEVENT",
      `UID:teachback-${d.id}-${ymd}@aisprinthub`,
      `DTSTAMP:${stamp}`,
      `DTSTART:${ymd}T${pad(hh)}${pad(mm)}00`,
      `DTEND:${ymd}T${pad(endHour)}${pad(mm)}00`,
      `SUMMARY:${escapeICS(`Teach-Back — ${d.code} (Binit 30m + Arman 30m)`)}`,
      `DESCRIPTION:${escapeICS(`Demo your code, show 1 bug & fix, ask 3 quiz Qs. Topic: ${d.title}`)}`,
      "END:VEVENT"
    );
  });

  lines.push("END:VCALENDAR");
  return lines.join("\r\n");
}
