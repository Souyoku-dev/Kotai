"use client";

import Link from "next/link";
import type { ReactNode } from "react";

interface CosmicButtonProps {
  /** With href it renders a link; without it, a real <button>. */
  href?: string;
  children: ReactNode;
  variant?: "primary" | "ghost";
  className?: string;
  ariaCurrent?: "page" | undefined;
  onClick?: () => void;
  /** Button mode only. */
  type?: "button" | "submit";
  /** Button mode only. */
  disabled?: boolean;
  /** Button mode only, for icon-only labels. */
  ariaLabel?: string;
}

const STARFIELD_BG = [
  "radial-gradient(1.5px 1.5px at 14% 28%, var(--starlight) 60%, transparent 100%)",
  "radial-gradient(1px 1px at 24% 72%, var(--starlight) 60%, transparent 100%)",
  "radial-gradient(1.8px 1.8px at 36% 20%, var(--twilight-lilac) 60%, transparent 100%)",
  "radial-gradient(1.2px 1.2px at 48% 82%, var(--starlight) 60%, transparent 100%)",
  "radial-gradient(1px 1px at 62% 26%, var(--starlight) 60%, transparent 100%)",
  "radial-gradient(2px 2px at 74% 64%, var(--twilight-lilac) 60%, transparent 100%)",
  "radial-gradient(1.4px 1.4px at 84% 32%, var(--starlight) 60%, transparent 100%)",
  "radial-gradient(1px 1px at 90% 74%, var(--starlight) 60%, transparent 100%)",
  "radial-gradient(1.6px 1.6px at 18% 58%, var(--aurora) 60%, transparent 100%)",
  "radial-gradient(1.2px 1.2px at 68% 42%, var(--starlight) 60%, transparent 100%)",
  "radial-gradient(1px 1px at 42% 48%, var(--starlight) 60%, transparent 100%)",
  "radial-gradient(1.5px 1.5px at 80% 52%, var(--twilight-lilac) 60%, transparent 100%)",
].join(", ");

export function CosmicButton({
  href,
  children,
  variant = "primary",
  className = "",
  ariaCurrent,
  onClick,
  type = "button",
  disabled = false,
  ariaLabel,
}: CosmicButtonProps) {
  const isPrimary = variant === "primary";

  const outerClassName = `group relative inline-flex items-center justify-center overflow-hidden rounded-full border transition-all duration-300 hover:-translate-y-[2px] focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-[var(--twilight-lilac)] motion-reduce:transition-none motion-reduce:hover:translate-y-0 disabled:pointer-events-none disabled:opacity-45 ${className}`;

  const outerStyle = {
    backgroundColor: isPrimary
      ? "color-mix(in srgb, var(--ink) 88%, var(--dusk-blue))"
      : "color-mix(in srgb, var(--ink) 78%, transparent)",
    borderColor: isPrimary
      ? "color-mix(in srgb, var(--starlight) 18%, transparent)"
      : "color-mix(in srgb, var(--starlight) 14%, transparent)",
    boxShadow: isPrimary
      ? "0 0 0 1px color-mix(in srgb, var(--violet-dusk) 12%, transparent)"
      : "none",
  };

  const inner = (
    <>
      {/* Hover outer + inner cosmic nebula wash */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-full opacity-0 transition-opacity duration-300 group-hover:opacity-100 motion-reduce:transition-none"
        style={{
          background:
            "radial-gradient(ellipse 90% 110% at 78% 50%, color-mix(in srgb, var(--violet-dusk) 70%, transparent) 0%, transparent 65%), radial-gradient(ellipse 80% 100% at 22% 55%, color-mix(in srgb, var(--dusk-blue) 68%, transparent) 0%, transparent 70%), linear-gradient(135deg, color-mix(in srgb, var(--space) 85%, var(--ink)) 0%, color-mix(in srgb, var(--violet-dusk) 48%, var(--ink)) 100%)",
          boxShadow:
            "inset 0 0 22px color-mix(in srgb, var(--twilight-lilac) 35%, transparent)",
        }}
      />

      {/* Hover starfield dots */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-full opacity-0 transition-opacity duration-300 group-hover:opacity-95 motion-reduce:transition-none"
        style={{ backgroundImage: STARFIELD_BG }}
      />

      {/* Hover soft lilac outer halo ring */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-full opacity-0 ring-1 ring-[color-mix(in_srgb,var(--twilight-lilac)_55%,transparent)] transition-opacity duration-300 group-hover:opacity-100 motion-reduce:transition-none"
      />

      {/* Label */}
      <span
        className="relative z-10 inline-flex h-full w-full items-center justify-center gap-1.5 rounded-full px-6 py-3 font-sans text-[16px] leading-none font-medium whitespace-nowrap transition-[text-shadow] duration-300 group-hover:[text-shadow:0_0_14px_color-mix(in_srgb,var(--starlight)_55%,transparent)] motion-reduce:transition-none"
        style={{ color: "var(--starlight)" }}
      >
        {children}
      </span>
    </>
  );

  if (!href) {
    return (
      <button
        type={type}
        disabled={disabled}
        aria-label={ariaLabel}
        onClick={onClick}
        className={`${outerClassName} cursor-pointer`}
        style={outerStyle}
      >
        {inner}
      </button>
    );
  }

  return (
    <Link
      href={href}
      aria-current={ariaCurrent}
      onClick={onClick}
      className={outerClassName}
      style={outerStyle}
    >
      {inner}
    </Link>
  );
}
