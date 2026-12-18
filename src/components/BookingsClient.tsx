"use client";

import Image from "next/image";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Plus,
  RotateCcw,
  Search,
} from "lucide-react";
import { Avatar } from "./Avatar";
import { BookingDetailsDrawer } from "./BookingDetailsDrawer";
import { NewBookingDrawer } from "./NewBookingDrawer";
import { StatusBadge } from "./StatusBadge";
import { ToastBanner } from "./ToastBanner";
import {
  ApiError,
  buildBookingsSearchParams,
  getBookingById,
  getBookings,
  getTours,
} from "@/lib/api";
import {
  formatDateUTC,
  formatEUR,
  formatTourDateWithYear,
  getTourImagePath,
} from "@/lib/format";
import type {
  Booking,
  BookingCounts,
  BookingQueryParams,
  BookingsListResponse,
  BookingSort,
  BookingStatus,
  Tour,
} from "@/lib/types";

interface BookingsClientProps {
  initialData: BookingsListResponse | null;
  initialError: string | null;
  initialTours: Tour[];
  initialQuery: BookingQueryParams;
}

const VALID_STATUSES: ReadonlySet<string> = new Set([
  "Confirmed",
  "Pending",
  "Cancelled",
]);

const STATUS_TABS: ReadonlyArray<{ value: BookingStatus | ""; label: string }> = [
  { value: "", label: "All" },
  { value: "Confirmed", label: "Confirmed" },
  { value: "Pending", label: "Pending" },
  { value: "Cancelled", label: "Cancelled" },
];

const DEFAULT_COUNTS: BookingCounts = {
  All: 0,
  Confirmed: 0,
  Pending: 0,
  Cancelled: 0,
};

function parseQueryFromSearchParams(params: URLSearchParams): BookingQueryParams {
  const rawQ = params.get("q") ?? "";
  const rawStatus = params.get("status") ?? "";
  const status: BookingStatus | "" = VALID_STATUSES.has(rawStatus)
    ? (rawStatus as BookingStatus)
    : "";
  const tour = params.get("tour") ?? "";
  const rawSort = params.get("sort");
  const sort: BookingSort = rawSort === "oldest" ? "oldest" : "newest";
  const parsedPage = Number(params.get("page") ?? "1");
  const page = Number.isInteger(parsedPage) && parsedPage >= 1 ? parsedPage : 1;

  return { q: rawQ, status, tour, sort, page };
}

