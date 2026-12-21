"use client";

import { Compass, MessageSquareText, Satellite, ShieldCheck } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { BODY, HomeSection, RevealLi, RevealList } from "./home-section";

const STEPS = [
  { name: "Guide", role: "Reads your question and plans what data is needed.", Icon: Compass },
  { name: "Fetcher", role: "Pulls live numbers from NASA and launch APIs.", Icon: Satellite },
  { name: "Explainer", role: "Writes the answer in plain words.", Icon: MessageSquareText },
  { name: "Checker", role: "Matches every number back to its source.", Icon: ShieldCheck },
] as const;

const LINE_GLOW =
  "bg-[var(--aurora)] shadow-[0_0_14px_2px_color-mix(in_srgb,var(--aurora)_70%,transparent)]";

const LINE_TRACK = "bg-[color-mix(in_srgb,var(--starlight)_12%,transparent)]";

export function HowItWorks() {
  const shouldReduceMotion = useReducedMotion();
  const draw = {
    initial: shouldReduceMotion ? false : ("hidden" as const),
    whileInView: "shown" as const,
    viewport: { once: true, amount: 0.4 },
    transition: { duration: 1.2, ease: "easeInOut" as const, delay: 0.2 },
  };

  return (
    <HomeSection
      id="how-it-works"
      eyebrow="How it works"
      title="Four agents, one checked answer"
      subtext="Questions about live data pass through four agents in order. Code fetches and checks the numbers; the AI only writes the words."
    >
      <div className="relative mt-14 max-md:mt-10">
        {/* Desktop: horizontal line through the icon centres, drawn left to right */}
        <div
          aria-hidden="true"
          className={`absolute top-[32px] right-[12.5%] left-[12.5%] h-px max-md:hidden ${LINE_TRACK}`}
        >
          <motion.div
            {...draw}
            variants={{ hidden: { scaleX: 0 }, shown: { scaleX: 1 } }}
            className={`h-full w-full origin-left ${LINE_GLOW}`}
          />
        </div>

        {/* Phones: vertical line, drawn top to bottom */}
        <div
          aria-hidden="true"
          className={`absolute top-[32px] bottom-[32px] left-[31px] hidden w-px max-md:block ${LINE_TRACK}`}
        >
          <motion.div
            {...draw}
            variants={{ hidden: { scaleY: 0 }, shown: { scaleY: 1 } }}
            className={`h-full w-full origin-top ${LINE_GLOW}`}
          />
        </div>

        <RevealList
          ordered
          className="relative grid grid-cols-4 gap-6 max-md:grid-cols-1 max-md:gap-8"
        >
          {STEPS.map(({ name, role, Icon }, index) => (
            <RevealLi
              key={name}
              className="flex flex-col items-center text-center max-md:flex-row max-md:items-start max-md:gap-5 max-md:text-left"
            >
              <span
                aria-hidden="true"
                className="relative flex size-16 shrink-0 items-center justify-center rounded-full border border-[color-mix(in_srgb,var(--aurora)_55%,transparent)] bg-[color-mix(in_srgb,var(--ink)_80%,var(--dusk-blue))] text-[var(--starlight)] shadow-[0_0_24px_color-mix(in_srgb,var(--aurora)_35%,transparent)]"
              >
                <Icon className="size-6" strokeWidth={1.6} />
              </span>
              <span className="mt-5 flex flex-col items-center gap-2 max-md:mt-1 max-md:items-start">
                <span className="font-mono text-[12px] tracking-[0.2em] text-[var(--twilight-lilac)]">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <span
                  className="text-[18px] tracking-[0.08em] text-[var(--starlight)] uppercase"
                  style={{ fontFamily: "var(--font-display), sans-serif" }}
                >
                  {name}
                </span>
                <span className={`${BODY} max-w-[240px] text-[15px] max-md:max-w-none`}>
                  {role}
                </span>
              </span>
            </RevealLi>
          ))}
        </RevealList>
      </div>
    </HomeSection>
  );
}
