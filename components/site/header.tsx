"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  AnimatePresence,
  motion,
  useAnimationFrame,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from "motion/react";
import { CosmicButton } from "@/components/ui/cosmic-button";

const NAV_LINKS = [
  { label: "Ask", href: "/ask" },
  { label: "Orrery", href: "/orrery" },
  { label: "Orbit Live", href: "/orbit-live" },
  { label: "How it works", href: "/how-it-works" },
  { label: "Credits", href: "/credits" },
] as const;

const REST_DEG_PER_SEC = 360 / 8;
const HOVER_DEG_PER_SEC = 360 / 5.5;

const CHROME_RIM_GRADIENT =
  "linear-gradient(180deg, color-mix(in srgb, var(--starlight) 70%, transparent) 0%, color-mix(in srgb, var(--starlight) 15%, transparent) 50%, color-mix(in srgb, var(--starlight) 50%, transparent) 100%)";

const VERTICAL_GLOSS_GRADIENT =
  "linear-gradient(180deg, color-mix(in srgb, var(--starlight) 8%, transparent) 0%, transparent 50%)";

const RING_MASK_STYLE = {
  mask: "linear-gradient(black 0 0) content-box, linear-gradient(black 0 0)",
  WebkitMask:
    "linear-gradient(black 0 0) content-box, linear-gradient(black 0 0)",
  maskComposite: "exclude",
  WebkitMaskComposite: "xor",
} as const;

