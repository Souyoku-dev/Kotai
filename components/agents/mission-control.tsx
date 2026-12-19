"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  ANSWER_SEGMENTS,
  FACTS,
  QUIZ_QUESTIONS,
  REQUEST_QUESTION,
  RUN_EVENTS,
  STARS,
  STAR_BY_ID,
  TOTAL_DURATION_MS,
  type AgentId,
  type FactRecord,
  type StarState,
  type TransmissionEntry,
} from "@/lib/mock/agent-run";
import { ConstellationCanvas } from "./constellation-canvas";

type RunPhase = "idle" | "running" | "done";

function formatClock(ms: number): string {
  const clamped = Math.max(0, ms);
  const seconds = Math.floor(clamped / 1000);
  const tenths = Math.floor((clamped % 1000) / 100);
  return `00:${String(seconds).padStart(2, "0")}.${tenths}`;
}

function deriveSnapshot(elapsedMs: number, hasStarted: boolean) {
  const states: Record<AgentId, StarState> = {
    guide: "idle",
    fetcher: "idle",
    analyst: "idle",
    charter: "idle",
    explainer: "idle",
    checker: "idle",
    quizzer: "idle",
  };

  const log: TransmissionEntry[] = [];
  let isComplete = false;

  if (!hasStarted) {
    return { states, log, isComplete };
  }

  for (const ev of RUN_EVENTS) {
    if (ev.atMs > elapsedMs) continue;
    if (ev.type === "state") {
      states[ev.agentId] = ev.state;
    } else if (ev.type === "log") {
      log.push(ev.entry);
    } else if (ev.type === "complete") {
      isComplete = true;
    }
  }

  return { states, log, isComplete };
}

