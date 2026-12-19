"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { ArrowRight, ArrowUpRight, Calendar, MapPin, Plus } from "lucide-react";
import { ActivityChart } from "./ActivityChart";
import { BookingDetailsDrawer } from "./BookingDetailsDrawer";
import { BookingsList } from "./BookingsList";
import { NewBookingDrawer } from "./NewBookingDrawer";
import { ToastBanner } from "./ToastBanner";
import { getTours } from "@/lib/api";
import {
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
  const [tours, setTours] = useState(initialTours);
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
  const [isNewBookingOpen, setIsNewBookingOpen] = useState(false);
  const [bannerMessage, setBannerMessage] = useState<string | null>(null);

  const toursById = useMemo(() => {
    const map = new Map(tours.map((tour) => [tour.id, tour]));
    if (!map.has(overview.nextTour.id)) {
      map.set(overview.nextTour.id, overview.nextTour);
    }
    return map;
  }, [tours, overview.nextTour]);

  async function refreshTours() {
    try {
      setTours(await getTours());
    } catch {
      // Keep the existing list if the background refresh fails.
    }
  }

  async function handleCreated(booking: Booking) {
    setIsNewBookingOpen(false);
    setBannerMessage(`Booking ${booking.id} created`);
    await refreshTours();
    router.refresh();
  }

  const { nextTour } = overview;

  return (
    <main className="mx-auto max-w-[1360px] px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">
            Good morning, Luca
          </h1>
          <p className="mt-1 hidden text-sm text-ink-muted sm:block">
            {formatLongDateUTC(overview.asOf)}
          </p>
          <p className="mt-1 text-sm text-ink-muted sm:hidden">
            {formatLongDateUTC(overview.asOf, true)}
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

        <div className="mt-4">
          <BookingsList
            bookings={overview.recent}
            toursById={toursById}
            mobileLimit={3}
            onSelect={setSelectedBooking}
          />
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
