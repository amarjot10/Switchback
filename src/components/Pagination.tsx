"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";

interface PaginationProps {
  page: number;
  pageSize: number;
  total: number;
  onPageChange: (page: number) => void;
}

export function Pagination({
  page,
  pageSize,
  total,
  onPageChange,
}: PaginationProps) {
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const startIndex = (page - 1) * pageSize + 1;
  const endIndex = Math.min(total, page * pageSize);

  const firstVisible = totalPages <= 7 ? 1 : Math.max(1, page - 2);
  const lastVisible = totalPages <= 7 ? totalPages : Math.min(totalPages, page + 2);
  const pageNumbers: number[] = [];
  for (let i = firstVisible; i <= lastVisible; i++) {
    pageNumbers.push(i);
  }

  return (
    <div className="flex items-center justify-between gap-4 border-t border-line px-4 py-3.5 sm:px-6">
      <p className="text-sm text-ink-muted tabular-nums">
        {startIndex}–{endIndex} of {total} bookings
      </p>

      <nav aria-label="Pagination" className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => onPageChange(page - 1)}
          disabled={page <= 1}
          aria-label="Previous page"
          className="flex h-9 w-9 items-center justify-center rounded-full border border-line text-ink hover:bg-canvas-subtle disabled:cursor-not-allowed disabled:opacity-40"
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
        </button>

        <div className="hidden items-center gap-1 sm:flex">
          {pageNumbers.map((num) => {
            const isCurrent = num === page;
            return (
              <button
                key={num}
                type="button"
                onClick={() => onPageChange(num)}
                aria-current={isCurrent ? "page" : undefined}
                aria-label={`Page ${num}`}
                className={`flex h-9 w-9 items-center justify-center rounded-lg text-sm font-semibold tabular-nums ${
                  isCurrent
                    ? "bg-forest-900 text-white"
                    : "text-ink-muted hover:bg-canvas-subtle hover:text-ink"
                }`}
              >
                {num}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => onPageChange(page + 1)}
          disabled={page >= totalPages}
          aria-label="Next page"
          className="flex h-9 w-9 items-center justify-center rounded-full border border-line text-ink hover:bg-canvas-subtle disabled:cursor-not-allowed disabled:opacity-40"
        >
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </nav>
    </div>
  );
}
