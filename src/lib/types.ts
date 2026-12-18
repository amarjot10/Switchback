export type BookingStatus = "Confirmed" | "Pending" | "Cancelled";

export type BookingSort = "newest" | "oldest";

export interface Tour {
  id: string;
  name: string;
  country: string;
  dateLabel: string;
  startDate: string;
  endDate: string;
  priceEUR: number;
  capacity: number;
  surface: string;
  base: string;
  distanceKm: number;
  ascentM: number;
  reserved: number;
  remaining: number;
}

export interface Booking {
  id: string;
  name: string;
  email: string;
  tourId: string;
  riders: number;
  status: BookingStatus;
  createdAt: string;
  totalEUR: number;
}

export interface DailyBookingCount {
  date: string;
  count: number;
}

export interface OverviewResponse {
  asOf: string;
  days: DailyBookingCount[];
  nextTour: Tour;
  recent: Booking[];
}

export interface BookingCounts {
  All: number;
  Confirmed: number;
  Pending: number;
  Cancelled: number;
}

export interface BookingsListResponse {
  items: Booking[];
  total: number;
  page: number;
  pageSize: number;
  counts: BookingCounts;
}

export interface BookingQueryParams {
  q?: string;
  status?: BookingStatus | "";
  tour?: string;
  sort?: BookingSort;
  page?: number;
}

export interface CreateBookingPayload {
  tourId: string;
  name: string;
  email: string;
  riders: number;
}

export interface ApiFieldErrors {
  name?: string;
  email?: string;
  tourId?: string;
  riders?: string;
}

export interface ApiErrorBody {
  error?: string;
  fields?: ApiFieldErrors;
  remaining?: number;
}

