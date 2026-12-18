import type { ApiFieldErrors, CreateBookingPayload, Tour } from "./types";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateBookingDraft(
  draft: CreateBookingPayload,
  selectedTour: Tour | undefined
): ApiFieldErrors {
  const errors: ApiFieldErrors = {};
  const trimmedName = draft.name.trim();
  const trimmedEmail = draft.email.trim();

  if (!trimmedName || trimmedName.length > 80) {
    errors.name = "Use a name of 1–80 characters.";
  }

  if (
    !trimmedEmail ||
    trimmedEmail.length > 254 ||
    !EMAIL_PATTERN.test(trimmedEmail)
  ) {
    errors.email = "Enter a valid email address.";
  }

  if (!selectedTour) {
    errors.tourId = "Choose a tour.";
  }

  if (!Number.isInteger(draft.riders) || draft.riders < 1 || draft.riders > 6) {
    errors.riders = "Choose 1–6 riders.";
  } else if (selectedTour && draft.riders > selectedTour.remaining) {
    errors.riders =
      selectedTour.remaining === 0
        ? "Sold out. Select another tour."
        : selectedTour.remaining === 1
          ? "Only 1 spot left. Choose 1 rider."
          : `Only ${selectedTour.remaining} spots left. Choose 1–${selectedTour.remaining} riders.`;
  }

  return errors;
}

export function hasValidationErrors(errors: ApiFieldErrors): boolean {
  return Object.values(errors).some(Boolean);
}

export function getFirstAvailableTour(tours: Tour[]): Tour | undefined {
  return tours.find((tour) => tour.remaining > 0) ?? tours[0];
}

