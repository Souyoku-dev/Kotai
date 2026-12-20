"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { markPreloaded } from "@/components/site/preloader-signal";

// About 900 ms on screen, then a short fade. The CSS fallback in globals.css
// (.preloader-cap) hides it by 1.5 s even if JavaScript is slow or fails.
const SHOW_MS = 900;
const SHOW_MS_REDUCED = 300;
const EASE_OUT = [0.22, 1, 0.36, 1] as const;

/**
 * Shown on every full page load. It is mounted once in the root layout and
 * starts visible in the server HTML, so it covers the first paint; client-side
 * navigations keep the same instance and never show it again.
 */
export function Preloader() {
  const prefersReducedMotion = useReducedMotion();
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const hideId = window.setTimeout(
      () => setVisible(false),
      prefersReducedMotion ? SHOW_MS_REDUCED : SHOW_MS
    );
    return () => window.clearTimeout(hideId);
  }, [prefersReducedMotion]);

  return (
    <AnimatePresence onExitComplete={markPreloaded}>
      {visible && (
        <motion.div
          key="preloader"
          role="status"
          aria-label="Loading KŌTAI"
          initial={false}
          exit={{ opacity: 0 }}
          transition={{
            duration: prefersReducedMotion ? 0.15 : 0.4,
            ease: EASE_OUT,
          }}
          className="preloader-cap fixed inset-0 z-[100] flex items-center justify-center"
          style={{ backgroundColor: "var(--ink)" }}
        >
          <motion.div
            // The entry fade and scale is CSS (.preloader-mark), so it plays
            // from the first paint, before scripts load. Motion handles the exit.
            className="preloader-mark relative flex h-44 w-44 items-center justify-center"
            initial={false}
            exit={prefersReducedMotion ? undefined : { opacity: 0, scale: 1.06 }}
            transition={{ duration: 0.4, ease: EASE_OUT }}
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 120 120"
              className="absolute inset-0 h-full w-full -rotate-90 motion-reduce:hidden"
            >
              <motion.circle
                cx="60"
                cy="60"
                r="54"
                fill="none"
                stroke="var(--twilight-lilac)"
                strokeWidth="1.25"
                strokeLinecap="round"
                initial={{ pathLength: 0, opacity: 0.9 }}
                animate={{ pathLength: 1, opacity: 1 }}
                transition={{ duration: 0.8, ease: EASE_OUT }}
              />
            </svg>
            <span
              className="text-xl tracking-[0.14em] uppercase"
              style={{
                fontFamily:
                  "var(--font-display), var(--font-geist-sans), sans-serif",
                color: "var(--starlight)",
              }}
            >
              KŌTAI
            </span>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
