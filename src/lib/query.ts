import type { BookingQueryParams, BookingSort, BookingStatus } from "./types";

const VALID_STATUSES = new Set<string>(["Confirmed", "Pending", "Cancelled"]);

export function parseBookingQuery(
  get: (key: string) => string | undefined
): BookingQueryParams {
  const q = get("q") ?? "";
  const rawStatus = get("status") ?? "";
  const status: BookingStatus | "" = VALID_STATUSES.has(rawStatus)
    ? (rawStatus as BookingStatus)
    : "";
  const tour = get("tour") ?? "";
  const sort: BookingSort = get("sort") === "oldest" ? "oldest" : "newest";

  const rawPage = Number(get("page") ?? "1");
  const page = Number.isInteger(rawPage) && rawPage >= 1 ? rawPage : 1;

  return { q, status, tour, sort, page };
}
