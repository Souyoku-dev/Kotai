"use client";

import { useState } from "react";
import { Check, ShieldAlert } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  FACTS,
  QUIZ_QUESTIONS,
  RESULT_SEGMENTS,
  type FactRecord,
} from "@/lib/mock/agent-run";
import { GlassPanel } from "./glass-panel";

interface ResultPanelProps {
  draft: "none" | "draft1" | "final";
  isVerified: boolean;
  isQuizReady: boolean;
  isRejectedPhase: boolean;
}

export function ResultPanel({
  draft,
  isVerified,
  isQuizReady,
  isRejectedPhase,
}: ResultPanelProps) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const [activeFact, setActiveFact] = useState<FactRecord | null>(null);

  return (
    <GlassPanel className="h-full p-5">
      <div className="flex h-full flex-col justify-between gap-4">
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-3">
            <h2
              className="text-xs font-medium tracking-[0.12em] uppercase"
              style={{
                color: "color-mix(in srgb, var(--starlight) 68%, transparent)",
              }}
            >
              Result
            </h2>

            {isVerified ? (
              <motion.span
                initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.92 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.22 }}
                className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium"
                style={{
                  backgroundColor:
                    "color-mix(in srgb, var(--twilight-lilac) 22%, transparent)",
                  border:
                    "1px solid color-mix(in srgb, var(--twilight-lilac) 60%, transparent)",
                  color: "var(--starlight)",
                }}
              >
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                Verified
              </motion.span>
            ) : isRejectedPhase ? (
              <span
                className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium"
                style={{
                  backgroundColor:
                    "color-mix(in srgb, var(--horizon-pink) 20%, transparent)",
                  border:
                    "1px solid color-mix(in srgb, var(--horizon-pink) 65%, transparent)",
                  color: "var(--starlight)",
                }}
              >
                <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
                Audit failed — retrying
              </span>
            ) : (
              <span
                className="rounded-full px-2.5 py-1 font-mono text-[11px]"
                style={{
                  backgroundColor:
                    "color-mix(in srgb, var(--starlight) 8%, transparent)",
                  color: "color-mix(in srgb, var(--starlight) 60%, transparent)",
                }}
              >
                Awaiting verification
              </span>
            )}
          </div>

          {draft === "none" && (
            <p
              className="text-sm leading-relaxed"
              style={{
                color: "color-mix(in srgb, var(--starlight) 55%, transparent)",
              }}
            >
              Press <span style={{ color: "var(--starlight)" }}>Run</span> to
              watch KŌTAI&apos;s agents gather Mysuru climate data, write a
              fact-grounded answer, catch a stray number, and verify every
              figure.
            </p>
          )}

          {draft === "draft1" && (
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-2 text-sm leading-relaxed"
              style={{
                color: "color-mix(in srgb, var(--starlight) 86%, transparent)",
              }}
            >
              <p>
                Draft #1 submitted: Mysuru sits roughly{" "}
                <span
                  className="rounded px-1.5 py-0.5 font-mono text-xs font-medium"
                  style={{
                    backgroundColor:
                      "color-mix(in srgb, var(--horizon-pink) 26%, transparent)",
                    border:
                      "1px solid color-mix(in srgb, var(--horizon-pink) 70%, transparent)",
                    color: "var(--starlight)",
                  }}
                >
                  1.7
                </span>{" "}
                degrees warmer than the 1940–1969 baseline, with 2024 reaching
                34.8°C average max.
              </p>
              <p
                className="font-mono text-[11px]"
                style={{ color: "var(--horizon-pink)" }}
              >
                Checker flagged &apos;1.7&apos; — not bound to any fact slot.
              </p>
            </motion.div>
          )}

          {draft === "final" && (
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              className="relative"
            >
              <p
                className="text-sm leading-relaxed"
                style={{
                  color: "color-mix(in srgb, var(--starlight) 92%, transparent)",
                }}
              >
                {RESULT_SEGMENTS.map((segment, index) => {
                  if (!segment.factId) {
                    return <span key={index}>{segment.text}</span>;
                  }
                  const fact = FACTS[segment.factId];
                  const isActive = activeFact?.id === fact.id;
                  return (
                    <button
                      key={`${segment.factId}-${index}`}
                      type="button"
                      onMouseEnter={() => setActiveFact(fact)}
                      onMouseLeave={() => setActiveFact(null)}
                      onFocus={() => setActiveFact(fact)}
                      onBlur={() => setActiveFact(null)}
                      aria-describedby={isActive ? `fact-tip-${fact.id}` : undefined}
                      className="mx-0.5 inline-flex cursor-help items-center rounded px-1.5 py-0.5 font-mono text-[12px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--starlight)]"
                      style={{
                        backgroundColor: isActive
                          ? "color-mix(in srgb, var(--last-light) 28%, transparent)"
                          : "color-mix(in srgb, var(--twilight-lilac) 20%, transparent)",
                        border: isActive
                          ? "1px solid color-mix(in srgb, var(--last-light) 75%, transparent)"
                          : "1px solid color-mix(in srgb, var(--twilight-lilac) 45%, transparent)",
                        color: "var(--starlight)",
                      }}
                    >
                      {segment.text}
                    </button>
                  );
                })}
              </p>

              <AnimatePresence>
                {activeFact && (
                  <motion.div
                    id={`fact-tip-${activeFact.id}`}
                    role="tooltip"
                    initial={prefersReducedMotion ? false : { opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.14 }}
                    className="mt-2.5 rounded-xl px-3 py-2 font-mono text-[11px]"
                    style={{
                      backgroundColor:
                        "color-mix(in srgb, var(--ink) 72%, transparent)",
                      border:
                        "1px solid color-mix(in srgb, var(--twilight-lilac) 45%, transparent)",
                      color: "var(--starlight)",
                    }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span style={{ color: "var(--last-light)" }}>
                        {`{{${activeFact.id}}}`} · {activeFact.value}
                      </span>
                      <span
                        className="truncate"
                        style={{
                          color:
                            "color-mix(in srgb, var(--starlight) 65%, transparent)",
                        }}
                      >
                        {activeFact.label}
                      </span>
                    </div>
                    <div
                      className="mt-1 truncate"
                      style={{
                        color:
                          "color-mix(in srgb, var(--starlight) 55%, transparent)",
                      }}
                    >
                      {activeFact.sourceRow}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          )}
        </div>

        {/* Quizzer preview when complete */}
        {isQuizReady && !activeFact && (
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            className="border-t pt-3"
            style={{
              borderColor:
                "color-mix(in srgb, var(--starlight) 12%, transparent)",
            }}
          >
            <div
              className="mb-1.5 font-mono text-[10px] tracking-[0.12em] uppercase"
              style={{
                color: "color-mix(in srgb, var(--twilight-lilac) 95%, transparent)",
              }}
            >
              Quizzer · 3 checks ready
            </div>
            <ul
              className="space-y-1 text-xs"
              style={{
                color: "color-mix(in srgb, var(--starlight) 74%, transparent)",
              }}
            >
              {QUIZ_QUESTIONS.map((q, i) => (
                <li key={q} className="truncate">
                  <span
                    className="mr-1.5 font-mono text-[10px]"
                    style={{
                      color:
                        "color-mix(in srgb, var(--starlight) 48%, transparent)",
                    }}
                  >
                    Q{i + 1}
                  </span>
                  {q}
                </li>
              ))}
            </ul>
          </motion.div>
        )}
      </div>
    </GlassPanel>
  );
}