/** Renders a 1px chrome rim overlay with top/bottom specular emphasis. */
function ChromeRim({ className = "rounded-full" }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 p-px ${className}`}
      style={{
        background: CHROME_RIM_GRADIENT,
        ...RING_MASK_STYLE,
      }}
    />
  );
}

/** Floating graphite-chrome smoked-glass header matching the KŌTAI reference pill. */
export function Header() {
  const pathname = usePathname();
  const prefersReducedMotion = Boolean(useReducedMotion());

  const [isScrolled, setIsScrolled] = useState(false);
  const [isPillHovered, setIsPillHovered] = useState(false);
  const [isLogoHovered, setIsLogoHovered] = useState(false);
  const [isCtaHovered, setIsCtaHovered] = useState(false);
  const [isCursorVisible, setIsCursorVisible] = useState(false);
  const [hoveredState, setHoveredState] = useState<{
    href: string;
    path: string;
  } | null>(null);
  const [mobileOpenPath, setMobileOpenPath] = useState<string | null>(null);

  const mobileOpen = mobileOpenPath === pathname;
  const hoveredHref =
    hoveredState?.path === pathname ? hoveredState.href : null;

  const headerRef = useRef<HTMLElement | null>(null);
  const pillRef = useRef<HTMLDivElement | null>(null);
  const isPillHoveredRef = useRef(false);
  // Phones and touch screens keep the rim static: the travelling sheen repaints
  // a conic gradient every frame, which costs battery for little gain there.
  const staticSheenRef = useRef(false);

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 767px), (pointer: coarse)");
    const sync = () => {
      staticSheenRef.current = mq.matches;
    };
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  const sheenAngle = useMotionValue(0);
  const cursorX = useMotionValue(0);
  const smoothCursorX = useSpring(cursorX, {
    stiffness: 260,
    damping: 30,
    mass: 0.45,
  });
  const spotlightLeft = useTransform(smoothCursorX, (x) => x - 110);

  useEffect(() => {
    isPillHoveredRef.current = isPillHovered;
  }, [isPillHovered]);

  // Subtle ~8s travelling liquid-metal sheen around the pill rim.
  useAnimationFrame((_, delta) => {
    if (prefersReducedMotion || staticSheenRef.current) return;
    const speed = isPillHoveredRef.current
      ? HOVER_DEG_PER_SEC
      : REST_DEG_PER_SEC;
    sheenAngle.set((sheenAngle.get() + (delta / 1000) * speed) % 360);
  });

  const sheenBackground = useTransform(
    sheenAngle,
    (angle) =>
      `conic-gradient(from ${angle}deg at 50% 50%, transparent 0deg, color-mix(in srgb, var(--starlight) 90%, transparent) 24deg, color-mix(in srgb, var(--starlight) 35%, transparent) 48deg, transparent 84deg, transparent 180deg, color-mix(in srgb, var(--starlight) 65%, transparent) 206deg, transparent 244deg, transparent 360deg)`
  );

  // Track scroll past 40px.
  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 40);
    };
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Lock body scroll and close on Escape / outside tap while mobile menu is open.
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

  const handlePillMouseMove = (event: React.MouseEvent<HTMLDivElement>) => {
    if (prefersReducedMotion || !pillRef.current) return;
    const rect = pillRef.current.getBoundingClientRect();
    cursorX.set(event.clientX - rect.left);
    if (!isCursorVisible) setIsCursorVisible(true);
  };

  const activeHref =
    NAV_LINKS.find((link) => link.href === pathname)?.href ?? null;
  const highlightedHref = hoveredHref ?? activeHref;

  // Pill background: slightly translucent --ink at 70% with 12px blur.
  const glassBackground = "color-mix(in srgb, var(--ink) 70%, transparent)";
  const pillShadow =
    "0 0 0 1px color-mix(in srgb, var(--ink) 18%, transparent), 0 20px 48px color-mix(in srgb, var(--ink) 25%, transparent), 0 4px 16px color-mix(in srgb, var(--ink) 18%, transparent)";

  const transitionEaseClass = prefersReducedMotion
    ? ""
    : "transition-[background-color,opacity,transform] duration-200 ease-out";

  return (
    <header
      ref={headerRef}
      className="font-sans pointer-events-none fixed inset-x-0 top-[max(1.25rem,calc(env(safe-area-inset-top)+0.5rem))] z-50 flex justify-center px-4 max-md:px-3"
    >
      {/* Mobile full-screen menu (< 768px). It sits outside the scaling pill
          wrapper so `fixed` is measured from the viewport, and before it in the
          DOM so the pill (with the close button) stays on top. */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            id="header-mobile-menu"
            data-lenis-prevent
            initial={prefersReducedMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{
              opacity: 0,
              transition: { duration: prefersReducedMotion ? 0 : 0.16 },
            }}
            transition={
              prefersReducedMotion ? { duration: 0 } : { duration: 0.22 }
            }
            className="pointer-events-auto fixed inset-0 flex flex-col overflow-y-auto overscroll-contain px-6 pt-[calc(env(safe-area-inset-top)+6.5rem)] pb-[calc(env(safe-area-inset-bottom)+1.75rem)] md:hidden"
            style={{
              backgroundColor: "color-mix(in srgb, var(--ink) 94%, transparent)",
              backdropFilter: "blur(20px) saturate(140%)",
              WebkitBackdropFilter: "blur(20px) saturate(140%)",
              color: "var(--starlight)",
            }}
          >
            <nav aria-label="Main" className="flex flex-1 flex-col">
              <ul className="flex flex-col">
                {NAV_LINKS.map((link, index) => {
                  const isActive = pathname === link.href;
                  return (
                    <motion.li
                      key={link.href}
                      initial={
                        prefersReducedMotion ? false : { opacity: 0, y: 14 }
                      }
                      animate={{ opacity: 1, y: 0 }}
                      transition={
                        prefersReducedMotion
                          ? { duration: 0 }
                          : {
                              duration: 0.32,
                              delay: 0.04 + index * 0.045,
                              ease: [0.16, 1, 0.3, 1],
                            }
                      }
                      className="border-b"
                      style={{
                        borderColor:
                          "color-mix(in srgb, var(--starlight) 12%, transparent)",
                      }}
                    >
                      <Link
                        href={link.href}
                        aria-current={isActive ? "page" : undefined}
                        onClick={() => setMobileOpenPath(null)}
                        className="flex min-h-16 items-center gap-4 py-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--starlight)] active:opacity-70"
                        style={{
                          color: isActive
                            ? "var(--starlight)"
                            : "color-mix(in srgb, var(--starlight) 78%, transparent)",
                        }}
                      >
                        <span
                          aria-hidden="true"
                          className="w-6 shrink-0 text-[12px] font-medium tracking-[0.12em] tabular-nums"
                          style={{
                            color: isActive
                              ? "var(--twilight-lilac)"
                              : "var(--lavender)",
                          }}
                        >
                          {String(index + 1).padStart(2, "0")}
                        </span>
                        <span
                          className="flex-1 text-[clamp(26px,8vw,34px)] leading-none tracking-[0.02em]"
                          style={{
                            fontFamily:
                              "var(--font-display), var(--font-geist-sans), sans-serif",
                          }}
                        >
                          {link.label}
                        </span>
                        <span aria-hidden="true" className="text-[18px] opacity-60">
                          →
                        </span>
                      </Link>
                    </motion.li>
                  );
                })}
              </ul>

              <motion.div
                className="mt-auto pt-10"
                initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={
                  prefersReducedMotion
                    ? { duration: 0 }
                    : {
                        duration: 0.32,
                        delay: 0.04 + NAV_LINKS.length * 0.045,
                        ease: [0.16, 1, 0.3, 1],
                      }
                }
              >
                <Link
                  href="/explore"
                  aria-current={pathname === "/explore" ? "page" : undefined}
                  onClick={() => setMobileOpenPath(null)}
                  className="relative inline-flex h-14 w-full items-center justify-center gap-1.5 rounded-full px-[18px] text-[16px] font-medium transition-colors duration-150 active:bg-[color-mix(in_srgb,var(--starlight)_10%,transparent)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--starlight)] motion-reduce:transition-none"
                  style={{
                    backgroundColor:
                      "color-mix(in srgb, var(--violet) 22%, transparent)",
                    color: "var(--starlight)",
                  }}
                >
                  <ChromeRim className="rounded-full" />
                  <span>Start exploring</span>
                  <span aria-hidden="true">↗</span>
                </Link>
              </motion.div>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>

      <motion.div
        className="pointer-events-auto w-full max-w-[1280px] origin-top"
        animate={{
          scale: !prefersReducedMotion && isScrolled ? 0.94 : 1,
        }}
        transition={
          prefersReducedMotion
            ? { duration: 0 }
            : { duration: 0.25, ease: [0.16, 1, 0.3, 1] }
        }
      >
        <div
          ref={pillRef}
          onMouseEnter={() => setIsPillHovered(true)}
          onMouseMove={handlePillMouseMove}
          onMouseLeave={() => {
            setIsPillHovered(false);
            setIsCursorVisible(false);
          }}
          className={`relative flex h-[56px] items-center justify-between gap-4 overflow-hidden rounded-full bg-[color-mix(in_srgb,var(--ink)_98%,transparent)] px-2 md:h-[60px] md:bg-[var(--pill-bg)] md:px-2.5 ${transitionEaseClass}`}
          style={
            {
              "--pill-bg": glassBackground,
              backdropFilter: "blur(12px)",
              WebkitBackdropFilter: "blur(12px)",
              color: "var(--starlight)",
              boxShadow: pillShadow,
            } as CSSProperties
          }
        >
          {/* Subtle top-to-middle vertical gloss */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-full"
            style={{ background: VERTICAL_GLOSS_GRADIENT }}
          />

          {/* Cursor-following soft radial highlight inside pill */}
          {!prefersReducedMotion && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 overflow-hidden rounded-full"
            >
              <motion.div
                className="absolute top-1/2 h-[220px] w-[220px] -translate-y-1/2 rounded-full transition-opacity duration-200 ease-out"
                style={{
                  left: spotlightLeft,
                  opacity: isCursorVisible ? 1 : 0,
                  background:
                    "radial-gradient(circle, color-mix(in srgb, var(--starlight) 10%, transparent) 0%, transparent 70%)",
                }}
              />
            </div>
          )}

          {/* Static polished chrome rim */}
          <ChromeRim className="rounded-full" />

          {/* Subtle travelling liquid-metal sheen (max 35% opacity, ~8s loop) */}
          {!prefersReducedMotion && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 rounded-full p-px transition-opacity duration-300"
              style={{
                opacity: isPillHovered ? 0.35 : 0.22,
                ...RING_MASK_STYLE,
              }}
            >
              <motion.div
                className="h-full w-full rounded-full"
                style={{ background: sheenBackground }}
              />
            </div>
          )}

          {/* Left: 40px chrome-ring circle with 2x2 gooey dot mark + KŌTAI wordmark */}
          <Link
            href="/"
            aria-current={pathname === "/" ? "page" : undefined}
            onMouseEnter={() => setIsLogoHovered(true)}
            onMouseLeave={() => setIsLogoHovered(false)}
            className="relative z-10 inline-flex shrink-0 items-center gap-3 rounded-full pr-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--starlight)]"
          >
            <span
              className="relative inline-flex h-10 w-10 items-center justify-center rounded-full"
              style={{
                backgroundColor:
                  "color-mix(in srgb, var(--ink) 86%, transparent)",
                boxShadow:
                  "inset 0 1px 1px color-mix(in srgb, var(--starlight) 18%, transparent)",
              }}
            >
              <ChromeRim className="rounded-full" />
              <motion.span
                aria-hidden="true"
                className="inline-flex items-center justify-center"
                animate={{
                  rotate: !prefersReducedMotion && isLogoHovered ? 90 : 0,
                }}
                transition={
                  prefersReducedMotion
                    ? { duration: 0 }
                    : { type: "spring", stiffness: 320, damping: 22 }
                }
              >
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 32 32"
                  aria-hidden="true"
                >
                  <defs>
                    <filter
                      id="goo-mark-header"
                      colorInterpolationFilters="sRGB"
                    >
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
                      <feComposite
                        in="SourceGraphic"
                        in2="goo"
                        operator="atop"
                      />
                    </filter>
                  </defs>
                  <g filter="url(#goo-mark-header)">
                    <circle cx="10" cy="10" r="6.2" fill="var(--starlight)" />
                    <circle cx="22" cy="10" r="6.2" fill="var(--starlight)" />
                    <circle cx="10" cy="22" r="6.2" fill="var(--starlight)" />
                    <circle cx="22" cy="22" r="6.2" fill="var(--starlight)" />
                  </g>
                </svg>
              </motion.span>
            </span>

            <span
              className="text-[17px] leading-none font-semibold tracking-[0.04em]"
              style={{
                fontFamily: "var(--font-display), var(--font-geist-sans), sans-serif",
                color: "var(--starlight)",
              }}
            >
              KŌTAI
            </span>
          </Link>

          {/* Middle: desktop links with sliding 12x1.5px dash */}
          <nav
            aria-label="Main"
            onMouseLeave={() => setHoveredState(null)}
            className="relative z-10 hidden min-w-0 items-center gap-1 md:flex lg:gap-5 xl:gap-8"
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
                  className="relative inline-flex flex-col items-center px-2 py-2 text-[14px] leading-none lg:px-3.5 lg:text-[15px] font-medium whitespace-nowrap transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--starlight)]"
                  style={{
                    // 70% opacity guarantees >= 4.5:1 contrast over 70% --ink smoked glass.
                    color:
                      isActive || isHighlighted
                        ? "var(--starlight)"
                        : "color-mix(in srgb, var(--starlight) 70%, transparent)",
                  }}
                >
                  <span>{link.label}</span>
                  {isHighlighted &&
                    (prefersReducedMotion ? (
                      <span
                        aria-hidden="true"
                        className="absolute bottom-0.5 h-[1.5px] w-3 rounded-full"
                        style={{ backgroundColor: "var(--starlight)" }}
                      />
                    ) : (
                      <motion.span
                        layoutId="header-nav-dash"
                        aria-hidden="true"
                        className="absolute bottom-0.5 h-[1.5px] w-3 rounded-full"
                        style={{ backgroundColor: "var(--starlight)" }}
                        transition={{
                          type: "spring",
                          stiffness: 400,
                          damping: 30,
                        }}
                      />
                    ))}
                </Link>
              );
            })}
          </nav>

          {/* Right: desktop cosmic CTA pill */}
          <CosmicButton
            href="/explore"
            variant="primary"
            ariaCurrent={pathname === "/explore" ? "page" : undefined}
            className="relative z-10 hidden h-10 shrink-0 max-md:hidden md:inline-flex"
          >
            <span className="text-[14px] lg:text-[15px]">Start exploring</span>
            <span aria-hidden="true" className="text-[14px]">
              ↗
            </span>
          </CosmicButton>

          {/* Mobile menu toggle (< 768px): 40px chrome-ring circle with morphing 2-line -> X */}
          <button
            type="button"
            aria-expanded={mobileOpen}
            aria-controls="header-mobile-menu"
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            onClick={() =>
              setMobileOpenPath((prev) => (prev === pathname ? null : pathname))
            }
            className="relative z-10 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--starlight)] md:hidden"
            style={{
              backgroundColor: mobileOpen
                ? "color-mix(in srgb, var(--starlight) 10%, transparent)"
                : "transparent",
            }}
          >
            <ChromeRim className="rounded-full" />
            <span
              aria-hidden="true"
              className="relative flex h-3.5 w-4 flex-col items-center justify-center"
            >
              <motion.span
                className="absolute h-[1.5px] w-4 rounded-full"
                style={{ backgroundColor: "var(--starlight)" }}
                animate={
                  mobileOpen
                    ? { y: 0, rotate: 45 }
                    : { y: -3, rotate: 0 }
                }
                transition={
                  prefersReducedMotion
                    ? { duration: 0 }
                    : { duration: 0.2, ease: [0.16, 1, 0.3, 1] }
                }
              />
              <motion.span
                className="absolute h-[1.5px] w-4 rounded-full"
                style={{ backgroundColor: "var(--starlight)" }}
                animate={
                  mobileOpen
                    ? { y: 0, rotate: -45 }
                    : { y: 3, rotate: 0 }
                }
                transition={
                  prefersReducedMotion
                    ? { duration: 0 }
                    : { duration: 0.2, ease: [0.16, 1, 0.3, 1] }
                }
              />
            </span>
          </button>
        </div>

      </motion.div>
    </header>
  );
}
