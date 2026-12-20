"use client";

import type { ReactNode } from "react";
import { motion, useReducedMotion } from "motion/react";

const EASE_OUT = [0.22, 1, 0.36, 1] as const;

// Shared look for the home page sections.
export const GLASS_CARD =
  "rounded-2xl border border-[color-mix(in_srgb,var(--starlight)_12%,transparent)] bg-[color-mix(in_srgb,var(--starlight)_4%,transparent)]";

export const LABEL =
  "font-mono text-[12px] uppercase tracking-[0.2em] text-[var(--twilight-lilac)]";

export const BODY =
  "font-sans text-[17px] leading-[1.6] text-[color-mix(in_srgb,var(--starlight)_78%,transparent)]";

interface HomeSectionProps {
  id: string;
  title?: string;
  children: ReactNode;
  className?: string;
}

// Full-width section, 1200px content, fades and rises 12px once on enter.
export function HomeSection({ id, title, children, className }: HomeSectionProps) {
  const shouldReduceMotion = useReducedMotion();
  const headingId = `${id}-heading`;

  return (
    <section
      id={id}
      aria-labelledby={title ? headingId : undefined}
      className={`relative w-full px-6 py-[60px] max-md:px-5 max-md:py-[40px] ${className ?? ""}`}
    >
      <motion.div
        initial={shouldReduceMotion ? false : { opacity: 0, y: 12 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.36, ease: EASE_OUT }}
        className="mx-auto w-full max-w-[1200px]"
      >
        {title ? (
          <h2
            id={headingId}
            className="text-[clamp(26px,3vw,40px)] font-normal leading-tight tracking-[0.08em] text-[var(--starlight)] uppercase"
            style={{ fontFamily: "var(--font-display), sans-serif" }}
          >
            {title}
          </h2>
        ) : null}
        {children}
      </motion.div>
    </section>
  );
}
