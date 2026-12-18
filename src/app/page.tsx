import Link from "next/link";
import { AlertCircle } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { OverviewClient } from "@/components/OverviewClient";
import { getOverview, getTours } from "@/lib/api";

export const dynamic = "force-dynamic";

export default async function OverviewPage() {
  try {
    const [overview, tours] = await Promise.all([getOverview(), getTours()]);

    return (
      <div className="min-h-screen bg-canvas">
        <Navbar asOf={overview.asOf} />
        <OverviewClient overview={overview} initialTours={tours} />
      </div>
    );
  } catch {
    return (
      <div className="min-h-screen bg-canvas">
        <Navbar />
        <main className="mx-auto max-w-[1360px] px-4 py-12 sm:px-6 lg:px-8">
          <div
            role="alert"
            className="flex flex-col items-center justify-center rounded-3xl border border-line bg-surface px-6 py-20 text-center"
          >
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-danger-bg text-danger">
              <AlertCircle className="h-6 w-6" aria-hidden="true" />
            </div>
            <h1 className="mt-4 text-xl font-bold text-ink">
              Couldn&apos;t connect to the Switchback API
            </h1>
            <p className="mt-2 max-w-md text-sm text-ink-muted">
              Make sure <code className="font-mono-id rounded bg-canvas px-1.5 py-0.5">node mock-api.mjs</code> is running on{" "}
              <code className="font-mono-id rounded bg-canvas px-1.5 py-0.5">http://127.0.0.1:4317</code>, then refresh this page.
            </p>
            <div className="mt-6 flex items-center gap-3">
              <Link
                href="/"
                className="rounded-xl bg-forest-900 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-forest-800"
              >
                Retry
              </Link>
              <Link
                href="/bookings"
                className="rounded-xl border border-line bg-surface px-5 py-2.5 text-sm font-semibold text-ink transition-colors hover:bg-canvas-subtle"
              >
                Open bookings
              </Link>
            </div>
          </div>
        </main>
      </div>
    );
  }
}

