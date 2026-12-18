import { Suspense } from "react";
import { Navbar } from "@/components/Navbar";
import { BookingsClient } from "@/components/BookingsClient";
import { ApiError, getBookings, getOverview, getTours } from "@/lib/api";
import type { BookingQueryParams, BookingSort, BookingStatus } from "@/lib/types";

export const dynamic = "force-dynamic";

const VALID_STATUSES = new Set(["Confirmed", "Pending", "Cancelled"]);

interface BookingsPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

function firstValue(value: string | string[] | undefined): string {
  if (Array.isArray(value)) return value[0] ?? "";
  return value ?? "";
}

function parseServerQuery(
  raw: Record<string, string | string[] | undefined>
): BookingQueryParams {
  const q = firstValue(raw.q);
  const rawStatus = firstValue(raw.status);
  const status: BookingStatus | "" = VALID_STATUSES.has(rawStatus)
    ? (rawStatus as BookingStatus)
    : "";
  const tour = firstValue(raw.tour);
  const sort: BookingSort = firstValue(raw.sort) === "oldest" ? "oldest" : "newest";
  const parsedPage = Number(firstValue(raw.page) || "1");
  const page = Number.isInteger(parsedPage) && parsedPage >= 1 ? parsedPage : 1;

  return { q, status, tour, sort, page };
}

export default async function BookingsPage({ searchParams }: BookingsPageProps) {
  const resolvedParams = await searchParams;
  const query = parseServerQuery(resolvedParams);

  const [bookingsResult, toursResult, overviewResult] = await Promise.allSettled([
    getBookings(query),
    getTours(),
    getOverview(),
  ]);

  const initialData =
    bookingsResult.status === "fulfilled" ? bookingsResult.value : null;
  const initialError =
    bookingsResult.status === "rejected"
      ? bookingsResult.reason instanceof ApiError
        ? bookingsResult.reason.message
        : "Check your connection and try again."
      : null;
  const initialTours = toursResult.status === "fulfilled" ? toursResult.value : [];
  const asOf =
    overviewResult.status === "fulfilled" ? overviewResult.value.asOf : undefined;

  return (
    <div className="min-h-screen bg-canvas">
      <Navbar asOf={asOf} />
      <Suspense
        fallback={
          <main className="mx-auto max-w-[1360px] px-4 py-8 sm:px-6 lg:px-8">
            <div className="h-9 w-40 animate-pulse rounded-lg bg-canvas-subtle" />
          </main>
        }
      >
        <BookingsClient
          initialData={initialData}
          initialError={initialError}
          initialTours={initialTours}
          initialQuery={query}
        />
      </Suspense>
    </div>
  );
}

