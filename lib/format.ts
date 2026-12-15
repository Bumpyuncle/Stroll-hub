// Date helpers. The association is in Sweden, so we always show
// Swedish time, even when the server (Vercel) runs in another time zone.
export const TIME_ZONE = "Europe/Stockholm";

export function formatDate(date: Date) {
  return new Intl.DateTimeFormat("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: TIME_ZONE,
  }).format(date);
}

export function formatLongDate(date: Date) {
  return new Intl.DateTimeFormat("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: TIME_ZONE,
  }).format(date);
}

export function formatTime(date: Date) {
  return new Intl.DateTimeFormat("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    timeZone: TIME_ZONE,
  }).format(date);
}

export function formatTimeRange(start: Date, end: Date) {
  return `${formatTime(start)}–${formatTime(end)}`;
}

// Splits a date into Swedish calendar parts.
// dateKey looks like "2026-12-07", hours is e.g. 14.5 for 14:30.
export function stockholmParts(date: Date) {
  const parts = new Intl.DateTimeFormat("en-GB", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    timeZone: TIME_ZONE,
  }).formatToParts(date);

  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "0";
  return {
    dateKey: `${get("year")}-${get("month")}-${get("day")}`,
    day: Number(get("day")),
    month: new Intl.DateTimeFormat("en-GB", { month: "short", timeZone: TIME_ZONE }).format(date),
    hours: Number(get("hour")) + Number(get("minute")) / 60,
  };
}

// "2026-12-07" + 14 (Swedish time) -> the exact moment as a Date.
// Works across summer/winter time by checking what Stockholm's clock
// shows for a first guess and correcting by the difference.
export function stockholmDate(dateKey: string, hour: number) {
  const [y, m, d] = dateKey.split("-").map(Number);
  const guess = Date.UTC(y, m - 1, d, hour);
  const shownHour = stockholmParts(new Date(guess)).hours;
  let offset = shownHour - hour;
  if (offset < -12) offset += 24;
  if (offset > 12) offset -= 24;
  return new Date(guess - offset * 60 * 60 * 1000);
}

// Adds whole days to a "YYYY-MM-DD" key.
export function addDays(dateKey: string, days: number) {
  const [y, m, d] = dateKey.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d + days));
  return date.toISOString().slice(0, 10);
}

export function isDateKey(value: unknown): value is string {
  return typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value);
}

// "Mon 7 Dec" for a "YYYY-MM-DD" key.
export function formatDateKey(dateKey: string, style: "short" | "long" = "short") {
  const date = stockholmDate(dateKey, 12);
  return style === "long" ? formatLongDate(date) : formatDate(date);
}

// "9 December 2027" – for dates that can be next year, like paid-until.
export function formatFullDate(date: Date) {
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: TIME_ZONE }).format(date);
}

export function formatWeekday(date: Date) {
  return new Intl.DateTimeFormat("en-GB", { weekday: "long", timeZone: TIME_ZONE }).format(date);
}

export function formatMonth(date: Date) {
  return new Intl.DateTimeFormat("en-GB", { month: "long", timeZone: TIME_ZONE }).format(date);
}

// "Today", "Tomorrow" or "Friday", for things happening soon.
export function relativeDay(date: Date, now = new Date()) {
  const day = stockholmParts(date).dateKey;
  const today = stockholmParts(now).dateKey;
  if (day === today) return "Today";
  if (day === addDays(today, 1)) return "Tomorrow";
  return formatWeekday(date);
}
