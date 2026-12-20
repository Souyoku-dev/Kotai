"use client";

// Charts under an answer: a compact row of preview tiles. A tile opens the
// chart full screen in an overlay that sits above the navbar and the chat box.
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import type { Chart } from "@/lib/agents/charter";
import { ChartPreview, ChartView } from "./chart-views";

const muted = (pct: number) => `color-mix(in srgb, var(--starlight) ${pct}%, transparent)`;

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--twilight-lilac)]";

// ---------- overlay ----------

function ChartOverlay({
  charts,
  index,
  onIndex,
  onClose,
}: {
  charts: Chart[];
  index: number;
  onIndex: (i: number) => void;
  onClose: () => void;
}) {
  const reduced = useReducedMotion() ?? false;
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const many = charts.length > 1;
  const chart = charts[index];

  const go = useCallback(
    (step: number) => onIndex((index + step + charts.length) % charts.length),
    [index, charts.length, onIndex]
  );

  // Esc closes, arrows switch charts, Tab stays inside the dialog.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
        return;
      }
      if (many && e.key === "ArrowRight") {
        e.preventDefault();
        go(1);
        return;
      }
      if (many && e.key === "ArrowLeft") {
        e.preventDefault();
        go(-1);
        return;
      }
      if (e.key === "Tab" && dialogRef.current) {
        const focusables = Array.from(
          dialogRef.current.querySelectorAll<HTMLElement>(
            'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'
          )
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        const active = document.activeElement;
        if (e.shiftKey && (active === first || !dialogRef.current.contains(active))) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && (active === last || !dialogRef.current.contains(active))) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [go, many, onClose]);

  // Focus the close button on open; lock page scroll while open.
  useEffect(() => {
    closeRef.current?.focus();
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = overflow;
    };
  }, []);

  const fade = { duration: reduced ? 0 : 0.18 };
  const arrowClass = `grid h-11 w-11 shrink-0 place-items-center rounded-full border text-[18px] transition-colors duration-150 hover:bg-[color-mix(in_srgb,var(--starlight)_10%,transparent)] motion-reduce:transition-none ${focusRing}`;

  return (
    <motion.div
      className="fixed inset-0 z-[100] flex items-center justify-center"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={fade}
    >
      {/* backdrop: click to close */}
      <div
        aria-hidden="true"
        className="absolute inset-0 backdrop-blur-xl"
        style={{ backgroundColor: "color-mix(in srgb, var(--ink) 80%, transparent)" }}
        onClick={onClose}
      />
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label={`Chart ${index + 1} of ${charts.length}: ${chart.title}`}
        className="relative flex max-h-[100dvh] w-full max-w-[1040px] items-center gap-4 px-6 py-6 max-md:flex-col max-md:items-stretch max-md:gap-3 max-md:px-3 max-md:py-4"
      >
        {many ? (
          <button
            type="button"
            onClick={() => go(-1)}
            aria-label="Previous chart"
            className={`${arrowClass} max-md:hidden`}
            style={{ borderColor: muted(20), color: "var(--starlight)", backgroundColor: muted(4) }}
          >
            ←
          </button>
        ) : null}

        <div className="flex max-h-[calc(100dvh-48px)] min-w-0 flex-1 flex-col max-md:max-h-[calc(100dvh-32px)]">
          <div className="mb-3 flex items-center justify-between gap-3">
            <p className="font-mono text-[11px] tracking-[0.12em] uppercase" style={{ color: muted(55) }}>
              Chart {index + 1} of {charts.length}
            </p>
            <button
              ref={closeRef}
              type="button"
              onClick={onClose}
              aria-label="Close charts"
              className={`grid h-11 w-11 place-items-center rounded-full border text-[20px] leading-none transition-colors duration-150 hover:bg-[color-mix(in_srgb,var(--starlight)_10%,transparent)] motion-reduce:transition-none ${focusRing}`}
              style={{ borderColor: muted(20), color: "var(--starlight)", backgroundColor: muted(4) }}
            >
              ×
            </button>
          </div>
          <div className="min-h-0 overflow-y-auto rounded-2xl" style={{ backgroundColor: "color-mix(in srgb, var(--ink) 55%, transparent)" }}>
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={index}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={fade}
              >
                <ChartView chart={chart} reduced={reduced} />
              </motion.div>
            </AnimatePresence>
          </div>
          {many ? (
            <div className="mt-3 hidden items-center justify-between max-md:flex">
              <button
                type="button"
                onClick={() => go(-1)}
                aria-label="Previous chart"
                className={arrowClass}
                style={{ borderColor: muted(20), color: "var(--starlight)", backgroundColor: muted(4) }}
              >
                ←
              </button>
              <button
                type="button"
                onClick={() => go(1)}
                aria-label="Next chart"
                className={arrowClass}
                style={{ borderColor: muted(20), color: "var(--starlight)", backgroundColor: muted(4) }}
              >
                →
              </button>
            </div>
          ) : null}
        </div>

        {many ? (
          <button
            type="button"
            onClick={() => go(1)}
            aria-label="Next chart"
            className={`${arrowClass} max-md:hidden`}
            style={{ borderColor: muted(20), color: "var(--starlight)", backgroundColor: muted(4) }}
          >
            →
          </button>
        ) : null}
      </div>
    </motion.div>
  );
}

