import type { DailyBookingCount, Tour } from "./types";

const eurFormat = new Intl.NumberFormat("en-IE", {
  style: "currency",
  currency: "EUR",
  maximumFractionDigits: 0,
});

const dateFormat = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

const timeFormat = new Intl.DateTimeFormat("en-GB", {
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
  timeZone: "UTC",
});

const longDateFormat = new Intl.DateTimeFormat("en-GB", {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

const weekdayFormat = new Intl.DateTimeFormat("en-GB", {
  weekday: "short",
  timeZone: "UTC",
});

const dayMonthFormat = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  timeZone: "UTC",
});

export function formatEUR(amount: number): string {
  return eurFormat.format(amount);
}

export function formatDateUTC(iso: string): string {
  return dateFormat.format(new Date(iso));
}

export function formatDateTimeUTC(iso: string): string {
  const date = new Date(iso);
  return `${dateFormat.format(date)}, ${timeFormat.format(date)} UTC`;
}

export function formatSyncedTimeUTC(iso: string): string {
  return `${timeFormat.format(new Date(iso))} UTC`;
}

export function formatLongDateUTC(iso: string, shortWeekday = false): string {
  const date = new Date(iso);
  if (!shortWeekday) return longDateFormat.format(date);

  const weekday = weekdayFormat.format(date);
  const day = new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
  return `${weekday}, ${day}`;
}

export function formatWeekdayUTC(dateStr: string): string {
  return weekdayFormat.format(new Date(`${dateStr}T00:00:00Z`));
}

export function formatDayMonthRangeUTC(startDate: string, endDate: string): string {
  const start = new Date(`${startDate}T00:00:00Z`);
  const end = new Date(`${endDate}T00:00:00Z`);
  const sameMonth =
    start.getUTCMonth() === end.getUTCMonth() &&
    start.getUTCFullYear() === end.getUTCFullYear();

  if (sameMonth) {
    return `${start.getUTCDate()}–${dayMonthFormat.format(end)}`;
  }
  return `${dayMonthFormat.format(start)}–${dayMonthFormat.format(end)}`;
}

export function formatTourDateWithYear(tour: Pick<Tour, "dateLabel" | "startDate">): string {
  return `${tour.dateLabel} ${tour.startDate.slice(0, 4)}`;
}

export function getInitials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "?";
  if (words.length === 1) return words[0]!.slice(0, 2).toUpperCase();
  return `${words[0]![0]}${words[words.length - 1]![0]}`.toUpperCase();
}

const AVATAR_COLORS = [
  { bg: "#e6eef8", fg: "#1e3a5f" },
  { bg: "#eaf4d7", fg: "#2a4511" },
  { bg: "#f8e8e4", fg: "#6e2a1e" },
  { bg: "#eee8f7", fg: "#3d2864" },
  { bg: "#e3f0ea", fg: "#1b4332" },
  { bg: "#faedd7", fg: "#6a4208" },
];

export function getAvatarPalette(name: string) {
  let total = 0;
  for (let i = 0; i < name.length; i++) {
    total += name.charCodeAt(i);
  }
  return AVATAR_COLORS[total % AVATAR_COLORS.length]!;
}

export function getTourImagePath(tourId: string): string {
  return `/assets/${tourId}.jpeg`;
}

export function formatSpotsLeft(remaining: number): string {
  if (remaining <= 0) return "Sold out";
  if (remaining === 1) return "1 spot left";
  return `${remaining} spots left`;
}

export interface ActivitySummary {
  recentDays: DailyBookingCount[];
  currentTotal: number;
  previousTotal: number;
  deltaPercent: number | null;
  deltaLabel: string;
  rangeLabel: string;
}

export function calculateActivitySummary(days: DailyBookingCount[]): ActivitySummary {
  const last14 = days.slice(-14);
  const splitAt = Math.max(0, last14.length - 7);
  const previousDays = last14.slice(0, splitAt);
  const recentDays = last14.slice(splitAt);

  const previousTotal = previousDays.reduce((sum, d) => sum + d.count, 0);
  const currentTotal = recentDays.reduce((sum, d) => sum + d.count, 0);

  let deltaPercent: number | null = null;
  let deltaLabel = "0%";

  if (previousTotal > 0) {
    deltaPercent = Math.round(((currentTotal - previousTotal) / previousTotal) * 100);
    deltaLabel = `${Math.abs(deltaPercent)}%`;
  } else if (currentTotal > 0) {
    deltaLabel = "New activity";
  }

  const first = recentDays[0];
  const last = recentDays[recentDays.length - 1];
  const rangeLabel = first && last ? formatDayMonthRangeUTC(first.date, last.date) : "";

  return { recentDays, currentTotal, previousTotal, deltaPercent, deltaLabel, rangeLabel };
}
