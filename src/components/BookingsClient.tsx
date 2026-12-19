"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, Plus, Search } from "lucide-react";
import { BookingDetailsDrawer } from "./BookingDetailsDrawer";
import {
  BookingsMobileCards,
  BookingsRows,
  BookingsTableHeader,
} from "./BookingsList";
import {
  BookingsEmptyState,
  BookingsErrorState,
  BookingsSkeletonCards,
  BookingsSkeletonRows,
} from "./BookingsStates";
import { NewBookingDrawer } from "./NewBookingDrawer";
import { Pagination } from "./Pagination";
import { ToastBanner } from "./ToastBanner";
import {
  ApiError,
  buildBookingsSearchParams,
  getBookingById,
  getBookings,
  getTours,
} from "@/lib/api";
import { parseBookingQuery } from "@/lib/query";
import type {
  Booking,
  BookingCounts,
  BookingQueryParams,
  BookingsListResponse,
  BookingStatus,
  Tour,
} from "@/lib/types";

interface BookingsClientProps {
  initialData: BookingsListResponse | null;
  initialError: string | null;
  initialTours: Tour[];
  initialQuery: BookingQueryParams;
}

const STATUS_TABS: ReadonlyArray<{ value: BookingStatus | ""; label: string }> = [
  { value: "", label: "All" },
  { value: "Confirmed", label: "Confirmed" },
  { value: "Pending", label: "Pending" },
  { value: "Cancelled", label: "Cancelled" },
];

const EMPTY_COUNTS: BookingCounts = {
  All: 0,
  Confirmed: 0,
  Pending: 0,
  Cancelled: 0,
};

