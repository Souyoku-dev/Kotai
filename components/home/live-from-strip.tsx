"use client";

import { motion, useReducedMotion } from "motion/react";
import { HomeSection, RevealItem } from "./home-section";

const SOURCES = [
  "NASA NeoWs",
  "NASA APOD",
  "NASA Image Library",
  "Where the ISS at?",
  "Launch Library 2",
  "Spaceflight News",
  "NASA / ISRO / ESA on YouTube",
] as const;

function SourceRow({ hidden = false }: { hidden?: boolean }) {
  return (
    <ul
      aria-hidden={hidden || undefined}
      className="flex shrink-0 items-center gap-6 pr-6 font-mono text-[14px] tracking-[0.12em] whitespace-nowrap text-[color-mix(in_srgb,var(--starlight)_80%,transparent)] uppercase"
    >
      {SOURCES.map((source) => (
        <li key={source} className="flex items-center gap-6">
          {source}
          <span aria-hidden="true" className="text-[var(--twilight-lilac)]">
            ·
          </span>
        </li>
      ))}
    </ul>
  );
}

export function LiveFromStrip() {
  const shouldReduceMotion = useReducedMotion();

  return (
    <HomeSection
      id="live-from"
      eyebrow="Live from"
      title="Public space data, read live"
      subtext="Live answers and video picks are built from these sources at the moment you ask."
    >
      <RevealItem className="mt-10 max-md:mt-8">
      {shouldReduceMotion ? (
        <ul
          aria-labelledby="live-from-heading"
          className="flex flex-wrap gap-x-6 gap-y-3 font-mono text-[14px] tracking-[0.12em] text-[color-mix(in_srgb,var(--starlight)_80%,transparent)] uppercase"
        >
          {SOURCES.map((source, index) => (
            <li key={source} className="flex items-center gap-6">
              {source}
              {index < SOURCES.length - 1 ? (
                <span aria-hidden="true" className="text-[var(--twilight-lilac)]">
                  ·
                </span>
              ) : null}
            </li>
          ))}
        </ul>
      ) : (
        <div
          className="glass overflow-hidden rounded-2xl border-[color-mix(in_srgb,var(--starlight)_12%,transparent)] py-5 [mask-image:linear-gradient(90deg,transparent,black_8%,black_92%,transparent)]"
          aria-labelledby="live-from-heading"
          role="region"
        >
          <motion.div
            className="flex w-max"
            animate={{ x: ["0%", "-50%"] }}
            transition={{ duration: 45, ease: "linear", repeat: Infinity }}
          >
            <SourceRow />
            <SourceRow hidden />
          </motion.div>
        </div>
      )}
      </RevealItem>
    </HomeSection>
  );
}
