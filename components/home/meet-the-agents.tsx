"use client";

import { motion, useReducedMotion } from "motion/react";
import { HomeSection } from "./home-section";

const AGENTS = [
  { name: "Guide", role: "Plans the answer", kind: "LLM" },
  { name: "Fetcher", role: "Pulls live data", kind: "CODE" },
  { name: "Explainer", role: "Writes the words", kind: "LLM" },
  { name: "Checker", role: "Verifies every number", kind: "CODE" },
  { name: "Charter", role: "Draws the charts", kind: "CODE" },
] as const;

const LINE_GLOW =
  "bg-[var(--aurora)] shadow-[0_0_14px_2px_color-mix(in_srgb,var(--aurora)_70%,transparent)]";

export function MeetTheAgents() {
  const shouldReduceMotion = useReducedMotion();
  const draw = {
    initial: shouldReduceMotion ? false : ("hidden" as const),
    whileInView: "shown" as const,
    viewport: { once: true, amount: 0.4 },
    transition: { duration: 1.2, ease: "easeInOut" as const, delay: 0.15 },
  };

  return (
    <HomeSection id="meet-the-agents" title="Meet the agents">
      <div className="relative mt-14 max-md:mt-10">
        {/* Desktop: horizontal line that draws left to right */}
        <div
          aria-hidden="true"
          className="absolute top-[28px] right-[10%] left-[10%] h-px bg-[color-mix(in_srgb,var(--starlight)_12%,transparent)] max-md:hidden"
        >
          <motion.div
            {...draw}
            variants={{ hidden: { scaleX: 0 }, shown: { scaleX: 1 } }}
            className={`h-full w-full origin-left ${LINE_GLOW}`}
          />
        </div>

        {/* Phones: vertical line that draws top to bottom */}
        <div
          aria-hidden="true"
          className="absolute top-[28px] bottom-[28px] left-[27px] hidden w-px bg-[color-mix(in_srgb,var(--starlight)_12%,transparent)] max-md:block"
        >
          <motion.div
            {...draw}
            variants={{ hidden: { scaleY: 0 }, shown: { scaleY: 1 } }}
            className={`h-full w-full origin-top ${LINE_GLOW}`}
          />
        </div>

        <ol className="relative grid grid-cols-5 gap-4 max-md:grid-cols-1 max-md:gap-8">
          {AGENTS.map((agent, index) => (
            <li
              key={agent.name}
              className="flex flex-col items-center text-center max-md:flex-row max-md:items-center max-md:gap-5 max-md:text-left"
            >
              <span
                className="relative flex size-[56px] shrink-0 items-center justify-center rounded-full border border-[color-mix(in_srgb,var(--aurora)_55%,transparent)] bg-[color-mix(in_srgb,var(--ink)_80%,var(--dusk-blue))] font-mono text-[13px] text-[var(--starlight)] shadow-[0_0_24px_color-mix(in_srgb,var(--aurora)_35%,transparent)]"
                aria-hidden="true"
              >
                {String(index + 1).padStart(2, "0")}
              </span>
              <span className="mt-5 flex flex-col items-center gap-2 max-md:mt-0 max-md:items-start">
                <span
                  className="text-[18px] tracking-[0.08em] text-[var(--starlight)] uppercase"
                  style={{ fontFamily: "var(--font-display), sans-serif" }}
                >
                  {agent.name}
                </span>
                <span className="font-sans text-[15px] text-[color-mix(in_srgb,var(--starlight)_72%,transparent)]">
                  {agent.role}
                </span>
                <span
                  className={`rounded-full border px-2.5 py-0.5 font-mono text-[11px] tracking-[0.16em] uppercase ${
                    agent.kind === "LLM"
                      ? "border-[color-mix(in_srgb,var(--twilight-lilac)_50%,transparent)] text-[var(--twilight-lilac)]"
                      : "border-[color-mix(in_srgb,var(--verified)_50%,transparent)] text-[var(--verified)]"
                  }`}
                >
                  {agent.kind}
                </span>
              </span>
            </li>
          ))}
        </ol>
      </div>
    </HomeSection>
  );
}
