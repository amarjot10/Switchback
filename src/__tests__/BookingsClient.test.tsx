import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { BookingsClient } from "@/components/BookingsClient";
import type { BookingsListResponse, Tour } from "@/lib/types";

const mockPush = vi.fn();
const mockReplace = vi.fn();
const mockRefresh = vi.fn();
let currentSearchParams = new URLSearchParams();

const mockGetBookings = vi.fn();
const mockGetTours = vi.fn();
const mockGetBookingById = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: mockPush,
    replace: mockReplace,
    refresh: mockRefresh,
  }),
  usePathname: () => "/bookings",
  useSearchParams: () => currentSearchParams,
}));

vi.mock("next/image", () => ({
  default: ({ alt, src }: { alt: string; src: string }) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img alt={alt} src={src} />
  ),
}));

vi.mock("@/lib/api", async () => {
  const actual = await vi.importActual<typeof import("@/lib/api")>("@/lib/api");
  return {
    ...actual,
    getBookings: (...args: unknown[]) => mockGetBookings(...args),
    getTours: (...args: unknown[]) => mockGetTours(...args),
    getBookingById: (...args: unknown[]) => mockGetBookingById(...args),
  };
});

const TOURS: Tour[] = [
  {
    id: "dolomites",
    name: "Dolomites High Passes",
    country: "Italy",
    dateLabel: "12–18 Jun",
    startDate: "2027-06-12",
    endDate: "2027-06-18",
    priceEUR: 2490,
    capacity: 16,
    surface: "Road",
    base: "Bolzano",
    distanceKm: 548,
    ascentM: 9800,
    reserved: 13,
    remaining: 3,
  },
];

const INITIAL_DATA: BookingsListResponse = {
  items: [
    {
      id: "SB-1084",
      name: "Maya Chen",
      email: "maya.chen@example.com",
      tourId: "dolomites",
      riders: 2,
      status: "Confirmed",
      createdAt: "2027-06-07T09:42:00.000Z",
      totalEUR: 4980,
    },
  ],
  total: 1,
  page: 1,
  pageSize: 8,
  counts: { All: 1, Confirmed: 1, Pending: 0, Cancelled: 0 },
};

function createDeferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

describe("BookingsClient race protection", () => {
  beforeEach(() => {
    mockPush.mockReset();
    mockReplace.mockReset();
    mockRefresh.mockReset();
    mockGetBookings.mockReset();
    mockGetTours.mockReset();
    mockGetBookingById.mockReset();
    currentSearchParams = new URLSearchParams();
  });

  it("keeps the newest result when an older slow request resolves late", async () => {
    const slowFirst = createDeferred<BookingsListResponse>();
    const fastSecond = createDeferred<BookingsListResponse>();

    mockGetBookings
      .mockReturnValueOnce(slowFirst.promise)
      .mockReturnValueOnce(fastSecond.promise);

    currentSearchParams = new URLSearchParams("q=a");
    const { rerender } = render(
      <BookingsClient
        initialData={INITIAL_DATA}
        initialError={null}
        initialTours={TOURS}
        initialQuery={{ q: "", status: "", tour: "", sort: "newest", page: 1 }}
      />
    );

    // Trigger newer faster query before slow first request completes
    currentSearchParams = new URLSearchParams("q=maya");
    rerender(
      <BookingsClient
        initialData={INITIAL_DATA}
        initialError={null}
        initialTours={TOURS}
        initialQuery={{ q: "", status: "", tour: "", sort: "newest", page: 1 }}
      />
    );

    // Fast newer request finishes first
    fastSecond.resolve({
      items: [
        {
          id: "SB-2000",
          name: "Newest Result",
          email: "newest@example.com",
          tourId: "dolomites",
          riders: 1,
          status: "Pending",
          createdAt: "2027-06-07T09:45:00.000Z",
          totalEUR: 2490,
        },
      ],
      total: 1,
      page: 1,
      pageSize: 8,
      counts: { All: 2, Confirmed: 1, Pending: 1, Cancelled: 0 },
    });

    await waitFor(() => {
      expect(screen.getAllByText("Newest Result").length).toBeGreaterThan(0);
    });

    // Now the stale slow request resolves — UI MUST keep Newest Result
    slowFirst.resolve({
      items: [
        {
          id: "SB-1999",
          name: "Stale Result",
          email: "stale@example.com",
          tourId: "dolomites",
          riders: 1,
          status: "Confirmed",
          createdAt: "2027-06-07T09:40:00.000Z",
          totalEUR: 2490,
        },
      ],
      total: 1,
      page: 1,
      pageSize: 8,
      counts: { All: 2, Confirmed: 1, Pending: 1, Cancelled: 0 },
    });

    await Promise.resolve();
    expect(screen.getAllByText("Newest Result").length).toBeGreaterThan(0);
    expect(screen.queryByText("Stale Result")).not.toBeInTheDocument();
  });

  it("retries cleanly after an initial load error", async () => {
    const user = userEvent.setup();
    mockGetBookings.mockResolvedValueOnce(INITIAL_DATA);

    render(
      <BookingsClient
        initialData={null}
        initialError="Could not load bookings."
        initialTours={TOURS}
        initialQuery={{ q: "", status: "", tour: "", sort: "newest", page: 1 }}
      />
    );

    expect(screen.getByText("Couldn't load bookings")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Try again" }));

    await waitFor(() => {
      expect(screen.getAllByText("Maya Chen").length).toBeGreaterThan(0);
    });
  });
});

