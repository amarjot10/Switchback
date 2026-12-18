"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { formatSyncedTimeUTC } from "@/lib/format";

interface NavbarProps {
  asOf?: string;
}

const NAV_ITEMS = [
  { href: "/", label: "Overview" },
  { href: "/tours", label: "Tours" },
  { href: "/bookings", label: "Bookings" },
] as const;

export function Navbar({ asOf }: NavbarProps) {
  const pathname = usePathname();
  const syncedLabel = asOf ? formatSyncedTimeUTC(asOf) : "09:45 UTC";

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/";
    return pathname.startsWith(href);
  };

  return (
    <header className="bg-forest-900 text-white">
      <div className="mx-auto max-w-[1360px] px-4 sm:px-6 lg:px-8">
        {/* Desktop & Tablet row */}
        <div className="flex h-16 items-center justify-between gap-4">
          <div className="flex items-center gap-8 lg:gap-12">
            <Link
              href="/"
              className="flex items-center rounded-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-lime-brand"
              aria-label="Switchback home"
            >
              <Image
                src="/assets/logo.svg"
                alt="Switchback"
                width={150}
                height={24}
                className="h-5 w-auto sm:h-6"
                priority
              />
            </Link>

            <nav aria-label="Main navigation" className="hidden sm:flex items-center gap-1.5">
              {NAV_ITEMS.map((item) => {
                const active = isActive(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={`rounded-full px-5 py-2 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime-brand ${
                      active
                        ? "bg-lime-brand text-forest-950 font-semibold"
                        : "text-white/85 hover:bg-white/10 hover:text-white"
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="flex items-center gap-4 sm:gap-5">
            <div className="hidden lg:flex items-center gap-2 text-xs text-white/80">
              <span
                className="h-2 w-2 rounded-full bg-lime-brand"
                aria-hidden="true"
              />
              <span className="tabular-nums">Synced {syncedLabel}</span>
            </div>
            <div className="hidden lg:block h-6 w-px bg-white/15" aria-hidden="true" />
            <div className="flex items-center gap-2.5">
              <span
                className="flex h-8 w-8 items-center justify-center rounded-full bg-forest-100 text-xs font-semibold text-forest-900"
                aria-hidden="true"
              >
                LM
              </span>
              <span className="hidden sm:inline text-sm font-medium text-white">
                Luca Moretti
              </span>
            </div>
          </div>
        </div>

        {/* Mobile navigation pills row */}
        <nav
          aria-label="Mobile navigation"
          className="flex sm:hidden items-center gap-2 pb-3 pt-0.5"
        >
          {NAV_ITEMS.map((item) => {
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`flex-1 rounded-full px-4 py-2 text-center text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime-brand ${
                  active
                    ? "bg-lime-brand text-forest-950 font-semibold"
                    : "text-white/85 hover:bg-white/10 hover:text-white"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}

