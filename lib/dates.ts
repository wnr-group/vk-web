const TZ = "Asia/Kolkata";

export function parseCalendarDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const date = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) return null;
  return date;
}

const dayFmt = new Intl.DateTimeFormat("en-IN", {
  timeZone: TZ,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});
const timeFmt = new Intl.DateTimeFormat("en-IN", {
  timeZone: TZ,
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
});
const shortFmt = new Intl.DateTimeFormat("en-IN", { timeZone: TZ, day: "numeric", month: "short" });
const longFmt = new Intl.DateTimeFormat("en-IN", {
  timeZone: TZ,
  day: "numeric",
  month: "short",
  year: "numeric",
});
const fullFmt = new Intl.DateTimeFormat("en-IN", {
  timeZone: TZ,
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
});

function dayKey(d: Date) {
  return dayFmt.format(d);
}

export function formatTime(d: Date) {
  return timeFmt.format(d).replace(" ", " ").toLowerCase();
}

export function formatRelative(d: Date, now = new Date()) {
  if (dayKey(d) === dayKey(now)) return `Today, ${formatTime(d)}`;
  if (dayKey(d) === dayKey(new Date(now.getTime() - 86_400_000)))
    return `Yesterday, ${formatTime(d)}`;
  return d.getFullYear() === now.getFullYear() ? shortFmt.format(d) : longFmt.format(d);
}

export function formatDateTime(d: Date) {
  return `${longFmt.format(d)}, ${formatTime(d)}`;
}

export function formatDate(d: Date) {
  return longFmt.format(d);
}

export function formatLongDate(d: Date) {
  return fullFmt.format(d);
}

export function greeting(now = new Date()) {
  const hour = Number(
    new Intl.DateTimeFormat("en-IN", { timeZone: TZ, hour: "numeric", hour12: false }).format(now),
  );
  return hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
}

export function formatShortDateTime(d: Date) {
  return `${shortFmt.format(d)}, ${formatTime(d)}`;
}
