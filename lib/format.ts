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
