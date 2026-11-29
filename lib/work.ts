import type { WorkPriority, WorkStatus } from "@prisma/client";
import type { ChipTone } from "@/components/ui/chip";

export const WORK_STATUSES = [
  "NOT_STARTED",
  "IN_PROGRESS",
  "COMPLETED",
] as const satisfies readonly WorkStatus[];
export const WORK_PRIORITIES = ["HIGH", "NORMAL", "LOW"] as const satisfies readonly WorkPriority[];

export const WORK_STATUS_LABELS: Record<WorkStatus, string> = {
  NOT_STARTED: "Not Started",
  IN_PROGRESS: "In Progress",
  COMPLETED: "Completed",
};

export const WORK_STATUS_TONE: Record<WorkStatus, ChipTone> = {
  NOT_STARTED: "mute",
  IN_PROGRESS: "warn",
  COMPLETED: "ok",
};

export const WORK_STATUS_BAR: Record<WorkStatus, string> = {
  NOT_STARTED: "border-l-pill-line",
  IN_PROGRESS: "border-l-gold",
  COMPLETED: "border-l-success-strong",
};

export const WORK_STATUS_DOT: Record<WorkStatus, string> = {
  NOT_STARTED: "bg-line-strong",
  IN_PROGRESS: "bg-gold",
  COMPLETED: "bg-success-strong",
};

export const WORK_PRIORITY_LABELS: Record<WorkPriority, string> = {
  HIGH: "High",
  NORMAL: "Normal",
  LOW: "Low",
};
export const WORK_PRIORITY_TONE: Record<WorkPriority, ChipTone> = {
  HIGH: "bad",
  NORMAL: "mute",
  LOW: "mute",
};

const TZ_OFFSET_MS = 330 * 60_000;
const shortDate = new Intl.DateTimeFormat("en-IN", {
  timeZone: "UTC",
  day: "numeric",
  month: "short",
});
const shortDateIst = new Intl.DateTimeFormat("en-IN", {
  timeZone: "Asia/Kolkata",
  day: "numeric",
  month: "short",
});

function istDayNumber(d: Date) {
  return Math.floor((d.getTime() + TZ_OFFSET_MS) / 86_400_000);
}

function dateDayNumber(d: Date) {
  return Math.floor(d.getTime() / 86_400_000);
}

export type DueInfo = { text: string; late: boolean };

export function dueInfo(
  item: { dueDate: Date | null; status: WorkStatus; completedAt: Date | null },
  now = new Date(),
): DueInfo {
  if (item.status === "COMPLETED") {
    return {
      text: item.completedAt ? `Done ${shortDateIst.format(item.completedAt)}` : "Done",
      late: false,
    };
  }
  if (!item.dueDate) return { text: "No due date", late: false };
  const diff = dateDayNumber(item.dueDate) - istDayNumber(now);
  if (diff === 0) return { text: "Due today", late: true };
  if (diff < 0) return { text: `Overdue ${-diff} day${diff === -1 ? "" : "s"}`, late: true };
  if (diff === 1) return { text: "Due tomorrow", late: false };
  return { text: `Due ${shortDate.format(item.dueDate)}`, late: false };
}

export function isDueOrLate(item: { dueDate: Date | null; status: WorkStatus }, now = new Date()) {
  return (
    item.status !== "COMPLETED" &&
    item.dueDate !== null &&
    dateDayNumber(item.dueDate) <= istDayNumber(now)
  );
}

export function workProgress(items: { status: WorkStatus }[]) {
  const done = items.filter((i) => i.status === "COMPLETED").length;
  return {
    done,
    total: items.length,
    percent: items.length ? Math.round((done / items.length) * 100) : 0,
  };
}

export function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

export function startOfIstWeek(now = new Date()) {
  const day = istDayNumber(now);
  const weekday = (new Date(day * 86_400_000).getUTCDay() + 6) % 7;
  return new Date((day - weekday) * 86_400_000 - TZ_OFFSET_MS);
}

export function istTodayDate(now = new Date()) {
  return new Date(istDayNumber(now) * 86_400_000);
}

export function startOfIstMonth(now = new Date()) {
  const today = new Date(istDayNumber(now) * 86_400_000);
  return new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), 1) - TZ_OFFSET_MS);
}
