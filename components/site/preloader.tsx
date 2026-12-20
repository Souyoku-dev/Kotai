"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";

const SESSION_KEY = "kotai_preloader_seen";

export function Preloader() {
  const prefersReducedMotion = useReducedMotion();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    try {
      if (window.sessionStorage.getItem(SESSION_KEY) === "1") {
        return;
      }
      window.sessionStorage.setItem(SESSION_KEY, "1");
    } catch {
      return;
    }

    const showId = window.setTimeout(() => {
      setVisible(true);
    }, 0);

    const hideAfterMs = prefersReducedMotion ? 400 : 1100;
    const hideId = window.setTimeout(() => {
      setVisible(false);
    }, hideAfterMs);

    return () => {
      window.clearTimeout(showId);
      window.clearTimeout(hideId);
    };
  }, [prefersReducedMotion]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          role="status"
          aria-label="Loading KŌTAI"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: prefersReducedMotion ? 0.15 : 0.35 }}
          className="fixed inset-0 z-[100] flex items-center justify-center"
          style={{ backgroundColor: "var(--ink)" }}
        >
          <div className="relative flex h-44 w-44 items-center justify-center">
            {!prefersReducedMotion && (
              <svg
                aria-hidden="true"
                viewBox="0 0 120 120"
                className="absolute inset-0 h-full w-full -rotate-90"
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
                  transition={{ duration: 0.95, ease: [0.22, 1, 0.36, 1] }}
                />
              </svg>
            )}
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
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
