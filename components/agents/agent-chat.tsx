"use client";

import { useEffect, useRef } from "react";
import { motion, useReducedMotion } from "motion/react";
import {
  AGENT_BY_ID,
  type ChatMessage,
} from "@/lib/mock/agent-run";
import { GlassPanel } from "./glass-panel";

interface AgentChatProps {
  messages: ChatMessage[];
  elapsedMs: number;
}

function formatSeconds(ms: number): string {
  return `${(ms / 1000).toFixed(1)}s`;
}

function TypedText({
  text,
  startedAtMs,
  elapsedMs,
  reducedMotion,
}: {
  text: string;
  startedAtMs: number;
  elapsedMs: number;
  reducedMotion: boolean;
}) {
  if (reducedMotion) return <>{text}</>;
  const charsPerMs = 0.09; // ~90 chars/sec crisp mission-control speed
  const visibleCount = Math.min(
    text.length,
    Math.max(1, Math.floor((elapsedMs - startedAtMs) * charsPerMs))
  );
  const shown = text.slice(0, visibleCount);
  const isTyping = visibleCount < text.length;

  return (
    <>
      {shown}
      {isTyping && (
        <span
          aria-hidden="true"
          className="ml-0.5 inline-block h-3 w-[1.5px] align-middle"
          style={{ backgroundColor: "var(--last-light)" }}
        />
      )}
    </>
  );
}

export function AgentChat({ messages, elapsedMs }: AgentChatProps) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
  }, [messages.length]);

  return (
    <GlassPanel className="h-full p-5">
      <div className="flex h-full flex-col">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2
            className="text-xs font-medium tracking-[0.12em] uppercase"
            style={{
              color: "color-mix(in srgb, var(--starlight) 68%, transparent)",
            }}
          >
            Agent Chat
          </h2>
          <span
            className="font-mono text-[11px] tabular-nums"
            style={{
              color: "color-mix(in srgb, var(--starlight) 55%, transparent)",
            }}
          >
            {messages.length} msgs
          </span>
        </div>

        <div
          ref={scrollRef}
          role="log"
          aria-live="polite"
          aria-label="Live agent-to-agent transcript"
          className="flex-1 space-y-2.5 overflow-y-auto pr-1"
          style={{
            maxHeight: "330px",
            scrollbarWidth: "thin",
            scrollbarColor:
              "color-mix(in srgb, var(--starlight) 22%, transparent) transparent",
          }}
        >
          {messages.length === 0 ? (
            <div
              className="flex h-full min-h-[200px] items-center justify-center rounded-2xl border border-dashed p-4 text-center text-xs"
              style={{
                borderColor:
                  "color-mix(in srgb, var(--starlight) 14%, transparent)",
                color: "color-mix(in srgb, var(--starlight) 50%, transparent)",
              }}
            >
              Waiting for run start — messages will stream live here.
            </div>
          ) : (
            messages.map((msg) => {
              const sender = AGENT_BY_ID[msg.from];
              const recipientName =
                msg.to === "user" ? "You" : AGENT_BY_ID[msg.to].name;
              const dotColor = msg.isRejection
                ? "var(--horizon-pink)"
                : msg.isVerified
                  ? "var(--twilight-lilac)"
                  : sender.colorVar;

              return (
                <motion.article
                  key={msg.id}
                  initial={
                    prefersReducedMotion ? false : { opacity: 0, y: 8 }
                  }
                  animate={{ opacity: 1, y: 0 }}
                  transition={
                    prefersReducedMotion
                      ? { duration: 0 }
                      : { duration: 0.22, ease: [0.16, 1, 0.3, 1] }
                  }
                  className="rounded-xl px-3 py-2.5 text-xs"
                  style={{
                    backgroundColor: msg.isRejection
                      ? "color-mix(in srgb, var(--horizon-pink) 18%, transparent)"
                      : msg.isVerified
                        ? "color-mix(in srgb, var(--twilight-lilac) 16%, transparent)"
                        : "color-mix(in srgb, var(--ink) 40%, transparent)",
                    border: msg.isRejection
                      ? "1px solid color-mix(in srgb, var(--horizon-pink) 65%, transparent)"
                      : msg.isVerified
                        ? "1px solid color-mix(in srgb, var(--twilight-lilac) 48%, transparent)"
                        : "1px solid color-mix(in srgb, var(--starlight) 10%, transparent)",
                    borderLeftWidth: msg.isRejection ? "3px" : "1px",
                  }}
                >
                  <div className="mb-1 flex items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-1.5">
                      <span
                        className="h-2 w-2 shrink-0 rounded-full"
                        style={{ backgroundColor: dotColor }}
                      />
                      <span
                        className="font-medium"
                        style={{ color: "var(--starlight)" }}
                      >
                        {sender.name}
                      </span>
                      <span
                        aria-hidden="true"
                        style={{
                          color:
                            "color-mix(in srgb, var(--starlight) 42%, transparent)",
                        }}
                      >
                        →
                      </span>
                      <span
                        className="truncate"
                        style={{
                          color:
                            "color-mix(in srgb, var(--starlight) 68%, transparent)",
                        }}
                      >
                        {recipientName}
                      </span>
                      {msg.isRejection && (
                        <span
                          className="ml-1 rounded px-1.5 py-0.5 font-mono text-[9px] font-semibold tracking-[0.08em] uppercase"
                          style={{
                            backgroundColor: "var(--horizon-pink)",
                            color: "var(--ink)",
                          }}
                        >
                          Rejected
                        </span>
                      )}
                    </div>
                    <span
                      className="shrink-0 font-mono text-[10px] tabular-nums"
                      style={{
                        color:
                          "color-mix(in srgb, var(--starlight) 48%, transparent)",
                      }}
                    >
                      {formatSeconds(msg.atMs)}
                    </span>
                  </div>

                  <p
                    className="leading-relaxed"
                    style={{
                      color: msg.isRejection
                        ? "var(--starlight)"
                        : "color-mix(in srgb, var(--starlight) 86%, transparent)",
                    }}
                  >
                    <TypedText
                      text={msg.text}
                      startedAtMs={msg.atMs}
                      elapsedMs={elapsedMs}
                      reducedMotion={prefersReducedMotion}
                    />
                  </p>
                </motion.article>
              );
            })
          )}
        </div>
      </div>
    </GlassPanel>
  );
}
