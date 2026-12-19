"use client";

import { motion, useReducedMotion } from "motion/react";
import {
  AGENTS,
  EDGES,
  type AgentStatus,
  type HandoffPulse,
} from "@/lib/mock/agent-run";
import { GlassPanel } from "./glass-panel";

interface AgentMapProps {
  statuses: Record<string, AgentStatus>;
  activePulses: HandoffPulse[];
  elapsedMs: number;
  isRetryHighlighted: boolean;
}

interface Pt {
  x: number;
  y: number;
}

function cubic(p0: Pt, p1: Pt, p2: Pt, p3: Pt, t: number): Pt {
  const u = 1 - t;
  const tt = t * t;
  const uu = u * u;
  const uuu = uu * u;
  const ttt = tt * t;
  return {
    x: uuu * p0.x + 3 * uu * t * p1.x + 3 * u * tt * p2.x + ttt * p3.x,
    y: uuu * p0.y + 3 * uu * t * p1.y + 3 * u * tt * p2.y + ttt * p3.y,
  };
}

function lerp(p0: Pt, p1: Pt, t: number): Pt {
  return { x: p0.x + (p1.x - p0.x) * t, y: p0.y + (p1.y - p0.y) * t };
}

function sampleEdge(edgeId: string, t: number): Pt {
  const clamped = Math.max(0, Math.min(1, t));
  switch (edgeId) {
    case "guide-fetcher":
      return lerp({ x: 110, y: 162 }, { x: 176, y: 162 }, clamped);
    case "fetcher-analyst":
      return lerp({ x: 232, y: 162 }, { x: 298, y: 162 }, clamped);
    case "analyst-charter":
      return cubic(
        { x: 350, y: 148 },
        { x: 392, y: 120 },
        { x: 404, y: 92 },
        { x: 430, y: 88 },
        clamped
      );
    case "analyst-explainer":
      return cubic(
        { x: 350, y: 176 },
        { x: 392, y: 204 },
        { x: 404, y: 218 },
        { x: 430, y: 222 },
        clamped
      );
    case "charter-quizzer":
      return cubic(
        { x: 486, y: 86 },
        { x: 578, y: 86 },
        { x: 636, y: 108 },
        { x: 678, y: 136 },
        clamped
      );
    case "explainer-checker":
      return lerp({ x: 486, y: 222 }, { x: 562, y: 222 }, clamped);
    case "checker-explainer-retry":
      return cubic(
        { x: 590, y: 290 },
        { x: 562, y: 326 },
        { x: 486, y: 326 },
        { x: 458, y: 290 },
        clamped
      );
    case "checker-quizzer":
      return cubic(
        { x: 614, y: 208 },
        { x: 646, y: 188 },
        { x: 658, y: 176 },
        { x: 678, y: 164 },
        clamped
      );
    default:
      return { x: 0, y: 0 };
  }
}

function statusStroke(status: AgentStatus): string {
  switch (status) {
    case "running":
      return "var(--last-light)";
    case "done":
      return "var(--twilight-lilac)";
    case "failed":
    case "retrying":
      return "var(--horizon-pink)";
    default:
      return "color-mix(in srgb, var(--starlight) 26%, transparent)";
  }
}

function statusLabel(status: AgentStatus): string {
  switch (status) {
    case "running":
      return "Running";
    case "done":
      return "Done";
    case "failed":
      return "Rejected";
    case "retrying":
      return "Retrying";
    default:
      return "Queued";
  }
}

