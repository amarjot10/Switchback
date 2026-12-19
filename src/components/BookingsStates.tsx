import { AlertCircle, RotateCcw, Search } from "lucide-react";

export function BookingsSkeletonRows({ count = 8 }: { count?: number }) {
  return (
    <tbody aria-busy="true" aria-label="Loading bookings" className="divide-y divide-line">
      {Array.from({ length: count }).map((_, i) => (
        <tr key={i}>
          <td className="px-6 py-4">
            <div className="flex items-center gap-3.5">
              <div className="h-10 w-10 animate-pulse rounded-full bg-canvas-subtle" />
              <div className="space-y-2">
                <div className="h-3.5 w-28 animate-pulse rounded bg-canvas-subtle" />
                <div className="h-3 w-16 animate-pulse rounded bg-canvas-subtle" />
              </div>
            </div>
          </td>
          <td className="px-4 py-4">
            <div className="flex items-center gap-3">
              <div className="hidden h-10 w-14 animate-pulse rounded-lg bg-canvas-subtle lg:block" />
              <div className="space-y-2">
                <div className="h-3.5 w-32 animate-pulse rounded bg-canvas-subtle" />
                <div className="h-3 w-20 animate-pulse rounded bg-canvas-subtle" />
              </div>
            </div>
          </td>
          <td className="hidden px-4 py-4 lg:table-cell">
            <div className="h-3.5 w-20 animate-pulse rounded bg-canvas-subtle" />
          </td>
          <td className="hidden px-4 py-4 lg:table-cell">
            <div className="h-3.5 w-6 animate-pulse rounded bg-canvas-subtle" />
          </td>
          <td className="px-4 py-4">
            <div className="h-3.5 w-16 animate-pulse rounded bg-canvas-subtle" />
          </td>
          <td className="px-4 py-4">
            <div className="h-6 w-24 animate-pulse rounded-full bg-canvas-subtle" />
          </td>
          <td className="px-4 py-4" />
        </tr>
      ))}
    </tbody>
  );
}

export function BookingsSkeletonCards({ count = 5 }: { count?: number }) {
  return (
    <div className="divide-y divide-line" aria-busy="true" aria-label="Loading bookings">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="space-y-3 p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="h-8 w-8 animate-pulse rounded-full bg-canvas-subtle" />
              <div className="space-y-1.5">
                <div className="h-3.5 w-24 animate-pulse rounded bg-canvas-subtle" />
                <div className="h-3 w-14 animate-pulse rounded bg-canvas-subtle" />
              </div>
            </div>
            <div className="h-6 w-20 animate-pulse rounded-full bg-canvas-subtle" />
          </div>
          <div className="flex items-center justify-between">
            <div className="h-9 w-36 animate-pulse rounded-md bg-canvas-subtle" />
            <div className="h-8 w-16 animate-pulse rounded bg-canvas-subtle" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function BookingsErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center justify-center px-6 py-20 text-center"
    >
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-danger-bg text-danger">
        <AlertCircle className="h-6 w-6" aria-hidden="true" />
      </div>
      <h2 className="mt-4 text-lg font-semibold text-ink">
        Couldn&apos;t load bookings
      </h2>
      <p className="mt-1 max-w-sm text-sm text-ink-muted">{message}</p>
      <button
        type="button"
        onClick={onRetry}
        className="mt-5 inline-flex items-center gap-2 rounded-xl border border-line bg-surface px-4 py-2.5 text-sm font-semibold text-ink hover:bg-canvas-subtle"
      >
        <RotateCcw className="h-4 w-4" aria-hidden="true" />
        Try again
      </button>
    </div>
  );
}

export function BookingsEmptyState({
  message,
  actionLabel,
  onAction,
}: {
  message: string;
  actionLabel: string;
  onAction: () => void;
}) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-20 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-canvas-subtle text-ink">
        <Search className="h-5 w-5" aria-hidden="true" />
      </div>
      <h2 className="mt-4 text-lg font-semibold text-ink">No bookings found</h2>
      <p className="mt-1 max-w-md text-sm text-ink-muted">{message}</p>
      <button
        type="button"
        onClick={onAction}
        className="mt-5 rounded-xl border border-line bg-surface px-4 py-2.5 text-sm font-semibold text-ink hover:bg-canvas-subtle"
      >
        {actionLabel}
      </button>
    </div>
  );
}
