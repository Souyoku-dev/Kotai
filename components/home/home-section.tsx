"use client";

import type { ReactNode } from "react";
import { motion, useReducedMotion, type Variants } from "motion/react";

const EASE_OUT = [0.22, 1, 0.36, 1] as const;

// Shared look for the home page sections. Glass panels keep text readable
// over the moving sky.
export const GLASS_CARD =
  "rounded-2xl border border-[var(--glass-border)] bg-[var(--glass-bg)] backdrop-blur-[14px]";

// Feature cards: glass plus a small lift and glow on hover (none under
// reduced motion).
export const FEATURE_CARD = `${GLASS_CARD} transition-[transform,border-color,box-shadow] duration-300 ease-out hover:-translate-y-1 hover:border-[var(--glass-border-hover)] hover:shadow-[0_0_36px_var(--glass-glow)] motion-reduce:transition-none motion-reduce:hover:translate-y-0`;

export const LABEL =
  "font-mono text-[12px] uppercase tracking-[0.2em] text-[var(--twilight-lilac)]";

export const BODY =
  "font-sans text-[17px] leading-[1.6] text-[color-mix(in_srgb,var(--starlight)_78%,transparent)]";

// Section container staggers its children; each child fades and rises 16px.
const containerVariants: Variants = {
  hidden: {},
  shown: { transition: { staggerChildren: 0.08 } },
};

export const revealVariants: Variants = {
  hidden: { opacity: 0, y: 16 },
  shown: { opacity: 1, y: 0, transition: { duration: 0.5, ease: EASE_OUT } },
};

/** A block that reveals as part of its section's stagger. */
export function RevealItem({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <motion.div variants={revealVariants} className={className}>
      {children}
    </motion.div>
  );
}

/** A list item that reveals as part of its section's stagger. */
export function RevealLi({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <motion.li variants={revealVariants} className={className}>
      {children}
    </motion.li>
  );
}

/**
 * A list whose items reveal one after another. Lists are their own stagger
 * group so grids of cards ripple in after the heading.
 */
export function RevealList({
  children,
  className,
  ordered = false,
}: {
  children: ReactNode;
  className?: string;
  ordered?: boolean;
}) {
  const Component = ordered ? motion.ol : motion.ul;
  return (
    <Component variants={containerVariants} className={className}>
      {children}
    </Component>
  );
}

interface HomeSectionProps {
  id: string;
  eyebrow?: string;
  title?: string;
  subtext?: string;
  centered?: boolean;
  children?: ReactNode;
  className?: string;
}

/**
 * Full-width section with a 6xl content column, py-24 (py-16 on phones) and
 * the eyebrow + heading + subtext pattern. Reveals once on scroll: children
 * fade in and rise 16px, staggered. Reduced motion shows everything at once.
 */
export function HomeSection({
  id,
  eyebrow,
  title,
  subtext,
  centered = false,
  children,
  className,
}: HomeSectionProps) {
  const shouldReduceMotion = useReducedMotion();
  const headingId = `${id}-heading`;

  return (
    <section
      id={id}
      aria-labelledby={title ? headingId : undefined}
      className={`relative w-full px-6 py-24 max-md:px-5 max-md:py-16 ${className ?? ""}`}
    >
      <motion.div
        variants={containerVariants}
        initial={shouldReduceMotion ? false : "hidden"}
        whileInView="shown"
        viewport={{ once: true, amount: 0.15 }}
        className="mx-auto w-full max-w-6xl"
      >
        {eyebrow || title || subtext ? (
          <RevealItem
            className={`max-w-[680px] ${centered ? "mx-auto text-center" : ""}`}
          >
            {eyebrow ? <p className={LABEL}>{eyebrow}</p> : null}
            {title ? (
              <h2
                id={headingId}
                className="mt-3 text-[clamp(26px,3vw,40px)] font-normal leading-tight tracking-[0.08em] text-[var(--starlight)] uppercase"
                style={{ fontFamily: "var(--font-display), sans-serif" }}
              >
                {title}
              </h2>
            ) : null}
            {subtext ? <p className={`mt-4 ${BODY}`}>{subtext}</p> : null}
          </RevealItem>
        ) : null}
        {children}
      </motion.div>
    </section>
  );
}
