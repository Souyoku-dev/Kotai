import type { CSSProperties, ReactNode } from "react";

const RIM_GRADIENT =
  "linear-gradient(180deg, color-mix(in srgb, var(--starlight) 48%, transparent) 0%, color-mix(in srgb, var(--starlight) 12%, transparent) 48%, color-mix(in srgb, var(--starlight) 28%, transparent) 100%)";

const TOP_GLOSS =
  "linear-gradient(180deg, color-mix(in srgb, var(--starlight) 6%, transparent) 0%, transparent 38%)";

const RING_MASK: CSSProperties = {
  mask: "linear-gradient(var(--starlight) 0 0) content-box, linear-gradient(var(--starlight) 0 0)",
  WebkitMask:
    "linear-gradient(var(--starlight) 0 0) content-box, linear-gradient(var(--starlight) 0 0)",
  maskComposite: "exclude",
  WebkitMaskComposite: "xor",
};

interface GlassPanelProps {
  children: ReactNode;
  className?: string;
  radiusClass?: string;
}

/** Shared smoked-glass panel matching the navbar chrome rim and dusk palette. */
export function GlassPanel({
  children,
  className = "",
  radiusClass = "rounded-[24px]",
}: GlassPanelProps) {
  return (
    <div
      className={`relative overflow-hidden ${radiusClass} ${className}`}
      style={{
        backgroundColor: "color-mix(in srgb, var(--ink) 35%, transparent)",
        backdropFilter: "blur(20px) saturate(140%)",
        WebkitBackdropFilter: "blur(20px) saturate(140%)",
        boxShadow:
          "0 18px 44px color-mix(in srgb, var(--ink) 28%, transparent), inset 0 1px 0 color-mix(in srgb, var(--starlight) 8%, transparent)",
      }}
    >
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 ${radiusClass}`}
        style={{ background: TOP_GLOSS }}
      />
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 p-px ${radiusClass}`}
        style={{ background: RIM_GRADIENT, ...RING_MASK }}
      />
      <div className="relative z-10 h-full">{children}</div>
    </div>
  );
}