export function MissionControl() {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const [phase, setPhase] = useState<RunPhase>("idle");
  const [elapsedMs, setElapsedMs] = useState(0);
  const [activeFact, setActiveFact] = useState<FactRecord | null>(null);
  const [showQuestions, setShowQuestions] = useState(false);

  const rafRef = useRef<number | null>(null);
  const startTimeRef = useRef(0);

  useEffect(() => {
    if (phase !== "running") return;

    if (prefersReducedMotion) {
      const id = window.setTimeout(() => {
        setElapsedMs(TOTAL_DURATION_MS);
        setPhase("done");
      }, 0);
      return () => window.clearTimeout(id);
    }

    startTimeRef.current = performance.now() - elapsedMs;

    const tick = (now: number) => {
      const next = Math.min(TOTAL_DURATION_MS, now - startTimeRef.current);
      setElapsedMs(next);
      if (next >= TOTAL_DURATION_MS) {
        setPhase("done");
        rafRef.current = null;
        return;
      }
      rafRef.current = window.requestAnimationFrame(tick);
    };

    rafRef.current = window.requestAnimationFrame(tick);

    return () => {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
    // Intentionally start loop when phase changes to running.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, prefersReducedMotion]);

  const handleRunOrReplay = () => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    setActiveFact(null);
    setShowQuestions(false);
    setElapsedMs(0);
    setPhase("running");
  };

  const hasStarted = phase !== "idle";
  const snapshot = useMemo(
    () => deriveSnapshot(elapsedMs, hasStarted),
    [elapsedMs, hasStarted]
  );

  // At most 8 newest lines visible; oldest fade down to 30% opacity.
  const visibleLog = snapshot.log.slice(-8);
  const clockProgress = Math.min(1, elapsedMs / TOTAL_DURATION_MS);

  return (
    <main className="relative flex min-h-screen w-full flex-col justify-between px-8 pt-24 pb-8">
      {/* Top left: quiet title, question, minimal underlined action */}
      <header className="max-w-lg space-y-1.5">
        <h1
          className="font-mono text-[10px] tracking-[0.26em] uppercase"
          style={{
            color: "color-mix(in srgb, var(--starlight) 55%, transparent)",
          }}
        >
          Mission Control
        </h1>
        <p
          className="font-mono text-sm leading-snug"
          style={{ color: "var(--starlight)" }}
        >
          {REQUEST_QUESTION}
        </p>
        <div className="pt-1">
          <button
            type="button"
            onClick={handleRunOrReplay}
            disabled={phase === "running"}
            className="font-mono text-xs underline underline-offset-4 transition-opacity hover:opacity-100 disabled:cursor-default disabled:opacity-40 focus-visible:outline-1 focus-visible:outline-offset-4 focus-visible:outline-[var(--starlight)]"
            style={{
              color:
                phase === "running"
                  ? "color-mix(in srgb, var(--last-light) 90%, transparent)"
                  : "color-mix(in srgb, var(--starlight) 82%, transparent)",
              textDecorationColor:
                "color-mix(in srgb, var(--starlight) 45%, transparent)",
            }}
          >
            {phase === "done" ? "replay ↵" : phase === "running" ? "observing…" : "run ↵"}
          </button>
        </div>
      </header>

      {/* Main open canvas: left transmission log (~22%) + centred hero constellation */}
      <section className="relative grid flex-1 grid-cols-1 items-center gap-8 py-2 lg:grid-cols-[22%_1fr]">
        {/* Left edge: plain monospaced transmission log */}
        <aside
          aria-live="polite"
          aria-label="Transmission log"
          className="flex min-h-[240px] flex-col justify-end gap-2 lg:self-center"
        >
          <p
            className="mb-1 font-mono text-[9px] tracking-[0.24em] uppercase"
            style={{
              color: "color-mix(in srgb, var(--starlight) 42%, transparent)",
            }}
          >
            Transmission log
          </p>
          {visibleLog.length === 0 ? (
            <p
              className="font-mono text-[11px]"
              style={{
                color: "color-mix(in srgb, var(--starlight) 34%, transparent)",
              }}
            >
              awaiting signal
            </p>
          ) : (
            visibleLog.map((entry, idx) => {
              const distanceFromNewest = visibleLog.length - 1 - idx;
              const opacity = entry.isRejection
                ? Math.max(0.82, 1 - distanceFromNewest * 0.06)
                : Math.max(0.3, 1 - distanceFromNewest * 0.12);
              const fromLabel = STAR_BY_ID[entry.from].name.toUpperCase();
              const toLabel =
                entry.to === "you"
                  ? "YOU"
                  : STAR_BY_ID[entry.to].name.toUpperCase();

              return (
                <motion.p
                  key={entry.id}
                  initial={
                    prefersReducedMotion ? false : { opacity: 0, y: 4 }
                  }
                  animate={{ opacity, y: 0 }}
                  transition={
                    prefersReducedMotion
                      ? { duration: 0 }
                      : { duration: 0.35, ease: [0.22, 1, 0.36, 1] }
                  }
                  className="font-mono text-[12px] leading-snug"
                  style={{
                    color: entry.isRejection
                      ? "var(--horizon-pink)"
                      : "var(--starlight)",
                  }}
                >
                  <span
                    className="mr-2 tabular-nums"
                    style={{
                      color: entry.isRejection
                        ? "var(--horizon-pink)"
                        : "color-mix(in srgb, var(--starlight) 52%, transparent)",
                    }}
                  >
                    {formatClock(entry.atMs)}
                  </span>
                  <span className="mr-2 tracking-[0.06em]">
                    {fromLabel} → {toLabel}
                  </span>
                  <span
                    style={{
                      color: entry.isRejection
                        ? "var(--horizon-pink)"
                        : "color-mix(in srgb, var(--starlight) 78%, transparent)",
                    }}
                  >
                    {entry.text}
                  </span>
                </motion.p>
              );
            })
          )}
        </aside>

        {/* Centre hero: constellation occupying ~60% of the screen */}
        <div className="flex flex-col items-center justify-center">
          <div className="flex w-full items-center justify-center lg:pr-[10%]">
            <ConstellationCanvas
              states={snapshot.states}
              elapsedMs={elapsedMs}
              hasStarted={hasStarted}
              isComplete={snapshot.isComplete}
            />
          </div>

          {/* Verified answer fades in quietly below the constellation (reserved height prevents vertical jump) */}
          <div className="mt-2 min-h-[180px] w-full max-w-[640px] lg:mr-[10%]">
            <AnimatePresence>
              {snapshot.isComplete && (
                <motion.article
                  initial={
                    prefersReducedMotion ? false : { opacity: 0, y: 8 }
                  }
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={
                    prefersReducedMotion
                      ? { duration: 0 }
                      : { duration: 0.75, ease: [0.22, 1, 0.36, 1] }
                  }
                  className="relative w-full"
                >
                <p
                  className="text-[18px] leading-[1.6]"
                  style={{
                    color: "var(--starlight)",
                    fontFamily: "var(--font-geist-sans), sans-serif",
                  }}
                >
                  {ANSWER_SEGMENTS.map((segment, i) => {
                    if (!segment.factId) {
                      return <span key={i}>{segment.text}</span>;
                    }
                    const fact = FACTS[segment.factId];
                    const isFocused = activeFact?.id === fact.id;
                    return (
                      <button
                        key={`${segment.factId}-${i}`}
                        type="button"
                        onMouseEnter={() => setActiveFact(fact)}
                        onMouseLeave={() => setActiveFact(null)}
                        onFocus={() => setActiveFact(fact)}
                        onBlur={() => setActiveFact(null)}
                        aria-describedby={
                          isFocused ? `c-fact-${fact.id}` : undefined
                        }
                        className="cursor-help underline decoration-dotted decoration-1 underline-offset-4 transition-opacity focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-[var(--starlight)]"
                        style={{
                          textDecorationColor: isFocused
                            ? "var(--last-light)"
                            : "color-mix(in srgb, var(--starlight) 55%, transparent)",
                        }}
                      >
                        {segment.text}
                      </button>
                    );
                  })}
                </p>

                {/* Tiny mono tooltip on hover/focus */}
                <div className="min-h-[20px] pt-1.5">
                  {activeFact && (
                    <p
                      id={`c-fact-${activeFact.id}`}
                      role="tooltip"
                      className="font-mono text-[11px]"
                      style={{
                        color:
                          "color-mix(in srgb, var(--starlight) 78%, transparent)",
                      }}
                    >
                      {activeFact.id} · {activeFact.label} · {activeFact.source}
                    </p>
                  )}
                </div>

                {/* Verification line + quiet collapsible quiz questions */}
                <div className="mt-1 flex flex-wrap items-center gap-x-6 gap-y-2 font-mono text-xs">
                  <span
                    style={{
                      color:
                        "color-mix(in srgb, var(--twilight-lilac) 60%, var(--starlight))",
                    }}
                  >
                    ✓ every number verified by the Checker
                  </span>
                  <button
                    type="button"
                    aria-expanded={showQuestions}
                    onClick={() => setShowQuestions((prev) => !prev)}
                    className="underline underline-offset-4 focus-visible:outline-1 focus-visible:outline-offset-4 focus-visible:outline-[var(--starlight)]"
                    style={{
                      color:
                        "color-mix(in srgb, var(--starlight) 68%, transparent)",
                      textDecorationColor:
                        "color-mix(in srgb, var(--starlight) 35%, transparent)",
                    }}
                  >
                    {showQuestions ? "3 questions ↑" : "3 questions ↓"}
                  </button>
                </div>

                <AnimatePresence>
                  {showQuestions && (
                    <motion.ol
                      initial={
                        prefersReducedMotion ? false : { opacity: 0, y: 4 }
                      }
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      transition={
                        prefersReducedMotion
                          ? { duration: 0 }
                          : { duration: 0.3, ease: [0.22, 1, 0.36, 1] }
                      }
                      className="mt-4 space-y-2 font-mono text-xs leading-relaxed"
                      style={{
                        color:
                          "color-mix(in srgb, var(--starlight) 74%, transparent)",
                      }}
                    >
                      {QUIZ_QUESTIONS.map((q, idx) => (
                        <li key={q} className="flex gap-3">
                          <span
                            className="tabular-nums"
                            style={{
                              color:
                                "color-mix(in srgb, var(--starlight) 42%, transparent)",
                            }}
                          >
                            0{idx + 1}
                          </span>
                          <span>{q}</span>
                        </li>
                      ))}
                    </motion.ol>
                  )}
                </AnimatePresence>
                </motion.article>
              )}
            </AnimatePresence>
          </div>
        </div>
      </section>

      {/* Bottom full width: Mission Clock — one 1px line, ticks, moving point, elapsed time */}
      <footer
        aria-label="Mission clock"
        className="mt-8 flex w-full items-center gap-6"
      >
        <div
          className="relative h-4 flex-1"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={TOTAL_DURATION_MS}
          aria-valuenow={Math.round(elapsedMs)}
          aria-label="Mission progress"
        >
          {/* Base 1px horizon line */}
          <span
            aria-hidden="true"
            className="absolute inset-x-0 top-1/2 h-px -translate-y-1/2"
            style={{
              backgroundColor:
                "color-mix(in srgb, var(--starlight) 18%, transparent)",
            }}
          />

          {/* Elapsed progress segment */}
          <span
            aria-hidden="true"
            className="absolute top-1/2 left-0 h-px -translate-y-1/2"
            style={{
              width: `${clockProgress * 100}%`,
              backgroundColor: snapshot.isComplete
                ? "var(--twilight-lilac)"
                : "color-mix(in srgb, var(--starlight) 65%, transparent)",
            }}
          />

          {/* Tiny vertical ticks where each agent finished */}
          {STARS.map((star) => {
            const leftPct = (star.finishedAtMs / TOTAL_DURATION_MS) * 100;
            const passed = hasStarted && elapsedMs >= star.finishedAtMs;
            return (
              <span
                key={`tick-${star.id}`}
                title={`${star.name} · ${formatClock(star.finishedAtMs)}`}
                aria-hidden="true"
                className="absolute top-1/2 h-1.5 w-px -translate-x-1/2 -translate-y-1/2"
                style={{
                  left: `${leftPct}%`,
                  backgroundColor: passed
                    ? "var(--twilight-lilac)"
                    : "color-mix(in srgb, var(--starlight) 26%, transparent)",
                }}
              />
            );
          })}

          {/* Moving point */}
          <span
            aria-hidden="true"
            className="absolute top-1/2 h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full"
            style={{
              left: `${clockProgress * 100}%`,
              backgroundColor: snapshot.isComplete
                ? "var(--twilight-lilac)"
                : phase === "running"
                  ? "var(--last-light)"
                  : "color-mix(in srgb, var(--starlight) 55%, transparent)",
            }}
          />
        </div>

        <span
          className="shrink-0 font-mono text-[11px] tabular-nums"
          style={{
            color: "color-mix(in srgb, var(--starlight) 68%, transparent)",
          }}
        >
          {formatClock(elapsedMs)} / {formatClock(TOTAL_DURATION_MS)}
        </span>
      </footer>
    </main>
  );
}