export function BookingsClient({
  initialData,
  initialError,
  initialTours,
  initialQuery,
}: BookingsClientProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const query = useMemo(
    () => parseBookingQuery((key) => searchParams.get(key) ?? undefined),
    [searchParams]
  );
  const selectedBookingId = searchParams.get("booking") ?? "";

  const [tours, setTours] = useState(initialTours);
  const [data, setData] = useState(initialData);
  const [error, setError] = useState(initialError);
  const [isLoading, setIsLoading] = useState(false);

  const [searchInput, setSearchInput] = useState(initialQuery.q ?? "");
  const [isNewBookingOpen, setIsNewBookingOpen] = useState(false);
  const [bannerMessage, setBannerMessage] = useState<string | null>(null);

  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);

  // Track latest request ID and cancel superseded list fetches.
  const requestIdRef = useRef(0);
  const abortRef = useRef<AbortController | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const detailRequestIdRef = useRef(0);
  const isFirstRenderRef = useRef(true);
  const lastQueryKeyRef = useRef(buildBookingsSearchParams(initialQuery).toString());

  const toursById = useMemo(
    () => new Map(tours.map((tour) => [tour.id, tour])),
    [tours]
  );

  // Sync the text input when navigating with Back / Forward.
  useEffect(() => {
    setSearchInput(query.q ?? "");
  }, [query.q]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, []);

  const refreshTours = useCallback(async () => {
    try {
      setTours(await getTours());
    } catch {
      // Keep the existing list if the background refresh fails.
    }
  }, []);

  const fetchBookings = useCallback(async (nextQuery: BookingQueryParams) => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    const requestId = ++requestIdRef.current;

    setIsLoading(true);
    setError(null);

    try {
      const result = await getBookings(nextQuery, controller.signal);
      if (requestId !== requestIdRef.current) return;
      setData(result);
    } catch (err) {
      if (controller.signal.aborted || requestId !== requestIdRef.current) return;
      setError(
        err instanceof ApiError ? err.message : "Check your connection and try again."
      );
    } finally {
      if (requestId === requestIdRef.current) {
        setIsLoading(false);
      }
    }
  }, []);

  // Re-fetch when list query params change (ignoring ?booking=<id> changes).
  useEffect(() => {
    const key = buildBookingsSearchParams(query).toString();
    if (isFirstRenderRef.current && key === lastQueryKeyRef.current) {
      isFirstRenderRef.current = false;
      return;
    }
    isFirstRenderRef.current = false;
    lastQueryKeyRef.current = key;
    void fetchBookings(query);
  }, [query, fetchBookings]);

  const loadBookingDetail = useCallback(
    async (id: string, fallback: Booking | null) => {
      const requestId = ++detailRequestIdRef.current;
      setSelectedBooking(fallback);
      setDetailLoading(!fallback);
      setDetailError(null);

      try {
        const fresh = await getBookingById(id);
        if (requestId === detailRequestIdRef.current) {
          setSelectedBooking(fresh);
          setDetailLoading(false);
        }
      } catch (err) {
        if (requestId !== detailRequestIdRef.current) return;
        setDetailLoading(false);
        if (!fallback) {
          setDetailError(
            err instanceof ApiError ? err.message : `Could not load booking ${id}.`
          );
        }
      }
    },
    []
  );

  // Sync details drawer from URL ?booking=<id>.
  useEffect(() => {
    if (!selectedBookingId) {
      setSelectedBooking(null);
      setDetailLoading(false);
      setDetailError(null);
      return;
    }
    const rowMatch = data?.items.find((item) => item.id === selectedBookingId) ?? null;
    void loadBookingDetail(selectedBookingId, rowMatch);
  }, [selectedBookingId, data?.items, loadBookingDetail]);

  function navigateWithQuery(next: BookingQueryParams, bookingId?: string, replace = false) {
    const params = buildBookingsSearchParams(next);
    if (bookingId) params.set("booking", bookingId);
    const qs = params.toString();
    const url = qs ? `${pathname}?${qs}` : pathname;
    if (replace) {
      router.replace(url, { scroll: false });
    } else {
      router.push(url, { scroll: false });
    }
  }

  function updateQuery(patch: Partial<BookingQueryParams>, replace = false) {
    navigateWithQuery({ ...query, ...patch }, undefined, replace);
  }

  function handleSearchChange(value: string) {
    setSearchInput(value);
    if (debounceRef.current) clearTimeout(debounceRef.current);

    if (value.trim() === "") {
      updateQuery({ q: "", page: 1 }, true);
      return;
    }
    debounceRef.current = setTimeout(() => {
      updateQuery({ q: value, page: 1 }, true);
    }, 180);
  }

  function handleClearFilters() {
    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
      debounceRef.current = null;
    }
    setSearchInput("");
    router.push(pathname, { scroll: false });
  }

  async function handleCreated(booking: Booking) {
    setIsNewBookingOpen(false);
    setBannerMessage(`Booking ${booking.id} created`);
    setSearchInput("");
    await refreshTours();

    const unfiltered: BookingQueryParams = {
      q: "",
      status: "",
      tour: "",
      sort: "newest",
      page: 1,
    };
    if (buildBookingsSearchParams(query).toString() !== "") {
      lastQueryKeyRef.current = "";
      router.push(pathname, { scroll: false });
    }
    await fetchBookings(unfiltered);
    router.refresh();
  }

  const counts = data?.counts ?? EMPTY_COUNTS;
  const items = data?.items ?? [];
  const total = data?.total ?? 0;
  const pageSize = data?.pageSize ?? 8;
  const page = query.page ?? 1;
  const sortOrder = query.sort ?? "newest";
  const hasFilters = Boolean(query.q?.trim() || query.status || query.tour);
  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  let emptyMessage = "Try adjusting or clearing your active filters.";
  if (query.q?.trim()) {
    emptyMessage = `No guest, email or booking ID matches “${query.q.trim()}”.`;
  } else if (total > 0 && page > totalPages) {
    emptyMessage = "This page is beyond the available results.";
  }

  const emptyActionLabel =
    query.q?.trim() && !query.status && !query.tour
      ? "Clear search"
      : hasFilters
        ? "Clear filters"
        : "Back to page 1";

  return (
    <main className="mx-auto max-w-[1360px] px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">
            Bookings
          </h1>
          <p className="mt-1 hidden text-sm text-ink-muted sm:block">
            Manage guests across all six tours.
          </p>
        </div>

        <div className="flex items-center gap-3">
          {bannerMessage && (
            <div className="hidden lg:block">
              <ToastBanner
                message={bannerMessage}
                onDismiss={() => setBannerMessage(null)}
              />
            </div>
          )}

          <button
            type="button"
            aria-label="New booking"
            onClick={() => {
              setBannerMessage(null);
              void refreshTours();
              setIsNewBookingOpen(true);
            }}
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center gap-2 rounded-full bg-forest-900 text-sm font-semibold text-white hover:bg-forest-800 sm:h-auto sm:w-auto sm:rounded-xl sm:px-4 sm:py-2.5"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">New booking</span>
          </button>
        </div>
      </div>

      {bannerMessage && (
        <div className="mt-4 lg:hidden">
          <ToastBanner
            message={bannerMessage}
            onDismiss={() => setBannerMessage(null)}
          />
        </div>
      )}

      {/* Filter bar */}
      <div className="mt-5 flex flex-col gap-3 sm:mt-6 lg:flex-row lg:items-center lg:justify-between">
        <div
          role="group"
          aria-label="Filter by booking status"
          className="hidden flex-wrap items-center gap-1.5 sm:flex"
        >
          {STATUS_TABS.map((tab) => {
            const active = (query.status ?? "") === tab.value;
            const count = tab.value === "" ? counts.All : counts[tab.value];
            return (
              <button
                key={tab.label}
                type="button"
                aria-pressed={active}
                onClick={() => updateQuery({ status: tab.value, page: 1 })}
                className={`inline-flex items-center gap-2 rounded-full px-3.5 py-2 text-sm font-medium ${
                  active
                    ? "bg-forest-900 text-white"
                    : "text-ink-muted hover:bg-canvas-subtle hover:text-ink"
                }`}
              >
                <span>{tab.label}</span>
                <span className={`text-xs tabular-nums ${active ? "text-lime-brand" : "text-ink-subtle"}`}>
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1 sm:min-w-[260px] lg:w-[280px] lg:flex-none">
            <label htmlFor="bookings-search" className="sr-only">
              Search guest, email or ID
            </label>
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-subtle"
              aria-hidden="true"
            />
            <input
              id="bookings-search"
              type="search"
              value={searchInput}
              placeholder="Search guest, email or ID"
              onChange={(e) => handleSearchChange(e.target.value)}
              className="block w-full rounded-xl border border-line bg-surface py-2.5 pl-10 pr-3.5 text-sm text-ink placeholder:text-ink-subtle hover:border-line-strong"
            />
          </div>

          <div className="grid grid-cols-2 gap-3 sm:flex sm:items-center">
            <div className="relative sm:hidden">
              <label htmlFor="mobile-status-filter" className="sr-only">
                Filter by status
              </label>
              <select
                id="mobile-status-filter"
                value={query.status ?? ""}
                onChange={(e) =>
                  updateQuery({ status: e.target.value as BookingStatus | "", page: 1 })
                }
                className="block w-full appearance-none rounded-xl border border-line bg-surface py-2.5 pl-3.5 pr-9 text-sm font-medium text-ink"
              >
                <option value="">All statuses</option>
                <option value="Confirmed">Confirmed</option>
                <option value="Pending">Pending</option>
                <option value="Cancelled">Cancelled</option>
              </select>
              <ChevronDown
                className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
                aria-hidden="true"
              />
            </div>

            <div className="relative sm:w-[190px]">
              <label htmlFor="tour-filter" className="sr-only">
                Filter by tour
              </label>
              <select
                id="tour-filter"
                value={query.tour ?? ""}
                onChange={(e) => updateQuery({ tour: e.target.value, page: 1 })}
                className="block w-full appearance-none rounded-xl border border-line bg-surface py-2.5 pl-3.5 pr-9 text-sm font-medium text-ink hover:border-line-strong"
              >
                <option value="">All tours</option>
                {tours.map((tour) => (
                  <option key={tour.id} value={tour.id}>
                    {tour.name}
                  </option>
                ))}
              </select>
              <ChevronDown
                className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
                aria-hidden="true"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Results */}
      <div className="mt-5 overflow-hidden rounded-3xl border border-line bg-surface">
        <table className="hidden w-full border-collapse text-left sm:table">
          <BookingsTableHeader
            sortOrder={sortOrder}
            onToggleSort={() =>
              updateQuery({ sort: sortOrder === "newest" ? "oldest" : "newest", page: 1 })
            }
          />
          {isLoading && <BookingsSkeletonRows />}
          {!isLoading && !error && items.length > 0 && (
            <BookingsRows
              bookings={items}
              toursById={toursById}
              onSelect={(booking) => navigateWithQuery(query, booking.id)}
            />
          )}
        </table>

        <div className="sm:hidden">
          {isLoading && <BookingsSkeletonCards />}
          {!isLoading && !error && items.length > 0 && (
            <BookingsMobileCards
              bookings={items}
              toursById={toursById}
              onSelect={(booking) => navigateWithQuery(query, booking.id)}
            />
          )}
        </div>

        {!isLoading && error && (
          <BookingsErrorState message={error} onRetry={() => void fetchBookings(query)} />
        )}

        {!isLoading && !error && items.length === 0 && (
          <BookingsEmptyState
            message={emptyMessage}
            actionLabel={emptyActionLabel}
            onAction={handleClearFilters}
          />
        )}

        {!error && total > 0 && (
          <Pagination
            page={page}
            pageSize={pageSize}
            total={total}
            onPageChange={(nextPage) => updateQuery({ page: nextPage })}
          />
        )}
      </div>

      <BookingDetailsDrawer
        booking={selectedBooking}
        tour={selectedBooking ? toursById.get(selectedBooking.tourId) : undefined}
        isLoading={detailLoading}
        error={detailError}
        onRetry={
          selectedBookingId
            ? () => void loadBookingDetail(selectedBookingId, null)
            : undefined
        }
        onClose={() => navigateWithQuery(query)}
      />

      <NewBookingDrawer
        isOpen={isNewBookingOpen}
        tours={tours}
        onClose={() => setIsNewBookingOpen(false)}
        onCreated={handleCreated}
        onToursStale={refreshTours}
      />
    </main>
  );
}
