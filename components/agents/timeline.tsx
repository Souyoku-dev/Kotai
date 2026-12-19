"use client";

import { motion, useReducedMotion } from "motion/react";
import {
  AGENTS,
  TIMELINE_SPANS,
  TOTAL_DURATION_MS,
  type TimelineSpan,
} from "@/lib/mock/agent-run";
import { GlassPanel } from "./glass-panel";

interface TimelineProps {
  elapsedMs: number;
}

const TICKS_MS = [0, 3000, 6000, 9000, 12000];

function spanColor(span: TimelineSpan): string {
  if (span.outcome === "failed") return "var(--horizon-pink)";
  if (span.outcome === "retry") return "var(--last-light)";
  return "var(--twilight-lilac)";
}

export function Timeline({ elapsedMs }: TimelineProps) {
  const prefersReducedMotion = Boolean(useReducedMotion());

  return (
    <GlassPanel className="h-full p-5">
      <div className="flex h-full flex-col">
        <div className="mb-3 flex items-center justify-between gap-2">
          <div>
            <h2
              className="text-xs font-medium tracking-[0.12em] uppercase"
              style={{
                color: "color-mix(in srgb, var(--starlight) 68%, transparent)",
              }}
            >
              Timeline
            </h2>
          </div>
          <div className="flex items-center gap-3 font-mono text-[11px]">
            <span className="inline-flex items-center gap-1.5">
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: "var(--twilight-lilac)" }}
              />
              <span
                style={{
                  color: "color-mix(in srgb, var(--starlight) 68%, transparent)",
                }}
              >
                Pass
              </span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: "var(--horizon-pink)" }}
              />
              <span
                style={{
                  color: "color-mix(in srgb, var(--starlight) 68%, transparent)",
                }}
              >
                Reject
              </span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: "var(--last-light)" }}
              />
              <span
                style={{
                  color: "color-mix(in srgb, var(--starlight) 68%, transparent)",
                }}
              >
                Retry
              </span>
            </span>
          </div>
        </div>

        {/* Time scale */}
        <div className="mb-1.5 grid grid-cols-[84px_1fr_58px] items-center gap-3">
          <span />
          <div className="relative flex justify-between font-mono text-[10px]">
            {TICKS_MS.map((t) => (
              <span
                key={t}
                style={{
                  color: "color-mix(in srgb, var(--starlight) 45%, transparent)",
                }}
              >
                {t / 1000}s
              </span>
            ))}
          </div>
          <span
            className="text-right font-mono text-[10px]"
            style={{
              color: "color-mix(in srgb, var(--starlight) 45%, transparent)",
            }}
          >
            ms
          </span>
        </div>

        <div className="flex flex-1 flex-col justify-between gap-2">
          {AGENTS.map((agent) => {
            const spans = TIMELINE_SPANS.filter((s) => s.agentId === agent.id);
            const activeMs = spans.reduce((total, s) => {
              if (elapsedMs <= s.startMs) return total;
              return total + Math.min(elapsedMs, s.endMs) - s.startMs;
            }, 0);

            return (
              <div
                key={agent.id}
                className="grid grid-cols-[84px_1fr_58px] items-center gap-3"
              >
                <span
                  className="truncate text-xs font-medium"
                  style={{
                    color:
                      activeMs > 0
                        ? "var(--starlight)"
                        : "color-mix(in srgb, var(--starlight) 60%, transparent)",
                  }}
                >
                  {agent.name}
                </span>

                <div
                  className="relative h-4 overflow-hidden rounded-full"
                  style={{
                    backgroundColor:
                      "color-mix(in srgb, var(--starlight) 8%, transparent)",
                  }}
                >
                  {/* Vertical tick hairlines */}
                  {TICKS_MS.slice(1, -1).map((t) => (
                    <span
                      key={t}
                      aria-hidden="true"
                      className="pointer-events-none absolute top-0 bottom-0 w-px"
                      style={{
                        left: `${(t / TOTAL_DURATION_MS) * 100}%`,
                        backgroundColor:
                          "color-mix(in srgb, var(--starlight) 8%, transparent)",
                      }}
                    />
                  ))}

                  {spans.map((span, idx) => {
                    const leftPct = (span.startMs / TOTAL_DURATION_MS) * 100;
                    const maxWidthPct =
                      ((span.endMs - span.startMs) / TOTAL_DURATION_MS) * 100;
                    const progress =
                      elapsedMs <= span.startMs
                        ? 0
                        : Math.min(
                            1,
                            (elapsedMs - span.startMs) /
                              (span.endMs - span.startMs)
                          );

                    const fillPct = maxWidthPct * progress;
                    const isActive =
                      elapsedMs >= span.startMs && elapsedMs < span.endMs;
                    const fillColor = spanColor(span);

                    return (
                      <motion.span
                        key={`${span.agentId}-${idx}`}
                        aria-hidden="true"
                        className="absolute top-[2px] bottom-[2px] rounded-full"
                        initial={false}
                        animate={{
                          width: `${fillPct}%`,
                          opacity: progress > 0 ? 1 : 0,
                        }}
                        transition={
                          prefersReducedMotion
                            ? { duration: 0 }
                            : { duration: 0.08, ease: "linear" }
                        }
                        style={{
                          left: `${leftPct}%`,
                          backgroundColor: isActive
                            ? "var(--last-light)"
                            : fillColor,
                          boxShadow: isActive
                            ? "0 0 12px color-mix(in srgb, var(--last-light) 65%, transparent)"
                            : "none",
                        }}
                      />
                    );
                  })}
                </div>

                <span
                  className="text-right font-mono text-[11px] tabular-nums"
                  style={{
                    color:
                      activeMs > 0
                        ? "color-mix(in srgb, var(--starlight) 88%, transparent)"
                        : "color-mix(in srgb, var(--starlight) 42%, transparent)",
                  }}
                >
                  {activeMs > 0 ? `${Math.round(activeMs)}` : "—"}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </GlassPanel>
  );
}
