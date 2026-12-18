"use client";

import { CircleCheckBig, X } from "lucide-react";

interface ToastBannerProps {
  message: string;
  onDismiss: () => void;
}

export function ToastBanner({ message, onDismiss }: ToastBannerProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="sb-toast flex w-full items-center justify-between gap-3 rounded-2xl bg-forest-900 px-4 py-3.5 text-sm font-semibold text-white lg:w-auto lg:min-w-[320px] lg:rounded-xl lg:py-2.5"
    >
      <div className="flex min-w-0 items-center gap-2.5">
        <CircleCheckBig
          className="h-[18px] w-[18px] shrink-0 text-lime-brand"
          strokeWidth={2.25}
          aria-hidden="true"
        />
        <span className="truncate">{message}</span>
      </div>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss notification"
        className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-white/85 transition-colors hover:bg-white/10 hover:text-white"
      >
        <X className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
      </button>
    </div>
  );
}

