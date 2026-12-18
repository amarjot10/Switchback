"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  ChevronRight,
  MapPin,
  Plus,
} from "lucide-react";
import { Avatar } from "./Avatar";
import { BookingDetailsDrawer } from "./BookingDetailsDrawer";
import { NewBookingDrawer } from "./NewBookingDrawer";
import { StatusBadge } from "./StatusBadge";
import { ToastBanner } from "./ToastBanner";
import { getTours } from "@/lib/api";
import {
  formatDateUTC,
  formatEUR,
  formatSpotsLeft,
  formatTourDateWithYear,
  getTourImagePath,
} from "@/lib/format";
import type { Booking, Tour } from "@/lib/types";

interface TourDetailClientProps {
  initialTour: Tour;
  initialTours: Tour[];
  bookings: Booking[];
  totalBookings: number;
}

function getDurationDays(startDate: string, endDate: string): number {
  const start = Date.parse(`${startDate}T00:00:00Z`);
  const end = Date.parse(`${endDate}T00:00:00Z`);
  if (!Number.isFinite(start) || !Number.isFinite(end) || end < start) return 1;
  return Math.round((end - start) / 86_400_000) + 1;
}

export function TourDetailClient({
  initialTour,
  initialTours,
  bookings,
  totalBookings,
}: TourDetailClientProps) {
  const router = useRouter();
  const [tours, setTours] = useState<Tour[]>(initialTours);
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
  const [isNewBookingOpen, setIsNewBookingOpen] = useState(false);
  const [bannerMessage, setBannerMessage] = useState<string | null>(null);

  const tour = useMemo(
    () => tours.find((t) => t.id === initialTour.id) ?? initialTour,
    [tours, initialTour]
  );

  const refreshTours = useCallback(async () => {
    try {
      const latest = await getTours();
      setTours(latest);
    } catch {
      // Keep current snapshot on silent refresh error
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

  const durationDays = getDurationDays(tour.startDate, tour.endDate);
  const isSoldOut = tour.remaining <= 0;
  const pct = Math.min(100, Math.round((tour.reserved / Math.max(1, tour.capacity)) * 100));

  return (
    <main className="mx-auto max-w-[1360px] px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      <div className="flex items-center justify-between gap-4">
        <Link
          href="/tours"
          className="inline-flex items-center gap-2 text-sm font-semibold text-ink hover:text-forest-800"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          All tours
        </Link>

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
            className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-forest-900 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-forest-800"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>New booking</span>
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

      {/* Hero banner */}
      <section className="relative mt-5 min-h-[260px] overflow-hidden rounded-3xl bg-forest-900 sm:min-h-[300px]">
        <Image
          src={getTourImagePath(tour.id)}
          alt={tour.name}
          fill
          priority
          className="object-cover"
        />
        <div
          className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-black/10"
          aria-hidden="true"
        />
        <div className="absolute left-5 top-5 sm:left-7 sm:top-6">
          <span className="inline-flex rounded-full bg-lime-brand px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-forest-950">
            {tour.surface} cycling
          </span>
        </div>
        <div className="absolute inset-x-0 bottom-0 p-5 text-white sm:p-8">
          <h1 className="text-2xl font-bold tracking-tight sm:text-4xl">
            {tour.name}
          </h1>
          <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-white/90">
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="h-4 w-4" aria-hidden="true" />
              {tour.base}, {tour.country}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="h-4 w-4" aria-hidden="true" />
              {formatTourDateWithYear(tour)}
            </span>
          </div>
        </div>
      </section>

      {/* Stats bar */}
      <section
        aria-label="Tour specifications and capacity"
        className="mt-5 grid grid-cols-2 gap-4 rounded-3xl border border-line bg-surface p-5 sm:grid-cols-4 lg:grid-cols-12 lg:items-center lg:gap-0 lg:p-6"
      >
        <div className="lg:col-span-2 lg:pr-6">
          <p className="text-xs font-medium text-ink-muted">Distance</p>
          <p className="mt-1 text-xl font-bold text-ink tabular-nums">
            {tour.distanceKm.toLocaleString("en-IE")} km
          </p>
        </div>
        <div className="lg:col-span-2 lg:border-l lg:border-line lg:px-6">
          <p className="text-xs font-medium text-ink-muted">Ascent</p>
          <p className="mt-1 text-xl font-bold text-ink tabular-nums">
            {tour.ascentM.toLocaleString("en-IE")} m
          </p>
        </div>
        <div className="hidden sm:block lg:col-span-2 lg:border-l lg:border-line lg:px-6">
          <p className="text-xs font-medium text-ink-muted">Duration</p>
          <p className="mt-1 text-xl font-bold text-ink tabular-nums">
            {durationDays} {durationDays === 1 ? "day" : "days"}
          </p>
        </div>
        <div className="lg:col-span-2 lg:border-l lg:border-line lg:px-6">
          <p className="text-xs font-medium text-ink-muted">Per rider</p>
          <p className="mt-1 text-xl font-bold text-ink tabular-nums">
            {formatEUR(tour.priceEUR)}
          </p>
        </div>
        <div className="col-span-2 border-t border-line pt-4 sm:col-span-4 lg:col-span-4 lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0">
          <div className="flex items-center justify-between text-xs font-medium tabular-nums">
            <span className="text-ink">
              {tour.reserved} of {tour.capacity} riders
            </span>
            <span className={isSoldOut ? "font-semibold text-[#9a6006]" : "text-ink-muted"}>
              {formatSpotsLeft(tour.remaining)}
            </span>
          </div>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-canvas-subtle">
            <div
              className={`h-full rounded-full transition-all ${
                isSoldOut ? "bg-[#9a6006]" : "bg-[#1c7c54]"
              }`}
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>
      </section>

      {/* Tour bookings */}
      <section aria-labelledby="tour-bookings-heading" className="mt-8">
        <div className="flex items-center justify-between gap-4">
          <h2 id="tour-bookings-heading" className="text-lg font-bold text-ink">
            Tour bookings{" "}
            <span className="hidden font-normal text-ink-muted sm:inline">
              ({totalBookings})
            </span>
          </h2>
          <Link
            href={`/bookings?tour=${encodeURIComponent(tour.id)}`}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink hover:text-forest-800"
          >
            <span className="hidden sm:inline">View all bookings</span>
            <span className="sm:hidden">View all</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        {bookings.length === 0 ? (
          <div className="mt-4 rounded-3xl border border-line bg-surface px-6 py-12 text-center text-sm text-ink-muted">
            No bookings for this departure yet.
          </div>
        ) : (
          <>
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
                  {bookings.slice(0, 4).map((booking) => (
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
                          <div className="relative hidden h-10 w-14 shrink-0 overflow-hidden rounded-lg bg-canvas-subtle lg:block">
                            <Image
                              src={getTourImagePath(tour.id)}
                              alt=""
                              fill
                              className="object-cover"
                            />
                          </div>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-ink">
                              {tour.name}
                            </p>
                            <p className="text-xs text-ink-subtle">
                              {formatTourDateWithYear(tour)}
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
                  ))}
                </tbody>
              </table>
            </div>

            <div className="mt-4 divide-y divide-line overflow-hidden rounded-3xl border border-line bg-surface sm:hidden">
              {bookings.slice(0, 3).map((booking) => (
                <button
                  key={booking.id}
                  type="button"
                  onClick={() => setSelectedBooking(booking)}
                  className="block w-full p-4 text-left transition-colors hover:bg-canvas/70"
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
                      <div className="relative h-9 w-12 shrink-0 overflow-hidden rounded-md bg-canvas-subtle">
                        <Image
                          src={getTourImagePath(tour.id)}
                          alt=""
                          fill
                          className="object-cover"
                        />
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-ink">
                          {tour.name}
                        </p>
                        <p className="text-xs text-ink-subtle">
                          {formatTourDateWithYear(tour)}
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
              ))}
            </div>
          </>
        )}
      </section>

      <BookingDetailsDrawer
        booking={selectedBooking}
        tour={tour}
        onClose={() => setSelectedBooking(null)}
      />

      <NewBookingDrawer
        isOpen={isNewBookingOpen}
        tours={tours}
        defaultTourId={tour.id}
        onClose={() => setIsNewBookingOpen(false)}
        onCreated={handleCreated}
        onToursStale={refreshTours}
      />
    </main>
  );
}

