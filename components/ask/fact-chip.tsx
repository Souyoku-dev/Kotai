"use client";

import { useEffect, useId, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import type { Fact } from "@/lib/mock/ask";

type FactChipProps = {
  fact: Fact;
};

export function FactChip({ fact }: FactChipProps) {
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef<HTMLSpanElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const dialogId = useId();
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    if (!open) return;

    function handleClickOutside(event: MouseEvent) {
      if (
        wrapperRef.current &&
        !wrapperRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  const displayText = fact.unit ? `${fact.value} ${fact.unit}` : fact.value;

  return (
    <span ref={wrapperRef} className="relative inline-block">
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls={open ? dialogId : undefined}
        onClick={() => setOpen((prev) => !prev)}
        className="font-mono cursor-pointer rounded-sm border-b border-dotted px-0.5 text-[0.95em] transition-opacity hover:opacity-85 focus-visible:outline-2 focus-visible:outline-offset-2"
        style={{
          borderColor: "var(--twilight-lilac)",
          color: "var(--starlight)",
          outlineColor: "var(--twilight-lilac)",
        }}
      >
        {displayText}
      </button>

      <AnimatePresence>
        {open ? (
          <motion.span
            id={dialogId}
            role="dialog"
            aria-label={fact.label}
            initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 6 }}
            animate={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 4 }}
            transition={{ duration: prefersReducedMotion ? 0 : 0.16 }}
            className="absolute bottom-full left-1/2 z-30 mb-2 block w-[260px] -translate-x-1/2 rounded-xl border p-3 text-left shadow-lg backdrop-blur-md"
            style={{
              backgroundColor: "color-mix(in srgb, var(--ink) 92%, var(--dusk-blue))",
              borderColor: "color-mix(in srgb, var(--twilight-lilac) 35%, transparent)",
              color: "var(--starlight)",
            }}
          >
            <span
              className="font-mono block text-[10px] tracking-[0.16em] uppercase"
              style={{ color: "var(--twilight-lilac)" }}
            >
              {fact.label}
            </span>

            <span className="mt-1 block font-mono text-base font-medium">
              {fact.value}
              {fact.unit ? (
                <span
                  className="ml-1 text-xs font-normal"
                  style={{ color: "color-mix(in srgb, var(--starlight) 75%, transparent)" }}
                >
                  {fact.unit}
                </span>
              ) : null}
            </span>

            <span
              className="mt-2 block text-xs leading-snug"
              style={{ color: "color-mix(in srgb, var(--starlight) 82%, transparent)" }}
            >
              Source:{" "}
              <a
                href={fact.url}
                target="_blank"
                rel="noopener noreferrer"
                className="underline decoration-dotted underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2"
                style={{
                  color: "var(--twilight-lilac)",
                  outlineColor: "var(--twilight-lilac)",
                }}
              >
                {fact.source} ↗
              </a>
            </span>

            <span
              className="mt-1.5 block font-mono text-[10px]"
              style={{ color: "color-mix(in srgb, var(--starlight) 60%, transparent)" }}
            >
              Fetched: {fact.fetchedAt}
            </span>
          </motion.span>
        ) : null}
      </AnimatePresence>
    </span>
  );
}
