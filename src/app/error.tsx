"use client";

import { AlertCircle, RotateCcw } from "lucide-react";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="mx-auto max-w-[1360px] px-4 py-16 sm:px-6 lg:px-8">
      <div
        role="alert"
        className="flex flex-col items-center justify-center rounded-3xl border border-line bg-surface px-6 py-20 text-center"
      >
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-danger-bg text-danger">
          <AlertCircle className="h-6 w-6" aria-hidden="true" />
        </div>
        <h1 className="mt-4 text-xl font-bold text-ink">Something went wrong</h1>
        <p className="mt-1 max-w-sm text-sm text-ink-muted">
          An unexpected error occurred while rendering this view.
        </p>
        <button
          type="button"
          onClick={reset}
          className="mt-5 inline-flex items-center gap-2 rounded-xl bg-forest-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-forest-800"
        >
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          Try again
        </button>
      </div>
    </main>
  );
}

