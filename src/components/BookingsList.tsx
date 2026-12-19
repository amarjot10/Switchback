"use client";

import Image from "next/image";
import { ArrowDown, ArrowUp, ChevronRight } from "lucide-react";
import { Avatar } from "./Avatar";
import { StatusBadge } from "./StatusBadge";
import {
  formatDateUTC,
  formatEUR,
  formatTourDateWithYear,
  getTourImagePath,
} from "@/lib/format";
import type { Booking, BookingSort, Tour } from "@/lib/types";

interface BookingsListProps {
  bookings: Booking[];
  toursById: Map<string, Tour>;
  onSelect: (booking: Booking) => void;
  mobileLimit?: number;
  sortOrder?: BookingSort;
  onToggleSort?: () => void;
}

export function BookingsTableHeader({
  sortOrder = "newest",
  onToggleSort,
}: {
  sortOrder?: BookingSort;
  onToggleSort?: () => void;
}) {
  return (
    <thead>
      <tr className="border-b border-line bg-canvas/70 text-xs font-medium text-ink-muted">
        <th scope="col" className="px-6 py-3.5">
          Lead guest
        </th>
        <th scope="col" className="px-4 py-3.5">
          Tour
        </th>
        <th scope="col" className="hidden px-4 py-3.5 lg:table-cell">
          {onToggleSort ? (
            <button
              type="button"
              onClick={onToggleSort}
              aria-label={`Sort by booking date, currently ${sortOrder}`}
              className="inline-flex items-center gap-1 font-medium text-ink-muted hover:text-ink"
            >
              <span>Booked on</span>
              {sortOrder === "newest" ? (
                <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
              )}
            </button>
          ) : (
            "Booked on ↓"
          )}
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
  );
}

export function BookingsRows({
  bookings,
  toursById,
  onSelect,
}: Pick<BookingsListProps, "bookings" | "toursById" | "onSelect">) {
  return (
    <tbody className="divide-y divide-line">
      {bookings.map((booking) => {
        const tour = toursById.get(booking.tourId);
        const ridersLabel = booking.riders === 1 ? "rider" : "riders";

        return (
          <tr
            key={booking.id}
            tabIndex={0}
            role="button"
            aria-label={`Open booking ${booking.id} for ${booking.name}`}
            onClick={() => onSelect(booking)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onSelect(booking);
              }
            }}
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
                      {" "}· {booking.riders} {ridersLabel}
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
  );
}

export function BookingsMobileCards({
  bookings,
  toursById,
  onSelect,
}: Pick<BookingsListProps, "bookings" | "toursById" | "onSelect">) {
  return (
    <div className="divide-y divide-line">
      {bookings.map((booking) => {
        const tour = toursById.get(booking.tourId);
        const ridersLabel = booking.riders === 1 ? "rider" : "riders";

        return (
          <button
            key={booking.id}
            type="button"
            onClick={() => onSelect(booking)}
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
                  {booking.riders} {ridersLabel}
                </p>
              </div>
            </div>
          </button>
        );
      })}
    </div>
  );
}

/** Shared table (tablet/desktop) + cards (mobile) used on Overview, Tour detail, and Bookings. */
export function BookingsList({
  bookings,
  toursById,
  onSelect,
  mobileLimit,
  sortOrder,
  onToggleSort,
}: BookingsListProps) {
  const mobileItems = mobileLimit ? bookings.slice(0, mobileLimit) : bookings;

  return (
    <div className="overflow-hidden rounded-3xl border border-line bg-surface">
      <table className="hidden w-full border-collapse text-left sm:table">
        <BookingsTableHeader sortOrder={sortOrder} onToggleSort={onToggleSort} />
        <BookingsRows
          bookings={bookings}
          toursById={toursById}
          onSelect={onSelect}
        />
      </table>

      <div className="sm:hidden">
        <BookingsMobileCards
          bookings={mobileItems}
          toursById={toursById}
          onSelect={onSelect}
        />
      </div>
    </div>
  );
}
