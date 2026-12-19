import type { ApiFieldErrors, CreateBookingPayload, Tour } from "./types";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function getCapacityError(remaining: number): string {
  if (remaining === 0) return "Sold out. Select another tour.";
  if (remaining === 1) return "Only 1 spot left. Choose 1 rider.";
  return `Only ${remaining} spots left. Choose 1–${remaining} riders.`;
}

export function validateBookingDraft(
  draft: CreateBookingPayload,
  tour: Tour | undefined
): ApiFieldErrors {
  const errors: ApiFieldErrors = {};
  const name = draft.name.trim();
  const email = draft.email.trim();

  if (!name || name.length > 80) {
    errors.name = "Use a name of 1–80 characters.";
  }

  if (!email || email.length > 254 || !EMAIL_RE.test(email)) {
    errors.email = "Enter a valid email address.";
  }

  if (!tour) {
    errors.tourId = "Choose a tour.";
  }

  if (!Number.isInteger(draft.riders) || draft.riders < 1 || draft.riders > 6) {
    errors.riders = "Choose 1–6 riders.";
  } else if (tour && draft.riders > tour.remaining) {
    errors.riders = getCapacityError(tour.remaining);
  }

  return errors;
}

export function hasValidationErrors(errors: ApiFieldErrors): boolean {
  return Object.values(errors).some(Boolean);
}

export function getFirstAvailableTour(tours: Tour[]): Tour | undefined {
  return tours.find((tour) => tour.remaining > 0) ?? tours[0];
}
