"use client";

import type { ReactNode } from "react";
import { motion, useReducedMotion, type Variants } from "motion/react";

const EASE_OUT = [0.22, 1, 0.36, 1] as const;

const listVariants: Variants = {
  hidden: {},
  shown: { transition: { staggerChildren: 0.07 } },
};

const itemVariants: Variants = {
  hidden: { opacity: 0, y: 14 },
  shown: { opacity: 1, y: 0, transition: { duration: 0.45, ease: EASE_OUT } },
};

/**
 * A list whose items fade in and rise 14px one after another, once, when the
 * list scrolls into view. Reduced motion shows every item at once.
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
  const shouldReduceMotion = useReducedMotion();
  const Component = ordered ? motion.ol : motion.ul;
  return (
    <Component
      variants={listVariants}
      initial={shouldReduceMotion ? false : "hidden"}
      whileInView="shown"
      viewport={{ once: true, amount: 0.1 }}
      className={className}
    >
      {children}
    </Component>
  );
}

/** One item inside a RevealList. */
export function RevealLi({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <motion.li variants={itemVariants} className={className}>
      {children}
    </motion.li>
  );
}
