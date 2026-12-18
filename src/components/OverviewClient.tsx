"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useMemo, useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  Calendar,
  ChevronRight,
  MapPin,
  Plus,
} from "lucide-react";
import { ActivityChart } from "./ActivityChart";
import { Avatar } from "./Avatar";
import { BookingDetailsDrawer } from "./BookingDetailsDrawer";
import { NewBookingDrawer } from "./NewBookingDrawer";
import { StatusBadge } from "./StatusBadge";
import { ToastBanner } from "./ToastBanner";
import { getTours } from "@/lib/api";
import {
  formatDateUTC,
  formatEUR,
  formatLongDateUTC,
  formatTourDateWithYear,
  getTourImagePath,
} from "@/lib/format";
import type { Booking, OverviewResponse, Tour } from "@/lib/types";

interface OverviewClientProps {
  overview: OverviewResponse;
  initialTours: Tour[];
}

export function OverviewClient({ overview, initialTours }: OverviewClientProps) {
  const router = useRouter();
  const [tours, setTours] = useState<Tour[]>(initialTours);
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
  const [isNewBookingOpen, setIsNewBookingOpen] = useState(false);
  const [bannerMessage, setBannerMessage] = useState<string | null>(null);

  const toursById = useMemo(() => {
    const map = new Map<string, Tour>();
    for (const tour of tours) {
      map.set(tour.id, tour);
    }
    if (!map.has(overview.nextTour.id)) {
      map.set(overview.nextTour.id, overview.nextTour);
    }
    return map;
  }, [tours, overview.nextTour]);

  const refreshTours = useCallback(async () => {
    try {
      const latest = await getTours();
      setTours(latest);
    } catch {
      // Keep current tours if silent refresh fails
    }
  }, []);

  const handleCreated = useCallback(
    async (booking: Booking) => {
      setIsNewBookingOpen(false);
      setBannerMessage(`Booking ${booking.id} created`);
      await refreshTours();
      router.refresh();
    },
    [refreshTours, router]
  );

  const nextTour = overview.nextTour;
  const desktopDate = formatLongDateUTC(overview.asOf);
  const mobileDate = formatLongDateUTC(overview.asOf, true);

  return (
    <main className="mx-auto max-w-[1360px] px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">
            Good morning, Luca
          </h1>
          <p className="mt-1 hidden text-sm text-ink-muted sm:block">{desktopDate}</p>
          <p className="mt-1 text-sm text-ink-muted sm:hidden">{mobileDate}</p>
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

      {/* Hero + Booking Activity */}
      <div className="mt-6 grid grid-cols-1 gap-5 lg:grid-cols-12">
        <section
          aria-label="Next departure"
          className="group relative min-h-[280px] overflow-hidden rounded-3xl bg-forest-900 sm:min-h-[320px] lg:col-span-8"
        >
          <Image
            src={getTourImagePath(nextTour.id)}
            alt={nextTour.name}
            fill
            priority
            className="object-cover transition-transform duration-500 group-hover:scale-[1.02]"
          />
          <div
            className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-black/15"
            aria-hidden="true"
          />

          <div className="absolute left-5 top-5 sm:left-6 sm:top-6">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-lime-brand px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-forest-950">
              <span className="h-1.5 w-1.5 rounded-full bg-forest-950" aria-hidden="true" />
              Next departure
            </span>
          </div>

          <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 p-5 sm:p-7">
            <div className="text-white">
              <h2 className="text-2xl font-bold tracking-tight sm:text-4xl">
                {nextTour.name}
              </h2>
              <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-white/90">
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-4 w-4" aria-hidden="true" />
                  {nextTour.base}, {nextTour.country}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="h-4 w-4" aria-hidden="true" />
                  {formatTourDateWithYear(nextTour)}
                </span>
              </div>
            </div>

            <Link
              href={`/tours/${encodeURIComponent(nextTour.id)}`}
              aria-label={`View details for ${nextTour.name}`}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white text-forest-950 shadow-sm transition-transform hover:scale-105 sm:h-12 sm:w-12"
            >
              <ArrowUpRight className="h-5 w-5" aria-hidden="true" />
            </Link>
          </div>
        </section>

        <div className="lg:col-span-4">
          <ActivityChart days={overview.days} />
        </div>
      </div>

      {/* Recent bookings */}
      <section aria-labelledby="recent-bookings-heading" className="mt-8">
        <div className="flex items-center justify-between gap-4">
          <h2 id="recent-bookings-heading" className="text-lg font-bold text-ink">
            Recent bookings
          </h2>
          <Link
            href="/bookings"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink hover:text-forest-800"
          >
            <span className="hidden sm:inline">View all bookings</span>
            <span className="sm:hidden">View all</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        {/* Desktop & Tablet table */}
        <div className="mt-4 hidden overflow-hidden rounded-3xl border border-line bg-surface sm:block">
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
                  Booked on ↓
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
            <tbody className="divide-y divide-line">
              {overview.recent.map((booking) => {
                const tour = toursById.get(booking.tourId);
                return (
                  <tr
                    key={booking.id}
                    onClick={() => setSelectedBooking(booking)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        setSelectedBooking(booking);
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
          </table>
        </div>

        {/* Mobile cards (3 newest per API.md) */}
        <div className="mt-4 overflow-hidden rounded-3xl border border-line bg-surface divide-y divide-line sm:hidden">
          {overview.recent.slice(0, 3).map((booking) => {
            const tour = toursById.get(booking.tourId);
            return (
              <button
                key={booking.id}
                type="button"
                onClick={() => setSelectedBooking(booking)}
                className="block w-full p-4 text-left transition-colors hover:bg-canvas/70 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-forest-900"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <Avatar name={booking.name} size="sm" />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-ink">
                        {booking.name}
                      </p>
                      <p className="font-mono-id text-xs text-ink-subtle">{booking.id}</p>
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
      </section>

      <BookingDetailsDrawer
        booking={selectedBooking}
        tour={selectedBooking ? toursById.get(selectedBooking.tourId) : undefined}
        onClose={() => setSelectedBooking(null)}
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

