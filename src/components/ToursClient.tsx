"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";
import { ArrowUpRight, Plus } from "lucide-react";
import { NewBookingDrawer } from "./NewBookingDrawer";
import { ToastBanner } from "./ToastBanner";
import { getTours } from "@/lib/api";
import {
  formatSpotsLeft,
  formatTourDateWithYear,
  getTourImagePath,
} from "@/lib/format";
import type { Booking, Tour } from "@/lib/types";

interface ToursClientProps {
  initialTours: Tour[];
  nextTourId?: string;
}

export function ToursClient({ initialTours, nextTourId }: ToursClientProps) {
  const router = useRouter();
  const [tours, setTours] = useState<Tour[]>(initialTours);
  const [isNewBookingOpen, setIsNewBookingOpen] = useState(false);
  const [bannerMessage, setBannerMessage] = useState<string | null>(null);

  const refreshTours = useCallback(async () => {
    try {
      const latest = await getTours();
      setTours(latest);
    } catch {
      // Keep current tours if refresh fails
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

  return (
    <main className="mx-auto max-w-[1360px] px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">
            Tours
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            {tours.length} upcoming {tours.length === 1 ? "departure" : "departures"}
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

      <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {tours.map((tour) => {
          const isSoldOut = tour.remaining <= 0;
          const isUpNext = nextTourId ? tour.id === nextTourId : false;
          const pct = Math.min(100, Math.round((tour.reserved / Math.max(1, tour.capacity)) * 100));

          return (
            <article
              key={tour.id}
              className="group overflow-hidden rounded-3xl border border-line bg-surface transition-shadow hover:shadow-md"
            >
              <Link
                href={`/tours/${encodeURIComponent(tour.id)}`}
                className="block focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-forest-900"
              >
                <div className="relative h-52 w-full overflow-hidden bg-canvas-subtle">
                  <Image
                    src={getTourImagePath(tour.id)}
                    alt={tour.name}
                    fill
                    className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                  <div className="absolute left-3.5 top-3.5">
                    <span className="inline-flex rounded-full bg-white px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-forest-950 shadow-sm">
                      {tour.surface}
                    </span>
                  </div>
                  {isUpNext && (
                    <div className="absolute right-3.5 top-3.5">
                      <span className="inline-flex rounded-full bg-lime-brand px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-forest-950 shadow-sm">
                        Up next
                      </span>
                    </div>
                  )}
                </div>

                <div className="p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h2 className="truncate text-lg font-semibold text-ink">
                        {tour.name}
                      </h2>
                      <p className="mt-0.5 text-sm text-ink-muted">
                        {tour.country} · {formatTourDateWithYear(tour)}
                      </p>
                    </div>
                    <span
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-line text-ink transition-colors group-hover:bg-canvas-subtle"
                      aria-hidden="true"
                    >
                      <ArrowUpRight className="h-4 w-4" />
                    </span>
                  </div>

                  <div className="mt-5">
                    <div className="flex items-center justify-between text-xs font-medium tabular-nums">
                      <span className="text-ink font-semibold">
                        {tour.reserved} of {tour.capacity} riders
                      </span>
                      <span
                        className={
                          isSoldOut
                            ? "font-semibold text-[#9a6006]"
                            : "text-ink-muted"
                        }
                      >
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
                </div>
              </Link>
            </article>
          );
        })}
      </div>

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

