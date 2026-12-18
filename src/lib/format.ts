import type { BookingStatus, DailyBookingCount, Tour } from "./types";

const eurFormatter = new Intl.NumberFormat("en-IE", {
  style: "currency",
  currency: "EUR",
  maximumFractionDigits: 0,
});

const dateFormatter = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

const longDateFormatter = new Intl.DateTimeFormat("en-GB", {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

const shortWeekdayFormatter = new Intl.DateTimeFormat("en-GB", {
  weekday: "short",
  timeZone: "UTC",
});

const shortDateFormatter = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  timeZone: "UTC",
});

const timeUtcFormatter = new Intl.DateTimeFormat("en-GB", {
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
  timeZone: "UTC",
});

export function formatEUR(amount: number): string {
  return eurFormatter.format(amount);
}

export function formatDateUTC(isoString: string): string {
  return dateFormatter.format(new Date(isoString));
}

export function formatDateTimeUTC(isoString: string): string {
  const date = new Date(isoString);
  return `${dateFormatter.format(date)}, ${timeUtcFormatter.format(date)} UTC`;
}

export function formatSyncedTimeUTC(isoString: string): string {
  return `${timeUtcFormatter.format(new Date(isoString))} UTC`;
}

export function formatLongDateUTC(isoString: string, compactWeekday = false): string {
  const date = new Date(isoString);
  if (!compactWeekday) {
    return longDateFormatter.format(date);
  }
  const weekday = shortWeekdayFormatter.format(date);
  const rest = new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
  return `${weekday}, ${rest}`;
}

export function formatWeekdayUTC(dateString: string): string {
  return shortWeekdayFormatter.format(new Date(`${dateString}T00:00:00Z`));
}

export function formatDayMonthRangeUTC(startDate: string, endDate: string): string {
  const s = new Date(`${startDate}T00:00:00Z`);
  const e = new Date(`${endDate}T00:00:00Z`);
  if (s.getUTCMonth() === e.getUTCMonth() && s.getUTCFullYear() === e.getUTCFullYear()) {
    return `${s.getUTCDate()}–${shortDateFormatter.format(e)}`;
  }
  return `${shortDateFormatter.format(s)}–${shortDateFormatter.format(e)}`;
}

export function formatTourDateWithYear(tour: Pick<Tour, "dateLabel" | "startDate">): string {
  const year = tour.startDate.slice(0, 4);
  return `${tour.dateLabel} ${year}`;
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return (parts[0]?.slice(0, 2) ?? "?").toUpperCase();
  const first = parts[0]?.[0] ?? "";
  const last = parts[parts.length - 1]?.[0] ?? "";
  return `${first}${last}`.toUpperCase();
}

const AVATAR_PALETTES: ReadonlyArray<{ bg: string; fg: string }> = [
  { bg: "#e6eef8", fg: "#1e3a5f" },
  { bg: "#eaf4d7", fg: "#2a4511" },
  { bg: "#f8e8e4", fg: "#6e2a1e" },
  { bg: "#eee8f7", fg: "#3d2864" },
  { bg: "#e3f0ea", fg: "#1b4332" },
  { bg: "#faedd7", fg: "#6a4208" },
];

export function getAvatarPalette(seed: string): { bg: string; fg: string } {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return AVATAR_PALETTES[hash % AVATAR_PALETTES.length] ?? AVATAR_PALETTES[0]!;
}

export function getStatusLabel(status: BookingStatus): string {
  return status;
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
  const padded = days.slice(-14);
  const midpoint = Math.max(0, padded.length - 7);
  const previousDays = padded.slice(0, midpoint);
  const recentDays = padded.slice(midpoint);

  const previousTotal = previousDays.reduce((sum, day) => sum + day.count, 0);
  const currentTotal = recentDays.reduce((sum, day) => sum + day.count, 0);

  let deltaPercent: number | null = null;
  let deltaLabel = "No prior data";

  if (previousTotal > 0) {
    deltaPercent = Math.round(((currentTotal - previousTotal) / previousTotal) * 100);
    deltaLabel = `${Math.abs(deltaPercent)}%`;
  } else if (currentTotal > 0) {
    deltaLabel = "New activity";
  } else {
    deltaLabel = "0%";
  }

  const firstRecent = recentDays[0];
  const lastRecent = recentDays[recentDays.length - 1];
  const rangeLabel =
    firstRecent && lastRecent
      ? formatDayMonthRangeUTC(firstRecent.date, lastRecent.date)
      : "";

  return {
    recentDays,
    currentTotal,
    previousTotal,
    deltaPercent,
    deltaLabel,
    rangeLabel,
  };
}

