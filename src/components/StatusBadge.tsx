import type { BookingStatus } from "@/lib/types";

interface StatusBadgeProps {
  status: BookingStatus;
}

const STATUS_STYLES: Record<BookingStatus, { container: string; dot: string }> = {
  Confirmed: {
    container: "bg-status-confirmed-bg text-status-confirmed-fg",
    dot: "bg-status-confirmed-dot",
  },
  Pending: {
    container: "bg-status-pending-bg text-status-pending-fg",
    dot: "bg-status-pending-dot",
  },
  Cancelled: {
    container: "bg-status-cancelled-bg text-status-cancelled-fg",
    dot: "bg-status-cancelled-dot",
  },
};

export function StatusBadge({ status }: StatusBadgeProps) {
  const styles = STATUS_STYLES[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium leading-none whitespace-nowrap ${styles.container}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${styles.dot}`} aria-hidden="true" />
      {status}
    </span>
  );
}

