"use client";

import Image from "next/image";
import { useEffect, useId, useMemo, useRef, useState, type FormEvent } from "react";
import { AlertCircle, ChevronDown, Clock, Loader2, Users } from "lucide-react";
import { Drawer } from "./Drawer";
import { FieldError } from "./FieldError";
import { ApiError, createBooking } from "@/lib/api";
import {
  formatEUR,
  formatSpotsLeft,
  formatTourDateWithYear,
  getTourImagePath,
} from "@/lib/format";
import type { ApiFieldErrors, Booking, Tour } from "@/lib/types";
import {
  getFirstAvailableTour,
  hasValidationErrors,
  validateBookingDraft,
} from "@/lib/validation";

interface NewBookingDrawerProps {
  isOpen: boolean;
  tours: Tour[];
  defaultTourId?: string;
  onClose: () => void;
  onCreated: (booking: Booking) => void;
  onToursStale?: () => void;
}

function makeIdempotencyKey(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `sb-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function pickInitialTour(tours: Tour[], defaultTourId?: string): Tour | undefined {
  const requested = defaultTourId
    ? tours.find((tour) => tour.id === defaultTourId)
    : undefined;
  if (requested && requested.remaining > 0) return requested;
  return getFirstAvailableTour(tours);
}

function getInputBorder(hasError: boolean): string {
  return hasError
    ? "border-danger focus-visible:outline-danger"
    : "border-line hover:border-line-strong";
}

export function NewBookingDrawer({
  isOpen,
  tours,
  defaultTourId,
  onClose,
  onCreated,
  onToursStale,
}: NewBookingDrawerProps) {
  const tourIdInput = useId();
  const nameInput = useId();
  const emailInput = useId();
  const ridersInput = useId();

  const [tourOverrides, setTourOverrides] = useState<Record<string, number>>({});
  const [selectedTourId, setSelectedTourId] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [riders, setRiders] = useState(1);

  const [touched, setTouched] = useState(false);
  const [serverErrors, setServerErrors] = useState<ApiFieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const wasOpenRef = useRef(false);
  const submittingRef = useRef(false);
  const idempotencyKeyRef = useRef(makeIdempotencyKey());
  const lastPayloadRef = useRef("");

  const effectiveTours = useMemo(
    () =>
      tours.map((tour) =>
        tourOverrides[tour.id] === undefined
          ? tour
          : { ...tour, remaining: tourOverrides[tour.id]! }
      ),
    [tours, tourOverrides]
  );

  // Reset only when opening so background tour refreshes never wipe a draft.
  useEffect(() => {
    const justOpened = isOpen && !wasOpenRef.current;
    wasOpenRef.current = isOpen;
    if (!justOpened) return;

    const initialTour = pickInitialTour(tours, defaultTourId);
    setTourOverrides({});
    setSelectedTourId(initialTour?.id ?? "");
    setName("");
    setEmail("");
    setRiders(1);
    setTouched(false);
    setServerErrors({});
    setFormError(null);
    setIsSubmitting(false);
    submittingRef.current = false;
    idempotencyKeyRef.current = makeIdempotencyKey();
    lastPayloadRef.current = "";
  }, [isOpen, tours, defaultTourId]);

  const selectedTour =
    effectiveTours.find((tour) => tour.id === selectedTourId) ?? effectiveTours[0];

  const liveErrors = useMemo(
    () =>
      validateBookingDraft(
        { tourId: selectedTour?.id ?? "", name, email, riders },
        selectedTour
      ),
    [selectedTour, name, email, riders]
  );

  const errors: ApiFieldErrors = touched
    ? { ...liveErrors, ...serverErrors }
    : serverErrors;

  const isOverbooked = selectedTour !== undefined && riders > selectedTour.remaining;
  const ridersError = errors.riders ?? (isOverbooked ? liveErrors.riders : undefined);
  const totalEUR = (selectedTour?.priceEUR ?? 0) * riders;
  const canSubmit = !isSubmitting && !isOverbooked && effectiveTours.length > 0;

  function clearFieldError(field: keyof ApiFieldErrors) {
    setFormError(null);
    setServerErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submittingRef.current) return;

    setTouched(true);
    setFormError(null);

    const payload = {
      tourId: selectedTour?.id ?? "",
      name: name.trim(),
      email: email.trim(),
      riders,
    };

    const validation = validateBookingDraft(payload, selectedTour);
    if (hasValidationErrors(validation)) {
      setServerErrors(validation);
      return;
    }

    // Reuse the same key when retrying the exact same payload after a 503.
    const signature = JSON.stringify(payload);
    if (lastPayloadRef.current && lastPayloadRef.current !== signature) {
      idempotencyKeyRef.current = makeIdempotencyKey();
    }
    lastPayloadRef.current = signature;

    submittingRef.current = true;
    setIsSubmitting(true);
    setServerErrors({});

    try {
      const created = await createBooking(payload, idempotencyKeyRef.current);
      onCreated(created);
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.fields) setServerErrors(err.fields);

        if (err.status === 409 && typeof err.remaining === "number" && selectedTour) {
          setTourOverrides((prev) => ({ ...prev, [selectedTour.id]: err.remaining! }));
          setFormError(
            err.message || "Availability has changed. Update your rider count and try again."
          );
          onToursStale?.();
        } else {
          setFormError(err.message || "The booking could not be saved. Try again.");
        }
      } else {
        setFormError("The booking could not be saved. Check your connection and try again.");
      }
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  }

  return (
    <Drawer
      isOpen={isOpen}
      title="New booking"
      onClose={onClose}
      testId="new-booking-drawer"
      rawBody
    >
      <form onSubmit={handleSubmit} noValidate className="flex min-h-0 flex-1 flex-col">
        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5 sm:px-7 sm:py-6">
          {formError && (
            <div
              role="alert"
              aria-live="assertive"
              className="flex items-start gap-2.5 rounded-xl border border-danger-border bg-danger-bg px-3.5 py-3 text-sm text-danger"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{formError}</span>
            </div>
          )}

          {/* Tour */}
          <div>
            <label htmlFor={tourIdInput} className="block text-sm font-medium text-ink">
              Tour
            </label>
            <div className="relative mt-2">
              {selectedTour && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none flex items-center justify-between gap-3 rounded-xl border border-line bg-surface p-2.5 pr-10"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="relative h-12 w-16 shrink-0 overflow-hidden rounded-lg bg-canvas-subtle">
                      <Image
                        src={getTourImagePath(selectedTour.id)}
                        alt=""
                        fill
                        className="object-cover"
                      />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-ink">
                        {selectedTour.name}
                      </p>
                      <p className="truncate text-xs text-ink-muted">
                        {formatTourDateWithYear(selectedTour)} · {selectedTour.country}
                      </p>
                    </div>
                  </div>
                  <ChevronDown className="absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
                </div>
              )}
              <select
                id={tourIdInput}
                name="tourId"
                value={selectedTour?.id ?? ""}
                onChange={(e) => {
                  setSelectedTourId(e.target.value);
                  clearFieldError("tourId");
                  clearFieldError("riders");
                }}
                aria-invalid={Boolean(errors.tourId)}
                aria-describedby={errors.tourId ? `${tourIdInput}-error` : undefined}
                className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
              >
                {effectiveTours.map((tour) => (
                  <option key={tour.id} value={tour.id}>
                    {tour.name} ({formatTourDateWithYear(tour)} · {formatSpotsLeft(tour.remaining)})
                  </option>
                ))}
              </select>
            </div>
            <FieldError id={`${tourIdInput}-error`} message={errors.tourId} />
          </div>

          {/* Full name */}
          <div>
            <label htmlFor={nameInput} className="block text-sm font-medium text-ink">
              Full name
            </label>
            <input
              id={nameInput}
              name="name"
              type="text"
              autoComplete="name"
              placeholder="e.g. Lena Ortiz"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                clearFieldError("name");
              }}
              aria-invalid={Boolean(errors.name)}
              aria-describedby={errors.name ? `${nameInput}-error` : undefined}
              className={`mt-2 block w-full rounded-xl border bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-subtle ${getInputBorder(Boolean(errors.name))}`}
            />
            <FieldError id={`${nameInput}-error`} message={errors.name} />
          </div>

          {/* Email */}
          <div>
            <label htmlFor={emailInput} className="block text-sm font-medium text-ink">
              Email address
            </label>
            <input
              id={emailInput}
              name="email"
              type="email"
              autoComplete="email"
              placeholder="name@example.com"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                clearFieldError("email");
              }}
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? `${emailInput}-error` : undefined}
              className={`mt-2 block w-full rounded-xl border bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-subtle ${getInputBorder(Boolean(errors.email))}`}
            />
            <FieldError id={`${emailInput}-error`} message={errors.email} />
          </div>

          {/* Riders & Availability */}
          <div>
            <div className="grid grid-cols-2 gap-3.5">
              <div>
                <label htmlFor={ridersInput} className="block text-sm font-medium text-ink">
                  Riders
                </label>
                <div className="relative mt-2">
                  <select
                    id={ridersInput}
                    name="riders"
                    value={riders}
                    onChange={(e) => {
                      setRiders(Number(e.target.value));
                      clearFieldError("riders");
                    }}
                    aria-invalid={Boolean(ridersError)}
                    aria-describedby={ridersError ? `${ridersInput}-error` : undefined}
                    className={`block h-[44px] w-full appearance-none rounded-xl border bg-surface px-3.5 pr-9 text-sm text-ink ${getInputBorder(Boolean(ridersError))}`}
                  >
                    {[1, 2, 3, 4, 5, 6].map((count) => (
                      <option key={count} value={count}>
                        {count} {count === 1 ? "rider" : "riders"}
                      </option>
                    ))}
                  </select>
                  <ChevronDown
                    className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
                    aria-hidden="true"
                  />
                </div>
              </div>

              <div>
                <span className="block text-sm font-medium text-ink">Availability</span>
                <div className="mt-2 flex h-[44px] items-center gap-2 rounded-xl bg-canvas px-3.5 text-sm font-medium text-ink-muted">
                  <Users className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span className="truncate tabular-nums">
                    {selectedTour ? formatSpotsLeft(selectedTour.remaining) : "—"}
                  </span>
                </div>
              </div>
            </div>
            <FieldError id={`${ridersInput}-error`} message={ridersError} />
          </div>

          {/* Summary */}
          {selectedTour && (
            <div className="rounded-xl bg-canvas p-4">
              <div className="flex items-center justify-between text-sm text-ink-muted">
                <span className="tabular-nums">
                  {formatEUR(selectedTour.priceEUR)} × {riders}{" "}
                  {riders === 1 ? "rider" : "riders"}
                </span>
                <span className="tabular-nums">{formatEUR(totalEUR)}</span>
              </div>
              <div className="my-3 h-px bg-line" aria-hidden="true" />
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-ink">Total</span>
                <span className="text-2xl font-bold tracking-tight text-ink tabular-nums">
                  {formatEUR(totalEUR)}
                </span>
              </div>
            </div>
          )}

          <p className="flex items-start gap-2 text-xs leading-relaxed text-ink-muted">
            <Clock className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>New bookings start as pending and hold the selected seats.</span>
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-3 border-t border-line bg-surface px-5 py-4 sm:px-7">
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="rounded-xl border border-line bg-surface px-5 py-3 text-sm font-semibold text-ink hover:bg-canvas-subtle disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={!canSubmit}
            className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-forest-900 px-5 py-3 text-sm font-semibold text-white hover:bg-forest-800 disabled:cursor-not-allowed disabled:bg-forest-900/50"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>Creating booking…</span>
              </>
            ) : (
              <span>Create booking</span>
            )}
          </button>
        </div>
      </form>
    </Drawer>
  );
}
