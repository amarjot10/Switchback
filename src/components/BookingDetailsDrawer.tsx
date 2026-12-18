"use client";

import Image from "next/image";
import { Calendar } from "lucide-react";
import { Avatar } from "./Avatar";
import { Drawer } from "./Drawer";
import { StatusBadge } from "./StatusBadge";
import {
  formatDateTimeUTC,
  formatEUR,
  formatTourDateWithYear,
  getTourImagePath,
} from "@/lib/format";
import type { Booking, Tour } from "@/lib/types";

interface BookingDetailsDrawerProps {
  booking: Booking | null;
  tour?: Tour;
  isLoading?: boolean;
  error?: string | null;
  onRetry?: () => void;
  onClose: () => void;
}

export function BookingDetailsDrawer({
  booking,
  tour,
  isLoading = false,
  error = null,
  onRetry,
  onClose,
}: BookingDetailsDrawerProps) {
  const isOpen = Boolean(booking) || isLoading || Boolean(error);

  return (
    <Drawer
      isOpen={isOpen}
      title="Booking details"
      onClose={onClose}
      testId="booking-details-drawer"
    >
      {isLoading ? (
        <div className="space-y-5" aria-busy="true" aria-label="Loading booking details">
          <div className="flex items-center justify-between">
            <div className="h-4 w-20 animate-pulse rounded bg-canvas-subtle" />
            <div className="h-6 w-24 animate-pulse rounded-full bg-canvas-subtle" />
          </div>
          <div className="h-44 w-full animate-pulse rounded-2xl bg-canvas-subtle" />
          <div className="h-16 w-full animate-pulse rounded-xl bg-canvas-subtle" />
          <div className="space-y-3">
            <div className="h-4 w-full animate-pulse rounded bg-canvas-subtle" />
            <div className="h-4 w-full animate-pulse rounded bg-canvas-subtle" />
            <div className="h-4 w-2/3 animate-pulse rounded bg-canvas-subtle" />
          </div>
        </div>
      ) : error ? (
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <p className="text-base font-semibold text-ink">Couldn&apos;t load booking</p>
          <p className="mt-1 text-sm text-ink-muted">{error}</p>
          <div className="mt-5 flex items-center gap-3">
            {onRetry && (
              <button
                type="button"
                onClick={onRetry}
                className="rounded-xl border border-line px-4 py-2 text-sm font-medium text-ink hover:bg-canvas-subtle"
              >
                Try again
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl bg-forest-900 px-4 py-2 text-sm font-medium text-white hover:bg-forest-800"
            >
              Close
            </button>
          </div>
        </div>
      ) : booking ? (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <span className="font-mono-id text-sm font-medium text-ink-muted">
              {booking.id}
            </span>
            <StatusBadge status={booking.status} />
          </div>

          {tour && (
            <div className="relative overflow-hidden rounded-2xl bg-forest-900">
              <div className="relative h-44 w-full sm:h-48">
                <Image
                  src={getTourImagePath(tour.id)}
                  alt={tour.name}
                  fill
                  className="object-cover"
                />
                <div
                  className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent"
                  aria-hidden="true"
                />
                <div className="absolute inset-x-0 bottom-0 p-4 text-white">
                  <p className="text-xl font-semibold tracking-tight">{tour.name}</p>
                  <p className="mt-1 flex items-center gap-1.5 text-sm text-white/90">
                    <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{formatTourDateWithYear(tour)}</span>
                  </p>
                </div>
              </div>
            </div>
          )}

          <div>
            <h3 className="text-sm font-semibold text-ink">Lead guest</h3>
            <div className="mt-3 flex items-center gap-3">
              <Avatar name={booking.name} />
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-ink">{booking.name}</p>
                <p className="truncate text-sm text-ink-muted">{booking.email}</p>
              </div>
            </div>
          </div>

          <dl className="space-y-4 border-t border-b border-line py-5 text-sm">
            <div className="flex items-center justify-between">
              <dt className="text-ink-muted">Booked on</dt>
              <dd className="font-medium text-ink tabular-nums">
                {formatDateTimeUTC(booking.createdAt)}
              </dd>
            </div>
            {tour && (
              <div className="flex items-center justify-between">
                <dt className="text-ink-muted">Meeting point</dt>
                <dd className="font-medium text-ink">
                  {tour.base}, {tour.country}
                </dd>
              </div>
            )}
            <div className="flex items-center justify-between">
              <dt className="text-ink-muted">Riders</dt>
              <dd className="font-medium text-ink tabular-nums">{booking.riders}</dd>
            </div>
            {tour && (
              <div className="flex items-center justify-between">
                <dt className="text-ink-muted">Price per rider</dt>
                <dd className="font-medium text-ink tabular-nums">
                  {formatEUR(tour.priceEUR)}
                </dd>
              </div>
            )}
          </dl>

          <div className="flex items-center justify-between pt-1">
            <span className="text-base font-semibold text-ink">Total</span>
            <span className="text-2xl font-bold tracking-tight text-ink tabular-nums">
              {formatEUR(booking.totalEUR)}
            </span>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-full rounded-xl bg-forest-900 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-forest-800"
          >
            Done
          </button>
        </div>
      ) : null}
    </Drawer>
  );
}

