"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";

const NAV_LINKS = [
  { label: "Demo", href: "/demo" },
  { label: "How it works", href: "/how-it-works" },
  { label: "Network", href: "/network" },
  { label: "Mission Control", href: "/agents" },
  { label: "Credits", href: "/credits" },
] as const;

/** Thin square-edged Orbital Instrument navigation bar. */
export function Header() {
  const pathname = usePathname();
  const prefersReducedMotion = Boolean(useReducedMotion());

  const [hoveredState, setHoveredState] = useState<{
    href: string;
    path: string;
  } | null>(null);
  const [mobileOpenPath, setMobileOpenPath] = useState<string | null>(null);
  const [isCtaHovered, setIsCtaHovered] = useState(false);

  const mobileOpen = mobileOpenPath === pathname;
  const hoveredHref =
    hoveredState?.path === pathname ? hoveredState.href : null;
  const headerRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!mobileOpen) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMobileOpenPath(null);
      }
    };

    const onPointerDown = (event: PointerEvent) => {
      if (
        headerRef.current &&
        event.target instanceof Node &&
        !headerRef.current.contains(event.target)
      ) {
        setMobileOpenPath(null);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("pointerdown", onPointerDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("pointerdown", onPointerDown);
    };
  }, [mobileOpen]);

  const activeHref =
    NAV_LINKS.find((link) => link.href === pathname)?.href ?? null;
  const highlightedHref = hoveredHref ?? activeHref;

  return (
    <header
      ref={headerRef}
      className="fixed inset-x-0 top-0 z-50 border-b"
      style={{
        borderColor: "color-mix(in srgb, var(--starlight) 15%, transparent)",
        backgroundColor: "color-mix(in srgb, var(--ink) 28%, transparent)",
        backdropFilter: "blur(14px)",
        WebkitBackdropFilter: "blur(14px)",
        color: "var(--starlight)",
      }}
    >
      <div className="mx-auto flex h-14 max-w-[1440px] items-center justify-between gap-6 px-6">
        {/* Left: compact 2x2 mark + KŌTAI wordmark */}
        <Link
          href="/"
          aria-current={pathname === "/" ? "page" : undefined}
          className="inline-flex shrink-0 items-center gap-3 focus-visible:outline-1 focus-visible:outline-offset-4 focus-visible:outline-[var(--starlight)]"
        >
          <svg width="16" height="16" viewBox="0 0 32 32" aria-hidden="true">
            <rect x="3" y="3" width="11" height="11" fill="var(--starlight)" />
            <rect x="18" y="3" width="11" height="11" fill="var(--starlight)" />
            <rect x="3" y="18" width="11" height="11" fill="var(--starlight)" />
            <rect x="18" y="18" width="11" height="11" fill="var(--starlight)" />
          </svg>
          {/* TODO: Apply Nasalization font to hero KŌTAI wordmark when added. */}
          <span className="font-mono text-[13px] font-medium tracking-[0.22em] uppercase">
            KŌTAI
          </span>
        </Link>

        {/* Middle: Geist Mono uppercase nav links with sliding underline dash */}
        <nav
          aria-label="Main"
          onMouseLeave={() => setHoveredState(null)}
          className="hidden items-center gap-1 md:flex"
        >
          {NAV_LINKS.map((link) => {
            const isActive = pathname === link.href;
            const isHighlighted = highlightedHref === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={isActive ? "page" : undefined}
                onMouseEnter={() =>
                  setHoveredState({ href: link.href, path: pathname })
                }
                onFocus={() =>
                  setHoveredState({ href: link.href, path: pathname })
                }
                onBlur={() => setHoveredState(null)}
                className="relative inline-flex flex-col items-center px-3.5 py-2 font-mono text-[11px] leading-none uppercase tracking-[0.18em] whitespace-nowrap transition-colors duration-150 focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-[var(--starlight)]"
                style={{
                  color:
                    isActive || isHighlighted
                      ? "var(--starlight)"
                      : "color-mix(in srgb, var(--starlight) 65%, transparent)",
                }}
              >
                <span>{link.label}</span>
                {isHighlighted &&
                  (prefersReducedMotion ? (
                    <span
                      aria-hidden="true"
                      className="absolute bottom-0 h-px w-4"
                      style={{ backgroundColor: "var(--starlight)" }}
                    />
                  ) : (
                    <motion.span
                      layoutId="header-nav-dash"
                      aria-hidden="true"
                      className="absolute bottom-0 h-px w-4"
                      style={{ backgroundColor: "var(--starlight)" }}
                      transition={{
                        type: "spring",
                        stiffness: 420,
                        damping: 32,
                      }}
                    />
                  ))}
              </Link>
            );
          })}
        </nav>

        {/* Right: square hairline outline CTA */}
        <Link
          href="/connect"
          aria-current={pathname === "/connect" ? "page" : undefined}
          onMouseEnter={() => setIsCtaHovered(true)}
          onMouseLeave={() => setIsCtaHovered(false)}
          className="hidden h-9 shrink-0 items-center gap-2 rounded-none border px-4 font-mono text-[11px] leading-none uppercase tracking-[0.18em] whitespace-nowrap transition-colors duration-150 focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-[var(--starlight)] md:inline-flex"
          style={{
            borderColor: isCtaHovered
              ? "var(--starlight)"
              : "color-mix(in srgb, var(--starlight) 28%, transparent)",
            backgroundColor: isCtaHovered
              ? "color-mix(in srgb, var(--starlight) 8%, transparent)"
              : "transparent",
            color: "var(--starlight)",
          }}
        >
          <span>Start exploring</span>
          <span
            aria-hidden="true"
            className={
              prefersReducedMotion
                ? "inline-block"
                : "inline-block transition-transform duration-150 ease-out"
            }
            style={{
              transform:
                !prefersReducedMotion && isCtaHovered
                  ? "translate(2px, -2px)"
                  : "translate(0px, 0px)",
            }}
          >
            ↗
          </span>
        </Link>

        {/* Mobile menu toggle (< 768px) */}
        <button
          type="button"
          aria-expanded={mobileOpen}
          aria-controls="header-mobile-menu"
          aria-label={mobileOpen ? "Close menu" : "Open menu"}
          onClick={() =>
            setMobileOpenPath((prev) => (prev === pathname ? null : pathname))
          }
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-none border focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-[var(--starlight)] md:hidden"
          style={{
            borderColor: "color-mix(in srgb, var(--starlight) 22%, transparent)",
          }}
        >
          <span className="flex flex-col gap-1.5" aria-hidden="true">
            <span
              className="block h-px w-4 transition-transform duration-150"
              style={{
                backgroundColor: "var(--starlight)",
                transform: mobileOpen
                  ? "translateY(3.5px) rotate(45deg)"
                  : "none",
              }}
            />
            <span
              className="block h-px w-4 transition-transform duration-150"
              style={{
                backgroundColor: "var(--starlight)",
                transform: mobileOpen
                  ? "translateY(-3.5px) rotate(-45deg)"
                  : "none",
              }}
            />
          </span>
        </button>
      </div>

      {/* Mobile menu drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.nav
            id="header-mobile-menu"
            aria-label="Main"
            initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
            transition={{ duration: prefersReducedMotion ? 0 : 0.18 }}
            className="border-t px-6 py-6 md:hidden"
            style={{
              borderColor: "color-mix(in srgb, var(--starlight) 15%, transparent)",
              backgroundColor: "color-mix(in srgb, var(--ink) 88%, transparent)",
            }}
          >
            <div className="flex flex-col gap-4">
              {NAV_LINKS.map((link) => {
                const isActive = pathname === link.href;
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    aria-current={isActive ? "page" : undefined}
                    onClick={() => setMobileOpenPath(null)}
                    className="font-mono text-xs uppercase tracking-[0.18em]"
                    style={{
                      color: isActive
                        ? "var(--starlight)"
                        : "color-mix(in srgb, var(--starlight) 70%, transparent)",
                    }}
                  >
                    {link.label}
                  </Link>
                );
              })}
              <Link
                href="/connect"
                onClick={() => setMobileOpenPath(null)}
                className="mt-2 inline-flex h-10 w-fit items-center gap-2 rounded-none border px-4 font-mono text-xs uppercase tracking-[0.18em]"
                style={{
                  borderColor: "color-mix(in srgb, var(--starlight) 35%, transparent)",
                  color: "var(--starlight)",
                }}
              >
                <span>Start exploring</span>
                <span aria-hidden="true">↗</span>
              </Link>
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
