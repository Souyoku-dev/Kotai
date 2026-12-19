"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useMotionValueEvent, useScroll, useSpring, useVelocity } from "motion/react";

const SpineScene = dynamic(() => import("@/components/site/spine-scene"), {
  ssr: false,
});

const LEVELS = [
  {
    code: "001",
    label: "MY CITY",
    desc: "Air, heat and sky conditions right where you stand.",
  },
  {
    code: "002",
    label: "INDIA",
    desc: "Monsoon shifts, heatwaves and regional satellite context.",
  },
  {
    code: "003",
    label: "EARTH",
    desc: "Open wildfires, oceans, ice and planetary vital signs.",
  },
  {
    code: "004",
    label: "ORBIT",
    desc: "Live ISS velocity, launches and near-Earth objects.",
  },
  {
    code: "005",
    label: "DEEP SPACE",
    desc: "Solar weather, exoplanets and deep-sky archives.",
  },
] as const;

export function SpineSection() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const pointerRef = useRef({ x: 0, y: 0 });
  const scrollProgressRef = useRef(0);
  const scrollVelocityRef = useRef(0);
  const [isVisible, setIsVisible] = useState(true);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [activeLevel, setActiveLevel] = useState(0);
  const [showHero, setShowHero] = useState(true);

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start start", "end end"],
  });

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 80,
    damping: 25,
  });

  const scrollVelocity = useVelocity(scrollYProgress);

  useMotionValueEvent(smoothProgress, "change", (latest) => {
    scrollProgressRef.current = latest;
    const nextIdx = Math.min(LEVELS.length - 1, Math.max(0, Math.floor(latest * LEVELS.length)));
    setActiveLevel((prev) => (prev === nextIdx ? prev : nextIdx));
    const heroVisible = latest < 0.14;
    setShowHero((prev) => (prev === heroVisible ? prev : heroVisible));
  });

  useMotionValueEvent(scrollVelocity, "change", (latest) => {
    scrollVelocityRef.current = latest;
  });

  useEffect(() => {
    const mqMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const mqMobile = window.matchMedia("(max-width: 767px)");
    const update = () => {
      setReducedMotion(mqMotion.matches);
      setIsMobile(mqMobile.matches);
    };
    update();
    mqMotion.addEventListener("change", update);
    mqMobile.addEventListener("change", update);
    return () => {
      mqMotion.removeEventListener("change", update);
      mqMobile.removeEventListener("change", update);
    };
  }, []);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsVisible(entry.isIntersecting);
      },
      { threshold: 0.01 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  function handlePointerMove(e: React.PointerEvent<HTMLElement>) {
    if (reducedMotion) return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    pointerRef.current = {
      x: ((e.clientX - rect.left) / rect.width) * 2 - 1,
      y: ((e.clientY - rect.top) / rect.height) * 2 - 1,
    };
  }

  function handlePointerLeave() {
    pointerRef.current = { x: 0, y: 0 };
  }

  return (
    <section
      ref={sectionRef}
      aria-label="Kōtai spine"
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className={
        reducedMotion
          ? "relative h-[100svh] w-full bg-transparent"
          : "relative h-[300svh] w-full bg-transparent max-md:h-[240svh]"
      }
    >
      <div className="sticky top-0 h-[100svh] w-full overflow-hidden">
        {/* 3D spine canvas with soft top/bottom mask fade */}
        <div
          className="h-full w-full"
          style={{
            maskImage:
              "linear-gradient(to bottom, transparent 0%, black 14%, black 86%, transparent 100%)",
            WebkitMaskImage:
              "linear-gradient(to bottom, transparent 0%, black 14%, black 86%, transparent 100%)",
          }}
        >
          <SpineScene
            isVisible={isVisible}
            reducedMotion={reducedMotion}
            isMobile={isMobile}
            scrollProgressRef={scrollProgressRef}
            scrollVelocityRef={scrollVelocityRef}
            pointerRef={pointerRef}
          />
        </div>

        {/* Hero overlay (first screen, over top of spine) */}
        <div
          className={`pointer-events-none absolute inset-0 z-10 mx-auto flex max-w-[1440px] flex-col justify-center px-6 md:px-14 ${
            reducedMotion ? "" : "transition-opacity duration-300"
          }`}
          style={{
            opacity: showHero ? 1 : 0,
          }}
        >
          <div className="max-w-[680px]">
            <p
              className="mb-5 font-mono text-[11px] uppercase tracking-[0.22em]"
              style={{
                color: "color-mix(in srgb, var(--starlight) 70%, transparent)",
              }}
            >
              001 · KŌTAI
            </p>
            <h1
              className="font-medium"
              style={{ color: "var(--starlight)" }}
            >
              From your city to the cosmos.
            </h1>
            <p
              className="mt-6 max-w-[520px] text-[16px] leading-relaxed md:text-[17px]"
              style={{
                color: "color-mix(in srgb, var(--starlight) 80%, transparent)",
              }}
            >
              An AI team that turns NASA and ISRO data into answers you can trust.
              Every number, verified.
            </p>
            <div className="pointer-events-auto mt-9 flex flex-wrap items-center gap-3">
              <Link
                href="/agents"
                className="inline-flex h-11 items-center gap-2 rounded-none border px-6 font-mono text-[11px] uppercase tracking-[0.18em] transition-colors duration-150 focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-[var(--starlight)]"
                style={{
                  borderColor: "var(--starlight)",
                  backgroundColor: "var(--starlight)",
                  color: "var(--ink)",
                }}
              >
                <span>Ask KŌTAI</span>
                <span aria-hidden="true">↗</span>
              </Link>
              <Link
                href="/agents"
                className="inline-flex h-11 items-center rounded-none border px-6 font-mono text-[11px] uppercase tracking-[0.18em] transition-colors duration-150 hover:bg-[color-mix(in_srgb,var(--starlight)_8%,transparent)] focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-[var(--starlight)]"
                style={{
                  borderColor: "color-mix(in srgb, var(--starlight) 28%, transparent)",
                  color: "var(--starlight)",
                }}
              >
                Watch the agents
              </Link>
            </div>
          </div>
        </div>

        {/* Fixed left-side numbered scroll index (visible after hero scrolls away) */}
        <aside
          aria-label="Zoom levels"
          className={`pointer-events-none absolute top-1/2 left-6 z-10 hidden -translate-y-1/2 flex-col gap-3 md:left-14 md:flex ${
            reducedMotion ? "" : "transition-opacity duration-300"
          }`}
          style={{
            opacity: showHero ? 0 : 1,
          }}
        >
          {LEVELS.map((lvl, idx) => {
            const isActive = idx === activeLevel;
            return (
              <div key={lvl.code} className="max-w-[260px]">
                <div
                  className="flex items-center gap-2.5 font-mono text-[11px] uppercase tracking-[0.18em]"
                  style={{
                    color: isActive
                      ? "var(--starlight)"
                      : "color-mix(in srgb, var(--starlight) 40%, transparent)",
                  }}
                >
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="inline-block h-px w-4 shrink-0"
                      style={{ backgroundColor: "var(--starlight)" }}
                    />
                  )}
                  <span>
                    {lvl.code} {lvl.label}
                  </span>
                </div>
                {isActive && (
                  <p
                    className="mt-1.5 pl-[26px] text-[13px] leading-snug"
                    style={{
                      color: "color-mix(in srgb, var(--starlight) 78%, transparent)",
                    }}
                  >
                    {lvl.desc}
                  </p>
                )}
              </div>
            );
          })}
        </aside>
      </div>
    </section>
  );
}