export function AgentMap({
  statuses,
  activePulses,
  elapsedMs,
  isRetryHighlighted,
}: AgentMapProps) {
  const prefersReducedMotion = Boolean(useReducedMotion());

  return (
    <GlassPanel className="h-full p-5">
      <div className="flex h-full flex-col">
        <div className="mb-2 flex items-center justify-between gap-4">
          <h2
            className="text-xs font-medium tracking-[0.12em] uppercase"
            style={{
              color: "color-mix(in srgb, var(--starlight) 68%, transparent)",
            }}
          >
            Agent Map
          </h2>

          <div className="flex flex-wrap items-center gap-4 font-mono text-[11px]">
            <span className="inline-flex items-center gap-1.5">
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: "var(--last-light)" }}
              />
              <span
                style={{
                  color: "color-mix(in srgb, var(--starlight) 70%, transparent)",
                }}
              >
                Running
              </span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: "var(--twilight-lilac)" }}
              />
              <span
                style={{
                  color: "color-mix(in srgb, var(--starlight) 70%, transparent)",
                }}
              >
                Done
              </span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: "var(--horizon-pink)" }}
              />
              <span
                style={{
                  color: "color-mix(in srgb, var(--starlight) 70%, transparent)",
                }}
              >
                Retry / Fail
              </span>
            </span>
          </div>
        </div>

        <div className="flex flex-1 items-center justify-center">
          <svg
            viewBox="0 0 780 340"
            className="h-full max-h-[340px] w-full"
            role="img"
            aria-label="Multi-agent execution graph from Guide through Fetcher, Analyst, Charter, Explainer, Checker with retry loop, to Quizzer"
          >
            <defs>
              <filter
                id="mc-glow-soft"
                x="-60%"
                y="-60%"
                width="220%"
                height="220%"
              >
                <feGaussianBlur stdDeviation="5" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
              <filter
                id="mc-glow-particle"
                x="-100%"
                y="-100%"
                width="300%"
                height="300%"
              >
                <feGaussianBlur stdDeviation="3.5" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            {/* Subtle background grid dots for mission-control feel */}
            {Array.from({ length: 12 }).map((_, col) =>
              Array.from({ length: 6 }).map((__, row) => (
                <circle
                  key={`${col}-${row}`}
                  cx={42 + col * 63}
                  cy={32 + row * 56}
                  r="1"
                  fill="var(--starlight)"
                  fillOpacity="0.09"
                />
              ))
            )}

            {/* Edges */}
            {EDGES.map((edge) => {
              const fromStatus = statuses[edge.from] ?? "queued";
              const toStatus = statuses[edge.to] ?? "queued";
              const isActivated =
                edge.isRetryLoop
                  ? isRetryHighlighted
                  : fromStatus === "done" ||
                    toStatus === "running" ||
                    toStatus === "done";

              const stroke = edge.isRetryLoop
                ? isRetryHighlighted
                  ? "var(--horizon-pink)"
                  : "color-mix(in srgb, var(--horizon-pink) 42%, transparent)"
                : isActivated
                  ? "color-mix(in srgb, var(--twilight-lilac) 75%, transparent)"
                  : "color-mix(in srgb, var(--starlight) 18%, transparent)";

              return (
                <g key={edge.id}>
                  <path
                    d={edge.path}
                    fill="none"
                    stroke={stroke}
                    strokeWidth={edge.isRetryLoop ? (isRetryHighlighted ? 2 : 1.4) : isActivated ? 1.8 : 1.2}
                    strokeDasharray={edge.isRetryLoop ? "5 5" : undefined}
                    strokeLinecap="round"
                  />
                  {edge.isRetryLoop && (
                    <text
                      x="524"
                      y="332"
                      textAnchor="middle"
                      fill={
                        isRetryHighlighted
                          ? "var(--horizon-pink)"
                          : "color-mix(in srgb, var(--horizon-pink) 72%, transparent)"
                      }
                      fontSize="10"
                      fontFamily="var(--font-geist-mono), monospace"
                      letterSpacing="0.06em"
                    >
                      RETRY LOOP
                    </text>
                  )}
                </g>
              );
            })}

            {/* Travelling particles during handoffs */}
            {!prefersReducedMotion &&
              activePulses.map((pulse) => {
                const t = (elapsedMs - pulse.startMs) / pulse.durationMs;
                if (t < 0 || t > 1) return null;
                const pt = sampleEdge(pulse.edgeId, t);
                return (
                  <g key={pulse.id} filter="url(#mc-glow-particle)">
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r="5.5"
                      fill={pulse.colorVar}
                      fillOpacity="0.45"
                    />
                    <circle cx={pt.x} cy={pt.y} r="3" fill="var(--starlight)" />
                  </g>
                );
              })}

            {/* Agent Nodes */}
            {AGENTS.map((agent) => {
              const status = statuses[agent.id] ?? "queued";
              const stroke = statusStroke(status);
              const isPulsing =
                !prefersReducedMotion &&
                (status === "running" ||
                  status === "failed" ||
                  status === "retrying");

              const isLit = status !== "queued";

              return (
                <g
                  key={agent.id}
                  transform={`translate(${agent.x}, ${agent.y})`}
                  role="group"
                  aria-label={`${agent.name}, ${agent.role}: ${statusLabel(status)}`}
                >
                  {/* Animated outer pulse ring */}
                  {isPulsing && (
                    <motion.circle
                      r={28}
                      fill="none"
                      stroke={stroke}
                      strokeWidth="1.5"
                      initial={{ r: 27, opacity: 0.75 }}
                      animate={{ r: 42, opacity: 0 }}
                      transition={{
                        duration: 1.25,
                        repeat: Infinity,
                        ease: "easeOut",
                      }}
                    />
                  )}

                  {/* Static aura halo when lit */}
                  {isLit && (
                    <circle
                      r="33"
                      fill={stroke}
                      fillOpacity={
                        status === "running" || status === "failed"
                          ? "0.18"
                          : "0.09"
                      }
                      filter="url(#mc-glow-soft)"
                    />
                  )}

                  {/* Node glass disc */}
                  <circle
                    r="26"
                    fill="color-mix(in srgb, var(--ink) 72%, transparent)"
                    stroke={stroke}
                    strokeWidth={isLit ? "2" : "1.2"}
                  />

                  {/* Inner status dot */}
                  <circle
                    r={status === "running" || status === "retrying" ? "6" : "4.5"}
                    fill={stroke}
                  />

                  {/* Label below node */}
                  <text
                    y="45"
                    textAnchor="middle"
                    fill={
                      isLit
                        ? "var(--starlight)"
                        : "color-mix(in srgb, var(--starlight) 70%, transparent)"
                    }
                    fontSize="12"
                    fontWeight="600"
                    fontFamily="var(--font-geist-sans), sans-serif"
                  >
                    {agent.name}
                  </text>
                  <text
                    y="59"
                    textAnchor="middle"
                    fill="color-mix(in srgb, var(--starlight) 50%, transparent)"
                    fontSize="9.5"
                    fontFamily="var(--font-geist-mono), monospace"
                  >
                    {agent.role}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      </div>
    </GlassPanel>
  );
}
