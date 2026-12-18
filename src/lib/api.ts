import type {
  ApiErrorBody,
  ApiFieldErrors,
  Booking,
  BookingQueryParams,
  BookingsListResponse,
  CreateBookingPayload,
  OverviewResponse,
  Tour,
} from "./types";

const DEFAULT_API_BASE_URL = "http://127.0.0.1:4317";

export function getApiBaseUrl(): string {
  if (typeof window === "undefined") {
    return (
      process.env.API_BASE_URL ??
      process.env.NEXT_PUBLIC_API_BASE_URL ??
      DEFAULT_API_BASE_URL
    );
  }
  return process.env.NEXT_PUBLIC_API_BASE_URL ?? DEFAULT_API_BASE_URL;
}

export class ApiError extends Error {
  status: number;
  fields?: ApiFieldErrors;
  remaining?: number;

  constructor(status: number, body: ApiErrorBody, fallbackMessage: string) {
    super(body.error ?? fallbackMessage);
    this.name = "ApiError";
    this.status = status;
    this.fields = body.fields;
    this.remaining = body.remaining;
  }
}

async function parseError(res: Response, fallbackMessage: string): Promise<ApiError> {
  try {
    const body = (await res.json()) as ApiErrorBody;
    return new ApiError(res.status, body, fallbackMessage);
  } catch {
    return new ApiError(res.status, {}, fallbackMessage);
  }
}

async function fetchJson<T>(
  path: string,
  init: RequestInit | undefined,
  fallbackMessage: string
): Promise<T> {
  const url = `${getApiBaseUrl()}${path}`;
  const res = await fetch(url, {
    ...init,
    cache: "no-store",
  });
  if (!res.ok) {
    throw await parseError(res, fallbackMessage);
  }
  return (await res.json()) as T;
}

export function buildBookingsSearchParams(params: BookingQueryParams): URLSearchParams {
  const search = new URLSearchParams();
  const q = params.q?.trim();
  if (q) search.set("q", q);
  if (params.status) search.set("status", params.status);
  if (params.tour) search.set("tour", params.tour);
  if (params.sort && params.sort !== "newest") search.set("sort", params.sort);
  if (params.page && params.page > 1) search.set("page", String(params.page));
  return search;
}

export async function getOverview(signal?: AbortSignal): Promise<OverviewResponse> {
  return fetchJson<OverviewResponse>(
    "/overview",
    { signal },
    "Could not load overview data."
  );
}

export async function getTours(signal?: AbortSignal): Promise<Tour[]> {
  return fetchJson<Tour[]>("/tours", { signal }, "Could not load tours.");
}

export async function getBookings(
  params: BookingQueryParams,
  signal?: AbortSignal
): Promise<BookingsListResponse> {
  const search = new URLSearchParams();
  const q = params.q?.trim();
  if (q) search.set("q", q);
  if (params.status) search.set("status", params.status);
  if (params.tour) search.set("tour", params.tour);
  search.set("sort", params.sort ?? "newest");
  search.set("page", String(params.page ?? 1));

  return fetchJson<BookingsListResponse>(
    `/bookings?${search.toString()}`,
    { signal },
    "Could not load bookings."
  );
}

export async function getBookingById(id: string, signal?: AbortSignal): Promise<Booking> {
  return fetchJson<Booking>(
    `/bookings/${encodeURIComponent(id)}`,
    { signal },
    `Could not load booking ${id}.`
  );
}

export async function createBooking(
  payload: CreateBookingPayload,
  idempotencyKey: string
): Promise<Booking> {
  return fetchJson<Booking>(
    "/bookings",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Idempotency-Key": idempotencyKey,
      },
      body: JSON.stringify(payload),
    },
    "The booking could not be saved. Try again."
  );
}