export function BookingsClient({
  initialData,
  initialError,
  initialTours,
  initialQuery,
}: BookingsClientProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const currentQuery = useMemo(
    () => parseQueryFromSearchParams(searchParams),
    [searchParams]
  );

  const [tours, setTours] = useState<Tour[]>(initialTours);
  const [data, setData] = useState<BookingsListResponse | null>(initialData);
  const [error, setError] = useState<string | null>(initialError);
  const [isLoading, setIsLoading] = useState(false);

  const [searchInput, setSearchInput] = useState(initialQuery.q ?? "");
  const [isNewBookingOpen, setIsNewBookingOpen] = useState(false);
  const [bannerMessage, setBannerMessage] = useState<string | null>(null);

  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);

  const requestIdRef = useRef(0);
  const abortControllerRef = useRef<AbortController | null>(null);
  const searchDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const detailRequestIdRef = useRef(0);
  const skipFirstFetchRef = useRef(true);
  const lastFetchedKeyRef = useRef(
    buildBookingsSearchParams(initialQuery).toString()
  );

  const selectedBookingId = searchParams.get("booking") ?? "";

  // Keep search input synchronized on browser Back / Forward
  useEffect(() => {
    setSearchInput(currentQuery.q ?? "");
  }, [currentQuery.q]);

  // Cleanup pending search debounce timer on unmount
  useEffect(() => {
    return () => {
      if (searchDebounceRef.current) {
        clearTimeout(searchDebounceRef.current);
      }
    };
  }, []);

  const toursById = useMemo(() => {
    const map = new Map<string, Tour>();
    for (const tour of tours) {
      map.set(tour.id, tour);
    }
    return map;
  }, [tours]);

  const refreshTours = useCallback(async () => {
    try {
      const latest = await getTours();
      setTours(latest);
    } catch {
      // Keep stale tour list silently if background refresh fails
    }
  }, []);

  const fetchBookings = useCallback(async (query: BookingQueryParams) => {
    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;
    const requestId = ++requestIdRef.current;

    setIsLoading(true);
    setError(null);

    try {
      const result = await getBookings(query, controller.signal);
      if (requestId !== requestIdRef.current) return;
      setData(result);
      setIsLoading(false);
    } catch (err) {
      if (controller.signal.aborted || requestId !== requestIdRef.current) return;
      setIsLoading(false);
      setError(
        err instanceof ApiError
          ? err.message
          : "Check your connection and try again."
      );
    }
  }, []);

  // Re-fetch when URL search params change (including Back/Forward)
  useEffect(() => {
    const key = buildBookingsSearchParams(currentQuery).toString();
    if (skipFirstFetchRef.current && key === lastFetchedKeyRef.current) {
      skipFirstFetchRef.current = false;
      return;
    }
    skipFirstFetchRef.current = false;
    lastFetchedKeyRef.current = key;
    void fetchBookings(currentQuery);
  }, [currentQuery, fetchBookings]);

  // Cleanup in-flight request on unmount
  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
    };
  }, []);

  const updateQuery = useCallback(
    (patch: Partial<BookingQueryParams>, replace = false, preserveBooking = false) => {
      const next: BookingQueryParams = {
        ...currentQuery,
        ...patch,
      };
      const params = buildBookingsSearchParams(next);
      if (preserveBooking && selectedBookingId) {
        params.set("booking", selectedBookingId);
      }
      const qs = params.toString();
      const target = qs ? `${pathname}?${qs}` : pathname;
      if (replace) {
        router.replace(target, { scroll: false });
      } else {
        router.push(target, { scroll: false });
      }
    },
    [currentQuery, pathname, router, selectedBookingId]
  );

  const setBookingParam = useCallback(
    (bookingId: string | null) => {
      const params = buildBookingsSearchParams(currentQuery);
      if (bookingId) {
        params.set("booking", bookingId);
      }
      const qs = params.toString();
      const target = qs ? `${pathname}?${qs}` : pathname;
      router.push(target, { scroll: false });
    },
    [currentQuery, pathname, router]
  );

  // Sync details drawer from URL ?booking=<id> (supports deep links, Back/Forward, reload)
  useEffect(() => {
    if (!selectedBookingId) {
      setSelectedBooking(null);
      setDetailLoading(false);
      setDetailError(null);
      return;
    }

    const requestId = ++detailRequestIdRef.current;
    const matchFromList = data?.items.find((item) => item.id === selectedBookingId) ?? null;

    if (matchFromList) {
      setSelectedBooking(matchFromList);
      setDetailLoading(false);
      setDetailError(null);
    } else {
      setSelectedBooking(null);
      setDetailLoading(true);
      setDetailError(null);
    }

    void getBookingById(selectedBookingId)
      .then((fresh) => {
        if (requestId !== detailRequestIdRef.current) return;
        setSelectedBooking(fresh);
        setDetailLoading(false);
        setDetailError(null);
      })
      .catch((err: unknown) => {
        if (requestId !== detailRequestIdRef.current) return;
        setDetailLoading(false);
        if (!matchFromList) {
          setDetailError(
            err instanceof ApiError
              ? err.message
              : `Could not load booking ${selectedBookingId}.`
          );
        }
      });
  }, [selectedBookingId, data?.items]);

  const openBookingDetails = useCallback(
    (booking: Booking) => {
      setDetailError(null);
      setSelectedBooking(booking);
      setBookingParam(booking.id);
    },
    [setBookingParam]
  );

  const closeBookingDetails = useCallback(() => {
    setBookingParam(null);
  }, [setBookingParam]);

  const retryBookingDetails = useCallback(() => {
    if (!selectedBookingId) return;
    const requestId = ++detailRequestIdRef.current;
    setDetailLoading(true);
    setDetailError(null);
    void getBookingById(selectedBookingId)
      .then((fresh) => {
        if (requestId !== detailRequestIdRef.current) return;
        setSelectedBooking(fresh);
        setDetailLoading(false);
      })
      .catch((err: unknown) => {
        if (requestId !== detailRequestIdRef.current) return;
        setDetailLoading(false);
        setDetailError(
          err instanceof ApiError
            ? err.message
            : `Could not load booking ${selectedBookingId}.`
        );
      });
  }, [selectedBookingId]);

  const handleCreated = useCallback(
    async (booking: Booking) => {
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
      const currentKey = buildBookingsSearchParams(currentQuery).toString();
      if (currentKey !== "") {
        lastFetchedKeyRef.current = "";
        router.push(pathname, { scroll: false });
      }
      await fetchBookings(unfiltered);
      router.refresh();
    },
    [currentQuery, fetchBookings, pathname, refreshTours, router]
  );

  const handleClearFilters = () => {
    if (searchDebounceRef.current) {
      clearTimeout(searchDebounceRef.current);
      searchDebounceRef.current = null;
    }
    setSearchInput("");
    router.push(pathname, { scroll: false });
  };

  const counts = data?.counts ?? DEFAULT_COUNTS;
  const items = data?.items ?? [];
  const total = data?.total ?? 0;
  const pageSize = data?.pageSize ?? 8;
  const page = currentQuery.page ?? 1;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const startIndex = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const endIndex = Math.min(total, page * pageSize);

  const hasActiveFilters = Boolean(
    currentQuery.q?.trim() || currentQuery.status || currentQuery.tour
  );

  const pageNumbers = useMemo(() => {
    if (totalPages <= 7) {
      return Array.from({ length: totalPages }, (_, i) => i + 1);
    }
    const pages: number[] = [];
    const start = Math.max(1, page - 2);
    const end = Math.min(totalPages, page + 2);
    for (let i = start; i <= end; i += 1) {
      pages.push(i);
    }
    return pages;
  }, [page, totalPages]);

  const sortOrder: BookingSort = currentQuery.sort ?? "newest";

  return (
    <main className="mx-auto max-w-[1360px] px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      {/* Header */}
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
            onClick={() => {
              setBannerMessage(null);
              void refreshTours();
              setIsNewBookingOpen(true);
            }}
            aria-label="New booking"
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-forest-900 text-sm font-semibold text-white transition-colors hover:bg-forest-800 h-11 w-11 sm:h-auto sm:w-auto sm:rounded-xl sm:px-4 sm:py-2.5"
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

      {/* Filters bar */}
      <div className="mt-5 flex flex-col gap-3 sm:mt-6 lg:flex-row lg:items-center lg:justify-between">
        {/* Desktop & Tablet status pills */}
        <div
          role="group"
          aria-label="Filter by booking status"
          className="hidden sm:flex flex-wrap items-center gap-1.5"
        >
          {STATUS_TABS.map((tab) => {
            const active = (currentQuery.status ?? "") === tab.value;
            const count = tab.value === "" ? counts.All : counts[tab.value];
            return (
              <button
                key={tab.label}
                type="button"
                aria-pressed={active}
                onClick={() => updateQuery({ status: tab.value, page: 1 })}
                className={`inline-flex items-center gap-2 rounded-full px-3.5 py-2 text-sm font-medium transition-colors ${
                  active
                    ? "bg-forest-900 text-white"
                    : "text-ink-muted hover:bg-canvas-subtle hover:text-ink"
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`text-xs tabular-nums ${
                    active ? "text-lime-brand" : "text-ink-subtle"
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Search + selects */}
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
              onChange={(event) => {
                const value = event.target.value;
                setSearchInput(value);
                if (searchDebounceRef.current) {
                  clearTimeout(searchDebounceRef.current);
                }
                if (value.trim() === "") {
                  updateQuery({ q: "", page: 1 }, true);
                } else {
                  searchDebounceRef.current = setTimeout(() => {
                    updateQuery({ q: value, page: 1 }, true);
                  }, 180);
                }
              }}
              className="block w-full rounded-xl border border-line bg-surface py-2.5 pl-10 pr-3.5 text-sm text-ink placeholder:text-ink-subtle transition-colors hover:border-line-strong"
            />
          </div>

          <div className="grid grid-cols-2 gap-3 sm:flex sm:items-center">
            {/* Mobile status dropdown */}
            <div className="relative sm:hidden">
              <label htmlFor="mobile-status-filter" className="sr-only">
                Filter by status
              </label>
              <select
                id="mobile-status-filter"
                value={currentQuery.status ?? ""}
                onChange={(event) =>
                  updateQuery({
                    status: event.target.value as BookingStatus | "",
                    page: 1,
                  })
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

            {/* Tour dropdown */}
            <div className="relative sm:w-[190px]">
              <label htmlFor="tour-filter" className="sr-only">
                Filter by tour
              </label>
              <select
                id="tour-filter"
                value={currentQuery.tour ?? ""}
                onChange={(event) => updateQuery({ tour: event.target.value, page: 1 })}
                className="block w-full appearance-none rounded-xl border border-line bg-surface py-2.5 pl-3.5 pr-9 text-sm font-medium text-ink transition-colors hover:border-line-strong"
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

      {/* Results container */}
      <div className="mt-5 overflow-hidden rounded-3xl border border-line bg-surface">
        {/* Desktop & Tablet table header */}
        <div className="hidden sm:block">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-line bg-canvas/70 text-xs font-medium text-ink-muted">
                <th scope="col" className="px-6 py-3.5">
                  Lead guest
                </th>
                <th scope="col" className="px-4 py-3.5">
                  Tour
                </th>
                <th scope="col" className="hidden px-4 py-3.5 lg:table-cell">
                  <button
                    type="button"
                    onClick={() =>
                      updateQuery({
                        sort: sortOrder === "newest" ? "oldest" : "newest",
                        page: 1,
                      })
                    }
                    className="inline-flex items-center gap-1 font-medium text-ink-muted transition-colors hover:text-ink"
                    aria-label={`Sort by booking date, currently ${sortOrder}`}
                  >
                    <span>Booked on</span>
                    {sortOrder === "newest" ? (
                      <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : (
                      <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                  </button>
                </th>
                <th scope="col" className="hidden px-4 py-3.5 lg:table-cell">
                  Riders
                </th>
                <th scope="col" className="px-4 py-3.5">
                  Total
                </th>
                <th scope="col" className="px-4 py-3.5">
                  Status
                </th>
                <th scope="col" className="w-10 px-4 py-3.5">
                  <span className="sr-only">Open details</span>
                </th>
              </tr>
            </thead>

            {isLoading && (
              <tbody aria-busy="true" aria-label="Loading bookings" className="divide-y divide-line">
                {Array.from({ length: 8 }).map((_, idx) => (
                  <tr key={idx}>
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
            )}

            {!isLoading && !error && items.length > 0 && (
              <tbody className="divide-y divide-line">
                {items.map((booking) => {
                  const tour = toursById.get(booking.tourId);
                  return (
                    <tr
                      key={booking.id}
                      onClick={() => void openBookingDetails(booking)}
                      onKeyDown={(event) => {
                        if (event.key === "Enter" || event.key === " ") {
                          event.preventDefault();
                          void openBookingDetails(booking);
                        }
                      }}
                      tabIndex={0}
                      role="button"
                      aria-label={`Open booking ${booking.id} for ${booking.name}`}
                      className="cursor-pointer transition-colors hover:bg-canvas/70 focus-visible:bg-canvas focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-forest-900"
                    >
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3.5">
                          <Avatar name={booking.name} />
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-ink">
                              {booking.name}
                            </p>
                            <p className="font-mono-id text-xs text-ink-subtle">
                              {booking.id}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        <div className="flex items-center gap-3">
                          {tour && (
                            <div className="relative hidden h-10 w-14 shrink-0 overflow-hidden rounded-lg bg-canvas-subtle lg:block">
                              <Image
                                src={getTourImagePath(tour.id)}
                                alt=""
                                fill
                                className="object-cover"
                              />
                            </div>
                          )}
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-ink">
                              {tour?.name ?? booking.tourId}
                            </p>
                            <p className="text-xs text-ink-subtle">
                              {tour ? formatTourDateWithYear(tour) : ""}
                              <span className="lg:hidden">
                                {" "}
                                · {booking.riders} {booking.riders === 1 ? "rider" : "riders"}
                              </span>
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="hidden px-4 py-4 text-sm text-ink-muted tabular-nums lg:table-cell">
                        {formatDateUTC(booking.createdAt)}
                      </td>
                      <td className="hidden px-4 py-4 text-sm font-medium text-ink tabular-nums lg:table-cell">
                        {booking.riders}
                      </td>
                      <td className="px-4 py-4 text-sm font-semibold text-ink tabular-nums">
                        {formatEUR(booking.totalEUR)}
                      </td>
                      <td className="px-4 py-4">
                        <StatusBadge status={booking.status} />
                      </td>
                      <td className="px-4 py-4 text-right text-ink-subtle">
                        <ChevronRight className="ml-auto h-4 w-4" aria-hidden="true" />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            )}
          </table>
        </div>

        {/* Mobile loading & card list */}
        <div className="sm:hidden">
          {isLoading ? (
            <div className="divide-y divide-line" aria-busy="true" aria-label="Loading bookings">
              {Array.from({ length: 5 }).map((_, idx) => (
                <div key={idx} className="space-y-3 p-4">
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
          ) : !error && items.length > 0 ? (
            <div className="divide-y divide-line">
              {items.map((booking) => {
                const tour = toursById.get(booking.tourId);
                return (
                  <button
                    key={booking.id}
                    type="button"
                    onClick={() => void openBookingDetails(booking)}
                    className="block w-full p-4 text-left transition-colors hover:bg-canvas/70 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-forest-900"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-3">
                        <Avatar name={booking.name} size="sm" />
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-ink">
                            {booking.name}
                          </p>
                          <p className="font-mono-id text-xs text-ink-subtle">
                            {booking.id}
                          </p>
                        </div>
                      </div>
                      <StatusBadge status={booking.status} />
                    </div>

                    <div className="mt-3 flex items-center justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-2.5">
                        {tour && (
                          <div className="relative h-9 w-12 shrink-0 overflow-hidden rounded-md bg-canvas-subtle">
                            <Image
                              src={getTourImagePath(tour.id)}
                              alt=""
                              fill
                              className="object-cover"
                            />
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-ink">
                            {tour?.name ?? booking.tourId}
                          </p>
                          <p className="text-xs text-ink-subtle">
                            {tour ? formatTourDateWithYear(tour) : ""}
                          </p>
                        </div>
                      </div>
                      <div className="shrink-0 text-right">
                        <p className="text-sm font-semibold text-ink tabular-nums">
                          {formatEUR(booking.totalEUR)}
                        </p>
                        <p className="text-xs text-ink-subtle tabular-nums">
                          {booking.riders} {booking.riders === 1 ? "rider" : "riders"}
                        </p>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          ) : null}
        </div>

        {/* Error state */}
        {!isLoading && error && (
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
            <p className="mt-1 max-w-sm text-sm text-ink-muted">{error}</p>
            <button
              type="button"
              onClick={() => void fetchBookings(currentQuery)}
              className="mt-5 inline-flex items-center gap-2 rounded-xl border border-line bg-surface px-4 py-2.5 text-sm font-semibold text-ink transition-colors hover:bg-canvas-subtle"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Try again
            </button>
          </div>
        )}

        {/* Empty state */}
        {!isLoading && !error && items.length === 0 && (
          <div className="flex flex-col items-center justify-center px-6 py-20 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-canvas-subtle text-ink">
              <Search className="h-5 w-5" aria-hidden="true" />
            </div>
            <h2 className="mt-4 text-lg font-semibold text-ink">No bookings found</h2>
            <p className="mt-1 max-w-md text-sm text-ink-muted">
              {currentQuery.q?.trim()
                ? `No guest, email or booking ID matches “${currentQuery.q.trim()}”.`
                : total > 0 && page > totalPages
                  ? "This page is beyond the available results."
                  : "Try adjusting or clearing your active filters."}
            </p>
            <button
              type="button"
              onClick={handleClearFilters}
              className="mt-5 rounded-xl border border-line bg-surface px-4 py-2.5 text-sm font-semibold text-ink transition-colors hover:bg-canvas-subtle"
            >
              {currentQuery.q?.trim() && !currentQuery.status && !currentQuery.tour
                ? "Clear search"
                : hasActiveFilters
                  ? "Clear filters"
                  : "Back to page 1"}
            </button>
          </div>
        )}

        {/* Pagination footer */}
        {!error && total > 0 && (
          <div className="flex items-center justify-between gap-4 border-t border-line px-4 py-3.5 sm:px-6">
            <p className="text-sm text-ink-muted tabular-nums">
              {startIndex}–{endIndex} of {total} bookings
            </p>

            <nav aria-label="Pagination" className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => updateQuery({ page: page - 1 })}
                disabled={page <= 1}
                aria-label="Previous page"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-line text-ink transition-colors hover:bg-canvas-subtle disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              </button>

              <div className="hidden sm:flex items-center gap-1">
                {pageNumbers.map((num) => {
                  const active = num === page;
                  return (
                    <button
                      key={num}
                      type="button"
                      onClick={() => updateQuery({ page: num })}
                      aria-current={active ? "page" : undefined}
                      aria-label={`Page ${num}`}
                      className={`flex h-9 w-9 items-center justify-center rounded-lg text-sm font-semibold tabular-nums transition-colors ${
                        active
                          ? "bg-forest-900 text-white"
                          : "text-ink-muted hover:bg-canvas-subtle hover:text-ink"
                      }`}
                    >
                      {num}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => updateQuery({ page: page + 1 })}
                disabled={page >= totalPages}
                aria-label="Next page"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-line text-ink transition-colors hover:bg-canvas-subtle disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </nav>
          </div>
        )}
      </div>

      <BookingDetailsDrawer
        booking={selectedBooking}
        tour={selectedBooking ? toursById.get(selectedBooking.tourId) : undefined}
        isLoading={detailLoading}
        error={detailError}
        onRetry={selectedBookingId ? retryBookingDetails : undefined}
        onClose={closeBookingDetails}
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

