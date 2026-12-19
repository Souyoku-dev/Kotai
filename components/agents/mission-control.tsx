"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Play, RotateCcw } from "lucide-react";
import { useReducedMotion } from "motion/react";
import {
  AGENTS,
  REQUEST_TEXT,
  RUN_EVENTS,
  TOTAL_DURATION_MS,
  type AgentStatus,
  type ChatMessage,
  type HandoffPulse,
} from "@/lib/mock/agent-run";
import { AgentChat } from "./agent-chat";
import { AgentMap } from "./agent-map";
import { GlassPanel } from "./glass-panel";
import { ResultPanel } from "./result-panel";
import { Timeline } from "./timeline";

type RunState = "idle" | "running" | "done";

function deriveSnapshot(elapsedMs: number, hasStarted: boolean) {
  const statuses: Record<string, AgentStatus> = {};
  for (const agent of AGENTS) {
    statuses[agent.id] = "queued";
  }

  const messages: ChatMessage[] = [];
  const activePulses: HandoffPulse[] = [];
  let draft: "none" | "draft1" | "final" = "none";
  let isVerified = false;
  let isRetryHighlighted = false;

  if (!hasStarted) {
    return {
      statuses,
      messages,
      activePulses,
      draft,
      isVerified,
      isRejectedPhase: false,
      isRetryHighlighted,
      isQuizReady: false,
    };
  }

  for (const event of RUN_EVENTS) {
    if (event.atMs > elapsedMs) continue;
    switch (event.type) {
      case "status":
        statuses[event.agentId] = event.status;
        if (event.status === "failed" || event.status === "retrying") {
          isRetryHighlighted = true;
        }
        break;
      case "message":
        messages.push(event.message);
        break;
      case "handoff":
        if (elapsedMs <= event.pulse.startMs + event.pulse.durationMs) {
          activePulses.push(event.pulse);
        }
        if (event.pulse.edgeId === "checker-explainer-retry") {
          isRetryHighlighted = true;
        }
        break;
      case "result":
        draft = event.draft;
        break;
      case "verify":
        isVerified = event.verified;
        break;
    }
  }

  const isRejectedPhase =
    !isVerified &&
    (statuses.checker === "failed" || statuses.explainer === "retrying");
  const isQuizReady = statuses.quizzer === "done";

  return {
    statuses,
    messages,
    activePulses,
    draft,
    isVerified,
    isRejectedPhase,
    isRetryHighlighted,
    isQuizReady,
  };
}

export function MissionControl() {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const [runState, setRunState] = useState<RunState>("idle");
  const [elapsedMs, setElapsedMs] = useState<number>(0);

  const rafRef = useRef<number | null>(null);
  const startTimeRef = useRef<number>(0);

  useEffect(() => {
    if (runState !== "running") return;

    if (prefersReducedMotion) {
      const id = window.setTimeout(() => {
        setElapsedMs(TOTAL_DURATION_MS);
        setRunState("done");
      }, 0);
      return () => window.clearTimeout(id);
    }

    startTimeRef.current = performance.now() - elapsedMs;

    const tick = (now: number) => {
      const next = Math.min(TOTAL_DURATION_MS, now - startTimeRef.current);
      setElapsedMs(next);
      if (next >= TOTAL_DURATION_MS) {
        setRunState("done");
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
    // Intentionally start loop when runState transitions to running.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [runState, prefersReducedMotion]);

  const handleRun = () => {
    if (runState === "running") return;
    if (runState === "done") {
      setElapsedMs(0);
    }
    setRunState("running");
  };

  const handleReplay = () => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    setElapsedMs(0);
    setRunState("running");
  };

  const snapshot = useMemo(
    () => deriveSnapshot(elapsedMs, runState !== "idle"),
    [elapsedMs, runState]
  );

  const statusChip = snapshot.isVerified
    ? { label: "Verified", color: "var(--twilight-lilac)" }
    : snapshot.isRejectedPhase
      ? { label: "Retrying", color: "var(--horizon-pink)" }
      : runState === "running"
        ? { label: "Running", color: "var(--last-light)" }
        : { label: "Ready", color: "var(--starlight)" };

  return (
    <main className="mx-auto flex w-full max-w-[1380px] flex-1 flex-col gap-4 px-5 pt-[98px] pb-6">
      {/* Top Bar */}
      <GlassPanel radiusClass="rounded-full" className="px-4 py-2.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <span
              className="hidden rounded-full px-2.5 py-1 font-mono text-[10px] tracking-[0.14em] uppercase sm:inline-flex"
              style={{
                backgroundColor:
                  "color-mix(in srgb, var(--violet-dusk) 26%, transparent)",
                color: "var(--starlight)",
              }}
            >
              Mission Control
            </span>
            <p
              className="truncate text-sm font-medium"
              style={{ color: "var(--starlight)" }}
            >
              {REQUEST_TEXT}
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <span
              className="font-mono text-xs tabular-nums"
              style={{
                color: "color-mix(in srgb, var(--starlight) 75%, transparent)",
              }}
            >
              {(elapsedMs / 1000).toFixed(2)}s / {(TOTAL_DURATION_MS / 1000).toFixed(2)}s
            </span>

            <span
              className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-mono text-[11px]"
              style={{
                backgroundColor: `color-mix(in srgb, ${statusChip.color} 18%, transparent)`,
                border: `1px solid color-mix(in srgb, ${statusChip.color} 52%, transparent)`,
                color: "var(--starlight)",
              }}
            >
              <span
                className="h-1.5 w-1.5 rounded-full"
                style={{ backgroundColor: statusChip.color }}
              />
              {statusChip.label}
            </span>

            <button
              type="button"
              onClick={handleRun}
              disabled={runState === "running"}
              className="inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-xs font-medium transition-colors disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--starlight)]"
              style={{
                backgroundColor: "var(--last-light)",
                color: "var(--ink)",
              }}
            >
              <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
              Run
            </button>

            <button
              type="button"
              onClick={handleReplay}
              className="inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--starlight)]"
              style={{
                backgroundColor:
                  "color-mix(in srgb, var(--starlight) 8%, transparent)",
                border:
                  "1px solid color-mix(in srgb, var(--starlight) 26%, transparent)",
                color: "var(--starlight)",
              }}
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Replay
            </button>
          </div>
        </div>
      </GlassPanel>

      {/* Main row: Agent Map (largest left) + Agent Chat (right) */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1.58fr_1fr]">
        <div className="min-h-[380px]">
          <AgentMap
            statuses={snapshot.statuses}
            activePulses={snapshot.activePulses}
            elapsedMs={elapsedMs}
            isRetryHighlighted={snapshot.isRetryHighlighted}
          />
        </div>
        <div className="min-h-[380px]">
          <AgentChat messages={snapshot.messages} elapsedMs={elapsedMs} />
        </div>
      </div>

      {/* Bottom row: Timeline (left) + Result (right) */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1.25fr_1fr]">
        <div className="min-h-[250px]">
          <Timeline elapsedMs={elapsedMs} />
        </div>
        <div className="min-h-[250px]">
          <ResultPanel
            draft={snapshot.draft}
            isVerified={snapshot.isVerified}
            isQuizReady={snapshot.isQuizReady}
            isRejectedPhase={snapshot.isRejectedPhase}
          />
        </div>
      </div>
    </main>
  );
}
