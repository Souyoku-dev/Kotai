"use client";

import Link from "next/link";
import type { ReactNode } from "react";

interface CosmicButtonProps {
  href: string;
  children: ReactNode;
  variant?: "primary" | "ghost";
  className?: string;
  ariaCurrent?: "page" | undefined;
  onClick?: () => void;
}

export function CosmicButton({
  href,
  children,
  variant = "primary",
  className = "",
  ariaCurrent,
  onClick,
}: CosmicButtonProps) {
  const isPrimary = variant === "primary";

  return (
    <Link
      href={href}
      aria-current={ariaCurrent}
      onClick={onClick}
      className={`group relative inline-flex items-center justify-center overflow-hidden rounded-full p-px transition-all duration-200 hover:-translate-y-[2px] focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-[var(--twilight-lilac)] motion-reduce:transition-none motion-reduce:hover:translate-y-0 ${className}`}
      style={{
        boxShadow: isPrimary
          ? "0 0 24px color-mix(in srgb, var(--violet-dusk) 40%, transparent)"
          : "0 0 14px color-mix(in srgb, var(--violet-dusk) 25%, transparent)",
      }}
    >
      {/* Slowly rotating 1px conic-gradient border */}
      <span
        aria-hidden="true"
        className="cosmic-border-spin pointer-events-none absolute -inset-[100%] opacity-90 transition-opacity duration-200 group-hover:opacity-100 motion-reduce:transition-none"
        style={{
          background:
            "conic-gradient(from 0deg, var(--violet-dusk), var(--twilight-lilac), var(--horizon-pink), var(--last-light), var(--violet-dusk))",
        }}
      />

      {/* Inner dark fill */}
      <span
        className="relative z-10 inline-flex h-full w-full items-center justify-center gap-1.5 rounded-full px-6 py-3 font-sans text-[16px] leading-none font-medium whitespace-nowrap transition-shadow duration-200 group-hover:shadow-[0_0_28px_color-mix(in_srgb,var(--twilight-lilac)_35%,transparent)] motion-reduce:transition-none"
        style={{
          backgroundColor: isPrimary
            ? "color-mix(in srgb, var(--ink) 90%, transparent)"
            : "color-mix(in srgb, var(--ink) 82%, transparent)",
          color: "var(--starlight)",
        }}
      >
        {children}
      </span>
    </Link>
  );
}
