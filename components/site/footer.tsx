"use client";

import Image from "next/image";
import Link from "next/link";
import { DotWordmark } from "@/components/site/dot-wordmark";

const COLUMN_ONE = [
  { label: "Ask", href: "/ask" },
  { label: "How it works", href: "/how-it-works" },
  { label: "Credits", href: "/credits" },
];

const COLUMN_TWO = [
  {
    label: "GitHub",
    href: "https://github.com/Zyvrae/atlas-toolkit",
    external: true,
  },
  { label: "Souyoku", href: null, external: false },
  { label: "Trishanth", href: null, external: false },
  { label: "Harshita", href: null, external: false },
];

export function Footer() {
  return (
    <footer
      className="relative flex min-h-screen flex-col justify-between overflow-hidden px-[6vw] pt-12 pb-10 max-md:min-h-0 max-md:gap-16 max-md:pt-10 max-md:pb-8"
      style={{
        color: "var(--starlight)",
      }}
    >
      {/* Decorative full-bleed pixel-art cloud backdrop anchored bottom-left, scaled to crop bottom-right sparkle */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 z-0 h-full min-h-[100vh] overflow-hidden max-md:min-h-0"
        style={{
          maskImage: "linear-gradient(to bottom, transparent 0%, black 42%)",
          WebkitMaskImage:
            "linear-gradient(to bottom, transparent 0%, black 42%)",
        }}
      >
        <div className="absolute bottom-0 left-0 h-[112%] w-[114%]">
          <Image
            src="/assets/footer-cloud.png"
            alt=""
            fill
            sizes="114vw"
            className="object-cover object-left-bottom"
            style={{ imageRendering: "pixelated" }}
          />
        </div>
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(to top, color-mix(in srgb, var(--ink) 52%, transparent) 0%, transparent 58%)",
          }}
        />
      </div>

      {/* Top centred line */}
      <p
        className="relative z-10 text-center text-xs font-medium uppercase"
        style={{
          color: "var(--starlight)",
          fontFamily: "var(--font-display), var(--font-geist-sans), sans-serif",
          letterSpacing: "0.08em",
        }}
      >
        From your city to the cosmos.
      </p>

      {/* Middle third: large centred gooey dot-matrix wordmark */}
      <div className="relative z-10 my-auto flex items-center justify-center py-8">
        <DotWordmark />
      </div>

      {/* Bottom area */}
      <div
        className="relative z-10 flex flex-col gap-10 max-md:gap-8"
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
            <ul className="flex flex-col gap-1.5">
              {COLUMN_ONE.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="inline-block py-0.5 text-sm opacity-90 transition-opacity duration-150 hover:opacity-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--starlight)]"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>

            <ul className="flex flex-col gap-1.5">
              {COLUMN_TWO.map((item) => (
                <li key={item.label}>
                  {item.href ? (
                    <a
                      href={item.href}
                      target={item.external ? "_blank" : undefined}
                      rel={item.external ? "noopener noreferrer" : undefined}
                      className="inline-block py-0.5 text-sm opacity-90 transition-opacity duration-150 hover:opacity-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--starlight)]"
                    >
                      {item.label}
                    </a>
                  ) : (
                    <span className="inline-block py-0.5 text-sm opacity-90">
                      {item.label}
                    </span>
                  )}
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
              className="underline-offset-4 hover:underline"
            >
              Credits
            </Link>
          </p>
        </div>
      </div>
    </footer>
  );
}
