"use client";

import Link from "next/link";
import { DotWordmark } from "@/components/site/dot-wordmark";

const COLUMN_ONE = [
  { label: "Ask", href: "/ask" },
  { label: "Orrery", href: "/orrery" },
  { label: "Orbit Live", href: "/orbit-live" },
  { label: "How it works", href: "/how-it-works" },
  { label: "Credits", href: "/credits" },
];

const COLUMN_TWO = [
  { label: "GitHub", href: "https://github.com/Souyoku-dev/Kotai" },
  { label: "Souyoku", href: "https://github.com/Souyoku-dev" },
  { label: "Trishanth", href: "https://github.com/Zyvrae" },
  { label: "Harshita", href: "https://github.com/harshitasahu06659-spec" },
];

const LINK_CLASS =
  "inline-block rounded-sm py-0.5 text-sm underline-offset-4 max-md:inline-flex max-md:min-h-11 max-md:items-center max-md:py-0 max-md:text-[15px] opacity-90 transition-opacity duration-150 hover:underline hover:opacity-100 focus-visible:underline focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--starlight)]";

export function Footer() {
  return (
    <footer
      className="relative flex min-h-screen flex-col justify-between overflow-hidden px-[6vw] pt-12 pb-10 max-md:min-h-0 max-md:gap-16 max-md:px-6 max-md:pt-10 max-md:pb-[calc(2rem+env(safe-area-inset-bottom))]"
      style={{
        color: "var(--starlight)",
      }}
    >
      {/* Top centred line */}
      <p
        className="text-center text-xs font-medium uppercase"
        style={{
          color: "var(--starlight)",
          fontFamily: "var(--font-display), var(--font-geist-sans), sans-serif",
          letterSpacing: "0.08em",
        }}
      >
        From your city to the cosmos.
      </p>

      {/* Middle third: large centred gooey dot-matrix wordmark */}
      <div className="my-auto flex items-center justify-center py-8">
        <DotWordmark />
      </div>

      {/* Bottom area */}
      <div
        className="flex flex-col gap-10 max-md:gap-8"
        style={{ color: "var(--starlight)" }}
      >
        <div className="flex items-end justify-between gap-12 max-md:flex-col max-md:items-start max-md:gap-8">
          {/* Left: 2x2 gooey logo mark + vertical divider + two-line tagline */}
          <div className="flex items-center gap-4">
            <svg
              width="32"
              height="32"
              viewBox="0 0 32 32"
              role="img"
              aria-label="Kotai"
              className="shrink-0"
            >
              <defs>
                <filter id="goo-mark" colorInterpolationFilters="sRGB">
                  <feGaussianBlur
                    in="SourceGraphic"
                    stdDeviation="2.4"
                    result="blur"
                  />
                  <feColorMatrix
                    in="blur"
                    type="matrix"
                    values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 30 -12"
                    result="goo"
                  />
                  <feComposite in="SourceGraphic" in2="goo" operator="atop" />
                </filter>
              </defs>
              <g filter="url(#goo-mark)" aria-hidden="true">
                <circle cx="10" cy="10" r="6.2" fill="var(--starlight)" />
                <circle cx="22" cy="10" r="6.2" fill="var(--starlight)" />
                <circle cx="10" cy="22" r="6.2" fill="var(--starlight)" />
                <circle cx="22" cy="22" r="6.2" fill="var(--starlight)" />
              </g>
            </svg>

            <span
              aria-hidden="true"
              className="h-9 w-px"
              style={{
                backgroundColor:
                  "color-mix(in srgb, var(--starlight) 30%, transparent)",
              }}
            />

            <p className="text-[17px] leading-snug font-medium">
              Every number,
              <br />
              verified.
            </p>
          </div>

          {/* Right: two plain link columns with no headings */}
          <nav
            aria-label="Footer navigation"
            className="grid grid-cols-2 gap-16 max-sm:gap-10"
          >
            <ul className="flex flex-col gap-1.5 max-md:gap-0">
              {COLUMN_ONE.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className={LINK_CLASS}
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>

            <ul className="flex flex-col gap-1.5 max-md:gap-0">
              {COLUMN_TWO.map((item) => (
                <li key={item.label}>
                  <a
                    href={item.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={LINK_CLASS}
                  >
                    {item.label}
                    <span className="sr-only"> on GitHub (opens in a new tab)</span>
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </div>

        {/* Bottom-left tiny legal row */}
        <div
          className="flex flex-col gap-1 text-xs leading-relaxed"
          style={{
            color: "var(--starlight)",
          }}
        >
          <p>
            Built for ATLAS Hackathon 2026{" "}
            <span aria-hidden="true">·</span>{" "}
            <Link
              href="/credits"
              className="rounded-sm underline-offset-4 hover:underline focus-visible:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--starlight)]"
            >
              Credits
            </Link>
          </p>
        </div>
      </div>
    </footer>
  );
}
