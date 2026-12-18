import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";
import { calculateActivitySummary, formatWeekdayUTC } from "@/lib/format";
import type { DailyBookingCount } from "@/lib/types";

interface ActivityChartProps {
  days: DailyBookingCount[];
}

export function ActivityChart({ days }: ActivityChartProps) {
  const summary = calculateActivitySummary(days);
  const maxCount = Math.max(1, ...summary.recentDays.map((d) => d.count));

  const isPositive = summary.deltaPercent !== null && summary.deltaPercent > 0;
  const isNegative = summary.deltaPercent !== null && summary.deltaPercent < 0;

  return (
    <section
      aria-labelledby="booking-activity-heading"
      className="flex h-full flex-col justify-between rounded-3xl border border-line bg-surface p-5 sm:p-6"
    >
      <div>
        <div className="flex items-center justify-between gap-2">
          <h2 id="booking-activity-heading" className="text-base font-semibold text-ink">
            Booking activity
          </h2>
          <span className="text-xs font-medium text-ink-subtle tabular-nums">
            {summary.rangeLabel}
          </span>
        </div>

        <div className="mt-4 flex items-center gap-3">
          <span className="text-4xl font-bold tracking-tight text-ink tabular-nums">
            {summary.currentTotal}
          </span>
          <div className="flex flex-col gap-0.5">
            <span
              className={`inline-flex w-fit items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums ${
                isNegative
                  ? "bg-danger-bg text-danger"
                  : isPositive || summary.deltaLabel === "New activity"
                    ? "bg-lime-tint text-forest-900"
                    : "bg-canvas-subtle text-ink-muted"
              }`}
            >
              {isNegative ? (
                <ArrowDownRight className="h-3 w-3" aria-hidden="true" />
              ) : isPositive || summary.deltaLabel === "New activity" ? (
                <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
              ) : (
                <Minus className="h-3 w-3" aria-hidden="true" />
              )}
              {summary.deltaLabel}
            </span>
            <span className="text-xs text-ink-subtle">vs previous 7 days</span>
          </div>
        </div>
      </div>

      <div
        className="mt-8 grid grid-cols-7 items-end gap-2 sm:gap-3"
        role="img"
        aria-label={`Last 7 days booking counts: ${summary.recentDays
          .map((d) => `${formatWeekdayUTC(d.date)} ${d.count}`)
          .join(", ")}. Total ${summary.currentTotal} compared with ${summary.previousTotal} in the previous 7 days.`}
      >
        {summary.recentDays.map((day, index) => {
          const isLatest = index === summary.recentDays.length - 1;
          const heightPct = day.count === 0 ? 6 : Math.max(14, (day.count / maxCount) * 100);
          return (
            <div key={day.date} className="flex flex-col items-center gap-2">
              <span className="text-xs font-semibold text-ink tabular-nums">
                {day.count}
              </span>
              <div className="flex h-28 w-full items-end justify-center sm:h-32">
                <div
                  className={`w-full max-w-[38px] rounded-t-md rounded-b-[4px] transition-all ${
                    isLatest ? "bg-lime-brand" : "bg-forest-900"
                  }`}
                  style={{ height: `${heightPct}%` }}
                />
              </div>
              <span
                className={`text-xs ${
                  isLatest ? "font-semibold text-ink" : "font-medium text-ink-subtle"
                }`}
              >
                {formatWeekdayUTC(day.date)}
              </span>
            </div>
          );
        })}
      </div>
    </section>
  );
}

