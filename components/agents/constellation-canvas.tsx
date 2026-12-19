"use client";

import { useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import {
  EDGES,
  REJECTION_WINDOW,
  STARS,
  STAR_BY_ID,
  type AgentId,
  type StarState,
} from "@/lib/mock/agent-run";

interface ConstellationCanvasProps {
  states: Record<AgentId, StarState>;
  elapsedMs: number;
  hasStarted: boolean;
  isComplete: boolean;
}

function easeOutCubic(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return 1 - Math.pow(1 - c, 3);
}

function starAriaStatus(state: StarState): string {
  switch (state) {
    case "working":
      return "working";
    case "done":
      return "done";
    case "rejected":
      return "rejected, retrying";
    default:
      return "idle";
  }
}

export function ConstellationCanvas({
  states,
  elapsedMs,
  hasStarted,
  isComplete,
}: ConstellationCanvasProps) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const [hoveredId, setHoveredId] = useState<AgentId | null>(null);

  return (
    <motion.svg
      viewBox="0 0 820 390"
      className="h-auto w-full max-w-[820px] select-none overflow-visible"
      role="img"
      aria-label="KŌTAI agent constellation linking Guide, Fetcher, Analyst, Charter, Explainer, Checker, and Quizzer"
      animate={
        isComplete && !prefersReducedMotion
          ? { opacity: [1, 1, 1] }
          : { opacity: 1 }
      }
    >
      <defs>
        <filter
          id="c-star-glow"
          x="-200%"
          y="-200%"
          width="500%"
          height="500%"
        >
          <feGaussianBlur stdDeviation="2.6" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <filter
          id="c-finish-glow"
          x="-120%"
          y="-120%"
          width="340%"
          height="340%"
        >
          <feGaussianBlur stdDeviation="4" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {/* Subtle one-time constellation bloom on completion */}
      {isComplete && !prefersReducedMotion && (
        <motion.g
          initial={{ opacity: 0 }}
          animate={{ opacity: [0, 0.55, 0] }}
          transition={{ duration: 1.8, ease: "easeInOut" }}
          filter="url(#c-finish-glow)"
          aria-hidden="true"
        >
          {EDGES.map((edge) => {
            const a = STAR_BY_ID[edge.from];
            const b = STAR_BY_ID[edge.to];
            return (
              <line
                key={`bloom-${edge.id}`}
                x1={a.x}
                y1={a.y}
                x2={b.x}
                y2={b.y}
                stroke="var(--twilight-lilac)"
                strokeWidth="2.2"
                strokeLinecap="round"
              />
            );
          })}
        </motion.g>
      )}

      {/* Hand-off lines of light */}
      {EDGES.map((edge) => {
        if (!hasStarted) return null;

        const a = STAR_BY_ID[edge.from];
        const b = STAR_BY_ID[edge.to];
        const isExplainerChecker = edge.id === "explainer-checker";

        let progress = 0;
        let stroke = "color-mix(in srgb, var(--twilight-lilac) 40%, transparent)";
        let strokeOpacity = 1;
        let isDrawing = false;

        if (prefersReducedMotion) {
          if (elapsedMs >= edge.startMs) {
            progress = 1;
            if (
              isExplainerChecker &&
              elapsedMs >= REJECTION_WINDOW.flickerStartMs &&
              elapsedMs < REJECTION_WINDOW.redrawStartMs
            ) {
              stroke = "var(--horizon-pink)";
            }
          }
        } else if (isExplainerChecker && elapsedMs >= REJECTION_WINDOW.flickerStartMs) {
          if (elapsedMs < REJECTION_WINDOW.snapBackStartMs) {
            // Dramatic flicker in --horizon-pink
            progress = 1;
            stroke = "var(--horizon-pink)";
            const phase = Math.floor((elapsedMs - REJECTION_WINDOW.flickerStartMs) / 70);
            strokeOpacity = phase % 2 === 0 ? 1 : 0.25;
            isDrawing = true;
          } else if (elapsedMs < REJECTION_WINDOW.snapBackEndMs) {
            // Snap back toward Explainer
            const back = easeOutCubic(
              (elapsedMs - REJECTION_WINDOW.snapBackStartMs) /
                (REJECTION_WINDOW.snapBackEndMs - REJECTION_WINDOW.snapBackStartMs)
            );
            progress = 1 - back;
            stroke = "var(--horizon-pink)";
            isDrawing = true;
          } else if (elapsedMs < REJECTION_WINDOW.redrawStartMs) {
            progress = 0;
          } else if (elapsedMs < REJECTION_WINDOW.redrawEndMs) {
            // Redraw calmly after correction
            progress = easeOutCubic(
              (elapsedMs - REJECTION_WINDOW.redrawStartMs) /
                (REJECTION_WINDOW.redrawEndMs - REJECTION_WINDOW.redrawStartMs)
            );
            stroke = "var(--last-light)";
            isDrawing = true;
          } else {
            progress = 1;
            stroke = "color-mix(in srgb, var(--twilight-lilac) 40%, transparent)";
          }
        } else if (elapsedMs >= edge.startMs) {
          const raw = (elapsedMs - edge.startMs) / edge.drawMs;
          progress = easeOutCubic(raw);
          if (raw < 1) {
            stroke = "var(--last-light)";
            isDrawing = true;
          } else {
            stroke = "color-mix(in srgb, var(--twilight-lilac) 40%, transparent)";
          }
        }

        if (progress <= 0.005) return null;

        const len = Math.hypot(b.x - a.x, b.y - a.y);
        const dashOffset = len * (1 - progress);

        return (
          <line
            key={edge.id}
            x1={a.x}
            y1={a.y}
            x2={b.x}
            y2={b.y}
            stroke={stroke}
            strokeOpacity={strokeOpacity}
            strokeWidth={isDrawing ? "1.35" : "1"}
            strokeLinecap="round"
            strokeDasharray={len}
            strokeDashoffset={dashOffset}
          />
        );
      })}

      {/* 7 Agent Stars */}
      {STARS.map((star) => {
        const state = states[star.id] ?? "idle";
        const isHovered = hoveredId === star.id;

        const coreColor =
          state === "working"
            ? "var(--last-light)"
            : state === "rejected"
              ? "var(--horizon-pink)"
              : state === "done"
                ? "var(--twilight-lilac)"
                : "color-mix(in srgb, var(--starlight) 48%, transparent)";

        const labelColor =
          state === "rejected"
            ? "var(--horizon-pink)"
            : state === "working" || isHovered
              ? "var(--starlight)"
              : state === "done"
                ? "color-mix(in srgb, var(--starlight) 78%, transparent)"
                : "color-mix(in srgb, var(--starlight) 60%, transparent)";

        const twinkleOpacity =
          state === "working" || state === "rejected"
            ? 0.9
            : state === "done"
              ? 0.45
              : 0.25;

        const arm =
          state === "working" ? 11 : state === "rejected" ? 12 : state === "done" ? 8 : 6;

        return (
          <g
            key={star.id}
            transform={`translate(${star.x}, ${star.y})`}
            role="group"
            tabIndex={0}
            aria-label={`${star.name}, ${star.role}, ${starAriaStatus(state)}`}
            onMouseEnter={() => setHoveredId(star.id)}
            onMouseLeave={() => setHoveredId(null)}
            onFocus={() => setHoveredId(star.id)}
            onBlur={() => setHoveredId(null)}
            className="cursor-default outline-none focus-visible:outline-none"
          >
            {/* Invisible generous hit target for calm hover/focus */}
            <circle r="22" fill="transparent" />

            {/* Subtle working pulse ring (restrained, single hairline) */}
            {!prefersReducedMotion &&
              (state === "working" || state === "rejected") && (
                <motion.circle
                  fill="none"
                  stroke={coreColor}
                  strokeWidth="0.75"
                  initial={{ r: 5, opacity: 0.7 }}
                  animate={{ r: 22, opacity: 0 }}
                  transition={{
                    duration: state === "rejected" ? 0.75 : 1.5,
                    repeat: Infinity,
                    ease: "easeOut",
                  }}
                />
              )}

            {/* Very subtle 4-point astronomical twinkle */}
            <motion.g
              aria-hidden="true"
              animate={
                prefersReducedMotion
                  ? { opacity: twinkleOpacity, scale: 1 }
                  : {
                      opacity: [
                        twinkleOpacity * 0.55,
                        twinkleOpacity,
                        twinkleOpacity * 0.55,
                      ],
                      scale: [0.92, 1.08, 0.92],
                    }
              }
              transition={
                prefersReducedMotion
                  ? { duration: 0 }
                  : {
                      duration: 3.4,
                      delay: star.twinkleDelay,
                      repeat: Infinity,
                      ease: "easeInOut",
                    }
              }
            >
              <line
                x1={-arm}
                y1="0"
                x2={arm}
                y2="0"
                stroke={coreColor}
                strokeWidth="0.65"
                strokeLinecap="round"
              />
              <line
                x1="0"
                y1={-arm}
                x2="0"
                y2={arm}
                stroke={coreColor}
                strokeWidth="0.65"
                strokeLinecap="round"
              />
            </motion.g>

            {/* Star point (3–5px) */}
            <circle
              r={state === "working" || state === "rejected" ? star.radius + 0.7 : star.radius}
              fill={state === "idle" ? coreColor : "var(--starlight)"}
              filter={state === "idle" ? undefined : "url(#c-star-glow)"}
            />

            {/* Focus ring visible only on keyboard focus */}
            {isHovered && (
              <circle
                r="14"
                fill="none"
                stroke="color-mix(in srgb, var(--starlight) 35%, transparent)"
                strokeWidth="0.75"
                strokeDasharray="2 3"
              />
            )}

            {/* Tiny uppercase Geist Mono label */}
            <text
              x={star.labelDx}
              y={star.labelDy}
              textAnchor={star.textAnchor}
              fill={labelColor}
              fontSize="10"
              fontFamily="var(--font-geist-mono), monospace"
              letterSpacing="0.2em"
              style={{ textTransform: "uppercase" }}
            >
              {star.name}
            </text>

            {/* Role revealed quietly on hover/focus */}
            {isHovered && (
              <text
                x={star.labelDx}
                y={star.labelDy + 13}
                textAnchor={star.textAnchor}
                fill="color-mix(in srgb, var(--starlight) 55%, transparent)"
                fontSize="8.5"
                fontFamily="var(--font-geist-mono), monospace"
                letterSpacing="0.08em"
              >
                {star.role}
              </text>
            )}
          </g>
        );
      })}
    </motion.svg>
  );
}
