# Switchback — Booking Workspace

Tour operations workspace for Switchback cycling tours, built with **Next.js (App Router)**, **React**, **strict TypeScript**, and **Tailwind CSS**.

## Setup & Commands

Requires Node.js 20+.

1. Install dependencies:
   ```sh
   npm install
   ```
2. Configure environment (optional; defaults to `http://127.0.0.1:4317`):
   ```sh
   cp .env.example .env.local
   ```
3. Start the local mock API (terminal 1):
   ```sh
   npm run api
   ```
   Verify health: `http://127.0.0.1:4317/health`.
4. Start the Next.js dev server (terminal 2):
   ```sh
   npm run dev
   ```
   Open `http://localhost:3000`.

### Other commands

- **Type check:** `npm run typecheck`
- **Automated tests:** `npm test`
- **Production build:** `npm run build`
- **Production server:** `npm run start`

### Failure simulation (mock API)

In a separate terminal while `npm run api` is running:

```sh
curl -X POST http://127.0.0.1:4317/demo/reset
curl -X POST http://127.0.0.1:4317/demo/fail-list
curl -X POST http://127.0.0.1:4317/demo/fail-create
```

## Architecture: Server vs. Browser

- **Server Components (`src/app/page.tsx`, `src/app/bookings/page.tsx`, `src/app/tours/page.tsx`, `src/app/tours/[id]/page.tsx`):**
  - Fetch initial data directly from the API with `cache: "no-store"` (`force-dynamic`) so reloads and SSR deliver meaningful initial HTML immediately.
  - Parse and validate initial query parameters (`q`, `status`, `tour`, `sort`, `page`) via `parseBookingQuery` before requesting `/bookings`.
- **Client Components (`src/components/*Client.tsx`, drawers):**
  - Manage interactive state that belongs in the browser: debounced URL-synced search/filter/sort/paging with `AbortController` + request-ID race protection, keyboard-accessible slide-over drawers (Escape, focus trap, focus return), draft form state, live total recalculation, validation announcements, idempotency key reuse on retry, and post-save refresh (`router.refresh()` + tour refetch).

## Testing Coverage

- `src/__tests__/NewBookingDrawer.test.tsx`:
  - Overbooking prevention (4 riders when 3 remain in Dolomites), recalculating to 2 riders (`€4,980`), and successful creation.
  - Preserving draft state and reusing `Idempotency-Key` on a `503` retry.
  - Handling a `409` capacity conflict by updating displayed remaining spots while preserving the draft (including after a background `tours` refresh).
- `src/__tests__/BookingsClient.test.tsx`:
  - Race-condition guard ensuring a late-arriving slow request never overwrites a newer result.
  - Error state recovery via the **Try again** button.

## One Design Decision I Would Revisit

I keep booking detail links scoped as a `?booking=SB-1084` query parameter on `/bookings` so the filtered list stays mounted directly behind the drawer and closes with zero layout shift. If the product later expands guest management with notes, payments, or cancellation history, promoting it to a dedicated `/bookings/[id]` route (or a Next.js intercepting route) would give those richer workflows more room and clean server-rendered metadata.

## Known Gaps

- The `mock-api.mjs` server is an in-memory local fixture and resets on restart.
- The **Booking Details** deep link (`?booking=<id>`) works on `/bookings`, while opening details from `/` (Overview) or `/tours/[id]` stays local to that view to avoid unexpected route transitions.