// ---------- preview tiles ----------

const noopSubscribe = () => () => {};

export function AnswerCharts({ charts }: { charts?: Chart[] }) {
  // Portals only after hydration, so server and client markup match.
  const mounted = useSyncExternalStore(noopSubscribe, () => true, () => false);
  const [open, setOpen] = useState<number | null>(null);
  const tileRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const lastOpened = useRef(0);

  const close = useCallback(() => {
    setOpen(null);
    // Give focus back to the tile that opened the overlay.
    const tile = tileRefs.current[lastOpened.current];
    requestAnimationFrame(() => tile?.focus());
  }, []);

  if (!charts || charts.length === 0) return null;
  const shown = charts.slice(0, 3);

  return (
    <div className="mt-4">
      <p className="font-mono text-[11px] tracking-[0.12em] uppercase" style={{ color: muted(55) }}>
        View charts ({shown.length})
      </p>
      <ul className="mt-2 flex gap-3 overflow-x-auto pb-1">
        {shown.map((chart, i) => (
          <li key={`${chart.kind}-${i}`} className="shrink-0">
            <button
              ref={(el) => {
                tileRefs.current[i] = el;
              }}
              type="button"
              onClick={() => {
                lastOpened.current = i;
                setOpen(i);
              }}
              aria-label={`Open chart: ${chart.title}`}
              className={`group block w-[184px] rounded-2xl border p-2 text-left transition-colors duration-150 hover:bg-[color-mix(in_srgb,var(--starlight)_8%,transparent)] motion-reduce:transition-none max-md:w-[148px] ${focusRing}`}
              style={{ borderColor: muted(12), backgroundColor: muted(4), color: "var(--starlight)" }}
            >
              <span
                className="relative block h-[88px] w-full overflow-hidden rounded-xl max-md:h-[72px]"
                style={{ backgroundColor: "color-mix(in srgb, var(--ink) 40%, transparent)" }}
              >
                <ChartPreview chart={chart} />
              </span>
              <span className="font-sans mt-2 line-clamp-2 block px-1 text-[12px] leading-snug">{chart.title}</span>
            </button>
          </li>
        ))}
      </ul>
      {mounted
        ? createPortal(
            <AnimatePresence>
              {open !== null ? (
                <ChartOverlay key="chart-overlay" charts={shown} index={open} onIndex={setOpen} onClose={close} />
              ) : null}
            </AnimatePresence>,
            document.body
          )
        : null}
    </div>
  );
}
