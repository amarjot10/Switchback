import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NewBookingDrawer } from "@/components/NewBookingDrawer";
import { ApiError } from "@/lib/api";
import type { Booking, Tour } from "@/lib/types";

const mockCreateBooking = vi.fn();

vi.mock("@/lib/api", async () => {
  const actual = await vi.importActual<typeof import("@/lib/api")>("@/lib/api");
  return {
    ...actual,
    createBooking: (...args: unknown[]) => mockCreateBooking(...args),
  };
});

vi.mock("next/image", () => ({
  default: ({ alt, src }: { alt: string; src: string }) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img alt={alt} src={src} />
  ),
}));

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
  {
    id: "mallorca",
    name: "Mallorca Coast",
    country: "Spain",
    dateLabel: "20–24 Jun",
    startDate: "2027-06-20",
    endDate: "2027-06-24",
    priceEUR: 1590,
    capacity: 12,
    surface: "Road",
    base: "Palma",
    distanceKm: 362,
    ascentM: 4200,
    reserved: 5,
    remaining: 7,
  },
];

const CREATED_BOOKING: Booking = {
  id: "SB-1085",
  name: "Lena Ortiz",
  email: "lena.ortiz@example.com",
  tourId: "dolomites",
  riders: 2,
  status: "Pending",
  createdAt: "2027-06-07T09:45:00.000Z",
  totalEUR: 4980,
};

describe("NewBookingDrawer", () => {
  beforeEach(() => {
    mockCreateBooking.mockReset();
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it("blocks overbooking and submits a valid booking successfully", async () => {
    const user = userEvent.setup();
    const onCreated = vi.fn();
    mockCreateBooking.mockResolvedValueOnce(CREATED_BOOKING);

    render(
      <NewBookingDrawer
        isOpen
        tours={TOURS}
        onClose={vi.fn()}
        onCreated={onCreated}
      />
    );

    // Starts with blank guest fields, 1 rider, first available tour (Dolomites)
    const nameInput = screen.getByLabelText("Full name") as HTMLInputElement;
    const emailInput = screen.getByLabelText("Email address") as HTMLInputElement;
    const ridersSelect = screen.getByLabelText("Riders") as HTMLSelectElement;
    expect(nameInput.value).toBe("");
    expect(emailInput.value).toBe("");
    expect(ridersSelect.value).toBe("1");

    // Fill guest details and try 4 riders when only 3 remain
    await user.type(nameInput, "Lena Ortiz");
    await user.type(emailInput, "lena.ortiz@example.com");
    await user.selectOptions(ridersSelect, "4");

    expect(
      screen.getByText("Only 3 spots left. Choose 1–3 riders.")
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Create booking" })).toBeDisabled();
    expect(mockCreateBooking).not.toHaveBeenCalled();

    // Reduce to 2 riders, verify recalculated total (€4,980) and submit
    await user.selectOptions(ridersSelect, "2");
    expect(screen.getAllByText("€4,980").length).toBeGreaterThanOrEqual(1);

    await user.click(screen.getByRole("button", { name: "Create booking" }));

    await waitFor(() => {
      expect(mockCreateBooking).toHaveBeenCalledTimes(1);
    });
    expect(mockCreateBooking.mock.calls[0]?.[0]).toEqual({
      tourId: "dolomites",
      name: "Lena Ortiz",
      email: "lena.ortiz@example.com",
      riders: 2,
    });
    expect(onCreated).toHaveBeenCalledWith(CREATED_BOOKING);
  });

  it("preserves the draft and reuses the idempotency key when retrying a failed save", async () => {
    const user = userEvent.setup();
    const onCreated = vi.fn();

    mockCreateBooking
      .mockRejectedValueOnce(
        new ApiError(503, { error: "The booking could not be saved. Try again." }, "Save failed")
      )
      .mockResolvedValueOnce(CREATED_BOOKING);

    render(
      <NewBookingDrawer
        isOpen
        tours={TOURS}
        onClose={vi.fn()}
        onCreated={onCreated}
      />
    );

    const nameInput = screen.getByLabelText("Full name") as HTMLInputElement;
    const emailInput = screen.getByLabelText("Email address") as HTMLInputElement;
    const ridersSelect = screen.getByLabelText("Riders") as HTMLSelectElement;

    await user.type(nameInput, "Lena Ortiz");
    await user.type(emailInput, "lena.ortiz@example.com");
    await user.selectOptions(ridersSelect, "2");

    await user.click(screen.getByRole("button", { name: "Create booking" }));

    await waitFor(() => {
      expect(
        screen.getByText("The booking could not be saved. Try again.")
      ).toBeInTheDocument();
    });

    // Draft is preserved after 503
    expect(nameInput.value).toBe("Lena Ortiz");
    expect(emailInput.value).toBe("lena.ortiz@example.com");
    expect(ridersSelect.value).toBe("2");

    const firstKey = mockCreateBooking.mock.calls[0]?.[1];

    // Retry submits with the exact same Idempotency-Key and succeeds
    await user.click(screen.getByRole("button", { name: "Create booking" }));

    await waitFor(() => {
      expect(onCreated).toHaveBeenCalledWith(CREATED_BOOKING);
    });
    const secondKey = mockCreateBooking.mock.calls[1]?.[1];
    expect(secondKey).toBe(firstKey);
  });

  it("keeps draft and updates remaining spots on a 409 capacity conflict", async () => {
    const user = userEvent.setup();
    const onToursStale = vi.fn();
    mockCreateBooking.mockRejectedValueOnce(
      new ApiError(
        409,
        {
          error: "Availability has changed.",
          remaining: 1,
          fields: { riders: "Only 1 spot left. Choose 1 rider." },
        },
        "Conflict"
      )
    );

    const { rerender } = render(
      <NewBookingDrawer
        isOpen
        tours={TOURS}
        onClose={vi.fn()}
        onCreated={vi.fn()}
        onToursStale={onToursStale}
      />
    );

    await user.type(screen.getByLabelText("Full name"), "Lena Ortiz");
    await user.type(screen.getByLabelText("Email address"), "lena.ortiz@example.com");
    await user.selectOptions(screen.getByLabelText("Riders"), "2");

    await user.click(screen.getByRole("button", { name: "Create booking" }));

    await waitFor(() => {
      expect(screen.getByText("Availability has changed.")).toBeInTheDocument();
    });
    expect(screen.getByText("1 spot left")).toBeInTheDocument();
    expect(screen.getByText("Only 1 spot left. Choose 1 rider.")).toBeInTheDocument();
    expect(onToursStale).toHaveBeenCalledTimes(1);

    // Simulate parent passing a fresh tours array after onToursStale() completes;
    // the draft and conflict message MUST stay intact.
    const refreshedTours = TOURS.map((t) =>
      t.id === "dolomites" ? { ...t, remaining: 1 } : t
    );
    rerender(
      <NewBookingDrawer
        isOpen
        tours={refreshedTours}
        onClose={vi.fn()}
        onCreated={vi.fn()}
        onToursStale={onToursStale}
      />
    );

    expect((screen.getByLabelText("Full name") as HTMLInputElement).value).toBe(
      "Lena Ortiz"
    );
    expect((screen.getByLabelText("Email address") as HTMLInputElement).value).toBe(
      "lena.ortiz@example.com"
    );
    expect(screen.getByText("Availability has changed.")).toBeInTheDocument();
    expect(screen.getByText("1 spot left")).toBeInTheDocument();
  });
});

