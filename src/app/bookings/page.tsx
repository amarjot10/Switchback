import { Suspense } from "react";
import { Navbar } from "@/components/Navbar";
import { BookingsClient } from "@/components/BookingsClient";
import { ApiError, getBookings, getOverview, getTours } from "@/lib/api";
import { parseBookingQuery } from "@/lib/query";

export const dynamic = "force-dynamic";

interface BookingsPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

function getParam(
  raw: Record<string, string | string[] | undefined>,
  key: string
): string | undefined {
  const value = raw[key];
  return Array.isArray(value) ? value[0] : value;
}

export default async function BookingsPage({ searchParams }: BookingsPageProps) {
  const rawParams = await searchParams;
  const query = parseBookingQuery((key) => getParam(rawParams, key));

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
